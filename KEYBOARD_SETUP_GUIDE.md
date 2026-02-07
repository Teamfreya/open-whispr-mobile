# 🎯 Aivo Keyboard Extension - Step-by-Step Setup Guide

## ✅ Prerequisites Done
- iOS project created via `expo prebuild`
- Swift keyboard files ready in `/ios-keyboard-extension/`

---

## 📱 **Step 1: Open Project in Xcode**

```bash
cd /Users/bd/Downloads/open-whispr-mobile
open ios/Aivo.xcworkspace
```

⚠️ **Important:** Open the `.xcworkspace` file, NOT the `.xcodeproj` file!

---

## 🎹 **Step 2: Add Keyboard Extension Target**

### In Xcode:

1. **Click on the project** (blue "Aivo" icon) in the left sidebar
2. At the bottom of the targets list, click the **"+"** button
3. Select **"Custom Keyboard Extension"**
4. Click **"Next"**

### Configure the extension:

- **Product Name:** `AivoKeyboard`
- **Team:** Select your Apple Developer team
- **Language:** Swift
- **Include Unit Tests:** Unchecked
- Click **"Finish"**

### When prompted "Activate scheme?":
- Click **"Activate"**

---

## 📁 **Step 3: Copy Swift Files**

You need to copy 3 Swift files into the keyboard extension:

### Files to copy:
```
/Users/bd/Downloads/open-whispr-mobile/ios-keyboard-extension/
├── KeyboardViewController.swift
├── FlowBarView.swift
└── VoiceRecordingView.swift
```

### How to copy:

**Option A: Drag & Drop in Xcode**
1. Open Finder to `/Users/bd/Downloads/open-whispr-mobile/ios-keyboard-extension/`
2. In Xcode, find the **"AivoKeyboard"** folder in the left sidebar
3. **Drag all 3 Swift files** into the AivoKeyboard folder
4. In the dialog:
   - ✅ Check "Copy items if needed"
   - ✅ Check "AivoKeyboard" target
   - ❌ Uncheck "Aivo" target (main app)
   - Click "Finish"

**Option B: Add Files in Xcode**
1. Right-click **"AivoKeyboard"** folder
2. Select **"Add Files to 'Aivo'..."**
3. Navigate to `/Users/bd/Downloads/open-whispr-mobile/ios-keyboard-extension/`
4. Select all 3 Swift files
5. Make sure:
   - ✅ "Copy items if needed" is checked
   - ✅ "AivoKeyboard" target is selected
6. Click "Add"

### Delete the default file:
- Delete `KeyboardViewController.swift` that was auto-generated (if it exists in AivoKeyboard folder)
- Keep only our custom files

---

## 🔧 **Step 4: Configure App Groups**

App Groups allow the keyboard and main app to share data.

### For Main App:

1. Select **"Aivo"** target (main app)
2. Go to **"Signing & Capabilities"** tab
3. Click **"+ Capability"**
4. Search for and add **"App Groups"**
5. Click **"+"** under App Groups
6. Enter: `group.com.aivo.app`
7. Click **"OK"**

### For Keyboard Extension:

1. Select **"AivoKeyboard"** target
2. Go to **"Signing & Capabilities"** tab
3. Click **"+ Capability"**
4. Add **"App Groups"**
5. Click **"+"** under App Groups
6. Enter: `group.com.aivo.app` (same as main app)
7. Click **"OK"**

---

## 🎤 **Step 5: Add Microphone Permission**

### For Keyboard Extension:

1. Select **"AivoKeyboard"** target
2. Go to **"Info"** tab
3. Find **"Custom iOS Target Properties"**
4. Hover over any row and click the **"+"** button
5. Add these keys:

**Key 1:**
- Key: `NSMicrophoneUsageDescription`
- Type: String
- Value: `Aivo needs microphone access to record your voice for transcription.`

**Key 2:**
- Key: `RequestsOpenAccess`
- Type: Boolean
- Value: YES

---

## 📦 **Step 6: Update Info.plist**

### For Keyboard Extension:

1. In the **"AivoKeyboard"** folder, find `Info.plist`
2. Right-click → **"Open As" → "Source Code"**
3. Find the `<dict>` section under `NSExtension`
4. Make sure it looks like this:

```xml
<key>NSExtension</key>
<dict>
    <key>NSExtensionAttributes</key>
    <dict>
        <key>IsASCIICapable</key>
        <false/>
        <key>PrefersRightToLeft</key>
        <false/>
        <key>PrimaryLanguage</key>
        <string>en-US</string>
        <key>RequestsOpenAccess</key>
        <true/>
    </dict>
    <key>NSExtensionPointIdentifier</key>
    <string>com.apple.keyboard-service</string>
    <key>NSExtensionPrincipalClass</key>
    <string>$(PRODUCT_MODULE_NAME).KeyboardViewController</string>
</dict>
```

---

## 🔨 **Step 7: Build the Project**

1. Select **iPhone** (not simulator) from the device dropdown
   - If you don't have a physical iPhone connected, select "Any iOS Device"
2. Select the **"AivoKeyboard"** scheme from the scheme dropdown
3. Press **Cmd + B** to build
4. Fix any errors that appear

### Common build errors:

**"No such module 'UIKit'"**
- Solution: Make sure you're building for iOS, not macOS

**"Cannot find type 'UIInputViewController'"**
- Solution: Check that KeyboardViewController.swift is in the AivoKeyboard target

---

## 📲 **Step 8: Run on Device**

⚠️ **Keyboard extensions ONLY work on real devices, not simulators!**

### Connect your iPhone:

1. Connect iPhone via USB
2. Trust the computer on your iPhone
3. In Xcode, select your iPhone from the device dropdown
4. Select **"Aivo"** scheme (main app, not keyboard)
5. Press **Cmd + R** to run

### Enable the keyboard on your iPhone:

1. Open **Settings** app
2. Go to **General → Keyboard → Keyboards**
3. Tap **"Add New Keyboard..."**
4. Under **"Third-Party Keyboards"**, select **"Aivo"**
5. Tap **"Aivo"** in the keyboard list
6. Enable **"Allow Full Access"** (required for microphone)

### Test the keyboard:

1. Open any app (Messages, Notes, etc.)
2. Tap a text field
3. Tap the 🌐 globe icon to switch keyboards
4. Select **"Aivo"**
5. You should see the keyboard with the microphone button!

---

## 🐛 **Troubleshooting**

### Keyboard doesn't appear in Settings
- Make sure you built and ran the main app (not just the keyboard)
- Check that the keyboard target is included in the build
- Try restarting your iPhone

### "Allow Full Access" is required
- This is normal for keyboards that need microphone access
- Users must enable this to use voice features

### Build errors
- Make sure all 3 Swift files are in the AivoKeyboard target
- Check that App Groups are configured correctly
- Clean build folder: Product → Clean Build Folder (Cmd + Shift + K)

### Keyboard crashes
- Check the Xcode console for error messages
- Make sure microphone permission is in Info.plist
- Verify App Groups are set up

---

## ✅ **Success Checklist**

- [ ] Xcode project opens without errors
- [ ] Keyboard extension target created
- [ ] All 3 Swift files copied to keyboard target
- [ ] App Groups configured for both targets
- [ ] Microphone permission added
- [ ] Project builds successfully
- [ ] App runs on real iPhone
- [ ] Keyboard appears in Settings
- [ ] "Allow Full Access" enabled
- [ ] Keyboard switches successfully
- [ ] Microphone button appears

---

## 🎯 **Next Steps After Keyboard Works**

1. **Test voice recording** - Tap the mic button
2. **Connect to backend** - Update API endpoint
3. **Test transcription** - Record and transcribe
4. **Test all 5 languages** - Switch languages and test
5. **Beta test** - Share via TestFlight

---

## 📞 **Need Help?**

### Common issues:

**"Signing for 'AivoKeyboard' requires a development team"**
- Go to Signing & Capabilities
- Select your team from the dropdown
- If you don't have a team, you need an Apple Developer account

**"Provisioning profile doesn't support App Groups"**
- Make sure you're signed in with your Apple ID
- Try automatic signing first
- For production, you'll need proper provisioning profiles

---

## 🚀 **Quick Commands**

```bash
# Open in Xcode
cd /Users/bd/Downloads/open-whispr-mobile
open ios/Aivo.xcworkspace

# Clean and rebuild
# In Xcode: Cmd + Shift + K, then Cmd + B

# Run on device
# In Xcode: Cmd + R
```

---

**You're ready to add the keyboard extension!** 🎉

Follow these steps carefully, and you'll have a working voice keyboard in about 30-60 minutes.
