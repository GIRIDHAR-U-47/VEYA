<div align="center">
<p align="center">
  <img src="VEYA.png" alt="Banner" width="1280" height="460" />
</p>


# VEYA

### *Voice-First Multilingual Medicine Companion for Elderly Parents & Caregivers*

![React](https://img.shields.io/badge/React-19-0D665C?style=for-the-badge&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5+-1C2A39?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-0D665C?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Express](https://img.shields.io/badge/Express-Node_20-1A6D3B?style=for-the-badge&logo=express&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Ready-0D665C?style=for-the-badge&logo=docker&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-E67E22?style=for-the-badge)

[Quick Start](#-quick-start) • [Product Pitch](#-the-problem--our-solution) • [Architecture](#-tech-stack--architecture) • [API & Voice](#-multilingual-voice-engine)

</div>

---

## Introduction

**VEYA** is a voice-first, zero-key healthcare companion built to bridge the daily medication adherence gap between **elderly parents** and their **family caregivers**.

Millions of elderly parents manage complex daily prescriptions while living independently or away from their children. Traditional pill-reminder apps rely on tiny text, English-only notifications, and complex multi-screen menus — creating friction for seniors and anxiety for families.

**VEYA replaces complex menus with a warm, human-like voice conversation.** With one tap (or automatically on load), VEYA greets **Mom** (or **Amma** in Tamil, Hindi, and Kannada), asks whether she has taken her scheduled tablet, logs her response in real time, and syncs instantly with the Caregiver Dashboard.

---

## The Problem & Our Solution

| Challenge in Elderly Care | Traditional Reminder Apps | VEYA Companion |
| :--- | :--- | :--- |
| **Small UI & Menu Fatigue** | Tiny buttons, multi-tab forms, confusing alerts | **One-tap concentric voice button** + large typography & "Aa Large" toggle |
| **Language Barrier** | English-only notifications | **4 Languages**: English (*Mom*), Tamil (*அம்மா*), Hindi (*अम्मा*), Kannada (*ಅಮ್ಮ*) |
| **Passive Notifications** | Easy-to-ignore phone buzzes | **Proactive AI Check-In** that speaks naturally and listens for *Yes / Not Yet / Help* |
| **Caregiver Blind Spots** | Families only find out days later | **Live Caregiver Dashboard** with adherence ring, nudges, activity log & SOS alerts |
| **Deployment Friction** | Requires paid API keys & cloud setup | **Zero-Key Architecture**: runs out-of-the-box on `localhost:3000` via Docker |

---

## Key Features

### 1. Parent Home (`/`)
- **Speak-on-Load & Proactive Check-In**: Automatically greets Mom/Amma in the selected language and asks about the next pending tablet.
- **Multilingual Voice Interaction**: Understands natural spoken or typed responses in **English, Tamil, Hindi, and Kannada** (confirmation, *"not yet"*, schedule queries, and emergency requests).
- **Accessible Elder-First Design**: Warm cream (`#FDF7E7`) and deep teal (`#0D665C`) high-contrast palette, oversized touch targets, quick-reply chips, and an expandable **"Type instead"** fallback when microphone access is unavailable.
- **One-Tap SOS Help**: Instantly raises an emergency alert visible on the Caregiver Dashboard.

### 2. Caregiver Dashboard (`/#caregiver` or `/family`)
- **Live Adherence Ring**: Real-time percentage gauge tracking **Taken**, **Pending**, and **Missed** doses.
- **Schedule Management**: Add medicines with dosage, reminder time, quick-fill presets, and meal instructions; mark doses taken/missed or remove items.
- **Gentle Nudge**: Send a live reminder banner directly to the Parent Home screen.
- **Emergency & Activity Feed**: Real-time SOS alert banner with one-tap resolution and a chronological log of voice confirmations and caregiver actions.

---

## Multilingual Voice Engine

Most devices lack local OS voice packs for regional Indian languages, causing standard Web Speech API synthesis to fall back silently to English. VEYA solves this with a **two-tier zero-key voice pipeline**:

1. **Primary Neural Audio Proxy (`/api/tts`)**: Streams crisp `audio/mpeg` speech for `en-IN`, `ta`, `hi`, and `kn` without requiring any paid API key.
2. **Offline Browser Fallback**: Automatically falls back to the browser's native `SpeechSynthesis` and `SpeechRecognition` (`en-IN`, `ta-IN`, `hi-IN`, `kn-IN`) when offline.

---

## Tech Stack & Architecture

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Vite
- **Backend**: Node.js 20, Express (serves built SPA + `/api/tts` + `/api/status` on port `3000`)
- **State & Sync**: `localStorage` persistence + custom event bus (`veya_state_updated`) + cross-tab `storage` listener for instant Parent ↔ Caregiver synchronization
- **Containerization**: Multi-stage `Dockerfile` + `docker-compose.yml` with healthcheck

---

## Quick Start

VEYA requires **zero secret keys** and **no `.env` file** to run.

### Option 1: One-Command Docker Startup (Recommended)
```bash
docker compose up --build
```
Open **`http://localhost:3000`** in your browser.

### Option 2: Local Node.js Setup
```bash
# 1. Install dependencies
npm install

# 2. Build the React + TypeScript frontend
npm run build

# 3. Start the server on localhost:3000
npm start
```
- **Parent Home**: `http://localhost:3000/`
- **Caregiver Dashboard**: `http://localhost:3000/#caregiver` (or `http://localhost:3000/family`)

### Environment Variables
An optional [`.env.example`](.env.example) is included (`PORT=3000`, optional `GEMINI_API_KEY`). The app starts and runs all features without a `.env` file.

---

## Verification & Testing

Run the automated unit & integration suite (covering initial state, voice intents in English/Tamil/Hindi/Kannada, caregiver CRUD, emergency resolution, and adherence math):
```bash
npm test
```
Type-check and build verification:
```bash
npx tsc --noEmit && npm run build
```

---

## Safety & Medical Disclaimer

> **VEYA is a medication adherence and reminder companion, not a medical device.**
> It does not provide medical diagnosis, prescribe medication, or alter dosages. Always consult a qualified doctor regarding prescriptions and dosage schedules.
