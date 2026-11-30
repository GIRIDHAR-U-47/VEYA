# 👵 VEYA - Voice-First Medicine Companion for Elders in India

> **Hackathon Prototype | Theme: Healthcare Access**  
> *"Speaking their language, protecting their health, reassuring their family."*

---

## 📌 The Problem
Elderly Indians (60+), often living alone in Tier-2 and Tier-3 towns (such as Madurai, Varanasi, Warangal, or Hubli), routinely take 4 to 8 daily medicines for conditions like Diabetes, Hypertension, and Cardiac care. 

- **Frequent Missed or Double Doses:** Elders forget whether they took their morning tablet, take it on an empty stomach, or stop when feeling temporarily better.
- **Digital Exclusion:** Small fonts, tiny touch targets, and complex app navigation are unusable for elders with trembling hands or reduced vision.
- **Language Barrier:** English-only interfaces fail elders whose mother tongue is Tamil, Hindi, or Telugu.
- **Caregiver Anxiety:** Adult children working in metropolitan cities (Bengaluru, Mumbai, Delhi) live in constant fear and typically only discover issues during an acute emergency.

---

## 💡 The Solution: VEYA
**VEYA** is a voice-first medicine companion designed specifically for Indian elders. Instead of typing or navigating menus:
1. **VEYA Speaks First:** At dose time, VEYA speaks respectfully in the elder's language: *"Amma, it is time for your Sugar tablet. Did you take it?"*
2. **Elders Just Speak Back:** The elder answers naturally: *"I took it"*, *"சாப்பிட்டேன்"* (Tamil), *"खा ली"* (Hindi), or *"వేసుకున్నాను"* (Telugu).
3. **Emergency Escalation:** If the elder says *"I feel dizzy"*, *"தலைசுத்துது"*, or *"चक्कर आ रहा है"*, VEYA immediately instructs them to sit down, alerts their child in Bengaluru, and logs an urgent alert with simulated WhatsApp and phone call dispatch.
4. **Caregiver Portal (`/family`):** Family members can view today's dose adherence, 7-day history, emergency feeds, and generate a daily WhatsApp summary with one click.
5. **Zero-Key, Offline-First Reliability:** VEYA starts immediately with **NO secret API keys** and **NO required `.env` file**. It includes an intelligent offline rule engine across all 4 Indian languages, with optional Google Gemini AI enhancement if a key is provided.

---

## 🚀 Quick Start (One Command)

### Option A: Run with Docker Compose (Recommended)

```bash
docker compose up --build
```

Then open your browser at:
- **Elder Voice Screen:** [http://localhost:3000](http://localhost:3000)
- **Family Caregiver Dashboard:** [http://localhost:3000/family](http://localhost:3000/family)

---

### Option B: Run Locally with Node.js

```bash
# 1. Install dependencies
npm install

# 2. Run the automated test suite
npm test

# 3. Start the application
npm start
```

Visit:
- Main Elder Screen: `http://localhost:3000`
- Family Portal: `http://localhost:3000/family`

---

## 🛡️ Zero-Secret-Key Guarantee
VEYA **starts and runs out-of-the-box with NO `.env` file and NO API keys**.
- By default, it uses the **Built-in Offline Multilingual Rule Engine**, fully configured with vocabulary and colloquial phrases in:
  - 🇮🇳 **Tamil** (`ta-IN`)
  - 🇮🇳 **Hindi** (`hi-IN`)
  - 🇮🇳 **Telugu** (`te-IN`)
  - 🇮🇳 **English (India)** (`en-IN`)
- **Optional Gemini API:** If you wish to enable Google Gemini for free-form conversational understanding, copy `.env.example` to `.env` and set `GEMINI_API_KEY`:
  ```bash
  cp .env.example .env
  # Edit .env with GEMINI_API_KEY=AIzaSy...
  ```
  If no key is provided, VEYA gracefully announces:  
  `"GEMINI_API_KEY not set. Using offline multilingual rule engine. Zero-key mode works 100% offline!"` and continues without crashing.

---

## 🔑 Key Features

### 1. 🎙️ Voice-Only Onboarding
- VEYA greets the elder: *"Vanakkam! I am VEYA, your medicine companion."*
- Asks for their preferred honorific (*Amma* / *Ayya* / *Baapuji*).
- Asks: *"Which medicines do you take, and when?"*
- Understands spoken natural phrases (e.g., *"Sugar tablet morning and night, BP tablet morning"*).
- Extracts medicine names and schedules, reads them back, and confirms with voice (*"Is this correct? Say yes or no"*).

### 2. ⏰ Smart Scheduled Reminders & 15-Second Re-Prompt
- Reminders trigger at scheduled times with a polite Indian voice prompt: *"Amma, it is time for your Sugar tablet."*
- Automatically opens the microphone to listen for a response.
- **15-Second Timeout Grace:** If no response is heard after 15 seconds, VEYA gently repeats the prompt once. If still unanswered, it logs the dose as `unanswered` and sends a notification.

### 3. 🗣️ Multilingual Speech Understanding
Handles everyday natural answers across 4 languages:
| Intent | English (en-IN) | Tamil (ta-IN) | Hindi (hi-IN) | Telugu (te-IN) |
|---|---|---|---|---|
| **Took It** | *"I took it"*, *"Done"* | *"சாப்பிட்டேன்"*, *"போட்டேன்"* | *"खा ली"*, *"ले ली"* | *"తీసుకున్నాను"*, *"వేసుకున్నాను"* |
| **Not Yet** | *"Not yet"* | *"இன்னும் இல்லை"* | *"अभी नहीं"* | *"ఇంకా లేదు"* |
| **Snooze** | *"Remind me later"* | *"அப்புறம்"* | *"बाद में"* | *"తరువాత"* |
| **Empty Stomach** | *"I ate no food"* | *"சாப்பிடல / வெறும் வயிறு"* | *"खाना नहीं खाया"* | *"ఖాళీ కడుపు / తినలేదు"* |
| **Emergency SOS** | *"I feel dizzy / chest pain"* | *"மயக்கம் / தலைசுத்துது"* | *"चक्कर / सीने में दर्द"* | *"కళ్ళు తిరుగుతున్నాయి"* |

### 4. 🚨 Safety Escalation Protocol
- When symptoms like dizziness, fainting, breathlessness, or chest pain are spoken in any language:
  - Spoken response tells the elder: *"Amma, please sit down calmly. I have alerted your family and doctor immediately."*
  - An **urgent on-screen alert banner & siren** pops up.
  - Generates a simulated WhatsApp & telephone SOS dispatch log to their primary contact (*Ramkumar - Son in Bengaluru*) and doctor.

### 5. 💊 Safe Medicine Guidance (Doctor-Grounding)
- Elders can ask questions such as: *"Can I take this after tea?"* or *"டீ குடிச்சிட்டு மாத்திரை போடலாமா?"*
- Answers strictly from stored medicine notes and evidence-based safe precautions (e.g. *"Wait 30 minutes and take with water"*).
- **Zero Hallucination Policy:** Never invents dosage changes. Always advises: *"Please consult your doctor for dosage changes."*
- Permanent visible disclaimer: *"VEYA is an assistive companion, not a doctor."*

### 6. 👨‍👩‍👧 Family Caregiver Dashboard (`/family`)
- Accessible from `/family` or via the top-right button.
- **Today's Dose Tracker:** Live status of each medicine (Taken ✅, Missed ❌, Pending ⏳).
- **7-Day Medication Adherence:** Weekly adherence gauge (e.g. 90%) with daily breakdowns.
- **Real-Time Safety & Activity Feed:** Live timestamps of doses confirmed, missed, or emergency alerts.
- **Daily WhatsApp Digest Generator:** Ready-to-copy summary formatted specifically for WhatsApp to keep the entire family informed.

### 7. 🌊 Wisperflow Real-Time Voice Interface
- **Signature Glassmorphic Capsule:** Translucent obsidian glass card with `backdrop-filter: blur(28px)`, ambient radial blur glow auras, and animated gradient borders.
- **Real-Time Equalizer Waveform:** Active `<canvas>` connected to the browser's Web Audio API (`AudioContext` + `AnalyserNode`), rendering 26 reactive frequency pill bars that physically undulate with the user's voice pitch and volume in real-time.
- **Live Streaming Word Ticker:** Word-by-word streaming dictation with an active blinking cyan cursor (`|`).
- **Elder Accessibility Intact:** Preserves large fonts (minimum 24px - 28px for primary speech), high contrast ratios, and a giant 145px central glowing orb.
- **Flow Quick Trigger Chips:** One-click simulation chips for hackathon judges (`🔔 Reminder`, `✅ Took It`, `🚨 SOS Dizzy`, `☕ After Tea?`).

---

## 🏗️ Architecture & Code Structure

```
veya/
├── server/
│   ├── index.js          # Express server & static asset handler
│   ├── routes.js         # REST API endpoints (speech parse, doses, alerts, family)
│   ├── intentParser.js   # Dual engine: 4-language offline parser + optional Gemini
│   └── store.js          # File-backed JSON store with seed history & adherence logic
├── public/
│   ├── index.html        # Elder Voice Screen (mobile-first, min 22px font)
│   ├── family.html       # Family Caregiver Dashboard & WhatsApp summary
│   ├── app.js            # Client speech recognition, synthesis & 15s timer
│   ├── styles.css        # Accessible, high-contrast dark theme styling
│   └── i18n.js           # Full string matrix for ta-IN, hi-IN, te-IN, en-IN
├── tests/
│   ├── test-flow.js      # Automated test for parser, emergency & store
│   └── test-server-endpoints.js # HTTP validation for root, family, API
├── Dockerfile            # Multi-platform node:20-alpine container
├── docker-compose.yml    # One-command startup on port 3000
├── .env.example          # Template with GEMINI_API_KEY & PORT placeholders
├── .gitignore            # Clean git configuration
├── package.json          # Minimal, zero-native dependencies
└── README.md             # Complete documentation
```

---

## 🧪 Testing the Complete Flow

Run the automated test suite locally:
```bash
npm test
```

### Manual Judge Testing Walkthrough
1. Start the app: `docker compose up --build` or `npm start`.
2. Open [http://localhost:3000](http://localhost:3000) in **Google Chrome**.
3. **Test Language Switch:** Click `தமிழ்` or `हिंदी` in the top bar. Notice VEYA immediately greets in that language.
4. **Test Scheduled Reminder:** Click **"🔔 Simulate Reminder"** in the bottom test bar.
   - VEYA will speak: *"Amma, your Sugar tablet is due..."*
   - Microphone activates automatically.
5. **Test "Took It":** Click **"✅ Test 'Took It'"** (or speak *"I took it"* / *"சாப்பிட்டேன்"*).
   - VEYA acknowledges warmly: *"Very good Amma! Marked as taken."*
6. **Test Emergency Escalation:** Click **"🚨 Test 'Dizzy' SOS"** (or speak *"I feel dizzy"*).
   - Immediate siren modal pops up, dispatching simulated WhatsApp & Call to family.
7. **View Family Dashboard:** Click **"👨‍👩‍👧 Family"** or go to [http://localhost:3000/family](http://localhost:3000/family).
   - Verify the 7-day adherence score, dose timeline, and click **"📋 Copy Summary"** for the WhatsApp report.

---

## 📄 License
MIT License. Built for the Healthcare Access Hackathon.

