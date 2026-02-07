//
//  KeyboardViewController.swift
//  AivoKeyboard - WisprFlow Style Voice Keyboard
//
//  Dark theme with Start Flow button and bounce-to-app recording
//

import UIKit
import AudioToolbox

class KeyboardViewController: UIInputViewController, UIScrollViewDelegate {

    // MARK: - Properties

    // Main Views
    private var mainView: UIView!
    private var recordingView: UIView!

    // Main View Components
    private var topBar: UIView!
    private var settingsButton: UIButton!
    private var statusDot: UIView!
    private var startFlowButton: UIButton!
    private var micButton: UIButton!
    private var undoButton: UIButton!

    // Keyboard Components
    private var keyboardContainer: UIView!
    private var letterKeyboardView: UIView!
    private var numberKeyboardView: UIView!
    private var letterKeyboardRows: [UIStackView] = []
    private var numberKeyboardRows: [UIStackView] = []
    private var keyboardRows: [UIStackView] = []  // kept for compat
    private var shiftButton: UIButton!
    private var letterDeleteButton: UIButton!
    private var numberDeleteButton: UIButton!
    private var deleteButton: UIButton!
    private var abcButton: UIButton!
    private var flowButton: UIButton!
    private var returnButton: UIButton!
    private var symbolButton: UIButton!
    private var globeButton: UIButton!

    // Recording View Components
    private var cancelButton: UIButton!
    private var confirmButton: UIButton!
    private var waveformContainer: UIView!
    private var waveformBars: [UIView] = []
    private var listeningLabel: UILabel!
    private var micSourceLabel: UILabel!
    private var recordingGlobeButton: UIButton!

    // Stats Overlay Components
    private var statsOverlay: UIView!
    private var statsScrollView: UIScrollView!
    private var statsPageControl: UIPageControl!
    private var statsCloseButton: UIButton!
    private var statsTurnOffButton: UIButton!
    private var statsSettingsButton: UIButton!
    private var statsGiftButton: UIButton!
    private var statsGlobeButton: UIButton!

    // State
    private var isRecording = false
    private var isProcessing = false
    private var isNumberMode = false  // Start in letter mode like real iPhone
    private var isShiftMode = true   // Start with shift on (first letter capitalized)
    private var isSymbolMode = false
    private var currentTranscription = ""
    private var waveformTimer: Timer?
    private var checkTimer: Timer?
    private var spinnerView: UIActivityIndicatorView?

    // Correction tracking - to learn from user edits
    private var lastInsertedText: String?
    private var lastInsertedLength: Int = 0

    // App Groups
    private let sharedDefaults = UserDefaults(suiteName: "group.com.caroloom.aivo")

    // MARK: - App Return URL Schemes
    // Maps host app bundle IDs to URL schemes for auto-return after mic activation
    private static let appReturnSchemes: [String: String] = [
        // Messaging
        "com.apple.MobileSMS": "sms://",
        "com.apple.mobilemail": "mailto://",
        "net.whatsapp.WhatsApp": "whatsapp://",
        "ph.telegra.Telegraph": "tg://",
        "com.facebook.Messenger": "fb-messenger://",
        "com.skype.skype": "skype://",
        "com.viber": "viber://",
        "jp.naver.line": "line://",
        "com.kakao.KakaoTalk": "kakaotalk://",
        "org.whispersystems.signal": "sgnl://",
        "com.discord.Discord": "discord://",
        "com.slack.Slack": "slack://",
        "com.microsoft.teams": "msteams://",
        "com.google.hangouts": "com.google.hangouts://",
        "com.wechat.xin": "weixin://",

        // Social Media
        "com.burbn.instagram": "instagram://",
        "com.facebook.Facebook": "fb://",
        "com.atebits.Tweetie2": "twitter://",
        "com.zhiliaoapp.musically": "snssdk1128://",
        "com.linkedin.LinkedIn": "linkedin://",
        "com.snapchat.Snapchat": "snapchat://",
        "com.reddit.Reddit": "reddit://",
        "com.pinterest": "pinterest://",
        "com.tumblr.Tumblr": "tumblr://",
        "tv.twitch": "twitch://",
        "com.google.ios.youtube": "youtube://",
        "com.threads.threads": "barcelona://",
        "com.bluesky.Bluesky": "bluesky://",

        // Productivity
        "com.apple.mobilenotes": "mobilenotes://",
        "com.apple.reminders": "x-apple-reminderkit://",
        "com.microsoft.Office.Word": "ms-word://",
        "com.microsoft.Office.Excel": "ms-excel://",
        "com.microsoft.Office.Powerpoint": "ms-powerpoint://",
        "com.microsoft.Office.Outlook": "ms-outlook://",
        "com.microsoft.onenote": "onenote://",
        "com.google.Gmail": "googlegmail://",
        "com.google.Docs": "googledocs://",
        "com.google.Sheets": "googlesheets://",
        "com.google.Drive": "googledrive://",
        "com.google.Maps": "comgooglemaps://",
        "com.todoist.ios": "todoist://",
        "com.culturedcode.ThingsiPhone": "things://",
        "com.notion.id": "notion://",
        "is.workflow.my.app": "shortcuts://",
        "com.flexibits.fantastical2.iphone": "fantastical2://",
        "com.readdle.Spark": "readdle-spark://",
        "com.agiletortoise.Drafts-OSS": "drafts://",
        "md.obsidian": "obsidian://",
        "com.bear-writer.bear": "bear://",
        "com.evernote.iPhone.Evernote": "evernote://",

        // Browsers
        "com.apple.mobilesafari": "x-web-search://",
        "com.google.chrome.ios": "googlechrome://",
        "org.mozilla.ios.Firefox": "firefox://",
        "com.brave.ios.browser": "brave://",
        "com.opera.OperaTouch": "touch-http://",
        "com.duckduckgo.mobile.ios": "ddgQuickLink://",
        "com.microsoft.msedge": "microsoft-edge://",

        // Entertainment
        "com.spotify.client": "spotify://",
        "com.netflix.Netflix": "nflx://",
        "com.disney.disneyplus": "disneyplus://",

        // Finance & Shopping
        "com.paypal.PPClient": "paypal://",
        "com.venmo.Venmo": "venmo://",
        "com.amazon.Amazon": "com.amazon.mobile.shopping://",
        "com.ebay.iphone": "ebay://",
        "de.klarna.app": "klarna://",

        // Nordic-specific
        "no.dnb.mobilbank": "dnb://",
        "com.vipps.Vipps": "vipps://",
        "se.swish.Swish": "swish://",
        "dk.mobilepay.MobilePay": "mobilepay://",
        "fi.nordea.MobileBank": "nordea://",
    ]

    // Colors
    private let darkBackground = UIColor(red: 0.11, green: 0.11, blue: 0.12, alpha: 1.0)
    private let keyBackground = UIColor(red: 0.22, green: 0.22, blue: 0.23, alpha: 1.0)
    private let specialKeyBackground = UIColor(red: 0.28, green: 0.28, blue: 0.29, alpha: 1.0)
    private let keyTextColor = UIColor.white
    private let primaryPurple = UIColor(red: 0.6, green: 0.4, blue: 1.0, alpha: 1.0)

    // Keyboard Layouts
    private let numberRow1 = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"]
    private let numberRow2 = ["-", "/", ":", ";", "(", ")", "$", "&", "@", "\""]
    private let numberRow3 = [".", ",", "?", "!", "'"]

    private let letterRow1 = ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"]
    private let letterRow2 = ["A", "S", "D", "F", "G", "H", "J", "K", "L"]
    private let letterRow3 = ["Z", "X", "C", "V", "B", "N", "M"]

    // MARK: - Lifecycle

    override func viewDidLoad() {
        super.viewDidLoad()

        print("🎹 ============================")
        print("🎹 Aivo Keyboard loaded!")
        print("🎹 Has Full Access: \(hasFullAccess)")
        print("🎹 sharedDefaults available: \(sharedDefaults != nil)")
        print("🎹 ============================")

        // Clear any stale transcription from previous sessions
        sharedDefaults?.removeObject(forKey: "aivoTranscription")
        sharedDefaults?.synchronize()
        print("🎹 Cleared stale transcription")

        // App tracking happens in startFlowTapped() where we have scheme info.
        // One-time migration: clear stale tracking from broken _hostBundleID detection.
        if sharedDefaults?.bool(forKey: "aivoTrackingV2Migrated") != true {
            sharedDefaults?.removeObject(forKey: "aivoTrackedApps")
            sharedDefaults?.removeObject(forKey: "aivoPidToApp")
            sharedDefaults?.set(true, forKey: "aivoTrackingV2Migrated")
            sharedDefaults?.synchronize()
            print("🎹 Migrated to PID-based app tracking (cleared stale data)")
        }
        // Clear stale PID map daily (PIDs are reused after reboot).
        let lastPidClear = sharedDefaults?.double(forKey: "aivoPidMapClearTime") ?? 0
        if Date().timeIntervalSince1970 - lastPidClear > 86400 {
            sharedDefaults?.removeObject(forKey: "aivoPidToApp")
            sharedDefaults?.set(Date().timeIntervalSince1970, forKey: "aivoPidMapClearTime")
            sharedDefaults?.synchronize()
        }

        view.backgroundColor = darkBackground

        setupMainView()
        setupRecordingView()
        setupStatsOverlay()

        // Start listening for results from main app (Darwin notifications)
        ActionQueue.shared.startListening()

        // Start in main view
        showMainView()
    }

    /// Track which app the keyboard is being used in.
    /// Since _hostBundleID is null on iOS 18+, we use the parent process ID
    /// to distinguish different host apps. Each app has a unique PID, so
    /// different apps will produce different identifiers within a session.
    /// We map PIDs to stable incrementing app numbers so the count persists.
    private func trackHostApp(bundleID: String?, scheme: String?) {
        // Best case: we have a bundle ID
        if let bundleID = bundleID, !bundleID.isEmpty {
            addTrackedApp(bundleID)
            return
        }

        // Second best: we have a URL scheme from the curated list
        if let scheme = scheme, !scheme.isEmpty {
            addTrackedApp("scheme:\(scheme)")
            return
        }

        // Fallback: use parent process ID to distinguish apps.
        // Keyboard extensions run as a child process of the host app,
        // so getppid() returns the host's PID. Different apps = different PIDs.
        let hostPID = getppid()

        // Map this PID to a stable app number.
        // pidToApp stores [PID: appLabel] for the current device session.
        // When we see a new PID, it means a new (or different) app.
        var pidMap = sharedDefaults?.dictionary(forKey: "aivoPidToApp") as? [String: String] ?? [:]
        let pidKey = String(hostPID)

        if let existingLabel = pidMap[pidKey] {
            // Already mapped this PID — track its label
            addTrackedApp(existingLabel)
        } else {
            // New PID — assign next app number
            let appNumber = pidMap.count + 1
            let label = "app_\(appNumber)"
            pidMap[pidKey] = label
            sharedDefaults?.set(pidMap, forKey: "aivoPidToApp")
            sharedDefaults?.synchronize()
            addTrackedApp(label)
        }
    }

    private func addTrackedApp(_ identifier: String) {
        var trackedApps = sharedDefaults?.array(forKey: "aivoTrackedApps") as? [String] ?? []
        if !trackedApps.contains(identifier) {
            trackedApps.append(identifier)
            sharedDefaults?.set(trackedApps, forKey: "aivoTrackedApps")
            sharedDefaults?.synchronize()
            print("🎹 Added new app to tracking: \(identifier) (total: \(trackedApps.count))")
        }
    }

    override func viewWillAppear(_ animated: Bool) {
        super.viewWillAppear(animated)

        print("🎹 viewWillAppear - checking app state...")

        // Check for user corrections to previous transcription
        checkForCorrections()

        // Check if app is currently recording
        sharedDefaults?.synchronize()
        var sessionActive = sharedDefaults?.bool(forKey: "aivoSessionActive") ?? false
        var isAppRecording = sharedDefaults?.bool(forKey: "aivoIsRecording") ?? false
        let hasTranscribed = sharedDefaults?.bool(forKey: "aivoHasTranscribed") ?? false

        print("🎹 sessionActive: \(sessionActive), isAppRecording: \(isAppRecording), hasTranscribed: \(hasTranscribed)")

        // Heartbeat check: App.tsx writes aivoHeartbeat every ~5000ms in background (CPU optimized)
        // We use heartbeat for TWO purposes:
        // 1. If heartbeat is FRESH but flags are false → session IS active (sync delay between app/extension)
        // 2. If heartbeat is STALE and flags are true → session has died, clear flags
        let heartbeat = sharedDefaults?.double(forKey: "aivoHeartbeat") ?? 0
        let nowMs = Date().timeIntervalSince1970 * 1000
        let ageMs = heartbeat > 0 ? nowMs - heartbeat : Double.greatestFiniteMagnitude
        print("🎹 Heartbeat age: \(ageMs)ms")

        // 10-second staleness window to accommodate 5-second background polling
        // This gives us 2 heartbeat updates per window - safe margin
        if ageMs < 10000 {
            // Heartbeat is FRESH - session is definitely active
            // This handles the case where flags haven't synced yet when switching apps
            if !sessionActive && !isAppRecording {
                print("🎹 ✅ Heartbeat fresh but flags false — session IS active (sync delay)")
                sessionActive = true
                isAppRecording = true
            }
        } else if sessionActive || isAppRecording {
            // Heartbeat is STALE but flags say active — session has died
            print("🎹 ⚠️ Heartbeat stale (\(ageMs)ms > 10000ms) — clearing dead session flags")
            sessionActive = false
            isAppRecording = false
            sharedDefaults?.set(false, forKey: "aivoSessionActive")
            sharedDefaults?.set(false, forKey: "aivoIsRecording")
            sharedDefaults?.set(false, forKey: "aivoMicEnabled")
            sharedDefaults?.set(false, forKey: "aivoHasTranscribed")
            sharedDefaults?.removeObject(forKey: "aivoHeartbeat")
            sharedDefaults?.synchronize()
        }

        // If recording session is active (orange dot is on):
        if sessionActive || isAppRecording {
            isRecording = true

            // Check if user has done their first transcription yet
            if !hasTranscribed {
                // First time back after Start Flow - show waveform view immediately
                // User needs to speak and submit their first transcription
                print("🎹 First time after Start Flow - showing waveform view")
                showRecordingView()
            } else {
                // User has already transcribed - show keyboard with mic + undo
                // They can tap mic to start a new segment
                print("🎹 Has transcribed before - showing keyboard with mic + undo")
                startFlowButton.isHidden = true
                micButton.isHidden = false
                undoButton.isHidden = false
                showMainView()
            }
        } else {
            // No active session - show Start Flow, hide mic + undo
            print("🎹 No recording session - showing Start Flow, hiding mic + undo")
            startFlowButton.isHidden = false
            micButton.isHidden = true
            undoButton.isHidden = true
            isRecording = false
            showMainView()
        }

        checkForPendingTranscription()
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        // Start polling for transcription if recording
        if isRecording {
            startCheckingForTranscription()
        }
    }

    override func viewDidDisappear(_ animated: Bool) {
        super.viewDidDisappear(animated)
        stopWaveformAnimation()
        checkTimer?.invalidate()
        ActionQueue.shared.stopListening()
    }

    // MARK: - Main View Setup

    private func setupMainView() {
        mainView = UIView()
        mainView.backgroundColor = darkBackground
        mainView.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(mainView)

        NSLayoutConstraint.activate([
            mainView.topAnchor.constraint(equalTo: view.topAnchor),
            mainView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            mainView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            mainView.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        ])

        setupTopBar()
        setupKeyboard()
        setupBottomRow()
    }

    private func setupTopBar() {
        topBar = UIView()
        topBar.translatesAutoresizingMaskIntoConstraints = false
        mainView.addSubview(topBar)

        // Settings button with icon
        settingsButton = UIButton(type: .system)
        let config = UIImage.SymbolConfiguration(pointSize: 20, weight: .medium)
        let settingsImage = UIImage(systemName: "slider.horizontal.3", withConfiguration: config)
        settingsButton.setImage(settingsImage, for: .normal)
        settingsButton.tintColor = .white
        settingsButton.translatesAutoresizingMaskIntoConstraints = false

        // Tap to show stats overlay
        settingsButton.addTarget(self, action: #selector(settingsButtonTapped), for: .touchUpInside)

        // DEBUG: Long press on settings to manually show recording view
        let longPress = UILongPressGestureRecognizer(target: self, action: #selector(debugShowRecordingView(_:)))
        longPress.minimumPressDuration = 1.0
        settingsButton.addGestureRecognizer(longPress)

        topBar.addSubview(settingsButton)

        // Purple status dot
        statusDot = UIView()
        statusDot.backgroundColor = primaryPurple
        statusDot.layer.cornerRadius = 5
        statusDot.translatesAutoresizingMaskIntoConstraints = false
        topBar.addSubview(statusDot)

        // Activate Aivo button — full-width, centered above keyboard
        startFlowButton = UIButton(type: .system)
        startFlowButton.translatesAutoresizingMaskIntoConstraints = false
        startFlowButton.backgroundColor = .clear
        startFlowButton.layer.cornerRadius = 22
        startFlowButton.layer.borderWidth = 1.5
        startFlowButton.layer.borderColor = UIColor(white: 0.35, alpha: 1.0).cgColor
        startFlowButton.addTarget(self, action: #selector(startFlowTapped), for: .touchUpInside)

        // Waveform icon + "Activate Aivo" label
        let activateStack = UIStackView()
        activateStack.axis = .horizontal
        activateStack.spacing = 8
        activateStack.alignment = .center
        activateStack.isUserInteractionEnabled = false
        activateStack.translatesAutoresizingMaskIntoConstraints = false

        let waveIconConfig = UIImage.SymbolConfiguration(pointSize: 18, weight: .medium)
        let waveIcon = UIImageView(image: UIImage(systemName: "waveform", withConfiguration: waveIconConfig))
        waveIcon.tintColor = .white
        waveIcon.translatesAutoresizingMaskIntoConstraints = false
        activateStack.addArrangedSubview(waveIcon)

        let activateLabel = UILabel()
        activateLabel.text = "Activate Aivo"
        activateLabel.font = UIFont.systemFont(ofSize: 16, weight: .semibold)
        activateLabel.textColor = .white
        activateStack.addArrangedSubview(activateLabel)

        startFlowButton.addSubview(activateStack)
        NSLayoutConstraint.activate([
            activateStack.centerXAnchor.constraint(equalTo: startFlowButton.centerXAnchor),
            activateStack.centerYAnchor.constraint(equalTo: startFlowButton.centerYAnchor),
        ])

        topBar.addSubview(startFlowButton)

        // Mic button for quick re-recording (hidden until first transcription)
        // White background with black mic icon
        micButton = UIButton(type: .system)
        let micConfig = UIImage.SymbolConfiguration(pointSize: 20, weight: .medium)
        let micImage = UIImage(systemName: "mic.fill", withConfiguration: micConfig)
        micButton.setImage(micImage, for: .normal)
        micButton.tintColor = .black
        micButton.backgroundColor = .white
        micButton.layer.cornerRadius = 18
        micButton.translatesAutoresizingMaskIntoConstraints = false
        micButton.addTarget(self, action: #selector(micButtonTapped), for: .touchUpInside)
        micButton.isHidden = true  // Hidden until first transcription
        topBar.addSubview(micButton)

        // Undo button (gray background with arrow icon) - to the left of mic
        undoButton = UIButton(type: .system)
        let undoConfig = UIImage.SymbolConfiguration(pointSize: 18, weight: .medium)
        let undoImage = UIImage(systemName: "arrow.uturn.backward", withConfiguration: undoConfig)
        undoButton.setImage(undoImage, for: .normal)
        undoButton.tintColor = .white
        undoButton.backgroundColor = UIColor(red: 0.35, green: 0.35, blue: 0.36, alpha: 1.0)
        undoButton.layer.cornerRadius = 18
        undoButton.translatesAutoresizingMaskIntoConstraints = false
        undoButton.addTarget(self, action: #selector(undoTapped), for: .touchUpInside)
        undoButton.isHidden = true  // Hidden until first transcription (same as mic)
        topBar.addSubview(undoButton)

        NSLayoutConstraint.activate([
            topBar.topAnchor.constraint(equalTo: mainView.topAnchor, constant: 8),
            topBar.leadingAnchor.constraint(equalTo: mainView.leadingAnchor, constant: 12),
            topBar.trailingAnchor.constraint(equalTo: mainView.trailingAnchor, constant: -12),
            topBar.heightAnchor.constraint(equalToConstant: 44),

            settingsButton.leadingAnchor.constraint(equalTo: topBar.leadingAnchor),
            settingsButton.centerYAnchor.constraint(equalTo: topBar.centerYAnchor),
            settingsButton.widthAnchor.constraint(equalToConstant: 36),
            settingsButton.heightAnchor.constraint(equalToConstant: 36),

            statusDot.leadingAnchor.constraint(equalTo: settingsButton.trailingAnchor, constant: -8),
            statusDot.topAnchor.constraint(equalTo: settingsButton.topAnchor, constant: 2),
            statusDot.widthAnchor.constraint(equalToConstant: 10),
            statusDot.heightAnchor.constraint(equalToConstant: 10),

            // Activate Aivo button — centered, full width
            startFlowButton.centerXAnchor.constraint(equalTo: topBar.centerXAnchor),
            startFlowButton.centerYAnchor.constraint(equalTo: topBar.centerYAnchor),
            startFlowButton.leadingAnchor.constraint(equalTo: topBar.leadingAnchor, constant: 40),
            startFlowButton.trailingAnchor.constraint(equalTo: topBar.trailingAnchor, constant: -40),
            startFlowButton.heightAnchor.constraint(equalToConstant: 44),

            // Mic button on far right (visible during active session)
            micButton.trailingAnchor.constraint(equalTo: topBar.trailingAnchor),
            micButton.centerYAnchor.constraint(equalTo: topBar.centerYAnchor),
            micButton.widthAnchor.constraint(equalToConstant: 36),
            micButton.heightAnchor.constraint(equalToConstant: 36),

            // Undo button to the left of mic button
            undoButton.trailingAnchor.constraint(equalTo: micButton.leadingAnchor, constant: -8),
            undoButton.centerYAnchor.constraint(equalTo: topBar.centerYAnchor),
            undoButton.widthAnchor.constraint(equalToConstant: 36),
            undoButton.heightAnchor.constraint(equalToConstant: 36)
        ])
    }

    private func setupKeyboard() {
        keyboardContainer = UIView()
        keyboardContainer.translatesAutoresizingMaskIntoConstraints = false
        mainView.addSubview(keyboardContainer)

        NSLayoutConstraint.activate([
            keyboardContainer.topAnchor.constraint(equalTo: topBar.bottomAnchor, constant: 8),
            keyboardContainer.leadingAnchor.constraint(equalTo: mainView.leadingAnchor, constant: 4),
            keyboardContainer.trailingAnchor.constraint(equalTo: mainView.trailingAnchor, constant: -4)
        ])

        // --- Letter keyboard ---
        letterKeyboardView = UIView()
        letterKeyboardView.translatesAutoresizingMaskIntoConstraints = false
        letterKeyboardView.isHidden = isNumberMode
        keyboardContainer.addSubview(letterKeyboardView)

        NSLayoutConstraint.activate([
            letterKeyboardView.topAnchor.constraint(equalTo: keyboardContainer.topAnchor),
            letterKeyboardView.leadingAnchor.constraint(equalTo: keyboardContainer.leadingAnchor),
            letterKeyboardView.trailingAnchor.constraint(equalTo: keyboardContainer.trailingAnchor),
            letterKeyboardView.bottomAnchor.constraint(equalTo: keyboardContainer.bottomAnchor)
        ])

        let letterStack = UIStackView()
        letterStack.axis = .vertical
        letterStack.spacing = 8
        letterStack.distribution = .fillEqually
        letterStack.translatesAutoresizingMaskIntoConstraints = false
        letterKeyboardView.addSubview(letterStack)

        NSLayoutConstraint.activate([
            letterStack.topAnchor.constraint(equalTo: letterKeyboardView.topAnchor),
            letterStack.leadingAnchor.constraint(equalTo: letterKeyboardView.leadingAnchor),
            letterStack.trailingAnchor.constraint(equalTo: letterKeyboardView.trailingAnchor),
            letterStack.bottomAnchor.constraint(equalTo: letterKeyboardView.bottomAnchor)
        ])

        // Letter Row 1: Q W E R T Y U I O P (10 keys, equal width)
        let lRow1 = createKeyRow(keys: letterRow1)
        letterKeyboardRows.append(lRow1)
        letterStack.addArrangedSubview(lRow1)

        // Letter Row 2: A S D F G H J K L (9 keys, with side padding for indent)
        let lRow2 = createLetterRow2()
        letterKeyboardRows.append(lRow2)
        letterStack.addArrangedSubview(lRow2)

        // Letter Row 3: Shift + Z X C V B N M + Delete
        let lRow3 = createLetterRow3()
        letterKeyboardRows.append(lRow3)
        letterStack.addArrangedSubview(lRow3)

        // --- Number keyboard ---
        numberKeyboardView = UIView()
        numberKeyboardView.translatesAutoresizingMaskIntoConstraints = false
        numberKeyboardView.isHidden = !isNumberMode
        keyboardContainer.addSubview(numberKeyboardView)

        NSLayoutConstraint.activate([
            numberKeyboardView.topAnchor.constraint(equalTo: keyboardContainer.topAnchor),
            numberKeyboardView.leadingAnchor.constraint(equalTo: keyboardContainer.leadingAnchor),
            numberKeyboardView.trailingAnchor.constraint(equalTo: keyboardContainer.trailingAnchor),
            numberKeyboardView.bottomAnchor.constraint(equalTo: keyboardContainer.bottomAnchor)
        ])

        let numberStack = UIStackView()
        numberStack.axis = .vertical
        numberStack.spacing = 8
        numberStack.distribution = .fillEqually
        numberStack.translatesAutoresizingMaskIntoConstraints = false
        numberKeyboardView.addSubview(numberStack)

        NSLayoutConstraint.activate([
            numberStack.topAnchor.constraint(equalTo: numberKeyboardView.topAnchor),
            numberStack.leadingAnchor.constraint(equalTo: numberKeyboardView.leadingAnchor),
            numberStack.trailingAnchor.constraint(equalTo: numberKeyboardView.trailingAnchor),
            numberStack.bottomAnchor.constraint(equalTo: numberKeyboardView.bottomAnchor)
        ])

        // Number Row 1: 1 2 3 4 5 6 7 8 9 0
        let nRow1 = createKeyRow(keys: numberRow1)
        numberKeyboardRows.append(nRow1)
        numberStack.addArrangedSubview(nRow1)

        // Number Row 2: - / : ; ( ) $ & @ "
        let nRow2 = createKeyRow(keys: numberRow2)
        numberKeyboardRows.append(nRow2)
        numberStack.addArrangedSubview(nRow2)

        // Number Row 3: #+= . , ? ! ' Delete
        let nRow3 = createNumberRow3()
        numberKeyboardRows.append(nRow3)
        numberStack.addArrangedSubview(nRow3)

        // Set keyboardRows to active keyboard for compat
        keyboardRows = isNumberMode ? numberKeyboardRows : letterKeyboardRows
    }

    private func createKeyRow(keys: [String]) -> UIStackView {
        let rowStack = UIStackView()
        rowStack.axis = .horizontal
        rowStack.spacing = 6
        rowStack.distribution = .fillEqually

        for key in keys {
            let button = createKey(title: key)
            button.addTarget(self, action: #selector(keyTapped(_:)), for: .touchUpInside)
            rowStack.addArrangedSubview(button)
        }

        return rowStack
    }

    private func createLetterRow2() -> UIStackView {
        // Row 2 has 9 keys (A-L) indented with spacers on each side
        let rowStack = UIStackView()
        rowStack.axis = .horizontal
        rowStack.spacing = 6
        rowStack.distribution = .fill

        // Left spacer for indent
        let leftSpacer = UIView()
        leftSpacer.translatesAutoresizingMaskIntoConstraints = false
        leftSpacer.widthAnchor.constraint(equalToConstant: 14).isActive = true
        rowStack.addArrangedSubview(leftSpacer)

        // Create inner stack for the 9 keys with equal distribution
        let keysStack = UIStackView()
        keysStack.axis = .horizontal
        keysStack.spacing = 6
        keysStack.distribution = .fillEqually

        for key in letterRow2 {
            let button = createKey(title: isShiftMode ? key : key.lowercased())
            button.addTarget(self, action: #selector(keyTapped(_:)), for: .touchUpInside)
            keysStack.addArrangedSubview(button)
        }
        rowStack.addArrangedSubview(keysStack)

        // Right spacer for indent
        let rightSpacer = UIView()
        rightSpacer.translatesAutoresizingMaskIntoConstraints = false
        rightSpacer.widthAnchor.constraint(equalToConstant: 14).isActive = true
        rowStack.addArrangedSubview(rightSpacer)

        return rowStack
    }

    private func createLetterRow3() -> UIStackView {
        // Row 3: Shift + Z X C V B N M + Delete
        let rowStack = UIStackView()
        rowStack.axis = .horizontal
        rowStack.spacing = 6
        rowStack.distribution = .fill

        // Shift button
        shiftButton = createSpecialKey(title: "")
        let shiftConfig = UIImage.SymbolConfiguration(pointSize: 18, weight: .medium)
        let shiftImage = UIImage(systemName: isShiftMode ? "shift.fill" : "shift", withConfiguration: shiftConfig)
        shiftButton.setImage(shiftImage, for: .normal)
        shiftButton.tintColor = .white
        shiftButton.widthAnchor.constraint(equalToConstant: 44).isActive = true
        shiftButton.addTarget(self, action: #selector(shiftTapped), for: .touchUpInside)
        rowStack.addArrangedSubview(shiftButton)

        // Letter keys Z-M in an equally distributed inner stack
        let keysStack = UIStackView()
        keysStack.axis = .horizontal
        keysStack.spacing = 6
        keysStack.distribution = .fillEqually

        for key in letterRow3 {
            let button = createKey(title: isShiftMode ? key : key.lowercased())
            button.addTarget(self, action: #selector(keyTapped(_:)), for: .touchUpInside)
            keysStack.addArrangedSubview(button)
        }
        rowStack.addArrangedSubview(keysStack)

        // Delete button
        letterDeleteButton = createSpecialKey(title: "")
        let deleteConfig = UIImage.SymbolConfiguration(pointSize: 18, weight: .medium)
        let deleteImage = UIImage(systemName: "delete.left", withConfiguration: deleteConfig)
        letterDeleteButton.setImage(deleteImage, for: .normal)
        letterDeleteButton.tintColor = .white
        letterDeleteButton.widthAnchor.constraint(equalToConstant: 44).isActive = true
        letterDeleteButton.addTarget(self, action: #selector(deleteTapped), for: .touchUpInside)

        let longPress = UILongPressGestureRecognizer(target: self, action: #selector(deleteLongPress(_:)))
        longPress.minimumPressDuration = 0.3
        letterDeleteButton.addGestureRecognizer(longPress)

        rowStack.addArrangedSubview(letterDeleteButton)

        return rowStack
    }

    private func createNumberRow3() -> UIStackView {
        let rowStack = UIStackView()
        rowStack.axis = .horizontal
        rowStack.spacing = 6
        rowStack.distribution = .fill

        // #+=  button
        symbolButton = createSpecialKey(title: "#+=")
        symbolButton.widthAnchor.constraint(equalToConstant: 44).isActive = true
        rowStack.addArrangedSubview(symbolButton)

        // Punctuation keys in equally distributed inner stack
        let keysStack = UIStackView()
        keysStack.axis = .horizontal
        keysStack.spacing = 6
        keysStack.distribution = .fillEqually

        for key in numberRow3 {
            let button = createKey(title: key)
            button.addTarget(self, action: #selector(keyTapped(_:)), for: .touchUpInside)
            keysStack.addArrangedSubview(button)
        }
        rowStack.addArrangedSubview(keysStack)

        // Delete button
        numberDeleteButton = createSpecialKey(title: "")
        let deleteConfig = UIImage.SymbolConfiguration(pointSize: 18, weight: .medium)
        let deleteImage = UIImage(systemName: "delete.left", withConfiguration: deleteConfig)
        numberDeleteButton.setImage(deleteImage, for: .normal)
        numberDeleteButton.tintColor = .white
        numberDeleteButton.widthAnchor.constraint(equalToConstant: 44).isActive = true
        numberDeleteButton.addTarget(self, action: #selector(deleteTapped), for: .touchUpInside)

        let longPress = UILongPressGestureRecognizer(target: self, action: #selector(deleteLongPress(_:)))
        longPress.minimumPressDuration = 0.3
        numberDeleteButton.addGestureRecognizer(longPress)

        rowStack.addArrangedSubview(numberDeleteButton)

        return rowStack
    }

    private func setupBottomRow() {
        let bottomRow = UIStackView()
        bottomRow.axis = .horizontal
        bottomRow.spacing = 6
        bottomRow.distribution = .fill
        bottomRow.translatesAutoresizingMaskIntoConstraints = false
        mainView.addSubview(bottomRow)

        // ABC button
        abcButton = createSpecialKey(title: isNumberMode ? "ABC" : "123")
        abcButton.titleLabel?.font = UIFont.systemFont(ofSize: 15, weight: .medium)
        abcButton.widthAnchor.constraint(equalToConstant: 70).isActive = true
        abcButton.addTarget(self, action: #selector(abcTapped), for: .touchUpInside)
        bottomRow.addArrangedSubview(abcButton)

        // Spacebar with AIVO branding
        flowButton = UIButton(type: .system)
        flowButton.backgroundColor = keyBackground
        flowButton.layer.cornerRadius = 5
        flowButton.translatesAutoresizingMaskIntoConstraints = false

        // Create "AIVO" label
        let aivoLabel = UILabel()
        aivoLabel.text = "AIVO"
        aivoLabel.font = UIFont.systemFont(ofSize: 16, weight: .medium)
        aivoLabel.textColor = UIColor.gray
        aivoLabel.isUserInteractionEnabled = false
        aivoLabel.translatesAutoresizingMaskIntoConstraints = false

        flowButton.addSubview(aivoLabel)
        NSLayoutConstraint.activate([
            aivoLabel.centerXAnchor.constraint(equalTo: flowButton.centerXAnchor),
            aivoLabel.centerYAnchor.constraint(equalTo: flowButton.centerYAnchor)
        ])

        flowButton.addTarget(self, action: #selector(flowButtonTapped), for: .touchUpInside)
        let flowLongPress = UILongPressGestureRecognizer(target: self, action: #selector(flowButtonLongPressed(_:)))
        flowLongPress.minimumPressDuration = 0.4
        flowButton.addGestureRecognizer(flowLongPress)
        flowButton.heightAnchor.constraint(equalToConstant: 42).isActive = true
        bottomRow.addArrangedSubview(flowButton)

        // Return button
        returnButton = createSpecialKey(title: "")
        let returnConfig = UIImage.SymbolConfiguration(pointSize: 18, weight: .medium)
        let returnImage = UIImage(systemName: "return", withConfiguration: returnConfig)
        returnButton.setImage(returnImage, for: .normal)
        returnButton.tintColor = .white
        returnButton.widthAnchor.constraint(equalToConstant: 70).isActive = true
        returnButton.addTarget(self, action: #selector(returnTapped), for: .touchUpInside)
        bottomRow.addArrangedSubview(returnButton)

        // Globe button row
        let globeRow = UIView()
        globeRow.translatesAutoresizingMaskIntoConstraints = false
        mainView.addSubview(globeRow)

        globeButton = UIButton(type: .system)
        let globeConfig = UIImage.SymbolConfiguration(pointSize: 22, weight: .regular)
        let globeImage = UIImage(systemName: "globe", withConfiguration: globeConfig)
        globeButton.setImage(globeImage, for: .normal)
        globeButton.tintColor = .white
        globeButton.translatesAutoresizingMaskIntoConstraints = false
        globeButton.addTarget(self, action: #selector(advanceToNextInputMode), for: .touchUpInside)
        globeRow.addSubview(globeButton)

        NSLayoutConstraint.activate([
            bottomRow.topAnchor.constraint(equalTo: keyboardContainer.bottomAnchor, constant: 8),
            bottomRow.leadingAnchor.constraint(equalTo: mainView.leadingAnchor, constant: 4),
            bottomRow.trailingAnchor.constraint(equalTo: mainView.trailingAnchor, constant: -4),
            bottomRow.heightAnchor.constraint(equalToConstant: 42),

            globeRow.topAnchor.constraint(equalTo: bottomRow.bottomAnchor, constant: 8),
            globeRow.leadingAnchor.constraint(equalTo: mainView.leadingAnchor),
            globeRow.trailingAnchor.constraint(equalTo: mainView.trailingAnchor),
            globeRow.bottomAnchor.constraint(equalTo: mainView.bottomAnchor, constant: -8),
            globeRow.heightAnchor.constraint(equalToConstant: 30),

            globeButton.leadingAnchor.constraint(equalTo: globeRow.leadingAnchor, constant: 12),
            globeButton.centerYAnchor.constraint(equalTo: globeRow.centerYAnchor)
        ])
    }

    // MARK: - Recording View Setup

    private func setupRecordingView() {
        recordingView = UIView()
        recordingView.backgroundColor = darkBackground
        recordingView.translatesAutoresizingMaskIntoConstraints = false
        recordingView.isHidden = true
        view.addSubview(recordingView)

        NSLayoutConstraint.activate([
            recordingView.topAnchor.constraint(equalTo: view.topAnchor),
            recordingView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            recordingView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            recordingView.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        ])

        // Cancel button (X)
        cancelButton = UIButton(type: .system)
        cancelButton.backgroundColor = UIColor(red: 0.35, green: 0.35, blue: 0.36, alpha: 1.0)
        cancelButton.layer.cornerRadius = 28
        let xConfig = UIImage.SymbolConfiguration(pointSize: 20, weight: .bold)
        let xImage = UIImage(systemName: "xmark", withConfiguration: xConfig)
        cancelButton.setImage(xImage, for: .normal)
        cancelButton.tintColor = .white
        cancelButton.translatesAutoresizingMaskIntoConstraints = false
        cancelButton.addTarget(self, action: #selector(cancelTapped), for: .touchUpInside)
        recordingView.addSubview(cancelButton)

        // Confirm button (checkmark)
        confirmButton = UIButton(type: .system)
        confirmButton.backgroundColor = .white
        confirmButton.layer.cornerRadius = 28
        let checkConfig = UIImage.SymbolConfiguration(pointSize: 22, weight: .bold)
        let checkImage = UIImage(systemName: "checkmark", withConfiguration: checkConfig)
        confirmButton.setImage(checkImage, for: .normal)
        confirmButton.tintColor = .black
        confirmButton.translatesAutoresizingMaskIntoConstraints = false
        confirmButton.addTarget(self, action: #selector(confirmTapped), for: .touchUpInside)
        recordingView.addSubview(confirmButton)

        // Waveform container
        waveformContainer = UIView()
        waveformContainer.translatesAutoresizingMaskIntoConstraints = false
        recordingView.addSubview(waveformContainer)

        // Create waveform bars (11 bars to match screenshot)
        let barCount = 11
        let barWidth: CGFloat = 4
        let barSpacing: CGFloat = 10

        for i in 0..<barCount {
            let bar = UIView()
            bar.backgroundColor = .white
            bar.layer.cornerRadius = barWidth / 2
            bar.translatesAutoresizingMaskIntoConstraints = false
            waveformContainer.addSubview(bar)
            waveformBars.append(bar)

            let xOffset = CGFloat(i) * (barWidth + barSpacing) - (CGFloat(barCount - 1) * (barWidth + barSpacing) / 2)

            // Center bar starts slightly taller
            let centerIndex = barCount / 2
            let distanceFromCenter = abs(i - centerIndex)
            let initialHeight: CGFloat = distanceFromCenter == 0 ? 12 : 6

            NSLayoutConstraint.activate([
                bar.widthAnchor.constraint(equalToConstant: barWidth),
                bar.centerXAnchor.constraint(equalTo: waveformContainer.centerXAnchor, constant: xOffset),
                bar.centerYAnchor.constraint(equalTo: waveformContainer.centerYAnchor),
                bar.heightAnchor.constraint(equalToConstant: initialHeight)
            ])
        }

        // Listening label
        listeningLabel = UILabel()
        listeningLabel.text = "Listening"
        listeningLabel.font = UIFont.systemFont(ofSize: 20, weight: .semibold)
        listeningLabel.textColor = .white
        listeningLabel.textAlignment = .center
        listeningLabel.translatesAutoresizingMaskIntoConstraints = false
        recordingView.addSubview(listeningLabel)

        // Microphone source label
        micSourceLabel = UILabel()
        micSourceLabel.text = "iPhone Microphone"
        micSourceLabel.font = UIFont.systemFont(ofSize: 14, weight: .regular)
        micSourceLabel.textColor = UIColor.gray
        micSourceLabel.textAlignment = .center
        micSourceLabel.translatesAutoresizingMaskIntoConstraints = false
        recordingView.addSubview(micSourceLabel)

        // Globe button in recording view
        recordingGlobeButton = UIButton(type: .system)
        let rGlobeConfig = UIImage.SymbolConfiguration(pointSize: 22, weight: .regular)
        let rGlobeImage = UIImage(systemName: "globe", withConfiguration: rGlobeConfig)
        recordingGlobeButton.setImage(rGlobeImage, for: .normal)
        recordingGlobeButton.tintColor = .white
        recordingGlobeButton.translatesAutoresizingMaskIntoConstraints = false
        recordingGlobeButton.addTarget(self, action: #selector(advanceToNextInputMode), for: .touchUpInside)
        recordingView.addSubview(recordingGlobeButton)

        NSLayoutConstraint.activate([
            cancelButton.topAnchor.constraint(equalTo: recordingView.topAnchor, constant: 16),
            cancelButton.leadingAnchor.constraint(equalTo: recordingView.leadingAnchor, constant: 16),
            cancelButton.widthAnchor.constraint(equalToConstant: 56),
            cancelButton.heightAnchor.constraint(equalToConstant: 56),

            confirmButton.topAnchor.constraint(equalTo: recordingView.topAnchor, constant: 16),
            confirmButton.trailingAnchor.constraint(equalTo: recordingView.trailingAnchor, constant: -16),
            confirmButton.widthAnchor.constraint(equalToConstant: 56),
            confirmButton.heightAnchor.constraint(equalToConstant: 56),

            waveformContainer.centerXAnchor.constraint(equalTo: recordingView.centerXAnchor),
            waveformContainer.centerYAnchor.constraint(equalTo: recordingView.centerYAnchor, constant: -30),
            waveformContainer.widthAnchor.constraint(equalToConstant: 200),
            waveformContainer.heightAnchor.constraint(equalToConstant: 60),

            listeningLabel.topAnchor.constraint(equalTo: waveformContainer.bottomAnchor, constant: 16),
            listeningLabel.centerXAnchor.constraint(equalTo: recordingView.centerXAnchor),

            micSourceLabel.topAnchor.constraint(equalTo: listeningLabel.bottomAnchor, constant: 4),
            micSourceLabel.centerXAnchor.constraint(equalTo: recordingView.centerXAnchor),

            recordingGlobeButton.leadingAnchor.constraint(equalTo: recordingView.leadingAnchor, constant: 16),
            recordingGlobeButton.bottomAnchor.constraint(equalTo: recordingView.bottomAnchor, constant: -50)
        ])
    }

    // MARK: - Stats Overlay Setup

    private func setupStatsOverlay() {
        // Create overlay container (covers entire keyboard)
        statsOverlay = UIView()
        statsOverlay.backgroundColor = darkBackground
        statsOverlay.translatesAutoresizingMaskIntoConstraints = false
        statsOverlay.isHidden = true
        view.addSubview(statsOverlay)

        NSLayoutConstraint.activate([
            statsOverlay.topAnchor.constraint(equalTo: view.topAnchor),
            statsOverlay.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            statsOverlay.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            statsOverlay.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        ])

        // Close button (X) - top left
        statsCloseButton = UIButton(type: .system)
        statsCloseButton.backgroundColor = UIColor(red: 0.35, green: 0.35, blue: 0.36, alpha: 1.0)
        statsCloseButton.layer.cornerRadius = 24
        let xConfig = UIImage.SymbolConfiguration(pointSize: 18, weight: .bold)
        let xImage = UIImage(systemName: "xmark", withConfiguration: xConfig)
        statsCloseButton.setImage(xImage, for: .normal)
        statsCloseButton.tintColor = .white
        statsCloseButton.translatesAutoresizingMaskIntoConstraints = false
        statsCloseButton.addTarget(self, action: #selector(closeStatsTapped), for: .touchUpInside)
        statsOverlay.addSubview(statsCloseButton)

        // Turn off button - center top (pill shaped with text)
        statsTurnOffButton = UIButton(type: .system)
        statsTurnOffButton.backgroundColor = UIColor(red: 0.35, green: 0.35, blue: 0.36, alpha: 1.0)
        statsTurnOffButton.layer.cornerRadius = 24
        statsTurnOffButton.setTitle("Turn off", for: .normal)
        statsTurnOffButton.setTitleColor(.white, for: .normal)
        statsTurnOffButton.titleLabel?.font = UIFont.systemFont(ofSize: 16, weight: .medium)
        statsTurnOffButton.translatesAutoresizingMaskIntoConstraints = false
        statsTurnOffButton.addTarget(self, action: #selector(turnOffMicTapped), for: .touchUpInside)
        statsTurnOffButton.isHidden = true  // Only show when mic is active
        statsOverlay.addSubview(statsTurnOffButton)

        // Gift button - top right
        statsGiftButton = UIButton(type: .system)
        statsGiftButton.backgroundColor = UIColor(red: 0.35, green: 0.35, blue: 0.36, alpha: 1.0)
        statsGiftButton.layer.cornerRadius = 24
        let giftConfig = UIImage.SymbolConfiguration(pointSize: 18, weight: .medium)
        let giftImage = UIImage(systemName: "gift", withConfiguration: giftConfig)
        statsGiftButton.setImage(giftImage, for: .normal)
        statsGiftButton.tintColor = .white
        statsGiftButton.translatesAutoresizingMaskIntoConstraints = false
        statsGiftButton.addTarget(self, action: #selector(giftButtonTapped), for: .touchUpInside)
        statsOverlay.addSubview(statsGiftButton)

        // Settings button - top right (next to gift)
        statsSettingsButton = UIButton(type: .system)
        statsSettingsButton.backgroundColor = UIColor(red: 0.35, green: 0.35, blue: 0.36, alpha: 1.0)
        statsSettingsButton.layer.cornerRadius = 24
        let settingsConfig = UIImage.SymbolConfiguration(pointSize: 18, weight: .medium)
        let settingsImage = UIImage(systemName: "gearshape", withConfiguration: settingsConfig)
        statsSettingsButton.setImage(settingsImage, for: .normal)
        statsSettingsButton.tintColor = .white
        statsSettingsButton.translatesAutoresizingMaskIntoConstraints = false
        statsSettingsButton.addTarget(self, action: #selector(openAppSettings), for: .touchUpInside)
        statsOverlay.addSubview(statsSettingsButton)

        // Scroll view for swipeable stats cards
        statsScrollView = UIScrollView()
        statsScrollView.isPagingEnabled = true
        statsScrollView.showsHorizontalScrollIndicator = false
        statsScrollView.delegate = self
        statsScrollView.translatesAutoresizingMaskIntoConstraints = false
        statsOverlay.addSubview(statsScrollView)

        // Page control (dots)
        statsPageControl = UIPageControl()
        statsPageControl.numberOfPages = 4
        statsPageControl.currentPage = 0
        statsPageControl.pageIndicatorTintColor = UIColor.gray
        statsPageControl.currentPageIndicatorTintColor = .white
        statsPageControl.translatesAutoresizingMaskIntoConstraints = false
        statsOverlay.addSubview(statsPageControl)

        // Globe button - bottom left
        statsGlobeButton = UIButton(type: .system)
        let globeConfig = UIImage.SymbolConfiguration(pointSize: 22, weight: .regular)
        let globeImage = UIImage(systemName: "globe", withConfiguration: globeConfig)
        statsGlobeButton.setImage(globeImage, for: .normal)
        statsGlobeButton.tintColor = .white
        statsGlobeButton.translatesAutoresizingMaskIntoConstraints = false
        statsGlobeButton.addTarget(self, action: #selector(advanceToNextInputMode), for: .touchUpInside)
        statsOverlay.addSubview(statsGlobeButton)

        NSLayoutConstraint.activate([
            statsCloseButton.topAnchor.constraint(equalTo: statsOverlay.topAnchor, constant: 12),
            statsCloseButton.leadingAnchor.constraint(equalTo: statsOverlay.leadingAnchor, constant: 12),
            statsCloseButton.widthAnchor.constraint(equalToConstant: 48),
            statsCloseButton.heightAnchor.constraint(equalToConstant: 48),

            // Turn off button - positioned between close and gift buttons
            statsTurnOffButton.topAnchor.constraint(equalTo: statsOverlay.topAnchor, constant: 12),
            statsTurnOffButton.leadingAnchor.constraint(equalTo: statsCloseButton.trailingAnchor, constant: 12),
            statsTurnOffButton.trailingAnchor.constraint(equalTo: statsGiftButton.leadingAnchor, constant: -12),
            statsTurnOffButton.heightAnchor.constraint(equalToConstant: 48),

            statsSettingsButton.topAnchor.constraint(equalTo: statsOverlay.topAnchor, constant: 12),
            statsSettingsButton.trailingAnchor.constraint(equalTo: statsOverlay.trailingAnchor, constant: -12),
            statsSettingsButton.widthAnchor.constraint(equalToConstant: 48),
            statsSettingsButton.heightAnchor.constraint(equalToConstant: 48),

            statsGiftButton.topAnchor.constraint(equalTo: statsOverlay.topAnchor, constant: 12),
            statsGiftButton.trailingAnchor.constraint(equalTo: statsSettingsButton.leadingAnchor, constant: -8),
            statsGiftButton.widthAnchor.constraint(equalToConstant: 48),
            statsGiftButton.heightAnchor.constraint(equalToConstant: 48),

            statsScrollView.topAnchor.constraint(equalTo: statsCloseButton.bottomAnchor, constant: 8),
            statsScrollView.leadingAnchor.constraint(equalTo: statsOverlay.leadingAnchor),
            statsScrollView.trailingAnchor.constraint(equalTo: statsOverlay.trailingAnchor),
            statsScrollView.bottomAnchor.constraint(equalTo: statsPageControl.topAnchor, constant: -8),

            statsPageControl.centerXAnchor.constraint(equalTo: statsOverlay.centerXAnchor),
            statsPageControl.bottomAnchor.constraint(equalTo: statsGlobeButton.topAnchor, constant: -8),

            statsGlobeButton.leadingAnchor.constraint(equalTo: statsOverlay.leadingAnchor, constant: 16),
            statsGlobeButton.bottomAnchor.constraint(equalTo: statsOverlay.bottomAnchor, constant: -12)
        ])
    }

    private func populateStatsCards() {
        // Remove existing cards
        statsScrollView.subviews.forEach { $0.removeFromSuperview() }

        // Get stats from shared defaults
        sharedDefaults?.synchronize()
        let totalWords = sharedDefaults?.integer(forKey: "aivoTotalWords") ?? 0
        let averageWpm = sharedDefaults?.integer(forKey: "aivoAverageWpm") ?? 0
        let firstUseDate = sharedDefaults?.double(forKey: "aivoFirstUseDate") ?? Date().timeIntervalSince1970 * 1000
        let trackedApps = sharedDefaults?.array(forKey: "aivoTrackedApps") as? [String] ?? []

        // Calculate weeks since first use
        let firstUseMs = firstUseDate > 1e12 ? firstUseDate : firstUseDate * 1000 // Handle both ms and s
        let weeksUsing = max(1, Int((Date().timeIntervalSince1970 * 1000 - firstUseMs) / (7 * 24 * 60 * 60 * 1000)))

        let pageWidth = view.bounds.width
        let stats: [(value: String, color: UIColor, title: String, subtitle: String)] = [
            (formatNumber(totalWords) + " words", UIColor(red: 0.33, green: 0.55, blue: 0.44, alpha: 1.0),
             "you've dictated so far.", getWordsSubtitle(totalWords)),
            ("\(weeksUsing) weeks", UIColor(red: 0.9, green: 0.65, blue: 0.3, alpha: 1.0),
             "You are an Aivo master.", ""),
            ("\(trackedApps.count) apps", .white,
             "Number of apps you're using Aivo in.", trackedApps.count >= 5 ? "You're using Aivo nearly everywhere!" : "Try using Aivo in more apps!"),
            ("\(averageWpm) wpm", UIColor(red: 0.33, green: 0.55, blue: 0.44, alpha: 1.0),
             "This is your words per minute speed.", getWpmSubtitle(averageWpm))
        ]

        for (index, stat) in stats.enumerated() {
            let cardView = createStatsCard(
                value: stat.value,
                valueColor: stat.color,
                title: stat.title,
                subtitle: stat.subtitle,
                frame: CGRect(x: CGFloat(index) * pageWidth, y: 0, width: pageWidth, height: statsScrollView.bounds.height)
            )
            statsScrollView.addSubview(cardView)
        }

        statsScrollView.contentSize = CGSize(width: pageWidth * CGFloat(stats.count), height: statsScrollView.bounds.height)
        statsPageControl.numberOfPages = stats.count
    }

    private func createStatsCard(value: String, valueColor: UIColor, title: String, subtitle: String, frame: CGRect) -> UIView {
        let card = UIView(frame: frame)

        // Large value label (e.g., "44,005 words")
        let valueLabel = UILabel()
        valueLabel.text = value
        valueLabel.font = UIFont(name: "Georgia-Italic", size: 56) ?? UIFont.italicSystemFont(ofSize: 56)
        valueLabel.textColor = valueColor
        valueLabel.textAlignment = .center
        valueLabel.adjustsFontSizeToFitWidth = true
        valueLabel.minimumScaleFactor = 0.5
        valueLabel.translatesAutoresizingMaskIntoConstraints = false
        card.addSubview(valueLabel)

        // Title label (e.g., "you've dictated so far.")
        let titleLabel = UILabel()
        titleLabel.text = title
        titleLabel.font = UIFont.systemFont(ofSize: 18, weight: .medium)
        titleLabel.textColor = .white
        titleLabel.textAlignment = .center
        titleLabel.numberOfLines = 2
        titleLabel.translatesAutoresizingMaskIntoConstraints = false
        card.addSubview(titleLabel)

        // Subtitle label (e.g., "You've written 10 legal contracts")
        let subtitleLabel = UILabel()
        subtitleLabel.text = subtitle
        subtitleLabel.font = UIFont.systemFont(ofSize: 16, weight: .regular)
        subtitleLabel.textColor = .white
        subtitleLabel.textAlignment = .center
        subtitleLabel.numberOfLines = 2
        subtitleLabel.translatesAutoresizingMaskIntoConstraints = false
        card.addSubview(subtitleLabel)

        NSLayoutConstraint.activate([
            valueLabel.centerXAnchor.constraint(equalTo: card.centerXAnchor),
            valueLabel.centerYAnchor.constraint(equalTo: card.centerYAnchor, constant: -40),
            valueLabel.leadingAnchor.constraint(equalTo: card.leadingAnchor, constant: 20),
            valueLabel.trailingAnchor.constraint(equalTo: card.trailingAnchor, constant: -20),

            titleLabel.topAnchor.constraint(equalTo: valueLabel.bottomAnchor, constant: 12),
            titleLabel.leadingAnchor.constraint(equalTo: card.leadingAnchor, constant: 20),
            titleLabel.trailingAnchor.constraint(equalTo: card.trailingAnchor, constant: -20),

            subtitleLabel.topAnchor.constraint(equalTo: titleLabel.bottomAnchor, constant: 4),
            subtitleLabel.leadingAnchor.constraint(equalTo: card.leadingAnchor, constant: 20),
            subtitleLabel.trailingAnchor.constraint(equalTo: card.trailingAnchor, constant: -20)
        ])

        return card
    }

    private func formatNumber(_ num: Int) -> String {
        let formatter = NumberFormatter()
        formatter.numberStyle = .decimal
        return formatter.string(from: NSNumber(value: num)) ?? "\(num)"
    }

    private func getWordsSubtitle(_ words: Int) -> String {
        if words < 500 {
            return "Keep going! You're just getting started."
        } else if words < 2000 {
            return "You've written a short story!"
        } else if words < 10000 {
            return "That's a novella worth of words!"
        } else if words < 50000 {
            return "You've written a novel's worth!"
        } else {
            return "You're a dictation legend!"
        }
    }

    private func getWpmSubtitle(_ wpm: Int) -> String {
        if wpm < 80 {
            return "Taking it easy and steady."
        } else if wpm < 120 {
            return "Faster than most typists!"
        } else if wpm < 150 {
            return "Top 10% of all Aivo users"
        } else {
            return "Top 1% of all Aivo users"
        }
    }

    @objc private func closeStatsTapped() {
        hideStatsOverlay()
    }

    @objc private func turnOffMicTapped() {
        print("🔴 Turn Off tapped - stopping recording session")

        triggerNotificationHaptic(type: .warning)

        // Signal to app to cancel recording and cleanup session (event-driven)
        ActionQueue.shared.enqueueFireAndForget(type: "cancel")

        // Clear session flags immediately so keyboard shows fresh state
        sharedDefaults?.set(false, forKey: "aivoSessionActive")
        sharedDefaults?.set(false, forKey: "aivoIsRecording")
        sharedDefaults?.set(false, forKey: "aivoMicEnabled")
        sharedDefaults?.set(false, forKey: "aivoHasTranscribed")
        sharedDefaults?.synchronize()

        // Reset keyboard state
        isRecording = false

        // Hide stats overlay
        hideStatsOverlay()

        // Reset to fresh keyboard state with Start Flow visible
        startFlowButton.isHidden = false
        micButton.isHidden = true
        undoButton.isHidden = true
        showMainView()

        print("🔴 Session turned off - keyboard reset to Start Flow")
    }

    @objc private func openAppSettings() {
        print("⚙️ Opening app settings...")

        triggerHaptic(style: .light)

        // Hide stats overlay first
        hideStatsOverlay()

        // Check for Full Access
        guard hasFullAccess else {
            print("⚙️ ⚠️ Full Access not enabled")
            return
        }

        // Open the main app's settings screen
        guard let url = URL(string: "aivo://settings") else {
            print("⚙️ ❌ Failed to create settings URL")
            return
        }

        extensionContext?.open(url) { success in
            print("⚙️ Open settings URL result: \(success)")
            if !success {
                // Try responder chain method
                self.openURLViaResponderChain(url)
            }
        }
    }

    @objc private func giftButtonTapped() {
        print("🎁 Gift button tapped - opening referral screen...")

        triggerHaptic(style: .light)

        // Hide stats overlay first
        hideStatsOverlay()

        // Check for Full Access
        guard hasFullAccess else {
            print("🎁 ⚠️ Full Access not enabled")
            return
        }

        // Open the main app's referral screen
        guard let url = URL(string: "aivo://referral") else {
            print("🎁 ❌ Failed to create referral URL")
            return
        }

        extensionContext?.open(url) { success in
            print("🎁 Open referral URL result: \(success)")
            if !success {
                self.openURLViaResponderChain(url)
            }
        }
    }

    private func showStatsOverlay() {
        // Show overlay first so it has proper dimensions
        statsOverlay.isHidden = false
        statsOverlay.alpha = 0

        // Show Turn Off button only if mic/session is active
        sharedDefaults?.synchronize()
        let sessionActive = sharedDefaults?.bool(forKey: "aivoSessionActive") ?? false
        let isAppRecording = sharedDefaults?.bool(forKey: "aivoIsRecording") ?? false
        statsTurnOffButton.isHidden = !(sessionActive || isAppRecording)

        // Layout to get proper sizes
        statsOverlay.layoutIfNeeded()

        // Populate with current stats after layout
        DispatchQueue.main.async {
            self.populateStatsCards()
        }

        UIView.animate(withDuration: 0.25) {
            self.statsOverlay.alpha = 1
        }
    }

    private func hideStatsOverlay() {
        UIView.animate(withDuration: 0.2, animations: {
            self.statsOverlay.alpha = 0
        }) { _ in
            self.statsOverlay.isHidden = true
        }
    }

    @objc private func settingsButtonTapped() {
        print("⚙️ Settings button tapped - showing stats")
        triggerHaptic(style: .light)
        showStatsOverlay()
    }

    // MARK: - UIScrollViewDelegate

    func scrollViewDidScroll(_ scrollView: UIScrollView) {
        if scrollView == statsScrollView {
            let pageWidth = scrollView.bounds.width
            let currentPage = Int((scrollView.contentOffset.x + pageWidth / 2) / pageWidth)
            statsPageControl.currentPage = currentPage
        }
    }

    // MARK: - Key Creation

    private func createKey(title: String) -> UIButton {
        let button = UIButton(type: .system)
        button.setTitle(title, for: .normal)
        button.setTitleColor(keyTextColor, for: .normal)
        button.titleLabel?.font = UIFont.systemFont(ofSize: 22, weight: .regular)
        button.backgroundColor = keyBackground
        button.layer.cornerRadius = 5
        button.heightAnchor.constraint(equalToConstant: 42).isActive = true
        return button
    }

    private func createSpecialKey(title: String) -> UIButton {
        let button = UIButton(type: .system)
        button.setTitle(title, for: .normal)
        button.setTitleColor(keyTextColor, for: .normal)
        button.titleLabel?.font = UIFont.systemFont(ofSize: 15, weight: .medium)
        button.backgroundColor = specialKeyBackground
        button.layer.cornerRadius = 5
        button.heightAnchor.constraint(equalToConstant: 42).isActive = true
        return button
    }

    // MARK: - View Switching

    private func showMainView() {
        mainView.isHidden = false
        recordingView.isHidden = true
        stopWaveformAnimation()
    }

    private func showRecordingView() {
        mainView.isHidden = true
        recordingView.isHidden = false
        isRecording = true
        startWaveformAnimation()
        startCheckingForTranscription()
    }

    // MARK: - Actions

    /// Detect the host app's bundle identifier by walking the full responder chain.
    /// Uses SafeKVC (ObjC @try/@catch) so KVC attempts on objects without the key
    /// return nil instead of crashing with NSUnknownKeyException.
    private func detectHostBundleID() -> String? {
        let keys = ["_hostBundleID", "_hostBundleIdentifier"]
        var responder: UIResponder? = self

        for hop in 0..<10 {
            guard let r = responder else { break }
            let cls = String(describing: type(of: r))
            sharedDefaults?.set(cls, forKey: "aivoDebugHostChain_\(hop)")

            for key in keys {
                if let host = SafeKVC.value(forKey: key, on: r) as? String, !host.isEmpty {
                    sharedDefaults?.set(host, forKey: "aivoDebugHostBundleID")
                    sharedDefaults?.set("\(key)@\(hop)(\(cls))", forKey: "aivoDebugHostDetectMethod")
                    sharedDefaults?.synchronize()
                    print("🎹 Detected host via \(key) at chain[\(hop)](\(cls)): \(host)")
                    return host
                }
            }

            responder = r.next
        }

        // Nothing found
        sharedDefaults?.set("(not detected)", forKey: "aivoDebugHostBundleID")
        sharedDefaults?.set("none", forKey: "aivoDebugHostDetectMethod")
        sharedDefaults?.synchronize()
        print("🎹 Could not detect host app after walking responder chain")
        return nil
    }

    @objc private func startFlowTapped() {
        print("🎹 START FLOW TAPPED!")
        print("🎹 Has Full Access: \(hasFullAccess)")

        triggerHaptic(style: .medium)
        playSound(.startRecording)

        // Check if Full Access is enabled - required for opening URLs
        if !hasFullAccess {
            print("🎹 ⚠️ Full Access NOT enabled - cannot open app automatically")
            // Show alert to user
            showFullAccessAlert()
            return
        }

        // Clear any previous transcription
        sharedDefaults?.set("", forKey: "aivoTranscription")
        print("🎹 Cleared previous transcription")

        // Detect host app and store the appropriate return URL
        let hostBundleID = detectHostBundleID()
        let returnURL: String
        if let bundleID = hostBundleID,
           let scheme = KeyboardViewController.appReturnSchemes[bundleID] {
            returnURL = scheme
            sharedDefaults?.set(true, forKey: "aivoReturnToKnownApp")
            print("🎹 Known app detected: \(bundleID) -> \(scheme)")
        } else {
            // Unknown app — main app will use suspend() as fallback
            returnURL = ""
            sharedDefaults?.set(false, forKey: "aivoReturnToKnownApp")
            print("🎹 Unknown host app — will use suspend fallback")
        }
        sharedDefaults?.set(returnURL, forKey: "aivoReturnURL")
        sharedDefaults?.synchronize()
        print("🎹 Stored return URL: \(returnURL.isEmpty ? "(suspend)" : returnURL)")

        // Track this app for the "apps you're flowing in" stat
        trackHostApp(bundleID: hostBundleID, scheme: returnURL)

        // Detect and save input context for smart formatting
        saveInputContext()

        // Set pending flag BEFORE trying to open URL (in case open fails)
        sharedDefaults?.set(true, forKey: "aivoPendingRecord")
        sharedDefaults?.set(Date().timeIntervalSince1970, forKey: "aivoPendingRecordTime")
        sharedDefaults?.synchronize()
        print("🎹 Set pending record flag")

        // Open the main app to start recording
        guard let url = URL(string: "aivo://record") else {
            print("🎹 ❌ Failed to create URL!")
            return
        }
        print("🎹 Created URL: \(url)")

        // Check if extensionContext is available
        guard let context = extensionContext else {
            print("🎹 ❌ extensionContext is nil!")
            // Still show recording view - user will need to open app manually
            showRecordingView()
            return
        }
        print("🎹 extensionContext available")

        // Try multiple methods to open the URL
        print("🎹 Attempting to open URL: \(url)")

        // Method 1: Try extensionContext.open first
        var didOpen = false

        context.open(url) { [weak self] success in
            print("🎹 extensionContext.open callback - success: \(success)")
            didOpen = success

            DispatchQueue.main.async {
                self?.showRecordingView()

                if !success {
                    print("🎹 ❌ extensionContext.open failed, trying alternative method...")
                    // Method 2: Try opening via responder chain (workaround)
                    self?.openURLViaResponderChain(url)
                }
            }
        }
    }

    @objc private func micButtonTapped() {
        print("🎤 MIC BUTTON TAPPED")

        // Check if the app is actively recording (orange dot on).
        // If not, start the full flow instead of just a new segment.
        sharedDefaults?.synchronize()
        let isAppRecording = sharedDefaults?.bool(forKey: "aivoIsRecording") ?? false
        let isSessionActive = sharedDefaults?.bool(forKey: "aivoSessionActive") ?? false

        if !isAppRecording && !isSessionActive {
            print("🎤 No active recording session — starting full flow")
            startFlowTapped()
            return
        }

        print("🎤 Session active — showing waveform for new segment")
        triggerHaptic(style: .medium)
        playSound(.startRecording)

        // Signal to app that a new segment is starting (event-driven)
        ActionQueue.shared.enqueueFireAndForget(type: "newSegment")

        // Show waveform view - recording is already active
        showRecordingView()
    }

    @objc private func undoTapped() {
        print("↩️ UNDO TAPPED")

        triggerHaptic(style: .light)

        // Perform undo action on text document
        textDocumentProxy.adjustTextPosition(byCharacterOffset: -1)

        // Note: iOS text proxy doesn't have direct undo support
        // This is a simple implementation - for full undo we'd need
        // to track changes ourselves
    }

    // Alternative method to open URL from keyboard extension
    private func openURLViaResponderChain(_ url: URL) {
        print("🎹 Trying responder chain method...")

        // Walk up the responder chain to find UIApplication
        var responder: UIResponder? = self
        while responder != nil {
            if let application = responder as? UIApplication {
                print("🎹 Found UIApplication in responder chain")
                application.open(url, options: [:]) { success in
                    print("🎹 UIApplication.open result: \(success)")
                }
                return
            }

            // Try the selector method (works on some iOS versions)
            let selector = NSSelectorFromString("openURL:")
            if responder?.responds(to: selector) == true {
                print("🎹 Found responder that responds to openURL:")
                responder?.perform(selector, with: url)
                return
            }

            responder = responder?.next
        }

        print("🎹 ❌ Could not find responder to open URL")
        print("🎹 User needs to manually open the Aivo app")

        // Update UI to tell user
        DispatchQueue.main.async { [weak self] in
            self?.listeningLabel.text = "Open Aivo app"
            self?.micSourceLabel.text = "to start recording"
        }
    }

    private func showFullAccessAlert() {
        // Update the UI to show that Full Access is needed
        // Find the label inside the button's activate stack
        if let stack = startFlowButton.subviews.first(where: { $0 is UIStackView }) as? UIStackView,
           let label = stack.arrangedSubviews.compactMap({ $0 as? UILabel }).first {
            let originalText = label.text
            label.text = "Enable Full Access"
            label.textColor = .white
            startFlowButton.layer.borderColor = UIColor.systemOrange.cgColor
            startFlowButton.backgroundColor = UIColor.systemOrange

            // Reset after 3 seconds
            DispatchQueue.main.asyncAfter(deadline: .now() + 3.0) { [weak self] in
                label.text = originalText
                label.textColor = .white
                self?.startFlowButton.layer.borderColor = UIColor(white: 0.35, alpha: 1.0).cgColor
                self?.startFlowButton.backgroundColor = .clear
            }
        }
    }

    // DEBUG: Long press settings to show recording view manually
    @objc private func debugShowRecordingView(_ gesture: UILongPressGestureRecognizer) {
        if gesture.state == .began {
            print("🔧 DEBUG: Manually showing recording view")
            showRecordingView()
        }
    }

    @objc private func flowButtonTapped() {
        // Tap = space (normal spacebar behavior)
        textDocumentProxy.insertText(" ")
        triggerHaptic(style: .light)
    }

    @objc private func flowButtonLongPressed(_ gesture: UILongPressGestureRecognizer) {
        guard gesture.state == .began else { return }
        // Long press = launch Flow
        startFlowTapped()
    }

    @objc private func cancelTapped() {
        print("❌ Dismissing waveform (recording continues)")

        triggerNotificationHaptic(type: .warning)

        // Don't cancel recording - just dismiss the waveform view
        // Recording continues in background (orange dot stays on)
        // Show mic + undo buttons (hide Start Flow since session is active)
        currentTranscription = ""
        startFlowButton.isHidden = true
        micButton.isHidden = false
        undoButton.isHidden = false
        showMainView()
        // Keep isRecording = true so we know session is active
    }

    @objc private func confirmTapped() {
        print("✅ Confirming transcription (recording continues)")

        triggerNotificationHaptic(type: .success)
        playSound(.stopRecording)

        // Show processing state
        showProcessingState()

        // Tell app to transcribe current segment via event-driven queue
        // Using "transcribe" action means: transcribe what was said, but keep recording
        ActionQueue.shared.enqueue(type: "transcribe", timeout: 10.0) { [weak self] text, error in
            guard let self = self else { return }

            if let transcription = text, !transcription.isEmpty {
                // Found transcription - insert it
                let textToInsert = transcription + " "
                self.textDocumentProxy.insertText(textToInsert)
                print("📝 Inserted: \(transcription)")

                // Track what we inserted for correction learning
                self.lastInsertedText = transcription
                self.lastInsertedLength = textToInsert.count

                // Play success sound
                self.playSound(.success)

                // Mark that user has completed at least one transcription
                self.sharedDefaults?.set(true, forKey: "aivoHasTranscribed")
                self.sharedDefaults?.synchronize()

                // Hide processing state
                self.hideProcessingState()

                // Keep isRecording = true - recording continues in background
                // Show mic + undo buttons (hide Start Flow since session is active)
                self.currentTranscription = ""
                self.startFlowButton.isHidden = true
                self.micButton.isHidden = false
                self.undoButton.isHidden = false
                self.showMainView()
            } else {
                // Timeout or error - show error state briefly, then go back to main view
                let errorMsg = error ?? "timeout"
                print("⏱️ Transcription failed: \(errorMsg) (recording continues)")

                // Show visible error state to user
                self.showErrorState(error: errorMsg)
            }
        }
    }

    private func showProcessingState() {
        isProcessing = true

        // Stop waveform animation
        stopWaveformAnimation()

        // Gray out waveform bars
        for bar in waveformBars {
            bar.backgroundColor = UIColor.gray
        }

        // Update label
        listeningLabel.text = "Processing"
        micSourceLabel.isHidden = true

        // Replace checkmark with spinner
        confirmButton.setImage(nil, for: .normal)

        // Add spinner if not already added
        if spinnerView == nil {
            spinnerView = UIActivityIndicatorView(style: .medium)
            spinnerView?.color = .black
            spinnerView?.translatesAutoresizingMaskIntoConstraints = false
            confirmButton.addSubview(spinnerView!)
            NSLayoutConstraint.activate([
                spinnerView!.centerXAnchor.constraint(equalTo: confirmButton.centerXAnchor),
                spinnerView!.centerYAnchor.constraint(equalTo: confirmButton.centerYAnchor)
            ])
        }
        spinnerView?.startAnimating()
    }

    private func hideProcessingState() {
        isProcessing = false

        // Stop spinner
        spinnerView?.stopAnimating()

        // Restore checkmark
        let checkConfig = UIImage.SymbolConfiguration(pointSize: 22, weight: .bold)
        let checkImage = UIImage(systemName: "checkmark", withConfiguration: checkConfig)
        confirmButton.setImage(checkImage, for: .normal)

        // Restore waveform bars color
        for bar in waveformBars {
            bar.backgroundColor = .white
        }

        // Restore labels
        listeningLabel.text = "Listening"
        micSourceLabel.isHidden = false
    }

    /// Show a brief error state to the user, then return to main view
    private func showErrorState(error: String) {
        isProcessing = false

        // Stop spinner
        spinnerView?.stopAnimating()

        // Play error sound and haptic
        playSound(.error)
        triggerNotificationHaptic(type: .error)

        // Show error icon on confirm button
        let errorConfig = UIImage.SymbolConfiguration(pointSize: 22, weight: .bold)
        let errorImage = UIImage(systemName: "exclamationmark.triangle.fill", withConfiguration: errorConfig)
        confirmButton.setImage(errorImage, for: .normal)
        confirmButton.tintColor = .systemRed

        // Set waveform bars to red
        for bar in waveformBars {
            bar.backgroundColor = .systemRed
        }

        // Show user-friendly error message
        let userMessage: String
        switch error.lowercased() {
        case "timeout":
            userMessage = "Request timed out"
        case let e where e.contains("network"):
            userMessage = "Network error"
        case let e where e.contains("server"):
            userMessage = "Server error"
        case let e where e.contains("file"):
            userMessage = "Recording error"
        default:
            userMessage = "Try again"
        }

        listeningLabel.text = userMessage
        listeningLabel.textColor = .systemRed
        micSourceLabel.isHidden = true

        print("🔴 Showing error to user: \(userMessage)")

        // Auto-dismiss after 2 seconds
        DispatchQueue.main.asyncAfter(deadline: .now() + 2.0) { [weak self] in
            guard let self = self else { return }

            // Restore colors
            self.listeningLabel.textColor = .white
            self.confirmButton.tintColor = .black

            // Restore checkmark
            let checkConfig = UIImage.SymbolConfiguration(pointSize: 22, weight: .bold)
            let checkImage = UIImage(systemName: "checkmark", withConfiguration: checkConfig)
            self.confirmButton.setImage(checkImage, for: .normal)

            // Restore waveform bars
            for bar in self.waveformBars {
                bar.backgroundColor = .white
            }

            // Restore labels
            self.listeningLabel.text = "Listening"
            self.micSourceLabel.isHidden = false

            // Keep isRecording = true - recording continues
            // Show mic + undo buttons (hide Start Flow since session is active)
            self.startFlowButton.isHidden = true
            self.micButton.isHidden = false
            self.undoButton.isHidden = false
            self.showMainView()
        }
    }

    // MARK: - Haptic Feedback Helper
    private func triggerHaptic(style: UIImpactFeedbackGenerator.FeedbackStyle = .light) {
        // Check if keyboard feedback is enabled (default to true if not set)
        sharedDefaults?.synchronize()
        let feedbackEnabled = sharedDefaults?.object(forKey: "aivoKeyboardFeedback") as? Bool ?? true

        guard feedbackEnabled else { return }

        let generator = UIImpactFeedbackGenerator(style: style)
        generator.impactOccurred()
    }

    private func triggerNotificationHaptic(type: UINotificationFeedbackGenerator.FeedbackType) {
        // Check if keyboard feedback is enabled (default to true if not set)
        sharedDefaults?.synchronize()
        let feedbackEnabled = sharedDefaults?.object(forKey: "aivoKeyboardFeedback") as? Bool ?? true

        guard feedbackEnabled else { return }

        let generator = UINotificationFeedbackGenerator()
        generator.notificationOccurred(type)
    }

    // MARK: - Sound Helper
    enum InteractionSound {
        case startRecording
        case stopRecording
        case success
        case error
        case tap

        var soundID: SystemSoundID {
            switch self {
            case .startRecording:
                return 1113  // Begin recording sound
            case .stopRecording:
                return 1114  // End recording sound
            case .success:
                return 1075  // SMS received / success sound
            case .error:
                return 1073  // SMS alert / error sound
            case .tap:
                return 1104  // Keyboard tap sound
            }
        }
    }

    private func playSound(_ sound: InteractionSound) {
        // Check if interaction sounds are enabled (default to true if not set)
        sharedDefaults?.synchronize()
        let soundsEnabled = sharedDefaults?.object(forKey: "aivoInteractionSounds") as? Bool ?? true

        guard soundsEnabled else { return }

        AudioServicesPlaySystemSound(sound.soundID)
    }

    @objc private func keyTapped(_ sender: UIButton) {
        guard let title = sender.currentTitle else { return }

        textDocumentProxy.insertText(title)

        // Auto-disable shift after typing a letter (like real iPhone keyboard)
        if !isNumberMode && isShiftMode {
            isShiftMode = false
            updateShiftState()
        }

        triggerHaptic(style: .light)
    }

    @objc private func deleteTapped() {
        textDocumentProxy.deleteBackward()

        triggerHaptic(style: .light)
    }

    private var deleteTimer: Timer?

    @objc private func deleteLongPress(_ gesture: UILongPressGestureRecognizer) {
        switch gesture.state {
        case .began:
            deleteTimer = Timer.scheduledTimer(withTimeInterval: 0.1, repeats: true) { [weak self] _ in
                self?.textDocumentProxy.deleteBackward()
            }
        case .ended, .cancelled:
            deleteTimer?.invalidate()
            deleteTimer = nil
        default:
            break
        }
    }

    @objc private func returnTapped() {
        textDocumentProxy.insertText("\n")

        triggerHaptic(style: .light)
    }

    @objc private func abcTapped() {
        isNumberMode.toggle()
        updateKeyboardLayout()

        triggerHaptic(style: .light)
    }

    private func updateKeyboardLayout() {
        abcButton.setTitle(isNumberMode ? "ABC" : "123", for: .normal)

        // Toggle visibility between letter and number keyboards
        letterKeyboardView.isHidden = isNumberMode
        numberKeyboardView.isHidden = !isNumberMode

        // Update active keyboard rows reference
        keyboardRows = isNumberMode ? numberKeyboardRows : letterKeyboardRows

        // Update letter key labels based on shift state
        if !isNumberMode {
            updateShiftState()
        }
    }

    @objc private func shiftTapped() {
        isShiftMode.toggle()
        updateShiftState()
        triggerHaptic(style: .light)
    }

    private func updateShiftState() {
        // Update shift button icon
        let shiftConfig = UIImage.SymbolConfiguration(pointSize: 18, weight: .medium)
        let shiftImage = UIImage(systemName: isShiftMode ? "shift.fill" : "shift", withConfiguration: shiftConfig)
        shiftButton.setImage(shiftImage, for: .normal)

        // Update letter keys in rows 1, 2, 3
        let letterRows = [letterRow1, letterRow2, letterRow3]
        for (rowIndex, rowStack) in letterKeyboardRows.enumerated() {
            guard rowIndex < letterRows.count else { continue }
            var keyIndex = 0
            for subview in rowStack.arrangedSubviews {
                // Walk into nested stacks (row 2 and row 3 have inner keysStack)
                if let innerStack = subview as? UIStackView {
                    for innerSubview in innerStack.arrangedSubviews {
                        if let button = innerSubview as? UIButton,
                           button != shiftButton && button != letterDeleteButton {
                            if keyIndex < letterRows[rowIndex].count {
                                let key = letterRows[rowIndex][keyIndex]
                                button.setTitle(isShiftMode ? key : key.lowercased(), for: .normal)
                                keyIndex += 1
                            }
                        }
                    }
                } else if let button = subview as? UIButton,
                          button != shiftButton && button != letterDeleteButton {
                    if keyIndex < letterRows[rowIndex].count {
                        let key = letterRows[rowIndex][keyIndex]
                        button.setTitle(isShiftMode ? key : key.lowercased(), for: .normal)
                        keyIndex += 1
                    }
                }
            }
        }
    }

    // MARK: - Waveform Animation

    private var lastAudioLevel: CGFloat = 0.0

    private func startWaveformAnimation() {
        waveformTimer = Timer.scheduledTimer(withTimeInterval: 0.05, repeats: true) { [weak self] _ in
            self?.animateWaveform()
        }
    }

    private func stopWaveformAnimation() {
        waveformTimer?.invalidate()
        waveformTimer = nil

        // Reset bars to small dots
        DispatchQueue.main.async {
            for (index, bar) in self.waveformBars.enumerated() {
                // Center bars slightly taller when idle
                let centerIndex = self.waveformBars.count / 2
                let distanceFromCenter = abs(index - centerIndex)
                let idleHeight: CGFloat = distanceFromCenter == 0 ? 12 : 6
                bar.constraints.filter { $0.firstAttribute == .height }.forEach { $0.constant = idleHeight }
            }
            self.waveformContainer?.layoutIfNeeded()
        }
    }

    private func animateWaveform() {
        // Read audio level from SharedDefaults
        sharedDefaults?.synchronize()
        let audioLevel = sharedDefaults?.double(forKey: "aivoAudioLevel") ?? 0.0

        // Smooth the level changes for natural animation
        let smoothedLevel = lastAudioLevel * 0.3 + CGFloat(audioLevel) * 0.7
        lastAudioLevel = smoothedLevel

        DispatchQueue.main.async {
            let barCount = self.waveformBars.count
            let centerIndex = barCount / 2

            for (index, bar) in self.waveformBars.enumerated() {
                // Calculate distance from center (0 = center, higher = edge)
                let distanceFromCenter = abs(index - centerIndex)
                let normalizedDistance = CGFloat(distanceFromCenter) / CGFloat(centerIndex)

                // Base height varies by position (center is taller)
                let baseHeight: CGFloat = 6

                // Audio-driven height: center bars respond more, edge bars less
                let audioMultiplier = 1.0 - (normalizedDistance * 0.5) // 1.0 at center, 0.5 at edges
                let maxExtraHeight: CGFloat = 35

                // Add slight randomness for natural look (only when there's audio)
                let randomVariation = smoothedLevel > 0.1 ? CGFloat.random(in: -3...3) : 0

                let audioHeight = smoothedLevel * maxExtraHeight * audioMultiplier + randomVariation
                let totalHeight = max(baseHeight, baseHeight + audioHeight)

                bar.constraints.filter { $0.firstAttribute == .height }.forEach {
                    $0.constant = min(45, totalHeight)
                }
            }

            UIView.animate(withDuration: 0.05, delay: 0, options: .curveEaseOut) {
                self.waveformContainer?.layoutIfNeeded()
            }
        }
    }

    // MARK: - Transcription Checking

    private func startCheckingForTranscription() {
        checkTimer?.invalidate()
        checkTimer = Timer.scheduledTimer(withTimeInterval: 0.5, repeats: true) { [weak self] _ in
            self?.checkForPendingTranscription()
        }
    }

    private func checkForPendingTranscription() {
        sharedDefaults?.synchronize()

        // Check if app session is still active
        let sessionActive = sharedDefaults?.bool(forKey: "aivoSessionActive") ?? false
        let isAppRecording = sharedDefaults?.bool(forKey: "aivoIsRecording") ?? false

        // Check for transcription from app
        if let transcription = sharedDefaults?.string(forKey: "aivoTranscription"), !transcription.isEmpty {
            currentTranscription = transcription
            print("📝 Got transcription: \(transcription)")

            // Update UI to show we have text ready
            DispatchQueue.main.async {
                self.listeningLabel.text = "Ready to insert"
            }
        }

        // Detect when app has started recording and update UI
        if (sessionActive || isAppRecording) && !isRecording {
            // App started recording - update our state and UI
            print("🎹 Detected app recording started! Showing recording view...")
            DispatchQueue.main.async {
                self.showRecordingView()
            }
        }

        // Update listening status based on app recording state
        if isAppRecording && isRecording {
            DispatchQueue.main.async {
                self.listeningLabel.text = "Listening"
            }
        }
    }

    // MARK: - Correction Learning

    /// Check if the user has corrected text we inserted
    /// This runs when keyboard reappears (user may have edited the text)
    private func checkForCorrections() {
        guard let originalText = lastInsertedText else { return }

        // Get the text currently in the document
        // We need to check the area where we inserted text
        guard let proxy = textDocumentProxy as? UITextDocumentProxy else {
            lastInsertedText = nil
            lastInsertedLength = 0
            return
        }

        // Get text before cursor - the user may have typed after our insertion
        // or corrected what we inserted
        let beforeCursor = proxy.documentContextBeforeInput ?? ""

        // Look for our original text or a corrected version near the end
        // The insertion was: originalText + " " (with trailing space)
        let searchText = originalText

        // If the text was very recently inserted and user hasn't typed much,
        // check if it still matches or was corrected
        if beforeCursor.count >= originalText.count {
            // Get the last N characters where N is roughly where we inserted
            let checkRange = max(0, beforeCursor.count - lastInsertedLength - 20)
            let relevantText = String(beforeCursor.suffix(beforeCursor.count - checkRange))

            // Check if original text is still there (unchanged)
            if relevantText.contains(searchText) {
                // Text wasn't changed - no correction to learn
                print("📚 No correction detected - text unchanged")
            } else {
                // Text might have been corrected
                // Try to find what word replaced it using fuzzy matching
                let words = relevantText.components(separatedBy: .whitespaces).filter { !$0.isEmpty }
                let originalWords = originalText.components(separatedBy: .whitespaces).filter { !$0.isEmpty }

                // Simple heuristic: if there's a word that's similar but different,
                // that's likely a correction
                for originalWord in originalWords {
                    let lowerOriginal = originalWord.lowercased()
                    for word in words {
                        let lowerWord = word.lowercased()
                        // Check if words are similar (Levenshtein-ish check)
                        if lowerOriginal != lowerWord && areSimilar(lowerOriginal, lowerWord) {
                            // Found a potential correction
                            saveLearnedCorrection(original: lowerOriginal, corrected: lowerWord)
                        }
                    }
                }
            }
        }

        // Clear tracking - we've processed this insertion
        lastInsertedText = nil
        lastInsertedLength = 0
    }

    /// Simple similarity check - returns true if words are similar but not identical
    private func areSimilar(_ a: String, _ b: String) -> Bool {
        // Length difference shouldn't be too large
        let lenDiff = abs(a.count - b.count)
        if lenDiff > 3 { return false }

        // At least 3 chars to be meaningful
        if a.count < 3 || b.count < 3 { return false }

        // Check for common prefix/suffix
        let minLen = min(a.count, b.count)
        var commonPrefixLen = 0
        for (ca, cb) in zip(a, b) {
            if ca == cb { commonPrefixLen += 1 } else { break }
        }

        // If >50% prefix match, consider similar
        if commonPrefixLen >= minLen / 2 { return true }

        // Check if one is a substring of other (with extras)
        if a.contains(b) || b.contains(a) { return true }

        return false
    }

    /// Save a learned correction to SharedDefaults
    private func saveLearnedCorrection(original: String, corrected: String) {
        // Skip very short words or if they're too similar
        if original.count < 3 || corrected.count < 3 { return }
        if original == corrected { return }

        print("📚 Learning correction: \"\(original)\" → \"\(corrected)\"")

        // Load existing learned words
        var learnedWords = loadLearnedWords()

        // Add or update the correction
        // Key: the corrected word (what user wants)
        // Value: array of original mistranscriptions that should become this word
        if var mistranscriptions = learnedWords[corrected] {
            if !mistranscriptions.contains(original) {
                mistranscriptions.append(original)
                learnedWords[corrected] = mistranscriptions
            }
        } else {
            learnedWords[corrected] = [original]
        }

        // Save back to SharedDefaults
        saveLearnedWords(learnedWords)
    }

    /// Load learned words dictionary from SharedDefaults
    private func loadLearnedWords() -> [String: [String]] {
        // Try loading as JSON string first (new format, compatible with React Native)
        if let jsonString = sharedDefaults?.string(forKey: "aivoLearnedWords"),
           let data = jsonString.data(using: .utf8),
           let dict = try? JSONDecoder().decode([String: [String]].self, from: data) {
            return dict
        }
        // Fallback: try loading as binary Data (old format)
        if let data = sharedDefaults?.data(forKey: "aivoLearnedWords"),
           let dict = try? JSONDecoder().decode([String: [String]].self, from: data) {
            // Migrate to new string format
            if let jsonData = try? JSONEncoder().encode(dict),
               let jsonString = String(data: jsonData, encoding: .utf8) {
                sharedDefaults?.set(jsonString, forKey: "aivoLearnedWords")
                sharedDefaults?.synchronize()
            }
            return dict
        }
        return [:]
    }

    /// Save learned words dictionary to SharedDefaults
    /// Saves as JSON string for React Native compatibility
    private func saveLearnedWords(_ words: [String: [String]]) {
        guard let jsonData = try? JSONEncoder().encode(words),
              let jsonString = String(data: jsonData, encoding: .utf8) else { return }
        sharedDefaults?.set(jsonString, forKey: "aivoLearnedWords")
        sharedDefaults?.synchronize()
    }

    /// Get all learned words as a flat list (for Whisper prompt hints)
    func getLearnedWordsForPrompt() -> [String] {
        let learned = loadLearnedWords()
        return Array(learned.keys)
    }

    // MARK: - Input Context Detection

    /// Detected input contexts that affect formatting behavior
    enum InputContext: String {
        case email = "email"
        case messaging = "messaging"
        case search = "search"
        case notes = "notes"
        case unknown = "unknown"
    }

    /// Detect the current input context based on keyboard type, return key, and text patterns
    private func detectInputContext() -> InputContext {
        let proxy = textDocumentProxy

        // Check keyboard type hints
        if let keyboardType = proxy.keyboardType {
            switch keyboardType {
            case .emailAddress:
                return .email
            case .webSearch, .URL:
                return .search
            default:
                break
            }
        }

        // Check return key type hints
        if let returnKeyType = proxy.returnKeyType {
            switch returnKeyType {
            case .send:
                return .messaging
            case .search, .go:
                return .search
            case .done, .default:
                // Could be notes or general text
                break
            default:
                break
            }
        }

        // Check text patterns in existing content
        let beforeText = (proxy.documentContextBeforeInput ?? "").lowercased()

        // Email patterns
        if beforeText.contains("subject:") || beforeText.contains("to:") || beforeText.contains("cc:") {
            return .email
        }

        // Default to notes for general text areas
        return .notes
    }

    /// Save detected context to SharedDefaults for use in formatting
    private func saveInputContext() {
        let context = detectInputContext()
        sharedDefaults?.set(context.rawValue, forKey: "aivoInputContext")
        sharedDefaults?.synchronize()
        print("📋 Detected input context: \(context.rawValue)")
    }
}
