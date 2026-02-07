# Nordic Voice Keyboard - Technical Implementation Guide

## ⚠️ Important: Expo Limitation

**Custom iOS keyboard extensions require native code**, which Expo's managed workflow doesn't support out of the box.

## 🛠️ Solution Options

### Option 1: Expo with Config Plugins (Recommended for You)
Use Expo with a custom config plugin to add the keyboard extension.

**Pros**:
- Keep Expo's development experience
- Use React Native for main app
- Add native keyboard extension
- EAS Build handles compilation

**Cons**:
- Keyboard must be written in Swift/UIKit
- More complex setup

### Option 2: Bare React Native
Eject from Expo completely and use React Native CLI.

**Pros**:
- Full control over native code
- Standard iOS development

**Cons**:
- Lose Expo's conveniences
- More manual configuration

---

## 📋 Recommended Approach

I recommend **Option 1** - here's the architecture:

```
nordic-voice-keyboard/
├── app/                          # Expo React Native app
│   ├── App.tsx                   # Main app (settings, onboarding)
│   ├── screens/
│   │   ├── OnboardingScreen.tsx
│   │   ├── LanguageScreen.tsx
│   │   └── SettingsScreen.tsx
│   └── components/
│
├── ios/                          # Native iOS code (after prebuild)
│   ├── NordicKeyboard/           # Keyboard extension target
│   │   ├── KeyboardViewController.swift
│   │   ├── VoiceRecorder.swift
│   │   ├── WaveformView.swift
│   │   └── WhisperService.swift
│   └── NordicKeyboard.entitlements
│
├── app.json                      # Expo config
└── app.config.js                 # Dynamic config with plugins
```

---

## 🚀 Step-by-Step Implementation

### Step 1: Prepare Expo Project
```bash
# Install required packages
npx expo install expo-dev-client

# Create development build
npx expo prebuild
```

### Step 2: Add Keyboard Extension (Native iOS)
This must be done in Xcode after prebuild:

1. Open `ios/NordicVoiceKeyboard.xcworkspace`
2. File → New → Target → Custom Keyboard Extension
3. Name it "NordicKeyboard"
4. Configure App Groups for data sharing

### Step 3: Implement Keyboard UI (Swift)
```swift
// KeyboardViewController.swift
import UIKit

class KeyboardViewController: UIInputViewController {
    var flowBar: FlowBarView!
    var waveformView: WaveformView!
    var isRecording = false
    
    override func viewDidLoad() {
        super.viewDidLoad()
        setupFlowBar()
        setupKeyboard()
    }
    
    func setupFlowBar() {
        // Toolbar with mic button
    }
    
    @objc func micButtonTapped() {
        if isRecording {
            stopRecording()
        } else {
            startRecording()
        }
    }
}
```

### Step 4: Voice Recording (Swift)
```swift
// VoiceRecorder.swift
import AVFoundation

class VoiceRecorder {
    var audioRecorder: AVAudioRecorder?
    
    func startRecording() {
        let settings = [
            AVFormatIDKey: Int(kAudioFormatMPEG4AAC),
            AVSampleRateKey: 16000,
            AVNumberOfChannelsKey: 1
        ]
        // Record audio...
    }
}
```

### Step 5: Whisper Integration (Swift)
```swift
// WhisperService.swift
import Foundation

class WhisperService {
    func transcribe(audioURL: URL, completion: @escaping (String?) -> Void) {
        // Call OpenAI Whisper API
        let apiKey = UserDefaults(suiteName: "group.nordic.keyboard")?.string(forKey: "apiKey")
        // Make API request...
    }
}
```

---

## 🎨 UI Implementation

### Main App (React Native)
The settings/onboarding app in React Native with WisprFlow design:

```typescript
// Onboarding with cream background
const OnboardingScreen = () => {
  return (
    <View style={{ backgroundColor: '#FFFFEB' }}>
      <Text style={{ fontFamily: 'EB Garamond', fontSize: 48 }}>
        Tal, skriv inte
      </Text>
      {/* Danish: "Speak, don't type" */}
    </View>
  );
};
```

### Keyboard Extension (Native Swift/UIKit)
Black background with white waveform:

```swift
// Dark theme matching WisprFlow
view.backgroundColor = UIColor.black
waveformView.barColor = UIColor.white
```

---

## 🌍 Nordic Language Implementation

### Language Detection
```swift
let languages = ["da-DK", "no-NO", "fi-FI", "sv-SE"]
let locale = textDocumentProxy.documentContextBeforeInput
// Detect language from context
```

### Whisper API Call
```swift
let formData = MultipartFormData()
formData.append(audioData, withName: "file", fileName: "audio.m4a")
formData.append("whisper-1".data(using: .utf8)!, withName: "model")
formData.append("da".data(using: .utf8)!, withName: "language") // Danish
```

---

## 📦 Required Permissions

### Info.plist (Keyboard Extension)
```xml
<key>NSMicrophoneUsageDescription</key>
<string>Nordic Keyboard needs microphone access for voice-to-text</string>

<key>RequestsOpenAccess</key>
<true/>
```

### App Groups
```
group.com.yourcompany.nordickeyboard
```

---

## 🔄 Data Flow

```
User taps mic → Keyboard records audio → Upload to Whisper API
→ Receive transcription → Insert into text field → Show waveform feedback
```

---

## 🎯 What I'll Build for You

Given the complexity, here's my recommendation:

### Immediate (Today):
1. **Redesign the main app** with WisprFlow aesthetics (cream/lavender theme)
2. **Create onboarding flow** in Danish/Norwegian/Finnish/Swedish
3. **Build settings screen** for API keys and language selection
4. **Add keyboard setup instructions**

### Next (Requires Native Development):
5. **Create keyboard extension** in Xcode
6. **Implement voice recording** with waveform
7. **Integrate Whisper API**
8. **Add Nordic language support**

---

## 💡 Decision Point

**Would you like me to:**

**A)** Redesign the current React Native app with WisprFlow design + create detailed Swift code templates for the keyboard extension (you'll need to add the keyboard in Xcode)

**B)** Create a complete new project with `expo prebuild` and add the keyboard extension natively (requires Xcode)

**C)** Build just the main app beautifully (onboarding, settings) and provide you with a complete guide to add the keyboard extension yourself

I recommend **Option A** - I'll build the beautiful main app with Nordic focus, and provide you with production-ready Swift code for the keyboard that you can add via Xcode.

**Which option would you prefer?**
