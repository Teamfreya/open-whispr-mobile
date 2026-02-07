import Foundation
import AVFoundation
import UIKit
import React

@objc(BackgroundAudioRecorder)
class BackgroundAudioRecorder: RCTEventEmitter {

    // MARK: - AVAudioEngine-based recording (replaces AVAudioRecorder)
    // AVAudioEngine can be started in foreground and continues in background
    // Unlike AVAudioRecorder, it doesn't need to be restarted for segment rotation
    private var audioEngine: AVAudioEngine?
    private var currentAudioFile: AVAudioFile?
    private var currentFileURL: URL?
    private let audioQueue = DispatchQueue(label: "com.caroloom.aivo.audio", qos: .userInitiated)

    private var backgroundTask: UIBackgroundTaskIdentifier = .invalid
    private var isSessionActive = false
    private var isEngineRunning = false

    // Keep-alive watchdog timer
    private var keepAliveTimer: Timer?
    private var keepAliveEnabled = false

    // Engine death watchdog - detects if engine stops unexpectedly
    private var engineWatchdogTimer: Timer?

    // Native heartbeat timer - writes to SharedDefaults every 2s while recording
    private var heartbeatTimer: Timer?

    // Action queue manager for event-driven IPC with keyboard
    private let actionQueue = ActionQueueManager.shared

    // Track if JS has listeners attached
    private var hasListeners = false

    // Legacy: Pending transcription requests
    private var pendingTranscriptions: [String: Timer] = [:]

    // Audio metering
    private var currentAudioLevel: Float = 0

    override init() {
        super.init()
        setupNotifications()
        setupActionHandler()
        print("🎤 BackgroundAudioRecorder initialized (AVAudioEngine mode)")
    }

    // MARK: - RCTEventEmitter

    override func supportedEvents() -> [String]! {
        return ["onTranscribeRequested"]
    }

    override func startObserving() {
        hasListeners = true
        print("🎤 JS started observing events")
    }

    override func stopObserving() {
        hasListeners = false
        print("🎤 JS stopped observing events")
    }

    // MARK: - App State Check

    /// Returns true if app is NOT in background
    /// Allows both .active and .inactive states (inactive = visible but transitioning)
    /// Only blocks when truly in .background
    private var isAppInForeground: Bool {
        var state: UIApplication.State = .background
        if Thread.isMainThread {
            state = UIApplication.shared.applicationState
        } else {
            DispatchQueue.main.sync {
                state = UIApplication.shared.applicationState
            }
        }
        // Allow .active (fully foregrounded) and .inactive (visible but transitioning, e.g. during deep link open)
        // Only block if truly in .background
        let allowed = state != .background
        print("🎤 App state check: \(state.rawValue) (0=active, 1=inactive, 2=background) -> allowed: \(allowed)")
        return allowed
    }

    /// Surface an error to keyboard and clear session flags
    private func surfaceErrorAndClearSession(_ error: String) {
        print("🎤 ❌ Surfacing error: \(error)")
        sharedDefaults?.set(error, forKey: "aivoRecordingError")
        sharedDefaults?.set(false, forKey: "aivoSessionActive")
        sharedDefaults?.set(false, forKey: "aivoIsRecording")
        sharedDefaults?.set(false, forKey: "aivoMicEnabled")
        isSessionActive = false
        isEngineRunning = false
    }

    // MARK: - Action Handler

    private func setupActionHandler() {
        actionQueue.onActionReceived = { [weak self] action in
            guard let self = self else { return }

            print("🎤 Received action from keyboard: \(action.type)")

            switch action.type {
            case "transcribe":
                self.handleTranscribeAction(actionId: action.id)
            case "cancel":
                self.handleCancelAction(actionId: action.id)
            case "newSegment":
                self.handleNewSegmentAction(actionId: action.id)
            case "start":
                self.handleStartAction(actionId: action.id)
            default:
                print("🎤 Unknown action type: \(action.type)")
            }
        }

        actionQueue.startListening()
    }

    // MARK: - Segment Rotation (without stopping engine)

    /// Rotate to a new audio file WITHOUT stopping the engine
    /// This is the key to background survival - capture continues uninterrupted
    private func rotateToNewSegment() -> URL? {
        return audioQueue.sync {
            // Close current file
            currentAudioFile = nil

            // Delete old file if it exists (garbage from previous segment)
            if let oldURL = currentFileURL {
                try? FileManager.default.removeItem(at: oldURL)
            }

            // Create new file
            let documentsPath = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            let fileName = "recording_\(Int(Date().timeIntervalSince1970)).m4a"
            let newURL = documentsPath.appendingPathComponent(fileName)

            guard let engine = audioEngine, engine.isRunning else {
                print("🎤 ⚠️ Engine not running during segment rotation")
                return nil
            }

            let inputNode = engine.inputNode
            let format = inputNode.outputFormat(forBus: 0)

            // Create AVAudioFile with AAC format for smaller file size
            let settings: [String: Any] = [
                AVFormatIDKey: Int(kAudioFormatMPEG4AAC),
                AVSampleRateKey: format.sampleRate,
                AVNumberOfChannelsKey: format.channelCount,
                AVEncoderAudioQualityKey: AVAudioQuality.medium.rawValue
            ]

            do {
                currentAudioFile = try AVAudioFile(forWriting: newURL, settings: settings)
                currentFileURL = newURL
                print("🎤 ✅ Rotated to new segment: \(fileName)")
                return newURL
            } catch {
                print("🎤 ❌ Failed to create new audio file: \(error)")
                return nil
            }
        }
    }

    /// Finalize current segment and return its URL for transcription
    /// Starts a new segment immediately (no gap)
    private func finalizeSegmentForTranscription() -> URL? {
        return audioQueue.sync {
            guard let oldURL = currentFileURL else {
                print("🎤 ⚠️ No current file to finalize")
                return nil
            }

            // Close the current file
            currentAudioFile = nil
            let finalizedURL = oldURL

            // Start new segment immediately
            let documentsPath = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            let fileName = "recording_\(Int(Date().timeIntervalSince1970)).m4a"
            let newURL = documentsPath.appendingPathComponent(fileName)

            guard let engine = audioEngine, engine.isRunning else {
                print("🎤 ⚠️ Engine not running, can't start new segment")
                currentFileURL = nil
                return finalizedURL
            }

            let inputNode = engine.inputNode
            let format = inputNode.outputFormat(forBus: 0)

            let settings: [String: Any] = [
                AVFormatIDKey: Int(kAudioFormatMPEG4AAC),
                AVSampleRateKey: format.sampleRate,
                AVNumberOfChannelsKey: format.channelCount,
                AVEncoderAudioQualityKey: AVAudioQuality.medium.rawValue
            ]

            do {
                currentAudioFile = try AVAudioFile(forWriting: newURL, settings: settings)
                currentFileURL = newURL
                print("🎤 ✅ New segment started: \(fileName)")
            } catch {
                print("🎤 ❌ Failed to start new segment: \(error)")
                currentFileURL = nil
            }

            return finalizedURL
        }
    }

    // MARK: - Action Handlers

    private func handleTranscribeAction(actionId: String) {
        print("🎤 Transcribe action: finalizing segment for \(actionId)")

        // Finalize current segment and get its URL
        guard let fileURL = finalizeSegmentForTranscription() else {
            actionQueue.writeResult(actionId: actionId, text: nil, error: "No recording")
            return
        }

        // Check file size
        do {
            let attributes = try FileManager.default.attributesOfItem(atPath: fileURL.path)
            let fileSize = attributes[.size] as? Int64 ?? 0
            print("🎤 Segment file size: \(fileSize) bytes")

            if fileSize < 1000 {
                print("🎤 ⚠️ File too small, likely silence")
                actionQueue.writeResult(actionId: actionId, text: nil, error: "Recording too short")
                try? FileManager.default.removeItem(at: fileURL)
                return
            }
        } catch {
            print("🎤 ⚠️ Could not check file attributes: \(error)")
        }

        // Read language settings
        sharedDefaults?.synchronize()
        let primaryLanguage = sharedDefaults?.string(forKey: "aivoPrimaryLanguage") ?? "no"
        let selectedLanguages = sharedDefaults?.string(forKey: "aivoSelectedLanguages") ?? "no,sv,da,fi,en"
        let promptHint = sharedDefaults?.string(forKey: "aivoPromptHint")

        let settings = NativeTranscriptionClient.TranscriptionSettings(
            primaryLanguage: primaryLanguage,
            selectedLanguages: selectedLanguages,
            promptHint: promptHint
        )

        // Emit informational event to JS
        if hasListeners {
            sendEvent(withName: "onTranscribeRequested", body: [
                "actionId": actionId,
                "path": fileURL.path
            ])
        }

        // Native transcription
        NativeTranscriptionClient.shared.transcribe(
            fileURL: fileURL,
            actionId: actionId,
            settings: settings
        ) { [weak self] text, error in
            guard let self = self else { return }

            if let text = text {
                print("🎤 ✅ Native transcription success for \(actionId)")
                self.actionQueue.writeResult(actionId: actionId, text: text, error: nil)
                self.sharedDefaults?.set(text, forKey: "aivoTranscription")
            } else if let error = error {
                print("🎤 ❌ Native transcription failed: \(error.localizedDescription)")
                self.actionQueue.writeResult(actionId: actionId, text: nil, error: error.localizedDescription)
            } else {
                print("🎤 ⚠️ No transcription result")
                self.actionQueue.writeResult(actionId: actionId, text: nil, error: "No transcription result")
            }

            // Clean up transcribed file
            try? FileManager.default.removeItem(at: fileURL)
        }
    }

    private func handleCancelAction(actionId: String) {
        print("🎤 Cancel action received")

        stopEngine()
        keepAliveEnabled = false
        stopKeepAliveWatchdog()
        stopEngineWatchdog()
        stopHeartbeat()
        deactivateAudioSession()
        endBackgroundTask()

        // Clear session flags
        sharedDefaults?.set(false, forKey: "aivoSessionActive")
        sharedDefaults?.set(false, forKey: "aivoIsRecording")
        sharedDefaults?.set(false, forKey: "aivoMicEnabled")
        sharedDefaults?.removeObject(forKey: "aivoRecordingError")

        actionQueue.writeResult(actionId: actionId, text: nil, error: nil)
    }

    private func handleNewSegmentAction(actionId: String) {
        print("🎤 New segment action - discarding garbage and starting fresh")

        // Rotate to new segment (discards current garbage recording)
        if rotateToNewSegment() != nil {
            print("🎤 ✅ Fresh segment started")
        } else {
            print("🎤 ⚠️ Could not start fresh segment")
        }

        actionQueue.writeResult(actionId: actionId, text: nil, error: nil)
    }

    private func handleStartAction(actionId: String) {
        print("🎤 Start action received")

        // CRITICAL: Only start engine if app is in foreground
        if !isAppInForeground {
            print("🎤 ❌ Cannot start mic from background - app must be open")
            surfaceErrorAndClearSession("Open Aivo to enable mic")
            actionQueue.writeResult(actionId: actionId, text: nil, error: "Open Aivo to enable mic")
            return
        }

        keepAliveEnabled = true
        startKeepAliveWatchdog()
        startEngineWatchdog()
        startHeartbeat()
        beginBackgroundTaskIfNeeded()

        if !isEngineRunning {
            if startEngine() {
                print("🎤 ✅ Engine started successfully")
            } else {
                surfaceErrorAndClearSession("Failed to start recording")
                actionQueue.writeResult(actionId: actionId, text: nil, error: "Failed to start recording")
                return
            }
        }

        actionQueue.writeResult(actionId: actionId, text: nil, error: nil)
    }

    // MARK: - AVAudioEngine Management

    private func startEngine() -> Bool {
        // CRITICAL: Only start if app is in foreground
        guard isAppInForeground else {
            print("🎤 ❌ Cannot start engine from background")
            return false
        }

        // Configure audio session first
        guard configureAndActivateSession() else {
            print("🎤 ❌ Failed to configure audio session")
            return false
        }

        // Create engine if needed
        if audioEngine == nil {
            audioEngine = AVAudioEngine()
        }

        guard let engine = audioEngine else {
            print("🎤 ❌ Failed to create audio engine")
            return false
        }

        let inputNode = engine.inputNode
        let format = inputNode.outputFormat(forBus: 0)

        // Validate format
        guard format.sampleRate > 0 && format.channelCount > 0 else {
            print("🎤 ❌ Invalid audio format: \(format)")
            return false
        }

        print("🎤 Audio format: \(format.sampleRate)Hz, \(format.channelCount) channels")

        // Create initial audio file
        let documentsPath = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
        let fileName = "recording_\(Int(Date().timeIntervalSince1970)).m4a"
        let fileURL = documentsPath.appendingPathComponent(fileName)

        let fileSettings: [String: Any] = [
            AVFormatIDKey: Int(kAudioFormatMPEG4AAC),
            AVSampleRateKey: format.sampleRate,
            AVNumberOfChannelsKey: format.channelCount,
            AVEncoderAudioQualityKey: AVAudioQuality.medium.rawValue
        ]

        do {
            currentAudioFile = try AVAudioFile(forWriting: fileURL, settings: fileSettings)
            currentFileURL = fileURL
        } catch {
            print("🎤 ❌ Failed to create audio file: \(error)")
            return false
        }

        // Install tap on input node
        inputNode.installTap(onBus: 0, bufferSize: 1024, format: format) { [weak self] buffer, time in
            self?.audioQueue.async {
                guard let self = self else { return }

                // Write to current file
                if let file = self.currentAudioFile {
                    do {
                        try file.write(from: buffer)
                    } catch {
                        // File write errors are expected during segment rotation
                    }
                }

                // Update audio level for metering
                if let channelData = buffer.floatChannelData?[0] {
                    let frameLength = Int(buffer.frameLength)
                    var sum: Float = 0
                    for i in 0..<frameLength {
                        sum += abs(channelData[i])
                    }
                    let avgLevel = sum / Float(frameLength)
                    self.currentAudioLevel = avgLevel
                }
            }
        }

        // Start engine
        do {
            try engine.start()
            isEngineRunning = true
            isSessionActive = true
            print("🎤 ✅ Audio engine started")
            return true
        } catch {
            print("🎤 ❌ Failed to start audio engine: \(error)")
            inputNode.removeTap(onBus: 0)
            return false
        }
    }

    private func stopEngine() {
        audioQueue.sync {
            currentAudioFile = nil

            if let url = currentFileURL {
                try? FileManager.default.removeItem(at: url)
                currentFileURL = nil
            }
        }

        if let engine = audioEngine {
            engine.inputNode.removeTap(onBus: 0)
            engine.stop()
        }

        audioEngine = nil
        isEngineRunning = false
        isSessionActive = false
        print("🎤 Audio engine stopped")
    }

    // MARK: - Engine Watchdog

    private func startEngineWatchdog() {
        stopEngineWatchdog()

        // Check every 5 seconds if engine is still running
        engineWatchdogTimer = Timer.scheduledTimer(withTimeInterval: 5.0, repeats: true) { [weak self] _ in
            guard let self = self else { return }

            if self.keepAliveEnabled && !self.isEngineRunning {
                print("🎤 ⚠️ Engine watchdog: engine stopped unexpectedly")

                // If app is in background, we CANNOT restart - surface error
                if !self.isAppInForeground {
                    print("🎤 ❌ Cannot restart engine from background")
                    self.surfaceErrorAndClearSession("Open Aivo to re-enable mic")
                    self.keepAliveEnabled = false
                    self.stopEngineWatchdog()
                    self.stopHeartbeat()
                }
                // If app is in foreground, we could try to restart
                // But for now, just surface error to be safe
            }
        }

        if let timer = engineWatchdogTimer {
            RunLoop.main.add(timer, forMode: .common)
        }

        print("🎤 Engine watchdog started")
    }

    private func stopEngineWatchdog() {
        engineWatchdogTimer?.invalidate()
        engineWatchdogTimer = nil
    }

    // MARK: - JS Bridge Methods

    @objc
    func writeTranscriptionResult(_ text: String, actionId: String, resolver resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        if let timer = pendingTranscriptions[actionId] {
            timer.invalidate()
            pendingTranscriptions.removeValue(forKey: actionId)
        }

        actionQueue.writeResult(actionId: actionId, text: text, error: nil)
        print("🎤 [JS Override] Transcription result written for action \(actionId)")
        sharedDefaults?.set(text, forKey: "aivoTranscription")
        resolve(["success": true])
    }

    // MARK: - Native Heartbeat

    private func startHeartbeat() {
        stopHeartbeat()

        heartbeatTimer = Timer.scheduledTimer(withTimeInterval: 2.0, repeats: true) { [weak self] _ in
            self?.writeHeartbeat()
        }

        if let timer = heartbeatTimer {
            RunLoop.main.add(timer, forMode: .common)
        }

        writeHeartbeat()
        print("💓 Native heartbeat started (2s interval)")
    }

    private func stopHeartbeat() {
        heartbeatTimer?.invalidate()
        heartbeatTimer = nil
        sharedDefaults?.removeObject(forKey: "aivoHeartbeat")
        print("💓 Native heartbeat stopped")
    }

    private func writeHeartbeat() {
        let now = Date().timeIntervalSince1970 * 1000
        sharedDefaults?.set(now, forKey: "aivoHeartbeat")
    }

    deinit {
        NotificationCenter.default.removeObserver(self)
    }

    // MARK: - Notifications

    private func setupNotifications() {
        let nc = NotificationCenter.default

        nc.addObserver(self,
                       selector: #selector(handleInterruption),
                       name: AVAudioSession.interruptionNotification,
                       object: nil)

        nc.addObserver(self,
                       selector: #selector(handleRouteChange),
                       name: AVAudioSession.routeChangeNotification,
                       object: nil)

        nc.addObserver(self,
                       selector: #selector(appWillResignActive),
                       name: UIApplication.willResignActiveNotification,
                       object: nil)

        nc.addObserver(self,
                       selector: #selector(appDidBecomeActive),
                       name: UIApplication.didBecomeActiveNotification,
                       object: nil)

        nc.addObserver(self,
                       selector: #selector(appDidEnterBackground),
                       name: UIApplication.didEnterBackgroundNotification,
                       object: nil)

        print("🎤 Notifications registered")
    }

    // MARK: - Audio Session

    private let sharedDefaults = UserDefaults(suiteName: "group.com.caroloom.aivo")

    private func configureAndActivateSession() -> Bool {
        let session = AVAudioSession.sharedInstance()

        do {
            sharedDefaults?.synchronize()
            let useBuiltInMic = sharedDefaults?.object(forKey: "aivoUseBuiltInMic") as? Bool ?? true

            var options: AVAudioSession.CategoryOptions = [.mixWithOthers, .defaultToSpeaker, .allowBluetoothA2DP]
            if !useBuiltInMic {
                options.insert(.allowBluetooth)
            }

            try session.setCategory(
                .playAndRecord,
                mode: .default,
                options: options
            )

            if useBuiltInMic {
                if let builtInMic = session.availableInputs?.first(where: { $0.portType == .builtInMic }) {
                    try session.setPreferredInput(builtInMic)
                    print("🎤 Set preferred input to built-in mic")
                }
            } else {
                try session.setPreferredInput(nil)
            }

            try session.setActive(true, options: .notifyOthersOnDeactivation)

            isSessionActive = true
            print("🎤 Audio session configured and activated")
            return true
        } catch {
            print("🎤 ❌ Failed to configure audio session: \(error)")
            return false
        }
    }

    private func deactivateAudioSession() {
        guard isSessionActive else { return }

        do {
            Thread.sleep(forTimeInterval: 0.1)
            try AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
            isSessionActive = false
            print("🎤 ✅ Audio session deactivated")
        } catch {
            print("🎤 ⚠️ Failed to deactivate session: \(error)")
            isSessionActive = false
        }
    }

    // MARK: - Keep-Alive Watchdog

    private func startKeepAliveWatchdog() {
        stopKeepAliveWatchdog()

        keepAliveTimer = Timer.scheduledTimer(withTimeInterval: 30.0, repeats: true) { [weak self] _ in
            guard let self = self, self.keepAliveEnabled else { return }

            // Just check engine is running - don't try to restart from background
            if !self.isEngineRunning && self.isAppInForeground {
                print("🎤 Keep-alive: engine not running, restarting...")
                _ = self.startEngine()
            }
        }

        if let timer = keepAliveTimer {
            RunLoop.main.add(timer, forMode: .common)
        }

        print("🎤 Keep-alive watchdog started (30s interval)")
    }

    private func stopKeepAliveWatchdog() {
        keepAliveTimer?.invalidate()
        keepAliveTimer = nil
    }

    // MARK: - Background Task

    private func beginBackgroundTaskIfNeeded() {
        guard backgroundTask == .invalid else { return }

        backgroundTask = UIApplication.shared.beginBackgroundTask(withName: "AudioRecording") { [weak self] in
            DispatchQueue.main.async {
                guard let self = self else { return }

                print("🎤 ⚠️ Background task expiring!")

                let oldTask = self.backgroundTask
                self.backgroundTask = .invalid
                UIApplication.shared.endBackgroundTask(oldTask)

                if self.isSessionActive {
                    self.beginBackgroundTaskIfNeeded()
                }
            }
        }

        print("🎤 Background task started: \(backgroundTask.rawValue)")
    }

    private func endBackgroundTask() {
        guard backgroundTask != .invalid else { return }
        UIApplication.shared.endBackgroundTask(backgroundTask)
        backgroundTask = .invalid
    }

    // MARK: - React Native Bridge Methods

    @objc
    func startRecording(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else {
                reject("ERROR", "Recorder deallocated", nil)
                return
            }

            // CRITICAL: Only start if app is in foreground
            guard self.isAppInForeground else {
                print("🎤 ❌ Cannot start recording from background")
                self.surfaceErrorAndClearSession("Open Aivo to enable mic")
                reject("BACKGROUND_ERROR", "Open Aivo to enable mic", nil)
                return
            }

            self.beginBackgroundTaskIfNeeded()

            if self.startEngine() {
                resolve(["success": true, "path": self.currentFileURL?.path ?? ""])
            } else {
                reject("RECORD_ERROR", "Failed to start recording", nil)
            }
        }
    }

    @objc
    func stopRecording(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else {
                reject("ERROR", "Recorder deallocated", nil)
                return
            }

            // Finalize segment and return path
            if let path = self.finalizeSegmentForTranscription()?.path {
                resolve(["success": true, "path": path])
            } else {
                reject("NO_RECORDING", "No active recording", nil)
            }
        }
    }

    @objc
    func cancelRecording(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else {
                resolve(["success": true])
                return
            }

            // Rotate to new segment (discards current)
            _ = self.rotateToNewSegment()
            resolve(["success": true])
        }
    }

    @objc
    func isRecording(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        resolve(isEngineRunning)
    }

    @objc
    func getAudioLevel(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        // Normalize to 0-1 range
        let normalizedLevel = min(1.0, currentAudioLevel * 10)
        resolve(Double(normalizedLevel))
    }

    @objc
    func getSessionState(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        let session = AVAudioSession.sharedInstance()
        let state: [String: Any] = [
            "category": session.category.rawValue,
            "mode": session.mode.rawValue,
            "isOtherAudioPlaying": session.isOtherAudioPlaying,
            "isSessionActive": isSessionActive,
            "isRecording": isEngineRunning,
            "backgroundTaskActive": backgroundTask != .invalid
        ]
        resolve(state)
    }

    @objc
    func cleanupSession(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else {
                resolve(["success": true])
                return
            }

            self.keepAliveEnabled = false
            self.stopKeepAliveWatchdog()
            self.stopEngineWatchdog()
            self.stopHeartbeat()
            self.stopEngine()
            self.deactivateAudioSession()
            self.endBackgroundTask()

            print("🎤 ✅ Session cleanup complete")
            resolve(["success": true])
        }
    }

    @objc
    func setKeepAliveEnabled(_ enabled: Bool, resolver resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else {
                resolve(["success": false, "keepAliveEnabled": false])
                return
            }

            self.keepAliveEnabled = enabled

            if enabled {
                // CRITICAL: Only start if app is in foreground
                guard self.isAppInForeground else {
                    print("🎤 ❌ Cannot enable keep-alive from background")
                    self.surfaceErrorAndClearSession("Open Aivo to enable mic")
                    resolve(["success": false, "keepAliveEnabled": false])
                    return
                }

                self.startKeepAliveWatchdog()
                self.startEngineWatchdog()
                self.beginBackgroundTaskIfNeeded()

                if !self.isEngineRunning {
                    _ = self.startEngine()
                }
            } else {
                self.stopKeepAliveWatchdog()
                self.stopEngineWatchdog()
                self.stopEngine()
                self.deactivateAudioSession()
                self.endBackgroundTask()
            }

            resolve(["success": true, "keepAliveEnabled": enabled])
        }
    }

    @objc
    func finishSegmentAndContinue(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else {
                reject("ERROR", "Recorder deallocated", nil)
                return
            }

            if let oldPath = self.finalizeSegmentForTranscription()?.path {
                resolve([
                    "success": true,
                    "path": oldPath,
                    "newPath": self.currentFileURL?.path ?? ""
                ])
            } else {
                reject("NO_RECORDING", "No active recording", nil)
            }
        }
    }

    // MARK: - Interruption Handling

    @objc private func handleInterruption(notification: Notification) {
        guard let userInfo = notification.userInfo,
              let typeValue = userInfo[AVAudioSessionInterruptionTypeKey] as? UInt,
              let type = AVAudioSession.InterruptionType(rawValue: typeValue) else {
            return
        }

        print("🎤 🔔 INTERRUPTION: \(type == .began ? "BEGAN" : "ENDED")")

        switch type {
        case .began:
            isSessionActive = false
            // Engine will stop automatically

        case .ended:
            if let optionsValue = userInfo[AVAudioSessionInterruptionOptionKey] as? UInt {
                let options = AVAudioSession.InterruptionOptions(rawValue: optionsValue)
                if options.contains(.shouldResume) && keepAliveEnabled && isAppInForeground {
                    print("🎤 Resuming after interruption...")
                    _ = configureAndActivateSession()
                    _ = startEngine()
                }
            }

        @unknown default:
            break
        }
    }

    @objc private func handleRouteChange(notification: Notification) {
        guard let userInfo = notification.userInfo,
              let reasonValue = userInfo[AVAudioSessionRouteChangeReasonKey] as? UInt,
              let reason = AVAudioSession.RouteChangeReason(rawValue: reasonValue) else {
            return
        }

        print("🎤 🔔 ROUTE CHANGE: \(reason.rawValue)")
    }

    @objc private func appWillResignActive() {
        print("🎤 📱 APP WILL RESIGN ACTIVE (engine running: \(isEngineRunning))")
    }

    @objc private func appDidEnterBackground() {
        print("🎤 📱 APP DID ENTER BACKGROUND")
        // Engine continues running in background via audio background mode
    }

    @objc private func appDidBecomeActive() {
        print("🎤 📱 APP DID BECOME ACTIVE")

        // Clear any recording error when app becomes active
        sharedDefaults?.removeObject(forKey: "aivoRecordingError")

        // If keep-alive was enabled but engine stopped, restart it
        if keepAliveEnabled && !isEngineRunning {
            print("🎤 Restarting engine after becoming active...")
            _ = startEngine()
        }
    }

    // MARK: - React Native Bridge

    @objc
    override static func requiresMainQueueSetup() -> Bool {
        return true
    }
}
