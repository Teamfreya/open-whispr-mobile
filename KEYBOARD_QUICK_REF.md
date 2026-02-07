# 🎯 Quick Reference: Keyboard Extension Setup

## 📋 **Checklist (Print This!)**

### ✅ Step 1: Open Xcode
```bash
open ios/Aivo.xcworkspace
```
**Status:** ⬜ Done

---

### ✅ Step 2: Add Keyboard Target
1. Click blue "Aivo" project icon (top left)
2. Click "+" at bottom of targets list
3. Select "Custom Keyboard Extension"
4. Name: `AivoKeyboard`
5. Language: Swift
6. Click "Finish" → "Activate"

**Status:** ⬜ Done

---

### ✅ Step 3: Copy Swift Files
**Drag these 3 files into AivoKeyboard folder:**
- `/ios-keyboard-extension/KeyboardViewController.swift`
- `/ios-keyboard-extension/FlowBarView.swift`
- `/ios-keyboard-extension/VoiceRecordingView.swift`

✅ Check "Copy items if needed"
✅ Check "AivoKeyboard" target only

**Status:** ⬜ Done

---

### ✅ Step 4: App Groups
**Main App (Aivo target):**
1. Signing & Capabilities tab
2. "+ Capability" → "App Groups"
3. Add: `group.com.aivo.app`

**Keyboard (AivoKeyboard target):**
1. Signing & Capabilities tab
2. "+ Capability" → "App Groups"
3. Add: `group.com.aivo.app`

**Status:** ⬜ Done

---

### ✅ Step 5: Build & Run
1. Select your iPhone (not simulator!)
2. Select "Aivo" scheme
3. Press Cmd + R

**Status:** ⬜ Done

---

### ✅ Step 6: Enable on iPhone
1. Settings → General → Keyboard → Keyboards
2. "Add New Keyboard" → "Aivo"
3. Enable "Allow Full Access"

**Status:** ⬜ Done

---

### ✅ Step 7: Test
1. Open Messages or Notes
2. Tap 🌐 to switch keyboards
3. Select "Aivo"
4. See the microphone button!

**Status:** ⬜ Done

---

## 🚨 **If You Get Stuck**

### Build Errors?
- Clean: Cmd + Shift + K
- Rebuild: Cmd + B

### Keyboard Not Showing?
- Make sure you ran the MAIN app (not keyboard)
- Restart iPhone

### Need Full Guide?
Open: `/Users/bd/Downloads/open-whispr-mobile/KEYBOARD_SETUP_GUIDE.md`

---

## ⏱️ **Time Estimate**
- **First time:** 30-60 minutes
- **If you know Xcode:** 15-20 minutes

---

## 📞 **Files Ready**
✅ iOS project: `/Users/bd/Downloads/open-whispr-mobile/ios/`
✅ Swift files: `/Users/bd/Downloads/open-whispr-mobile/ios-keyboard-extension/`
✅ Full guide: `KEYBOARD_SETUP_GUIDE.md`

**Xcode should be opening now!** Follow the steps above. 🚀
