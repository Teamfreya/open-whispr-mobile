//
//  FlowBarView.swift
//  NordicKeyboard
//
//  The toolbar that appears above the keyboard with microphone button
//

import UIKit

class FlowBarView: UIView {
    
    weak var delegate: FlowBarDelegate?
    
    private let microphoneButton: UIButton = {
        let button = UIButton(type: .system)
        button.setTitle("🎤", for: .normal)
        button.titleLabel?.font = .systemFont(ofSize: 24)
        button.backgroundColor = UIColor(white: 0.2, alpha: 1.0)
        button.layer.cornerRadius = 20
        button.translatesAutoresizingMaskIntoConstraints = false
        return button
    }()
    
    private let settingsButton: UIButton = {
        let button = UIButton(type: .system)
        button.setTitle("≡", for: .normal)
        button.titleLabel?.font = .systemFont(ofSize: 24, weight: .medium)
        button.tintColor = .white
        button.translatesAutoresizingMaskIntoConstraints = false
        return button
    }()
    
    override init(frame: CGRect) {
        super.init(frame: frame)
        setupUI()
    }
    
    required init?(coder: NSCoder) {
        fatalError("init(coder:) has not been implemented")
    }
    
    private func setupUI() {
        backgroundColor = UIColor(white: 0.15, alpha: 1.0)
        
        addSubview(settingsButton)
        addSubview(microphoneButton)
        
        settingsButton.addTarget(self, action: #selector(settingsTapped), for: .touchUpInside)
        microphoneButton.addTarget(self, action: #selector(microphoneTapped), for: .touchUpInside)
        
        NSLayoutConstraint.activate([
            // Settings button (left)
            settingsButton.leadingAnchor.constraint(equalTo: leadingAnchor, constant: 16),
            settingsButton.centerYAnchor.constraint(equalTo: centerYAnchor),
            settingsButton.widthAnchor.constraint(equalToConstant: 40),
            settingsButton.heightAnchor.constraint(equalToConstant: 40),
            
            // Microphone button (right)
            microphoneButton.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -16),
            microphoneButton.centerYAnchor.constraint(equalTo: centerYAnchor),
            microphoneButton.widthAnchor.constraint(equalToConstant: 40),
            microphoneButton.heightAnchor.constraint(equalToConstant: 40),
        ])
    }
    
    @objc private func microphoneTapped() {
        // Haptic feedback
        let generator = UIImpactFeedbackGenerator(style: .medium)
        generator.impactOccurred()
        
        delegate?.flowBarDidTapMicrophone()
    }
    
    @objc private func settingsTapped() {
        delegate?.flowBarDidTapSettings()
    }
}
