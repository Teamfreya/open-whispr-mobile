//
//  KeyboardViewController.swift
//  AivoKeyboard - WisprFlow Style with SFSpeechRecognizer
//
//  Opens app once for setup, then uses Apple Speech Recognition
//

import UIKit
import Speech

class KeyboardViewController: UIInputViewController {
    
    // MARK: - Properties
    private var titleLabel: UILabel!
    private var micButton: UIButton!
    private var statusLabel: UILabel!
    
    private var speechRecognizer: SFSpeechRecognizer?
    private var recognitionRequest: SFSpeechAudioBufferRecognitionRequest?
    private var recognitionTask: SFSpeechRecognitionTask?
    private var audioEngine: AVAudioEngine?
    
    private var isRecording = false
    private var hasCompletedSetup = false
    
    // App Groups
    private let sharedDefaults = UserDefaults(suiteName: "group.com.caroloom.aivo")
    
    // Backend URL (for text processing/tracking)
    private let backendURL = "https://aivo-server-production.up.railway.app" // TODO: Update with actual production URL
    
    // MARK: - Lifecycle
    override func viewDidLoad() {
        super.viewDidLoad()
        
        print("🎹 Aivo Keyboard loaded!")
        
        view.backgroundColor = UIColor(red: 1.0, green: 0.95, blue: 0.92, alpha: 1.0)
        
        setupUI()
        checkSetupStatus()
    }
    
    // MARK: - Setup
    private func checkSetupStatus() {
        hasCompletedSetup = sharedDefaults?.bool(forKey: "setupCompleted") ?? false
        
        if !hasCompletedSetup {
            // First time - open app for setup
            statusLabel.text = "Opening Aivo for setup..."
            openAppForSetup()
        } else {
            // Already set up - initialize speech recognition
            setupSpeechRecognition()
        }
    }
    
    private func openAppForSetup() {
        print("🚀 Opening app for first-time setup...")
        
        if let url = URL(string: "aivo://setup") {
            extensionContext?.open(url, completionHandler: { [weak self] success in
                if success {
                    print("✅ Opened app for setup")
                    // App will set setupCompleted flag and return
                } else {
                    print("❌ Failed to open app")
                    self?.statusLabel.text = "⚠️ Please open Aivo app manually"
                }
            })
        }
    }
    
    private func setupSpeechRecognition() {
        // Initialize speech recognizer (auto-detects language)
        speechRecognizer = SFSpeechRecognizer()
        
        // Request authorization
        SFSpeechRecognizer.requestAuthorization { [weak self] authStatus in
            DispatchQueue.main.async {
                switch authStatus {
                case .authorized:
                    print("✅ Speech recognition authorized")
                    self?.statusLabel.text = "Ready! Press and hold to speak"
                    self?.micButton.isEnabled = true
                    
                case .denied, .restricted, .notDetermined:
                    print("❌ Speech recognition not authorized: \(authStatus)")
                    self?.statusLabel.text = "⚠️ Speech recognition not available"
                    self?.micButton.isEnabled = false
                    
                @unknown default:
                    break
                }
            }
        }
    }
    
    private func setupUI() {
        // Title
        titleLabel = UILabel()
        titleLabel.text = "Aivo Voice Keyboard"
        titleLabel.font = UIFont.systemFont(ofSize: 20, weight: .bold)
        titleLabel.textColor = .black
        titleLabel.textAlignment = .center
        titleLabel.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(titleLabel)
        
        // Status label
        statusLabel = UILabel()
        statusLabel.text = "Initializing..."
        statusLabel.font = UIFont.systemFont(ofSize: 14, weight: .regular)
        statusLabel.textColor = .darkGray
        statusLabel.textAlignment = .center
        statusLabel.numberOfLines = 2
        statusLabel.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(statusLabel)
        
        // Microphone button
        micButton = UIButton(type: .system)
        micButton.setTitle("🎤", for: .normal)
        micButton.titleLabel?.font = UIFont.systemFont(ofSize: 60)
        micButton.backgroundColor = UIColor(red: 0.6, green: 0.4, blue: 1.0, alpha: 1.0)
        micButton.layer.cornerRadius = 50
        micButton.translatesAutoresizingMaskIntoConstraints = false
        micButton.isEnabled = false
        
        // Press and hold
        micButton.addTarget(self, action: #selector(micButtonPressed), for: .touchDown)
        micButton.addTarget(self, action: #selector(micButtonReleased), for: .touchUpInside)
        micButton.addTarget(self, action: #selector(micButtonReleased), for: .touchUpOutside)
        
        view.addSubview(micButton)
        
        // Layout
        NSLayoutConstraint.activate([
            titleLabel.topAnchor.constraint(equalTo: view.topAnchor, constant: 20),
            titleLabel.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 20),
            titleLabel.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -20),
            
            micButton.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            micButton.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            micButton.widthAnchor.constraint(equalToConstant: 100),
            micButton.heightAnchor.constraint(equalToConstant: 100),
            
            statusLabel.topAnchor.constraint(equalTo: micButton.bottomAnchor, constant: 20),
            statusLabel.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 20),
            statusLabel.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -20),
        ])
    }
    
    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        
        // Check if setup was completed while we were away
        if !hasCompletedSetup {
            let completed = sharedDefaults?.bool(forKey: "setupCompleted") ?? false
            if completed {
                hasCompletedSetup = true
                setupSpeechRecognition()
            }
        }
    }
    
    // MARK: - Recording
    @objc private func micButtonPressed() {
        startRecording()
    }
    
    @objc private func micButtonReleased() {
        stopRecording()
    }
    
    private func startRecording() {
        guard !isRecording else { return }
        
        print("🎤 Starting speech recognition...")
        
        isRecording = true
        statusLabel.text = "🔴 Listening... Keep holding!"
        micButton.backgroundColor = UIColor(red: 1.0, green: 0.2, blue: 0.2, alpha: 1.0)
        
        // Cancel any existing task
        recognitionTask?.cancel()
        recognitionTask = nil
        
        // Create audio engine
        audioEngine = AVAudioEngine()
        let inputNode = audioEngine!.inputNode
        
        // Create recognition request
        recognitionRequest = SFSpeechAudioBufferRecognitionRequest()
        guard let recognitionRequest = recognitionRequest else {
            showError("Unable to create request")
            return
        }
        
        recognitionRequest.shouldReportPartialResults = true
        
        // Start recognition task
        recognitionTask = speechRecognizer?.recognitionTask(with: recognitionRequest) { [weak self] result, error in
            if let result = result {
                let transcription = result.bestTranscription.formattedString
                print("📝 Partial: \(transcription)")
                
                // Update status with partial result
                DispatchQueue.main.async {
                    self?.statusLabel.text = "🔴 \(transcription)"
                }
            }
            
            if error != nil || result?.isFinal == true {
                self?.audioEngine?.stop()
                inputNode.removeTap(onBus: 0)
                self?.recognitionRequest = nil
                self?.recognitionTask = nil
            }
        }
        
        // Configure audio format
        let recordingFormat = inputNode.outputFormat(forBus: 0)
        inputNode.installTap(onBus: 0, bufferSize: 1024, format: recordingFormat) { buffer, _ in
            recognitionRequest.append(buffer)
        }
        
        // Start audio engine
        audioEngine?.prepare()
        do {
            try audioEngine?.start()
            print("✅ Speech recognition started")
        } catch {
            print("❌ Audio engine failed: \(error)")
            showError("Failed to start: \(error.localizedDescription)")
        }
    }
    
    private func stopRecording() {
        guard isRecording else { return }
        
        print("⏹️ Stopping speech recognition...")
        
        isRecording = false
        audioEngine?.stop()
        recognitionRequest?.endAudio()
        
        statusLabel.text = "⏳ Processing..."
        micButton.backgroundColor = UIColor(red: 1.0, green: 0.9, blue: 0.5, alpha: 1.0)
        
        // Wait a moment for final result
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { [weak self] in
            // The recognition task completion handler will have the final text
            // For now, we'll just reset the UI
            self?.statusLabel.text = "Ready! Press and hold to speak"
            self?.micButton.backgroundColor = UIColor(red: 0.6, green: 0.4, blue: 1.0, alpha: 1.0)
        }
    }
    
    private func insertText(_ text: String) {
        print("✅ Inserting: \(text)")
        
        textDocumentProxy.insertText(text + " ")
        
        statusLabel.text = "✅ Done!"
        micButton.backgroundColor = UIColor(red: 0.4, green: 0.8, blue: 0.4, alpha: 1.0)
        
        // Send to backend for tracking (optional)
        trackUsage(text: text)
        
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) {
            self.statusLabel.text = "Ready! Press and hold to speak"
            self.micButton.backgroundColor = UIColor(red: 0.6, green: 0.4, blue: 1.0, alpha: 1.0)
        }
        
        let generator = UINotificationFeedbackGenerator()
        generator.notificationOccurred(.success)
    }
    
    private func trackUsage(text: String) {
        // Optional: Send transcribed text to backend for usage tracking
        let wordCount = text.split(separator: " ").count
        print("📊 Tracked \(wordCount) words")
        
        // TODO: Send to backend API for tracking
    }
    
    private func showError(_ message: String) {
        print("❌ \(message)")
        statusLabel.text = "❌ \(message)"
        micButton.backgroundColor = UIColor(red: 0.6, green: 0.4, blue: 1.0, alpha: 1.0)
        isRecording = false
        
        DispatchQueue.main.asyncAfter(deadline: .now() + 2.0) {
            self.statusLabel.text = "Ready! Press and hold to speak"
        }
    }
}
