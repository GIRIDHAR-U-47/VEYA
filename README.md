
<div align="center">

<img src="VEYA.png" alt="VEYA — Voice-First Family Care" width="100%" />

<br/>

# VEYA

### Care that never misses a voice.

**A voice-first multilingual medicine companion for elderly parents and their families.**

<br/>

[**Live Demo ↗**](https://veya-parent.vercel.app/)

<br/>

![React](https://img.shields.io/badge/React-19-0D665C?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5+-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Express](https://img.shields.io/badge/Express-Node.js-444444?style=flat-square&logo=express&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=flat-square&logo=docker&logoColor=white)

<br/>

*Designed with care. Built with technology. Made for families.*

</div>

---

## The idea behind VEYA

Managing daily medication shouldn't be complicated, especially for elderly parents living independently or away from their children.

Traditional medication reminder applications often depend on small text, complex navigation, and English-only notifications. VEYA takes a different approach.

**VEYA brings medication management closer to a natural conversation.**

With a simple voice interaction, parents can confirm their medication, ask about upcoming reminders, and request help. Family caregivers can monitor medication activity through a dedicated dashboard.

> A familiar voice for parents. Peace of mind for families.

---

## Experience VEYA

<table>
<tr>
<td width="50%" align="center">

### For Parents

<img src="screenshots/parent-home.png" alt="VEYA Parent Home" width="100%" />

**Simple. Accessible. Voice-first.**

</td>
<td width="50%" align="center">

### For Caregivers

<img src="screenshots/caregiver-dashboard.png" alt="VEYA Caregiver Dashboard" width="100%" />

**Connected. Informative. Reassuring.**

</td>
</tr>
</table>

---

## What makes VEYA different?

| Traditional Experience | VEYA Experience |
|:---|:---|
| Complicated navigation | Simple, elder-friendly interface |
| English-centric reminders | English, Tamil, Hindi and Kannada |
| Passive notifications | Interactive voice check-ins |
| Limited family visibility | Dedicated caregiver dashboard |
| Manual medication tracking | Voice-based dose confirmation |

---

## Core Features

### 01 · Parent Experience

A simple interface designed around accessibility and independence.

- **Voice-first check-ins** — Speaks to parents about scheduled medication.
- **Multilingual interaction** — Supports English, Tamil, Hindi and Kannada.
- **Natural responses** — Handles tested intents such as taken, not yet, schedule queries and help requests.
- **Accessible interface** — Large typography, clear controls and high-contrast elements.
- **Medication reminders** — Displays upcoming medication schedules.
- **Emergency assistance** — One-tap SOS alerts for caregivers.
- **Text alternative** — Allows interaction when microphone access is unavailable.

### 02 · Caregiver Experience

A centralized dashboard to keep families informed.

- **Adherence overview** — Visualizes taken, pending and missed doses.
- **Medication management** — Add and manage medication schedules and dosage details.
- **Activity timeline** — View medication confirmations and caregiver actions.
- **Gentle nudges** — Send reminder messages to the parent interface.
- **Emergency alerts** — View and resolve SOS notifications.
- **Schedule visibility** — Track daily medication routines.

### 03 · Multilingual Voice Engine

VEYA uses a two-tier voice pipeline to support regional language accessibility.

| Component | Implementation |
|:---|:---|
| Primary voice output | `/api/tts` neural audio proxy |
| Voice fallback | Browser SpeechSynthesis |
| Speech recognition | Browser SpeechRecognition |
| Supported languages | English, Tamil, Hindi, Kannada |
| API key requirement | No mandatory secret keys for the core demo |

The application automatically uses the available voice capabilities and falls back to browser-native speech functionality when needed.

---

## How VEYA Works

<div align="center">

**01 — Parent receives a reminder**

↓

**02 — VEYA speaks in the selected language**

↓

**03 — Parent responds through voice or text**

↓

**04 — Medication activity is recorded**

↓

**05 — Caregiver dashboard reflects the updated demo state**

</div>

---

## Technology Stack

<div align="center">

| Layer | Technologies |
|:---|:---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS v4 |
| Icons | Lucide React |
| Backend | Node.js 20, Express |
| Voice | Web Speech APIs, TTS proxy |
| State | localStorage, Custom Event Bus |
| Synchronization | Cross-tab Storage Events |
| Deployment | Docker, Docker Compose |

</div>

---

## System Architecture

```mermaid
flowchart TD
    A[Parent Application] --> B[React + TypeScript]
    C[Caregiver Dashboard] --> B

    B --> D[Application State]
    D --> E[localStorage]
    D --> F[Custom Event Bus]
    E --> G[Cross-tab Sync]
    F --> G

    B --> H[Express Backend]
    H --> I[TTS API]
    H --> J[Status API]

    I --> K[Voice Output]
    B --> L[Speech Recognition]
```

**Demo architecture note:** Parent and caregiver state is persisted locally and synchronized across browser tabs. This is not yet production-grade remote synchronization across separate devices.

---

## Getting Started

VEYA is designed to run without mandatory API keys or external service configuration for its core demo functionality.

### Prerequisites

- Node.js 20+
- npm
- Docker (optional)

### Option 1 — Docker (Recommended)

```bash
git clone https://github.com/YOUR_USERNAME/VEYA.git

cd VEYA

docker compose up --build
```

Open:

```text
http://localhost:3000
```

### Option 2 — Local Development

```bash
# Install dependencies
npm install

# Build the frontend
npm run build

# Start the application
npm start
```

### Application Routes

| Experience | Route |
|:---|:---|
| Parent Home | `/` |
| Caregiver Dashboard | `/#caregiver` |
| Alternative Caregiver Route | `/family` |

---

## Quality & Verification

Run the test suite:

```bash
npm test
```

Verify TypeScript and production build:

```bash
npx tsc --noEmit
npm run build
```

The test suite covers:

- Initial application state
- Voice intents across supported languages
- Caregiver medication management
- Emergency alert resolution
- Medication adherence calculations

---

## Product Vision

VEYA aims to make everyday medication management more accessible for elderly people while helping families stay connected to their care routines.

Future possibilities include:

- Secure cross-device synchronization
- Multi-caregiver family accounts
- Push notifications and scheduled check-ins
- Medication history and adherence analytics
- Personalized voice experiences

*The current release is an MVP demonstrating the core parent and caregiver experiences.*

---

## Safety & Medical Disclaimer

> VEYA is a medication reminder and adherence companion, not a medical device.
>
> It does not diagnose medical conditions, prescribe medication, recommend dosage changes, or replace professional medical advice.
>
> Medication schedules and dosage information should always follow a qualified healthcare professional's instructions.

---

<div align="center">

### Built with care. For the people who matter most.

**VEYA**

*Care that never misses a voice.*

[Live Demo](https://veya-parent.vercel.app/)

</div>
