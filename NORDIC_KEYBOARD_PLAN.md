# Nordic Voice Keyboard - Project Plan

## 🎯 Project Vision

Build a **WisprFlow-style custom iOS keyboard** targeting **Nordic users** (Denmark, Norway, Finland, Sweden) who want voice-to-text in their native languages.

---

## 🎨 Design Language (Based on WisprFlow)

### Color Palette
- **Background**: Pure black `#000000` to dark charcoal `#0a0a0a`
- **Text & Icons**: Pure white `#FFFFFF`
- **Accent (Active)**: Soft lavender `#E6E0FF` 
- **Success**: Emerald green for confirmations
- **Keyboard Keys**: Standard iOS dark grey

### Typography
- **Marketing/Branding**: Elegant serif (EB Garamond style)
- **App Interface**: Clean sans-serif (Inter/SF Pro)
- **Keyboard**: System font for familiarity

### Visual Elements
- **Waveform**: White vertical bars (varying heights) for voice visualization
- **Buttons**: Pill-shaped with 100% border radius
- **Icons**: Minimalist, line-based
- **Spacing**: Generous negative space (Scandi design)

---

## 🏗️ Architecture

### 1. Main App (Container)
**Purpose**: Settings, onboarding, language selection

**Screens**:
- **Onboarding**: Welcome flow explaining keyboard setup
- **Language Selection**: DK, NO, FI, SE with flags
- **Settings**: API key, preferences, tone selection
- **Help**: How to enable keyboard, troubleshooting

### 2. Keyboard Extension
**Purpose**: The actual custom keyboard that appears in all apps

**Components**:
- **Flow Bar**: Toolbar above keyboard with controls
- **Standard Keys**: iOS-style keyboard layout
- **Voice Mode**: Full-screen recording interface
- **Waveform Visualizer**: Real-time audio feedback

---

## 📱 Keyboard Interface

### Normal State (Keyboard Visible)
```
┌─────────────────────────────────────┐
│ ≡   Aa   ✏️              🎤         │ ← Flow Bar
├─────────────────────────────────────┤
│  Q  W  E  R  T  Y  U  I  O  P      │
│   A  S  D  F  G  H  J  K  L        │
│    Z  X  C  V  B  N  M    ⌫        │
│  123   🌐   space   return          │
└─────────────────────────────────────┘
```

### Voice Recording State
```
┌─────────────────────────────────────┐
│  ✕                              ✓   │ ← Controls
│                                     │
│         ▁▃▅▇█▇▅▃▁                  │ ← Waveform
│                                     │
│          Listening...               │ ← Status
│                                     │
│                                     │
└─────────────────────────────────────┘
```

---

## 🌍 Nordic Language Support

### Target Languages
1. **Danish** (Dansk) 🇩🇰
2. **Norwegian** (Norsk) 🇳🇴
3. **Finnish** (Suomi) 🇫🇮
4. **Swedish** (Svenska) 🇸🇪

### Features
- Auto-detect language from app context
- Manual language switching
- Multi-language support in single session
- Proper character support (å, ä, ö, æ, ø)

---

## 🔧 Technical Implementation

### Phase 1: Project Setup ✅
- [x] Create Expo project
- [ ] Add Keyboard Extension target
- [ ] Configure App Groups for data sharing
- [ ] Set up permissions

### Phase 2: Main App
- [ ] Onboarding flow
- [ ] Language selection UI
- [ ] Settings screen
- [ ] API key management
- [ ] Keyboard enable instructions

### Phase 3: Keyboard Extension
- [ ] Basic keyboard layout
- [ ] Flow Bar implementation
- [ ] Voice recording integration
- [ ] Waveform visualizer
- [ ] Text insertion logic

### Phase 4: AI Integration
- [ ] OpenAI Whisper API
- [ ] Auto-editing/formatting
- [ ] Filler word removal
- [ ] Tone adjustment
- [ ] Language detection

### Phase 5: Polish
- [ ] Animations
- [ ] Haptic feedback
- [ ] Error handling
- [ ] Performance optimization

---

## 🚀 Key Features

### Must-Have (MVP)
- ✅ Custom keyboard extension
- ✅ Voice recording with waveform
- ✅ Transcription (OpenAI Whisper)
- ✅ Nordic language support (4 languages)
- ✅ Direct text insertion
- ✅ Dark mode design

### Nice-to-Have (V2)
- Auto-editing (remove "um", "uh")
- Tone adjustment per app
- Personal dictionary
- Snippets/shortcuts
- Offline mode
- Analytics

---

## 📦 Tech Stack

### Main App
- **Framework**: React Native (Expo)
- **Language**: TypeScript
- **UI**: React Native components
- **Storage**: AsyncStorage
- **Navigation**: React Navigation

### Keyboard Extension
- **Platform**: Native iOS (Swift/UIKit)
- **Audio**: AVFoundation
- **Networking**: URLSession
- **Storage**: UserDefaults (App Group)

### Backend/API
- **Transcription**: OpenAI Whisper API
- **Optional**: Custom backend for analytics

---

## 🎯 Competitive Advantages

### vs WisprFlow
1. **Nordic Focus**: Native language support
2. **Localized Marketing**: Resonates with local users
3. **Pricing**: Potentially more affordable
4. **Privacy**: EU-focused data handling

### Target Audience
- **Primary**: Professionals in Nordic countries
- **Secondary**: Students, content creators
- **Pain Point**: English-first tools don't work well

---

## 📊 Success Metrics

### Technical
- Transcription accuracy > 95%
- Response time < 2 seconds
- Crash rate < 0.1%

### Business
- 10,000 downloads in first month
- 20% weekly active users
- 4.5+ App Store rating

---

## 🗓️ Timeline

### Week 1: Foundation
- Set up keyboard extension
- Basic UI implementation
- Voice recording working

### Week 2: Integration
- Whisper API integration
- Language detection
- Text insertion

### Week 3: Polish
- Animations and feedback
- Error handling
- Testing

### Week 4: Launch
- App Store submission
- Marketing materials
- Beta testing

---

## 💰 Monetization

### Freemium Model
- **Free**: 100 transcriptions/month
- **Pro**: Unlimited ($4.99/month or $39.99/year)
- **Team**: Custom pricing

### Revenue Projections
- 10,000 users × 10% conversion = 1,000 paid
- 1,000 × $4.99 = $4,990/month
- Annual: ~$60,000

---

## 🔐 Privacy & Compliance

### GDPR Compliance
- Clear data usage policy
- User consent for audio processing
- Data deletion on request
- EU server hosting (optional)

### Security
- API keys encrypted
- No audio storage
- Minimal data collection

---

## 📝 Next Steps

1. **Immediate**: Create keyboard extension target
2. **Today**: Implement basic keyboard UI
3. **This Week**: Voice recording + Whisper integration
4. **Next Week**: Polish and test

---

**Target Launch**: February 2026
**Primary Markets**: DK, NO, FI, SE
**Expansion**: Rest of EU (Q2 2026)
