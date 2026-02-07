# 📋 Aivo - App Store Submission Checklist

## Current Status: 🟡 MVP Complete, Production Prep Needed

---

## ✅ What's Done

### Mobile App (React Native)
- ✅ Onboarding flow (3 steps)
- ✅ Language selection (5 languages)
- ✅ Home screen with features
- ✅ Settings modal
- ✅ Pricing modal
- ✅ Internationalization (i18n)
- ✅ Beautiful UI (WisprFlow-inspired)
- ✅ App icons and branding

### Backend
- ✅ Express server
- ✅ Authentication (register/login)
- ✅ Transcription endpoint
- ✅ Usage tracking
- ✅ Subscription management
- ✅ Ready to deploy

---

## 🔴 Critical - Must Have for App Store

### 1. **iOS Keyboard Extension** ⚠️ REQUIRED
**Status:** Code written, not integrated

**What's needed:**
- [ ] Run `npx expo prebuild` to create native iOS project
- [ ] Open in Xcode
- [ ] Add Custom Keyboard Extension target
- [ ] Copy Swift files from `/ios-keyboard-extension/`
- [ ] Configure App Groups for data sharing
- [ ] Test keyboard on real iPhone (won't work in simulator)

**Files ready:**
- `KeyboardViewController.swift` ✅
- `FlowBarView.swift` ✅
- `VoiceRecordingView.swift` ✅

**Time estimate:** 4-6 hours

---

### 2. **Backend Deployment** ⚠️ REQUIRED
**Status:** Code ready, not deployed

**What's needed:**
- [ ] Deploy backend to Railway/Render/Fly.io
- [ ] Set up PostgreSQL database (replace in-memory storage)
- [ ] Add environment variables (OPENAI_API_KEY, JWT_SECRET)
- [ ] Get production URL (e.g., `https://aivo-api.railway.app`)
- [ ] Test all endpoints in production

**Time estimate:** 2-3 hours

---

### 3. **Connect App to Backend** ⚠️ REQUIRED
**Status:** Not started

**What's needed:**
- [ ] Remove API key input from Settings
- [ ] Add login/register screens
- [ ] Create API service layer
- [ ] Connect transcription to backend
- [ ] Add usage stats display
- [ ] Handle authentication tokens
- [ ] Add error handling

**Time estimate:** 6-8 hours

---

### 4. **App Store Connect Setup** ⚠️ REQUIRED
**Status:** Not started

**What's needed:**
- [ ] Create Apple Developer account ($99/year)
- [ ] Create App ID in App Store Connect
- [ ] Set up app metadata (name, description, screenshots)
- [ ] Create privacy policy URL
- [ ] Set up in-app purchases (subscriptions)
- [ ] Configure App Store pricing
- [ ] Add app screenshots (required sizes)

**Time estimate:** 3-4 hours

---

### 5. **In-App Purchases (Subscriptions)** ⚠️ REQUIRED
**Status:** Not started

**What's needed:**
- [ ] Set up subscription products in App Store Connect
  - Aivo Pro Monthly (99 kr/month)
  - Aivo Pro Yearly (optional: 999 kr/year)
- [ ] Integrate `react-native-purchases` (RevenueCat)
- [ ] Implement subscription purchase flow
- [ ] Verify receipts on backend
- [ ] Handle subscription status
- [ ] Add restore purchases

**Time estimate:** 8-10 hours

---

### 6. **Privacy Policy & Terms** ⚠️ REQUIRED
**Status:** Not started

**What's needed:**
- [ ] Write Privacy Policy (GDPR compliant)
- [ ] Write Terms of Service
- [ ] Host on website (e.g., aivo.app/privacy)
- [ ] Add links in app
- [ ] Add to App Store listing

**Time estimate:** 2-3 hours

---

## 🟡 Important - Should Have

### 7. **Audio Recording in Keyboard**
**Status:** Code written, needs testing

**What's needed:**
- [ ] Test audio recording on real device
- [ ] Add microphone permission handling
- [ ] Implement waveform visualization
- [ ] Add cancel/submit buttons
- [ ] Handle audio file upload to backend

**Time estimate:** 4-5 hours

---

### 8. **Error Handling & Edge Cases**
**Status:** Basic, needs improvement

**What's needed:**
- [ ] Network error handling
- [ ] Offline mode (queue recordings)
- [ ] Usage limit warnings
- [ ] Subscription expiry handling
- [ ] Audio recording failures
- [ ] Backend timeout handling

**Time estimate:** 4-6 hours

---

### 9. **App Icons & Assets**
**Status:** Basic icons created

**What's needed:**
- [ ] Generate all required icon sizes (App Store)
- [ ] Create App Store screenshots (6.7", 6.5", 5.5")
- [ ] Design promotional graphics
- [ ] Create app preview video (optional but recommended)

**Time estimate:** 3-4 hours

---

### 10. **Testing**
**Status:** Not started

**What's needed:**
- [ ] Test on multiple iPhone models
- [ ] Test all 5 languages
- [ ] Test free tier limits
- [ ] Test subscription flow
- [ ] Test keyboard in various apps
- [ ] Beta test with 10-20 users (TestFlight)

**Time estimate:** 8-10 hours

---

## 🟢 Nice to Have - Can Add Later

### 11. **Analytics**
- [ ] Add Mixpanel/Amplitude
- [ ] Track user behavior
- [ ] Monitor conversion rates
- [ ] Track feature usage

**Time estimate:** 2-3 hours

---

### 12. **Onboarding Improvements**
- [ ] Add tutorial/walkthrough
- [ ] Show keyboard setup video
- [ ] Add success confirmation

**Time estimate:** 2-3 hours

---

### 13. **Advanced Features**
- [ ] Offline transcription (local Whisper)
- [ ] Custom snippets/shortcuts
- [ ] Tone adjustment per app
- [ ] Personal dictionary sync
- [ ] Usage statistics dashboard

**Time estimate:** 20+ hours

---

## 📊 Total Time Estimate

### Critical Path (Minimum for App Store):
- Keyboard Extension: **4-6 hours**
- Backend Deployment: **2-3 hours**
- App-Backend Integration: **6-8 hours**
- App Store Setup: **3-4 hours**
- In-App Purchases: **8-10 hours**
- Privacy Policy: **2-3 hours**

**Total: ~30-40 hours** (1 week full-time)

### With Important Items:
**Total: ~50-60 hours** (1.5-2 weeks full-time)

---

## 🎯 Recommended Approach

### Week 1: Core Functionality
**Days 1-2:** Keyboard Extension
- Prebuild Expo project
- Add keyboard target in Xcode
- Integrate Swift code
- Test on device

**Days 3-4:** Backend & Integration
- Deploy backend to Railway
- Add PostgreSQL
- Connect app to backend
- Add login screens

**Day 5:** Subscriptions
- Set up App Store Connect
- Configure in-app purchases
- Integrate RevenueCat

### Week 2: Polish & Submit
**Days 1-2:** Testing & Bug Fixes
- Test all features
- Fix critical bugs
- Beta test with friends

**Days 3-4:** App Store Prep
- Create screenshots
- Write descriptions
- Privacy policy
- Submit for review

**Day 5:** Buffer for App Store feedback

---

## 🚀 Quick Wins (Do These First)

1. **Deploy Backend** (2 hours)
   - Get it running in production
   - Test with curl

2. **Add Login Screen** (3 hours)
   - Simple email/password
   - Store JWT token

3. **Connect One Feature** (2 hours)
   - Just get transcription working end-to-end
   - Proves the concept

4. **TestFlight Beta** (1 hour)
   - Upload to TestFlight
   - Share with 5 friends
   - Get feedback

---

## 📝 Detailed Task Breakdown

### Keyboard Extension Setup

```bash
# 1. Prebuild
cd /Users/bd/Downloads/open-whispr-mobile
npx expo prebuild

# 2. Open in Xcode
open ios/Aivo.xcworkspace

# 3. Add Keyboard Extension
# File → New → Target → Custom Keyboard Extension
# Name: AivoKeyboard

# 4. Copy Swift files
# Copy from /ios-keyboard-extension/ to AivoKeyboard folder

# 5. Configure App Groups
# Main app: Add capability "App Groups"
# Group: group.com.aivo.app
# Keyboard: Add same capability

# 6. Build & Test
# Select iPhone (not simulator)
# Product → Build
# Product → Run
```

---

### Backend Deployment (Railway)

```bash
# 1. Install Railway CLI
npm install -g @railway/cli

# 2. Login
railway login

# 3. Initialize
cd /Users/bd/Downloads/aivo-backend
railway init

# 4. Add PostgreSQL
railway add postgresql

# 5. Set environment variables
railway variables set OPENAI_API_KEY=sk-...
railway variables set JWT_SECRET=your-secret

# 6. Deploy
railway up

# 7. Get URL
railway open
# Copy the URL (e.g., https://aivo-backend.railway.app)
```

---

### In-App Purchases Setup

```bash
# 1. Install RevenueCat
cd /Users/bd/Downloads/open-whispr-mobile
npm install react-native-purchases

# 2. Create RevenueCat account
# Go to revenuecat.com

# 3. Configure in App Store Connect
# Create subscription: com.aivo.app.pro.monthly

# 4. Add to app
# See RevenueCat docs for React Native integration
```

---

## 🎯 Priority Order

### Must Do (Week 1):
1. ✅ Keyboard Extension
2. ✅ Backend Deployment
3. ✅ App-Backend Integration
4. ✅ Basic Login/Auth

### Must Do (Week 2):
5. ✅ In-App Purchases
6. ✅ App Store Connect Setup
7. ✅ Privacy Policy
8. ✅ Testing

### Can Do Later:
9. ⏰ Analytics
10. ⏰ Advanced Features
11. ⏰ Offline Mode

---

## 🆘 Potential Blockers

### 1. **Apple Developer Account**
- Costs $99/year
- Takes 24-48 hours to activate
- **Action:** Sign up NOW

### 2. **Keyboard Extension Complexity**
- Requires native iOS development
- Can't test in simulator
- **Action:** Have a real iPhone ready

### 3. **App Store Review**
- Takes 1-7 days
- May reject for various reasons
- **Action:** Follow guidelines carefully

### 4. **Backend Costs**
- Railway: ~$5/month
- OpenAI: ~$0.12 per user/month
- **Action:** Budget for initial costs

---

## 📞 Resources

### Documentation
- [iOS Keyboard Extension Guide](https://developer.apple.com/documentation/uikit/keyboards_and_input/creating_a_custom_keyboard)
- [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [RevenueCat React Native](https://docs.revenuecat.com/docs/reactnative)
- [Railway Deployment](https://docs.railway.app/)

### Tools Needed
- Xcode (Mac required)
- Apple Developer Account ($99/year)
- Real iPhone for testing
- OpenAI API key

---

## ✅ Definition of Done

**App is ready for App Store when:**
- [ ] Keyboard works in all apps
- [ ] Users can subscribe via App Store
- [ ] Backend is deployed and stable
- [ ] All 5 languages work
- [ ] Privacy policy is live
- [ ] App Store screenshots are ready
- [ ] Beta tested by 10+ users
- [ ] No critical bugs
- [ ] Passes App Store review

---

**Current Status:** ~40% complete
**Time to App Store:** 1-2 weeks full-time work
**Main Blocker:** Keyboard Extension integration

**Next Step:** Run `npx expo prebuild` and open in Xcode! 🚀
