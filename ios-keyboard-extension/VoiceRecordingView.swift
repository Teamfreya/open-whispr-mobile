//
//  VoiceRecordingView.swift
//  NordicKeyboard
//
//  Full-screen voice recording interface with waveform
//

import UIKit

class VoiceRecordingView: UIView {
    
    weak var delegate: VoiceRecordingViewDelegate?
    
    private let cancelButton: UIButton = {
        let button = UIButton(type: .system)
        button.setTitle("✕", for: .normal)
        button.titleLabel?.font = .systemFont(ofSize: 24, weight: .medium)
        button.tintColor = .white
        button.translatesAutoresizingMaskIntoConstraints = false
        return button
    }()
    
    private let doneButton: UIButton = {
        let button = UIButton(type: .system)
        button.setTitle("✓", for: .normal)
        button.titleLabel?.font = .systemFont(ofSize: 24, weight: .bold)
        button.tintColor = .white
        button.translatesAutoresizingMaskIntoConstraints = false
        return button
    }()
    
    private let statusLabel: UILabel = {
        let label = UILabel()
        label.text = "Listening..."
        label.textColor = .white
        label.font = .systemFont(ofSize: 16, weight: .medium)
        label.textAlignment = .center
        label.translatesAutoresizingMaskIntoConstraints = false
        return label
    }()
    
    private let waveformView: WaveformView = {
        let view = WaveformView()
        view.translatesAutoresizingMaskIntoConstraints = false
        return view
    }()
    
    override init(frame: CGRect) {
        super.init(frame: frame)
        setupUI()
    }
    
    required init?(coder: NSCoder) {
        fatalError("init(coder:) has not been implemented")
    }
    
    private func setupUI() {
        backgroundColor = .black
        
        addSubview(cancelButton)
        addSubview(doneButton)
        addSubview(waveformView)
        addSubview(statusLabel)
        
        cancelButton.addTarget(self, action: #selector(cancelTapped), for: .touchUpInside)
        doneButton.addTarget(self, action: #selector(doneTapped), for: .touchUpInside)
        
        NSLayoutConstraint.activate([
            // Cancel button (top left)
            cancelButton.leadingAnchor.constraint(equalTo: leadingAnchor, constant: 20),
            cancelButton.topAnchor.constraint(equalTo: topAnchor, constant: 20),
            cancelButton.widthAnchor.constraint(equalToConstant: 44),
            cancelButton.heightAnchor.constraint(equalToConstant: 44),
            
            // Done button (top right)
            doneButton.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -20),
            doneButton.topAnchor.constraint(equalTo: topAnchor, constant: 20),
            doneButton.widthAnchor.constraint(equalToConstant: 44),
            doneButton.heightAnchor.constraint(equalToConstant: 44),
            
            // Waveform (center)
            waveformView.centerXAnchor.constraint(equalTo: centerXAnchor),
            waveformView.centerYAnchor.constraint(equalTo: centerYAnchor, constant: -20),
            waveformView.widthAnchor.constraint(equalToConstant: 200),
            waveformView.heightAnchor.constraint(equalToConstant: 100),
            
            // Status label (below waveform)
            statusLabel.topAnchor.constraint(equalTo: waveformView.bottomAnchor, constant: 20),
            statusLabel.centerXAnchor.constraint(equalTo: centerXAnchor),
        ])
    }
    
    func startListening() {
        statusLabel.text = "Listening..."
        waveformView.startAnimating()
    }
    
    func showProcessing() {
        statusLabel.text = "Processing..."
        waveformView.stopAnimating()
    }
    
    func updateWaveform(level: CGFloat) {
        waveformView.updateLevel(level)
    }
    
    @objc private func cancelTapped() {
        let generator = UIImpactFeedbackGenerator(style: .light)
        generator.impactOccurred()
        delegate?.voiceViewDidCancel()
    }
    
    @objc private func doneTapped() {
        let generator = UIImpactFeedbackGenerator(style: .medium)
        generator.impactOccurred()
        delegate?.voiceViewDidComplete()
    }
}

// MARK: - Waveform View
class WaveformView: UIView {
    
    private var barLayers: [CAShapeLayer] = []
    private let numberOfBars = 20
    private var barHeights: [CGFloat] = []
    
    override init(frame: CGRect) {
        super.init(frame: frame)
        setupBars()
    }
    
    required init?(coder: NSCoder) {
        fatalError("init(coder:) has not been implemented")
    }
    
    private func setupBars() {
        barHeights = Array(repeating: 0.1, count: numberOfBars)
        
        for _ in 0..<numberOfBars {
            let barLayer = CAShapeLayer()
            barLayer.fillColor = UIColor.white.cgColor
            barLayer.cornerRadius = 2
            layer.addSublayer(barLayer)
            barLayers.append(barLayer)
        }
    }
    
    override func layoutSubviews() {
        super.layoutSubviews()
        updateBarFrames()
    }
    
    private func updateBarFrames() {
        let barWidth: CGFloat = 4
        let spacing: CGFloat = 4
        let totalWidth = CGFloat(numberOfBars) * (barWidth + spacing) - spacing
        let startX = (bounds.width - totalWidth) / 2
        
        for (index, barLayer) in barLayers.enumerated() {
            let x = startX + CGFloat(index) * (barWidth + spacing)
            let height = barHeights[index] * bounds.height
            let y = (bounds.height - height) / 2
            
            barLayer.frame = CGRect(x: x, y: y, width: barWidth, height: height)
            barLayer.path = UIBezierPath(roundedRect: CGRect(x: 0, y: 0, width: barWidth, height: height), cornerRadius: 2).cgPath
        }
    }
    
    func updateLevel(_ level: CGFloat) {
        // Shift bars to the left
        barHeights.removeFirst()
        barHeights.append(max(0.1, min(1.0, level)))
        
        updateBarFrames()
    }
    
    func startAnimating() {
        // Start with some random animation
    }
    
    func stopAnimating() {
        barHeights = Array(repeating: 0.1, count: numberOfBars)
        updateBarFrames()
    }
}
