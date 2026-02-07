//
//  KeyboardViewController.swift
//  AivoKeyboard - Direct Recording (Like WisprFlow)
//
//  Records audio DIRECTLY in keyboard extension
//

import UIKit
import AVFoundation

class KeyboardViewController: UIInputViewController {
    
    // MARK: - Properties
    private var titleLabel: UILabel!
    private var micButton: UIButton!
    private var statusLabel: UILabel!
    private var audioRecorder: AVAudioRecorder?
    private var audioEngine: AVAudioEngine?
    private var isRecording = false
    private var recordingStartTime: Date?
    private var audioData: Data?
    
    // Backend URL
    private let backendURL = "https://aivo-server-production.up.railway.app"
    
    // MARK: - Lifecycle
    override func viewDidLoad() {
        super.viewDidLoad()
        
        print("🎹 Aivo Keyboard loaded!")
        
        view.backgroundColor = UIColor(red: 1.0, green: 0.95, blue: 0.92, alpha: 1.0)
        
        setupUI()
        setupAudioSession()
    }
    
    // MARK: - Setup
    private func setupAudioSession() {
        // Request microphone permission
        AVAudioApplication.requestRecordPermission { granted in
            DispatchQueue.main.async {
                if granted {
                    print("✅ Microphone permission granted")
                    self.statusLabel.text = "Ready! Press and hold to speak"
                } else {
                    print("❌ Microphone permission denied")
                    self.statusLabel.text = "⚠️ Microphone access required"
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
        statusLabel.text = "Press and hold to speak"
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
    
    // MARK: - Recording
    @objc private func micButtonPressed() {
        startRecording()
    }
    
    @objc private func micButtonReleased() {
        stopRecording()
    }
    
    private func startRecording() {
        print("🎤 Starting recording...")
        
        recordingStartTime = Date()
        isRecording = true
        statusLabel.text = "🔴 Recording... Keep holding!"
        micButton.backgroundColor = UIColor(red: 1.0, green: 0.2, blue: 0.2, alpha: 1.0)
        
        // Try using AVAudioEngine instead of AVAudioRecorder
        audioEngine = AVAudioEngine()
        let inputNode = audioEngine!.inputNode
        let recordingFormat = inputNode.outputFormat(forBus: 0)
        
        audioData = Data()
        
        inputNode.installTap(onBus: 0, bufferSize: 1024, format: recordingFormat) { [weak self] buffer, time in
            // Convert audio buffer to data
            let audioBuffer = buffer.audioBufferList.pointee.mBuffers
            let data = Data(bytes: audioBuffer.mData!, count: Int(audioBuffer.mDataByteSize))
            self?.audioData?.append(data)
        }
        
        do {
            try audioEngine?.start()
            print("✅ Audio engine started")
        } catch {
            print("❌ Failed to start audio engine: \(error)")
            showError("Recording failed")
        }
    }
    
    private func stopRecording() {
        guard isRecording else { return }
        
        print("⏹️ Stopping recording...")
        
        // Check duration
        if let startTime = recordingStartTime {
            let duration = Date().timeIntervalSince(startTime)
            print("⏱️ Duration: \(duration)s")
            
            if duration < 0.5 {
                print("⚠️ Too short")
                audioEngine?.stop()
                audioEngine?.inputNode.removeTap(onBus: 0)
                isRecording = false
                statusLabel.text = "⚠️ Hold longer!"
                micButton.backgroundColor = UIColor(red: 1.0, green: 0.7, blue: 0.3, alpha: 1.0)
                
                DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) {
                    self.statusLabel.text = "Press and hold to speak"
                    self.micButton.backgroundColor = UIColor(red: 0.6, green: 0.4, blue: 1.0, alpha: 1.0)
                }
                return
            }
        }
        
        audioEngine?.stop()
        audioEngine?.inputNode.removeTap(onBus: 0)
        isRecording = false
        
        statusLabel.text = "⏳ Transcribing..."
        micButton.backgroundColor = UIColor(red: 1.0, green: 0.9, blue: 0.5, alpha: 1.0)
        
        // For now, just show that we captured audio
        if let data = audioData, data.count > 0 {
            print("✅ Captured \(data.count) bytes of audio")
            // TODO: Convert to proper audio format and send to backend
            showError("Audio captured! Backend integration coming...")
        } else {
            showError("No audio captured")
        }
    }
    
    private func showError(_ message: String) {
        print("❌ \(message)")
        statusLabel.text = message
        micButton.backgroundColor = UIColor(red: 0.6, green: 0.4, blue: 1.0, alpha: 1.0)
        
        DispatchQueue.main.asyncAfter(deadline: .now() + 2.0) {
            self.statusLabel.text = "Press and hold to speak"
        }
    }
}
