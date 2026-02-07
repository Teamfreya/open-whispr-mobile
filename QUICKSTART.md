# 🚀 Quick Start Guide - OpenWhispr Mobile

## Welcome to OpenWhispr! 

You've successfully set up a beautiful iOS voice-to-text app. Here's how to get started:

---

## 📱 Running the App

### Option 1: Test on Your iPhone (Recommended)

1. **Install Expo Go** on your iPhone:
   - Open the App Store
   - Search for "Expo Go"
   - Install it

2. **Scan the QR Code**:
   - The development server is already running
   - Open the Camera app on your iPhone
   - Point it at the QR code in your terminal
   - Tap the notification to open in Expo Go

3. **Grant Permissions**:
   - When prompted, allow microphone access
   - This is required for voice recording

### Option 2: iOS Simulator

1. **Press `i` in the terminal** where the server is running
2. This will open the iOS Simulator (requires Xcode)
3. Note: Microphone won't work in simulator, but you can test the UI

---

## ⚙️ Initial Setup

### 1. Get Your OpenAI API Key

1. Go to [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. Sign in or create an account
3. Click "Create new secret key"
4. Copy the key (starts with `sk-...`)

### 2. Configure the App

1. Open the app on your device
2. Tap **"Settings"** in the top right
3. Paste your OpenAI API key
4. Tap **"Save Settings"**

---

## 🎤 Using the App

### Recording Your Voice

1. **Tap the large purple button** in the center
2. **Speak clearly** into your device
3. **Tap again** to stop recording
4. Watch as your speech is transcribed!

### Features

- ✅ **Auto-Copy**: Transcriptions are automatically copied to your clipboard
- 📋 **Paste Anywhere**: Switch to any app and paste your transcribed text
- 📚 **History**: Tap "History" to see all your past transcriptions
- 🔄 **Re-copy**: Tap any history item to copy it again

---

## 🎨 What You'll See

### Main Screen
- Beautiful purple gradient background
- Large animated record button
- Real-time recording duration
- Instant transcription results

### Visual Feedback
- 🔴 Red pulsing ring while recording
- 🔵 Blue button while processing
- ✅ Green confirmation when complete
- 📳 Haptic feedback for all actions

---

## 🛠️ Development Commands

The server is currently running. Here are useful commands:

```bash
# Reload the app
Press 'r' in the terminal

# Open iOS simulator
Press 'i' in the terminal

# Open debugger
Press 'j' in the terminal

# Stop the server
Press Ctrl+C
```

---

## 🐛 Troubleshooting

### "Microphone permission not granted"
- Go to iPhone Settings → Privacy → Microphone
- Enable access for Expo Go

### "OpenAI API key not set"
- Open Settings in the app
- Enter your API key from platform.openai.com
- Tap Save Settings

### App won't load
- Make sure your iPhone and computer are on the same WiFi network
- Try restarting the Expo server (Ctrl+C, then `npm start`)

### Transcription fails
- Check your internet connection
- Verify your API key is correct
- Ensure you have OpenAI API credits

---

## 💰 API Costs

OpenAI Whisper API pricing (as of 2024):
- **$0.006 per minute** of audio
- Example: 100 minutes = $0.60
- Very affordable for personal use!

---

## 🚢 Next Steps

### Build a Standalone App

When you're ready to create a real iOS app:

```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo
eas login

# Configure build
eas build:configure

# Build for iOS
eas build --platform ios
```

### Customize the App

- Edit colors in `src/screens/MainScreen.tsx`
- Modify the UI in `src/components/`
- Add new features in `src/hooks/useRecording.ts`

---

## 📚 Project Structure

```
open-whispr-mobile/
├── App.tsx                    # Main entry point
├── src/
│   ├── screens/
│   │   └── MainScreen.tsx     # Main UI
│   ├── components/
│   │   ├── RecordButton.tsx   # Animated button
│   │   └── TranscriptionCard.tsx
│   ├── hooks/
│   │   └── useRecording.ts    # Recording logic
│   ├── services/
│   │   └── WhisperService.ts  # OpenAI API
│   └── context/
│       └── AppContext.tsx     # State management
└── assets/                    # Icons & images
```

---

## 🎉 You're All Set!

Your voice-to-text app is ready to use. Start recording and watch the magic happen!

**Need help?** Check the main README.md or the troubleshooting section above.

---

**Made with ❤️ using React Native & Expo**
