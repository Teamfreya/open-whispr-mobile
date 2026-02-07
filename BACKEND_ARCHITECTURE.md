# Aivo Backend Architecture

## 🏗️ **Proper Production Architecture**

### **Current Issue:**
The app currently asks users for their OpenAI API key - this is WRONG for a paid product. Users are paying YOU, not OpenAI directly.

### **Correct Architecture:**

```
User's iPhone
    ↓
Aivo Keyboard (records audio)
    ↓
YOUR Backend Server
    ↓
OpenAI Whisper API (YOU pay for this)
    ↓
YOUR Backend Server
    ↓
Aivo Keyboard (receives transcription)
```

---

## 💰 **Cost Structure**

### **OpenAI Whisper Pricing:**
- **$0.006 per minute** of audio
- Average voice message: ~30 seconds = **$0.003**
- 1,000 transcriptions = **~$3**

### **Your Costs (Monthly):**

#### **Free Tier Users:**
- 1,000 words/week = ~250 words/day
- ~10 voice messages/day = ~5 minutes audio
- Cost per user: **~$0.90/month**

#### **Pro Users (Unlimited):**
- Heavy user: ~100 messages/day = ~50 minutes
- Cost per user: **~$9/month**
- You charge: **99 kr (~$9)**
- **Margin: ~$0** (break even on API costs)

### **Revenue Model:**
You make money from:
1. **Volume** - Most users won't use unlimited
2. **Average usage** - Typical user uses ~20 mins/month = $3.60 cost, you charge $9
3. **Free tier** - Attracts users, some convert to paid

---

## 🔧 **Backend Implementation**

### **What You Need:**

#### **1. Backend Server**
- **Node.js/Express** or **Python/FastAPI**
- Hosted on: **Railway**, **Render**, **Fly.io**, or **AWS**
- Handles: Authentication, usage tracking, OpenAI API calls

#### **2. Database**
- **PostgreSQL** or **MongoDB**
- Stores: User accounts, usage limits, transcription history

#### **3. Authentication**
- **JWT tokens** for API authentication
- **App Store receipts** for subscription verification

#### **4. API Endpoints**

```typescript
POST /api/transcribe
- Headers: Authorization: Bearer <user_token>
- Body: { audio: base64, language: "da" }
- Returns: { text: "transcribed text", wordsUsed: 42 }

GET /api/usage
- Returns: { wordsUsed: 450, limit: 1000, plan: "free" }

POST /api/verify-subscription
- Body: { receipt: <app_store_receipt> }
- Returns: { plan: "pro", expiresAt: "2024-02-01" }
```

---

## 📱 **App Changes Needed**

### **Remove:**
- ❌ OpenAI API key input in Settings
- ❌ Direct OpenAI API calls from the app

### **Add:**
- ✅ User authentication (email/password or Apple Sign In)
- ✅ Backend API calls for transcription
- ✅ Usage tracking (words used this week)
- ✅ Subscription verification with App Store

---

## 🔐 **Security**

### **Your Backend:**
- Store YOUR OpenAI API key securely (environment variables)
- Rate limiting per user
- Validate App Store receipts
- Track usage to prevent abuse

### **User's App:**
- Never sees your OpenAI key
- Only sends audio to YOUR server
- Receives transcribed text back

---

## 💡 **Implementation Steps**

### **Phase 1: Backend (Week 1)**
1. Set up Node.js/Express server
2. Add PostgreSQL database
3. Create `/transcribe` endpoint
4. Integrate OpenAI Whisper API
5. Add usage tracking

### **Phase 2: Authentication (Week 2)**
1. Add user registration/login
2. Implement JWT tokens
3. Add App Store receipt validation
4. Track subscription status

### **Phase 3: App Integration (Week 3)**
1. Remove API key input
2. Add login screen
3. Connect to backend API
4. Show usage stats
5. Handle subscription flow

### **Phase 4: Polish (Week 4)**
1. Error handling
2. Offline queue
3. Usage limits enforcement
4. Analytics

---

## 🚀 **Quick Start Backend**

### **Option 1: Node.js + Express**

```javascript
// server.js
const express = require('express');
const multer = require('multer');
const FormData = require('form-data');
const axios = require('axios');

const app = express();
const upload = multer();

app.post('/api/transcribe', upload.single('audio'), async (req, res) => {
  try {
    // Verify user's subscription
    const user = await verifyToken(req.headers.authorization);
    
    // Check usage limits
    if (user.plan === 'free' && user.wordsThisWeek >= 1000) {
      return res.status(429).json({ error: 'Usage limit exceeded' });
    }
    
    // Call OpenAI Whisper
    const formData = new FormData();
    formData.append('file', req.file.buffer, 'audio.m4a');
    formData.append('model', 'whisper-1');
    formData.append('language', req.body.language);
    
    const response = await axios.post(
      'https://api.openai.com/v1/audio/transcriptions',
      formData,
      {
        headers: {
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
          ...formData.getHeaders()
        }
      }
    );
    
    // Update usage
    const wordCount = response.data.text.split(' ').length;
    await updateUsage(user.id, wordCount);
    
    res.json({
      text: response.data.text,
      wordsUsed: wordCount
    });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(3000);
```

### **Option 2: Use a Backend-as-a-Service**
- **Supabase** - PostgreSQL + Auth + API
- **Firebase** - Realtime DB + Auth + Functions
- **Convex** - Backend + DB + Real-time

---

## 📊 **Cost Breakdown Example**

### **Scenario: 1,000 Users**

#### **Free Users (800):**
- 800 users × $0.90/month = **$720/month** in API costs
- Revenue: **$0**
- Loss: **-$720**

#### **Pro Users (200):**
- 200 users × $3.60/month (average) = **$720** in API costs
- Revenue: 200 × 99 kr = **19,800 kr (~$1,800)**
- Profit: **$1,080**

#### **Total:**
- API Costs: **$1,440/month**
- Revenue: **$1,800/month**
- **Net Profit: $360/month**

### **At Scale (10,000 Users):**
- API Costs: **~$14,400/month**
- Revenue: **~$18,000/month**
- **Net Profit: ~$3,600/month**

---

## ⚠️ **Important Notes**

### **1. Free Tier is a Loss Leader**
- You LOSE money on free users
- They attract paid users
- Set limits carefully (1,000 words/week is reasonable)

### **2. Monitor Usage**
- Track average usage per user
- Adjust pricing if costs are too high
- Consider tiered pricing (Basic/Pro/Ultra)

### **3. Prevent Abuse**
- Rate limiting
- Audio length limits (max 5 minutes)
- Ban abusive users

---

## 🎯 **Recommended Approach**

### **For MVP (Minimum Viable Product):**

1. **Remove API key requirement** from Settings
2. **Build simple backend** (Node.js + Railway)
3. **Add basic auth** (email/password)
4. **Implement usage tracking**
5. **Launch with manual subscription** (users email you, you activate)

### **For Production:**

1. **Full backend** with proper auth
2. **App Store subscriptions** with receipt validation
3. **Usage analytics** and monitoring
4. **Automated billing**
5. **Customer support** system

---

## 🔧 **Next Steps**

Would you like me to:

**A)** Remove the API key input from the app and add a placeholder for backend integration?

**B)** Build a simple Node.js backend that you can deploy?

**C)** Keep the API key option for now (for testing) and add it to the roadmap?

---

**Bottom line:** You're right - users paying YOU shouldn't need their own API key. YOU should handle the OpenAI costs on your backend. This is the standard SaaS model.
