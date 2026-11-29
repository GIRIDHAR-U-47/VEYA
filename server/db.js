const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Optional Supabase client initialization
let supabase = null;
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
if (supabaseUrl && supabaseKey && supabaseUrl.startsWith('http')) {
  try {
    const { createClient } = require('@supabase/supabase-js');
    supabase = createClient(supabaseUrl, supabaseKey);
    console.log('[Dawai Saathi DB] Supabase PostgreSQL adapter initialized.');
  } catch (err) {
    console.warn('[Dawai Saathi DB] Could not initialize @supabase/supabase-js, falling back to local store:', err.message);
  }
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, key] = storedHash.split(':');
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function uid(prefix) {
  return `${prefix}-${crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Date.now().toString(36) + Math.random().toString(36).slice(2, 6)}`;
}

function todayISO() {
  return new Date().toISOString().split('T')[0];
}

function daysAgoISO(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split('T')[0];
}

function buildSeedState() {
  const caregiverId = 'caregiver-demo-1';
  const motherId = 'parent-demo-mother';
  const fatherId = 'parent-demo-father';

  const medM1 = 'med-demo-1';
  const medM2 = 'med-demo-2';
  const medM3 = 'med-demo-3';
  const medF1 = 'med-demo-4';
  const medF2 = 'med-demo-5';

  const remM1 = 'rem-demo-1';
  const remM2 = 'rem-demo-2';
  const remM3 = 'rem-demo-3';
  const remF1 = 'rem-demo-4';
  const remF2 = 'rem-demo-5';

  const today = todayISO();

  // Build 14 days of realistic parent-reported demo dose logs
  const doseLogs = [];
  for (let i = 13; i >= 1; i--) {
    const day = daysAgoISO(i);
    doseLogs.push(
      {
        id: `dose-demo-${day}-m1`,
        parentId: motherId,
        medicineId: medM1,
        reminderId: remM1,
        caregiverId,
        date: day,
        scheduledTime: '08:00 AM',
        status: 'taken',
        takenAt: `${day}T08:12:00.000Z`,
        reportedVia: 'voice',
        note: 'Parent-reported via voice',
        isDemo: true,
        createdAt: `${day}T08:00:00.000Z`
      },
      {
        id: `dose-demo-${day}-m2`,
        parentId: motherId,
        medicineId: medM2,
        reminderId: remM2,
        caregiverId,
        date: day,
        scheduledTime: '02:00 PM',
        status: i === 4 ? 'delayed' : 'taken',
        takenAt: i === 4 ? null : `${day}T14:15:00.000Z`,
        reportedVia: 'voice',
        note: i === 4 ? 'Delayed until after lunch' : 'Parent-reported via voice',
        isDemo: true,
        createdAt: `${day}T14:00:00.000Z`
      },
      {
        id: `dose-demo-${day}-m3`,
        parentId: motherId,
        medicineId: medM3,
        reminderId: remM3,
        caregiverId,
        date: day,
        scheduledTime: '08:30 PM',
        status: i === 2 ? 'missed' : 'taken',
        takenAt: i === 2 ? null : `${day}T20:38:00.000Z`,
        reportedVia: 'voice',
        note: i === 2 ? 'No response recorded' : 'Parent-reported via voice',
        isDemo: true,
        createdAt: `${day}T20:30:00.000Z`
      },
      {
        id: `dose-demo-${day}-f1`,
        parentId: fatherId,
        medicineId: medF1,
        reminderId: remF1,
        caregiverId,
        date: day,
        scheduledTime: '09:00 AM',
        status: 'taken',
        takenAt: `${day}T09:08:00.000Z`,
        reportedVia: 'voice',
        note: 'Parent-reported via voice',
        isDemo: true,
        createdAt: `${day}T09:00:00.000Z`
      },
      {
        id: `dose-demo-${day}-f2`,
        parentId: fatherId,
        medicineId: medF2,
        reminderId: remF2,
        caregiverId,
        date: day,
        scheduledTime: '08:00 PM',
        status: i === 5 ? 'missed' : 'taken',
        takenAt: i === 5 ? null : `${day}T20:10:00.000Z`,
        reportedVia: 'voice',
        note: i === 5 ? 'Missed evening dose' : 'Parent-reported via voice',
        isDemo: true,
        createdAt: `${day}T20:00:00.000Z`
      }
    );
  }

  // Today's demo doses
  doseLogs.push(
    {
      id: `dose-demo-${today}-m1`,
      parentId: motherId,
      medicineId: medM1,
      reminderId: remM1,
      caregiverId,
      date: today,
      scheduledTime: '08:00 AM',
      status: 'taken',
      takenAt: `${today}T08:05:00.000Z`,
      reportedVia: 'voice',
      note: 'Parent said: "I took it"',
      isDemo: true,
      createdAt: `${today}T08:00:00.000Z`
    },
    {
      id: `dose-demo-${today}-f1`,
      parentId: fatherId,
      medicineId: medF1,
      reminderId: remF1,
      caregiverId,
      date: today,
      scheduledTime: '09:00 AM',
      status: 'taken',
      takenAt: `${today}T09:07:00.000Z`,
      reportedVia: 'voice',
      note: 'Parent said: "मैंने दवा खा ली"',
      isDemo: true,
      createdAt: `${today}T09:00:00.000Z`
    },
    {
      id: `dose-demo-${today}-m2`,
      parentId: motherId,
      medicineId: medM2,
      reminderId: remM2,
      caregiverId,
      date: today,
      scheduledTime: '02:00 PM',
      status: 'pending',
      takenAt: null,
      reportedVia: 'scheduled',
      note: 'Afternoon BP dose',
      isDemo: true,
      createdAt: `${today}T14:00:00.000Z`
    },
    {
      id: `dose-demo-${today}-f2`,
      parentId: fatherId,
      medicineId: medF2,
      reminderId: remF2,
      caregiverId,
      date: today,
      scheduledTime: '08:00 PM',
      status: 'pending',
      takenAt: null,
      reportedVia: 'scheduled',
      note: 'Evening heart tablet',
      isDemo: true,
      createdAt: `${today}T20:00:00.000Z`
    }
  );

  const voiceId1 = 'voice-demo-1';
  const voiceId2 = 'voice-demo-2';
  const voiceId3 = 'voice-demo-3';

  return {
    caregivers: [
      {
        id: caregiverId,
        fullName: 'Arjun Kumar (Demo Caregiver)',
        email: 'demo@dawaisaathi.in',
        mobileNumber: '+91 98401 23456',
        passwordHash: hashPassword('Demo@1234'),
        preferredLanguage: 'en-IN',
        notificationPreferences: {
          medicineConfirmed: true,
          medicineDelayed: true,
          medicineMissed: true,
          healthAlert: true,
          voiceInteraction: true
        },
        timezone: 'Asia/Kolkata',
        isDemo: true,
        createdAt: daysAgoISO(14) + 'T07:00:00.000Z'
      }
    ],
    sessions: [],
    parents: [
      {
        id: motherId,
        caregiverId,
        fullName: 'Parvathi Amma',
        relationship: 'Mother',
        age: 72,
        gender: 'Female',
        mobileNumber: '+91 98401 11122',
        preferredLanguage: 'ta-IN',
        location: 'Madurai, Tamil Nadu',
        address: '14 West Masi Street, Madurai 625001',
        photoUrl: '',
        medicalConditions: ['Type 2 Diabetes', 'Hypertension'],
        livingArrangement: 'Living alone',
        reminderPreferences: { voiceSpeed: 0.92, autoSpeak: true },
        isActive: true,
        isDemo: true,
        createdAt: daysAgoISO(14) + 'T07:10:00.000Z'
      },
      {
        id: fatherId,
        caregiverId,
        fullName: 'Sundaram Ayya',
        relationship: 'Father',
        age: 76,
        gender: 'Male',
        mobileNumber: '+91 98401 33344',
        preferredLanguage: 'hi-IN',
        location: 'Varanasi, Uttar Pradesh',
        address: '28 Lanka Colony, Varanasi 221005',
        photoUrl: '',
        medicalConditions: ['Hypertension', 'Cardiac Care'],
        livingArrangement: 'With family',
        reminderPreferences: { voiceSpeed: 0.9, autoSpeak: true },
        isActive: true,
        isDemo: true,
        createdAt: daysAgoISO(14) + 'T07:15:00.000Z'
      }
    ],
    prescriptions: [
      {
        id: 'rx-demo-1',
        parentId: motherId,
        caregiverId,
        fileName: 'Meenakshi_Clinic_Diabetes_Rx.txt',
        fileUrl: '',
        fileType: 'text/plain',
        notes: 'Dr. R. Soundararajan prescription for Diabetes & BP maintenance',
        ocrExtractedText: 'Metformin 500mg - 1 tablet after breakfast & dinner; Amlodipine 5mg - 1 tablet after lunch',
        ocrMedicines: [
          { name: 'Sugar Tablet (Metformin)', strength: '500mg', dosage: '1 tablet', foodInstruction: 'After food', frequency: 'Twice daily' },
          { name: 'BP Tablet (Amlodipine)', strength: '5mg', dosage: '1 tablet', foodInstruction: 'After food', frequency: 'Daily' }
        ],
        verified: true,
        verifiedAt: daysAgoISO(14) + 'T07:20:00.000Z',
        isDemo: true,
        uploadedAt: daysAgoISO(14) + 'T07:18:00.000Z'
      }
    ],
    medicines: [
      {
        id: medM1,
        parentId: motherId,
        caregiverId,
        name: 'Sugar Tablet (Metformin)',
        category: 'Diabetes',
        strength: '500mg',
        dosage: '1 tablet',
        color: 'White Oval',
        description: 'Blood glucose control tablet',
        foodInstruction: 'After food',
        frequency: 'Daily',
        startDate: daysAgoISO(30),
        endDate: '',
        prescriptionId: 'rx-demo-1',
        additionalInstructions: 'Take with a full glass of water after breakfast. Never on an empty stomach.',
        status: 'active',
        verifiedAgainstPrescription: true,
        isDemo: true,
        createdAt: daysAgoISO(14) + 'T07:22:00.000Z'
      },
      {
        id: medM2,
        parentId: motherId,
        caregiverId,
        name: 'BP Tablet (Amlodipine)',
        category: 'Blood Pressure',
        strength: '5mg',
        dosage: '1 tablet',
        color: 'White Round',
        description: 'Blood pressure control',
        foodInstruction: 'After food',
        frequency: 'Daily',
        startDate: daysAgoISO(30),
        endDate: '',
        prescriptionId: 'rx-demo-1',
        additionalInstructions: 'Take after lunch with lukewarm water.',
        status: 'active',
        verifiedAgainstPrescription: true,
        isDemo: true,
        createdAt: daysAgoISO(14) + 'T07:24:00.000Z'
      },
      {
        id: medM3,
        parentId: motherId,
        caregiverId,
        name: 'Night Sugar Tablet (Metformin)',
        category: 'Diabetes',
        strength: '500mg',
        dosage: '1 tablet',
        color: 'White Oval',
        description: 'Evening glycemic control',
        foodInstruction: 'After food',
        frequency: 'Daily',
        startDate: daysAgoISO(30),
        endDate: '',
        prescriptionId: 'rx-demo-1',
        additionalInstructions: 'Take right after dinner.',
        status: 'active',
        verifiedAgainstPrescription: true,
        isDemo: true,
        createdAt: daysAgoISO(14) + 'T07:25:00.000Z'
      },
      {
        id: medF1,
        parentId: fatherId,
        caregiverId,
        name: 'BP Tablet (Telmisartan)',
        category: 'Blood Pressure',
        strength: '40mg',
        dosage: '1 tablet',
        color: 'Yellow',
        description: 'Morning antihypertensive',
        foodInstruction: 'After food',
        frequency: 'Daily',
        startDate: daysAgoISO(30),
        endDate: '',
        prescriptionId: '',
        additionalInstructions: 'Take at the same time each morning.',
        status: 'active',
        verifiedAgainstPrescription: true,
        isDemo: true,
        createdAt: daysAgoISO(14) + 'T07:28:00.000Z'
      },
      {
        id: medF2,
        parentId: fatherId,
        caregiverId,
        name: 'Heart Tablet (Atorvastatin)',
        category: 'Cardiac Care',
        strength: '10mg',
        dosage: '1 tablet',
        color: 'Pink',
        description: 'Cholesterol & cardiac protection',
        foodInstruction: 'After food',
        frequency: 'Daily',
        startDate: daysAgoISO(30),
        endDate: '',
        prescriptionId: '',
        additionalInstructions: 'Take after dinner.',
        status: 'active',
        verifiedAgainstPrescription: true,
        isDemo: true,
        createdAt: daysAgoISO(14) + 'T07:30:00.000Z'
      }
    ],
    reminder_schedules: [
      {
        id: remM1,
        parentId: motherId,
        medicineId: medM1,
        caregiverId,
        reminderTime: '08:00 AM',
        scheduleType: 'Morning',
        frequency: 'Daily',
        daysOfWeek: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        startDate: daysAgoISO(30),
        endDate: '',
        foodInstructions: 'After food',
        preferredLanguage: 'ta-IN',
        status: 'active',
        lastTriggeredAt: `${today}T08:00:00.000Z`,
        manualTriggerQueuedAt: null,
        isDemo: true,
        createdAt: daysAgoISO(14) + 'T07:32:00.000Z'
      },
      {
        id: remM2,
        parentId: motherId,
        medicineId: medM2,
        caregiverId,
        reminderTime: '02:00 PM',
        scheduleType: 'Afternoon',
        frequency: 'Daily',
        daysOfWeek: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        startDate: daysAgoISO(30),
        endDate: '',
        foodInstructions: 'After food',
        preferredLanguage: 'ta-IN',
        status: 'active',
        lastTriggeredAt: null,
        manualTriggerQueuedAt: null,
        isDemo: true,
        createdAt: daysAgoISO(14) + 'T07:33:00.000Z'
      },
      {
        id: remM3,
        parentId: motherId,
        medicineId: medM3,
        caregiverId,
        reminderTime: '08:30 PM',
        scheduleType: 'Night',
        frequency: 'Daily',
        daysOfWeek: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        startDate: daysAgoISO(30),
        endDate: '',
        foodInstructions: 'After food',
        preferredLanguage: 'ta-IN',
        status: 'paused',
        lastTriggeredAt: null,
        manualTriggerQueuedAt: null,
        isDemo: true,
        createdAt: daysAgoISO(14) + 'T07:34:00.000Z'
      },
      {
        id: remF1,
        parentId: fatherId,
        medicineId: medF1,
        caregiverId,
        reminderTime: '09:00 AM',
        scheduleType: 'Morning',
        frequency: 'Daily',
        daysOfWeek: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        startDate: daysAgoISO(30),
        endDate: '',
        foodInstructions: 'After food',
        preferredLanguage: 'hi-IN',
        status: 'active',
        lastTriggeredAt: `${today}T09:00:00.000Z`,
        manualTriggerQueuedAt: null,
        isDemo: true,
        createdAt: daysAgoISO(14) + 'T07:35:00.000Z'
      },
      {
        id: remF2,
        parentId: fatherId,
        medicineId: medF2,
        caregiverId,
        reminderTime: '08:00 PM',
        scheduleType: 'Night',
        frequency: 'Daily',
        daysOfWeek: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        startDate: daysAgoISO(30),
        endDate: '',
        foodInstructions: 'After food',
        preferredLanguage: 'hi-IN',
        status: 'active',
        lastTriggeredAt: null,
        manualTriggerQueuedAt: null,
        isDemo: true,
        createdAt: daysAgoISO(14) + 'T07:36:00.000Z'
      }
    ],
    dose_logs: doseLogs,
    voice_interactions: [
      {
        id: voiceId1,
        parentId: motherId,
        medicineId: medM1,
        reminderId: remM1,
        caregiverId,
        language: 'ta-IN',
        recognizedText: 'நான் மாத்திரை சாப்பிட்டேன்',
        detectedIntent: 'DOSE_TAKEN',
        spokenResponse: 'நல்லது அம்மா! உங்கள் Sugar Tablet (Metformin) மருந்து எடுத்துக் கொண்டதாக பதிவு செய்யப்பட்டது.',
        confirmationStatus: 'Taken',
        consentGranted: true,
        engine: 'Rule-Engine (Offline Zero-Key)',
        isDemo: true,
        createdAt: `${today}T08:05:00.000Z`
      },
      {
        id: voiceId2,
        parentId: fatherId,
        medicineId: medF1,
        reminderId: remF1,
        caregiverId,
        language: 'hi-IN',
        recognizedText: 'मैंने दवा खा ली',
        detectedIntent: 'DOSE_TAKEN',
        spokenResponse: 'बहुत अच्छा बाबूजी! आपकी BP Tablet (Telmisartan) दवा लेने की पुष्टि दर्ज कर ली गई है।',
        confirmationStatus: 'Taken',
        consentGranted: true,
        engine: 'Rule-Engine (Offline Zero-Key)',
        isDemo: true,
        createdAt: `${today}T09:07:00.000Z`
      },
      {
        id: voiceId3,
        parentId: motherId,
        medicineId: medM2,
        reminderId: remM2,
        caregiverId,
        language: 'en-IN',
        recognizedText: 'I feel a little dizzy today',
        detectedIntent: 'REPORT_SYMPTOM',
        spokenResponse: 'Amma, please sit down calmly. I have logged an urgent health alert for your family.',
        confirmationStatus: 'Health Alert Logged',
        consentGranted: true,
        engine: 'Rule-Engine Safety Guard (Offline Zero-Key)',
        isDemo: true,
        createdAt: `${today}T09:42:00.000Z`
      }
    ],
    health_alerts: [
      {
        id: 'alert-demo-1',
        parentId: motherId,
        caregiverId,
        voiceInteractionId: voiceId3,
        symptom: 'Dizziness reported ("I feel a little dizzy today")',
        severity: 'warning',
        status: 'open',
        guidanceNote: 'Monitor hydration and blood pressure. If dizziness persists or worsens, seek immediate medical assistance.',
        acknowledgedAt: null,
        resolvedAt: null,
        isDemo: true,
        createdAt: `${today}T09:42:00.000Z`
      }
    ],
    emergency_contacts: [
      {
        id: 'contact-demo-1',
        parentId: motherId,
        caregiverId,
        name: 'Lakshmi Narayanan',
        relationshipType: 'Emergency neighbour',
        phone: '+91 94431 55678',
        notes: 'Lives next door at Flat 2B; holds spare house key.',
        isPrimary: true,
        isDemo: true,
        createdAt: daysAgoISO(14) + 'T07:40:00.000Z'
      },
      {
        id: 'contact-demo-2',
        parentId: motherId,
        caregiverId,
        name: 'Dr. R. Soundararajan',
        relationshipType: 'Doctor',
        phone: '+91 94432 10987',
        notes: 'Meenakshi Health Clinic, Madurai',
        isPrimary: false,
        isDemo: true,
        createdAt: daysAgoISO(14) + 'T07:41:00.000Z'
      },
      {
        id: 'contact-demo-3',
        parentId: fatherId,
        caregiverId,
        name: 'Priya Sharma (Sister)',
        relationshipType: 'Secondary family contact',
        phone: '+91 98111 77889',
        notes: 'Lives 15 minutes away in Varanasi',
        isPrimary: true,
        isDemo: true,
        createdAt: daysAgoISO(14) + 'T07:42:00.000Z'
      }
    ],
    notifications: [
      {
        id: 'notif-demo-1',
        caregiverId,
        parentId: motherId,
        type: 'health_alert',
        title: 'Symptom Reported: Dizziness (Demo)',
        message: 'Parvathi Amma reported feeling dizzy via voice at 9:42 AM.',
        isRead: false,
        isDemo: true,
        createdAt: `${today}T09:42:00.000Z`
      },
      {
        id: 'notif-demo-2',
        caregiverId,
        parentId: fatherId,
        type: 'medicine_confirmed',
        title: 'Morning BP Tablet Confirmed (Demo)',
        message: 'Sundaram Ayya confirmed taking BP Tablet (Telmisartan) by voice.',
        isRead: false,
        isDemo: true,
        createdAt: `${today}T09:07:00.000Z`
      },
      {
        id: 'notif-demo-3',
        caregiverId,
        parentId: motherId,
        type: 'medicine_confirmed',
        title: 'Morning Sugar Tablet Confirmed (Demo)',
        message: 'Parvathi Amma confirmed taking Sugar Tablet (Metformin) by voice.',
        isRead: true,
        isDemo: true,
        createdAt: `${today}T08:05:00.000Z`
      }
    ]
  };
}

class DualDatabase {
  constructor() {
    this.data = this.load();
  }

  isSupabaseConfigured() {
    return Boolean(supabase);
  }

  load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        // Ensure all 10 tables exist
        const seed = buildSeedState();
        return { ...seed, ...parsed };
      }
    } catch (err) {
      console.warn('[Dawai Saathi DB] Error reading db.json, resetting:', err.message);
    }
    const fresh = buildSeedState();
    this.save(fresh);
    return fresh;
  }

  save(dataToSave = this.data) {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(dataToSave, null, 2), 'utf-8');
    } catch (err) {
      console.error('[Dawai Saathi DB] Save failed:', err.message);
    }
  }

  // -------------------- AUTH --------------------
  registerCaregiver({ fullName, email, mobileNumber, password }) {
    const normalizedEmail = (email || '').trim().toLowerCase();
    if (!fullName || !normalizedEmail || !password) {
      return { error: 'Full name, email, and password are required.' };
    }
    if (this.data.caregivers.some((c) => c.email === normalizedEmail)) {
      return { error: 'An account with this email already exists.' };
    }

    const caregiver = {
      id: uid('cg'),
      fullName: fullName.trim(),
      email: normalizedEmail,
      mobileNumber: (mobileNumber || '').trim(),
      passwordHash: hashPassword(password),
      preferredLanguage: 'en-IN',
      notificationPreferences: {
        medicineConfirmed: true,
        medicineDelayed: true,
        medicineMissed: true,
        healthAlert: true,
        voiceInteraction: true
      },
      timezone: 'Asia/Kolkata',
      isDemo: false,
      createdAt: new Date().toISOString()
    };

    this.data.caregivers.push(caregiver);
    const session = this.createSession(caregiver.id, true);
    this.save();

    return { caregiver: this.sanitizeCaregiver(caregiver), token: session.token };
  }

  loginCaregiver({ email, password, rememberMe = true }) {
    const normalizedEmail = (email || '').trim().toLowerCase();
    const caregiver = this.data.caregivers.find((c) => c.email === normalizedEmail);
    if (!caregiver || !verifyPassword(password || '', caregiver.passwordHash)) {
      return { error: 'Invalid email or password.' };
    }

    const session = this.createSession(caregiver.id, rememberMe);
    this.save();
    return { caregiver: this.sanitizeCaregiver(caregiver), token: session.token };
  }

  loginDemo() {
    const demo = this.data.caregivers.find((c) => c.isDemo);
    if (!demo) return { error: 'Demo caregiver not available.' };
    const session = this.createSession(demo.id, true);
    this.save();
    return { caregiver: this.sanitizeCaregiver(demo), token: session.token };
  }

  createSession(caregiverId, rememberMe = true) {
    const token = crypto.randomBytes(24).toString('hex');
    const ttlMs = rememberMe ? 30 * 24 * 3600 * 1000 : 24 * 3600 * 1000;
    const session = {
      token,
      caregiverId,
      rememberMe: Boolean(rememberMe),
      expiresAt: new Date(Date.now() + ttlMs).toISOString(),
      createdAt: new Date().toISOString()
    };
    this.data.sessions.push(session);
    return session;
  }

  getCaregiverByToken(token) {
    if (!token) return null;
    const session = this.data.sessions.find((s) => s.token === token);
    if (!session) return null;
    if (new Date(session.expiresAt).getTime() < Date.now()) {
      this.data.sessions = this.data.sessions.filter((s) => s.token !== token);
      this.save();
      return null;
    }
    const caregiver = this.data.caregivers.find((c) => c.id === session.caregiverId);
    return caregiver ? this.sanitizeCaregiver(caregiver) : null;
  }

  logout(token) {
    this.data.sessions = this.data.sessions.filter((s) => s.token !== token);
    this.save();
  }

  updateCaregiverSettings(caregiverId, updates) {
    const cg = this.data.caregivers.find((c) => c.id === caregiverId);
    if (!cg) return null;
    if (updates.fullName) cg.fullName = updates.fullName.trim();
    if (updates.mobileNumber !== undefined) cg.mobileNumber = updates.mobileNumber;
    if (updates.preferredLanguage) cg.preferredLanguage = updates.preferredLanguage;
    if (updates.timezone) cg.timezone = updates.timezone;
    if (updates.notificationPreferences) {
      cg.notificationPreferences = { ...cg.notificationPreferences, ...updates.notificationPreferences };
    }
    if (updates.newPassword && updates.newPassword.length >= 6) {
      cg.passwordHash = hashPassword(updates.newPassword);
    }
    this.save();
    return this.sanitizeCaregiver(cg);
  }

  sanitizeCaregiver(cg) {
    const { passwordHash, ...safe } = cg;
    return safe;
  }

  // -------------------- PARENTS --------------------
  getParents(caregiverId) {
    return this.data.parents.filter((p) => p.caregiverId === caregiverId);
  }

  getParentById(parentId) {
    return this.data.parents.find((p) => p.id === parentId) || null;
  }

  addParent(caregiverId, payload) {
    const parent = {
      id: uid('parent'),
      caregiverId,
      fullName: (payload.fullName || '').trim(),
      relationship: payload.relationship || 'Mother',
      age: Number(payload.age) || 65,
      gender: payload.gender || '',
      mobileNumber: payload.mobileNumber || '',
      preferredLanguage: payload.preferredLanguage || 'ta-IN',
      location: payload.location || '',
      address: payload.address || '',
      photoUrl: payload.photoUrl || '',
      medicalConditions: Array.isArray(payload.medicalConditions)
        ? payload.medicalConditions
        : typeof payload.medicalConditions === 'string' && payload.medicalConditions.trim()
          ? payload.medicalConditions.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
      livingArrangement: payload.livingArrangement || 'Living alone',
      reminderPreferences: payload.reminderPreferences || { voiceSpeed: 0.92, autoSpeak: true },
      isActive: true,
      isDemo: false,
      createdAt: new Date().toISOString()
    };
    this.data.parents.push(parent);
    this.save();
    return parent;
  }

  updateParent(caregiverId, parentId, updates) {
    const parent = this.data.parents.find((p) => p.id === parentId && p.caregiverId === caregiverId);
    if (!parent) return null;
    Object.assign(parent, {
      fullName: updates.fullName !== undefined ? updates.fullName : parent.fullName,
      relationship: updates.relationship !== undefined ? updates.relationship : parent.relationship,
      age: updates.age !== undefined ? Number(updates.age) : parent.age,
      gender: updates.gender !== undefined ? updates.gender : parent.gender,
      mobileNumber: updates.mobileNumber !== undefined ? updates.mobileNumber : parent.mobileNumber,
      preferredLanguage: updates.preferredLanguage !== undefined ? updates.preferredLanguage : parent.preferredLanguage,
      location: updates.location !== undefined ? updates.location : parent.location,
      address: updates.address !== undefined ? updates.address : parent.address,
      photoUrl: updates.photoUrl !== undefined ? updates.photoUrl : parent.photoUrl,
      medicalConditions: updates.medicalConditions !== undefined ? updates.medicalConditions : parent.medicalConditions,
      livingArrangement: updates.livingArrangement !== undefined ? updates.livingArrangement : parent.livingArrangement,
      reminderPreferences: updates.reminderPreferences !== undefined ? { ...parent.reminderPreferences, ...updates.reminderPreferences } : parent.reminderPreferences,
      isActive: updates.isActive !== undefined ? Boolean(updates.isActive) : parent.isActive
    });
    this.save();
    return parent;
  }

  // -------------------- MEDICINES --------------------
  getMedicines(caregiverId, parentId = null) {
    return this.data.medicines.filter(
      (m) => m.caregiverId === caregiverId && (!parentId || m.parentId === parentId)
    );
  }

  addMedicine(caregiverId, payload) {
    const med = {
      id: uid('med'),
      parentId: payload.parentId,
      caregiverId,
      name: (payload.name || '').trim(),
      category: payload.category || 'General',
      strength: payload.strength || '',
      dosage: payload.dosage || '1 tablet',
      color: payload.color || '',
      description: payload.description || '',
      foodInstruction: payload.foodInstruction || 'After food',
      frequency: payload.frequency || 'Daily',
      startDate: payload.startDate || todayISO(),
      endDate: payload.endDate || '',
      prescriptionId: payload.prescriptionId || '',
      prescriptionFileName: payload.prescriptionFileName || '',
      prescriptionFileUrl: payload.prescriptionFileUrl || '',
      additionalInstructions: payload.additionalInstructions || '',
      status: 'active',
      verifiedAgainstPrescription: Boolean(payload.verifiedAgainstPrescription ?? true),
      isDemo: false,
      createdAt: new Date().toISOString()
    };
    this.data.medicines.push(med);
    this.save();
    return med;
  }

  updateMedicine(caregiverId, medId, updates) {
    const med = this.data.medicines.find((m) => m.id === medId && m.caregiverId === caregiverId);
    if (!med) return null;
    const allowed = [
      'parentId', 'name', 'category', 'strength', 'dosage', 'color', 'description',
      'foodInstruction', 'frequency', 'startDate', 'endDate', 'prescriptionId',
      'prescriptionFileName', 'prescriptionFileUrl',
      'additionalInstructions', 'status', 'verifiedAgainstPrescription'
    ];
    for (const key of allowed) {
      if (updates[key] !== undefined) med[key] = updates[key];
    }
    this.save();
    return med;
  }

  deleteMedicine(caregiverId, medId) {
    const before = this.data.medicines.length;
    this.data.medicines = this.data.medicines.filter((m) => !(m.id === medId && m.caregiverId === caregiverId));
    this.data.reminder_schedules = this.data.reminder_schedules.filter(
      (r) => !(r.medicineId === medId && r.caregiverId === caregiverId)
    );
    this.save();
    return this.data.medicines.length < before;
  }

  // -------------------- PRESCRIPTIONS --------------------
  getPrescriptions(caregiverId, parentId = null) {
    return this.data.prescriptions
      .filter((p) => p.caregiverId === caregiverId && (!parentId || p.parentId === parentId))
      .sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  }

  addPrescription(caregiverId, payload) {
    const rx = {
      id: uid('rx'),
      parentId: payload.parentId,
      caregiverId,
      fileName: payload.fileName,
      fileUrl: payload.fileUrl || '',
      fileType: payload.fileType || 'application/octet-stream',
      notes: payload.notes || '',
      ocrExtractedText: payload.ocrExtractedText || '',
      ocrMedicines: Array.isArray(payload.ocrMedicines) ? payload.ocrMedicines : [],
      verified: Boolean(payload.verified),
      verifiedAt: payload.verified ? new Date().toISOString() : null,
      isDemo: false,
      uploadedAt: new Date().toISOString()
    };
    this.data.prescriptions.unshift(rx);
    this.save();
    return rx;
  }

  verifyPrescription(caregiverId, rxId, { ocrMedicines, notes, createMedicines = false }) {
    const rx = this.data.prescriptions.find((r) => r.id === rxId && r.caregiverId === caregiverId);
    if (!rx) return null;
    if (Array.isArray(ocrMedicines)) rx.ocrMedicines = ocrMedicines;
    if (notes !== undefined) rx.notes = notes;
    rx.verified = true;
    rx.verifiedAt = new Date().toISOString();

    const createdMeds = [];
    if (createMedicines && Array.isArray(rx.ocrMedicines)) {
      for (const item of rx.ocrMedicines) {
        if (item.name && item.name.trim()) {
          createdMeds.push(this.addMedicine(caregiverId, {
            parentId: rx.parentId,
            name: item.name,
            strength: item.strength || '',
            dosage: item.dosage || '1 tablet',
            foodInstruction: item.foodInstruction || 'After food',
            frequency: item.frequency || 'Daily',
            prescriptionId: rx.id,
            additionalInstructions: item.additionalInstructions || 'Verified from uploaded prescription',
            verifiedAgainstPrescription: true
          }));
        }
      }
    }

    this.save();
    return { prescription: rx, createdMedicines: createdMeds };
  }

  // -------------------- REMINDER SCHEDULES --------------------
  getReminders(caregiverId, parentId = null) {
    return this.data.reminder_schedules.filter(
      (r) => r.caregiverId === caregiverId && (!parentId || r.parentId === parentId)
    );
  }

  addReminder(caregiverId, payload) {
    const parent = this.data.parents.find((p) => p.id === payload.parentId && p.caregiverId === caregiverId);
    const med = this.data.medicines.find((m) => m.id === payload.medicineId && m.caregiverId === caregiverId);
    if (!parent || !med) return null;

    const reminder = {
      id: uid('rem'),
      parentId: parent.id,
      medicineId: med.id,
      caregiverId,
      reminderTime: payload.reminderTime || '08:00 AM',
      scheduleType: payload.scheduleType || 'Morning',
      frequency: payload.frequency || 'Daily',
      daysOfWeek: Array.isArray(payload.daysOfWeek) && payload.daysOfWeek.length > 0
        ? payload.daysOfWeek
        : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      startDate: payload.startDate || todayISO(),
      endDate: payload.endDate || '',
      foodInstructions: payload.foodInstructions || med.foodInstruction || 'After food',
      preferredLanguage: payload.preferredLanguage || parent.preferredLanguage || 'ta-IN',
      status: 'active',
      lastTriggeredAt: null,
      manualTriggerQueuedAt: null,
      isDemo: false,
      createdAt: new Date().toISOString()
    };
    this.data.reminder_schedules.push(reminder);

    // Ensure today's pending dose log exists so both timeline & voice screen stay synchronized
    const today = todayISO();
    const existingDose = this.data.dose_logs.find(
      (d) => d.date === today && d.reminderId === reminder.id
    );
    if (!existingDose) {
      this.data.dose_logs.push({
        id: uid('dose'),
        parentId: parent.id,
        medicineId: med.id,
        reminderId: reminder.id,
        caregiverId,
        date: today,
        scheduledTime: reminder.reminderTime,
        status: 'pending',
        takenAt: null,
        reportedVia: 'scheduled',
        note: `${med.foodInstruction} · Scheduled via reminder`,
        isDemo: false,
        createdAt: new Date().toISOString()
      });
    }

    this.save();
    return reminder;
  }

  updateReminder(caregiverId, remId, updates) {
    const rem = this.data.reminder_schedules.find((r) => r.id === remId && r.caregiverId === caregiverId);
    if (!rem) return null;
    const allowed = [
      'reminderTime', 'scheduleType', 'frequency', 'daysOfWeek', 'startDate',
      'endDate', 'foodInstructions', 'preferredLanguage', 'status'
    ];
    for (const key of allowed) {
      if (updates[key] !== undefined) rem[key] = updates[key];
    }
    this.save();
    return rem;
  }

  deleteReminder(caregiverId, remId) {
    const before = this.data.reminder_schedules.length;
    this.data.reminder_schedules = this.data.reminder_schedules.filter(
      (r) => !(r.id === remId && r.caregiverId === caregiverId)
    );
    this.save();
    return this.data.reminder_schedules.length < before;
  }

  triggerTestReminder(caregiverId, remId) {
    const rem = this.data.reminder_schedules.find((r) => r.id === remId && r.caregiverId === caregiverId);
    if (!rem) return null;
    const now = new Date().toISOString();
    rem.lastTriggeredAt = now;
    rem.manualTriggerQueuedAt = now;
    this.save();
    return rem;
  }

  // -------------------- VOICE & SHARED SYNC --------------------
  getParentVoiceContext(parentId = null, caregiverId = null) {
    let parent = null;
    if (parentId) {
      parent = this.data.parents.find((p) => p.id === parentId && p.isActive);
    } else if (caregiverId) {
      parent = this.data.parents.find((p) => p.caregiverId === caregiverId && p.isActive) || null;
    }
    if (!parent) {
      parent = this.data.parents.find((p) => p.isDemo && p.isActive) || this.data.parents.find((p) => p.isActive) || null;
    }
    if (!parent) return null;

    this.ensureTodayDosesForCaregiver(parent.caregiverId);
    const ownerParents = this.data.parents.filter((p) => p.caregiverId === parent.caregiverId && p.isActive);
    const medicines = this.data.medicines.filter((m) => m.parentId === parent.id && m.status === 'active');
    const reminders = this.data.reminder_schedules.filter((r) => r.parentId === parent.id && r.status === 'active');
    const today = todayISO();
    const todayDoses = this.data.dose_logs
      .filter((d) => d.parentId === parent.id && d.date === today)
      .map((d) => {
        const med = medicines.find((m) => m.id === d.medicineId);
        return {
          ...d,
          medicineName: med ? med.name : 'Medicine',
          strength: med ? med.strength : '',
          foodInstruction: med ? med.foodInstruction : ''
        };
      });

    // Pick queued manual trigger first, else first pending dose's reminder, else first active reminder
    let activeReminder = reminders
      .filter((r) => r.manualTriggerQueuedAt)
      .sort((a, b) => new Date(b.manualTriggerQueuedAt) - new Date(a.manualTriggerQueuedAt))[0] || null;

    if (!activeReminder) {
      const pendingDose = todayDoses.find((d) => d.status === 'pending');
      if (pendingDose) {
        activeReminder = reminders.find((r) => r.id === pendingDose.reminderId) || reminders.find((r) => r.medicineId === pendingDose.medicineId) || null;
      }
    }
    if (!activeReminder) {
      activeReminder = reminders[0] || null;
    }

    const activeMedicine = activeReminder
      ? medicines.find((m) => m.id === activeReminder.medicineId) || medicines[0] || null
      : medicines[0] || null;

    const recentInteractions = this.data.voice_interactions
      .filter((v) => v.parentId === parent.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 8);

    const contacts = this.data.emergency_contacts.filter((c) => c.parentId === parent.id);

    return {
      parent,
      availableParents: ownerParents,
      medicines,
      reminders,
      todayDoses,
      activeReminder,
      activeMedicine,
      recentInteractions,
      emergencyContacts: contacts
    };
  }

  clearManualTrigger(reminderId) {
    const rem = this.data.reminder_schedules.find((r) => r.id === reminderId);
    if (rem) {
      rem.manualTriggerQueuedAt = null;
      this.save();
    }
  }

  recordVoiceSubmission({
    parentId,
    medicineId,
    reminderId,
    language,
    recognizedText,
    detectedIntent,
    spokenResponse,
    confirmationStatus,
    consentGranted = true,
    engine = 'Rule-Engine (Offline Zero-Key)',
    severity = 'warning'
  }) {
    const parent = this.getParentById(parentId);
    if (!parent) return null;
    const caregiverId = parent.caregiverId;
    const today = todayISO();

    // Clear queued test trigger once answered
    if (reminderId) {
      const rem = this.data.reminder_schedules.find((r) => r.id === reminderId);
      if (rem) rem.manualTriggerQueuedAt = null;
    }

    const med = medicineId
      ? this.data.medicines.find((m) => m.id === medicineId)
      : this.data.medicines.find((m) => m.parentId === parent.id && m.status === 'active');

    const interaction = {
      id: uid('voice'),
      parentId: parent.id,
      medicineId: med ? med.id : null,
      reminderId: reminderId || null,
      caregiverId,
      language,
      recognizedText: consentGranted ? recognizedText : '[Transcript omitted per privacy setting]',
      detectedIntent,
      spokenResponse,
      confirmationStatus,
      consentGranted: Boolean(consentGranted),
      engine,
      isDemo: false,
      createdAt: new Date().toISOString()
    };
    this.data.voice_interactions.unshift(interaction);

    // Update or create today's dose_log based on intent
    let updatedDose = null;
    const doseStatusMap = {
      DOSE_TAKEN: 'taken',
      DELAY_REQUESTED: 'delayed',
      FOOD_NOT_EATEN: 'delayed',
      DOSE_NOT_TAKEN: 'not_taken'
    };

    if (doseStatusMap[detectedIntent] && med) {
      const targetStatus = doseStatusMap[detectedIntent];
      let dose = this.data.dose_logs.find(
        (d) => d.date === today && d.parentId === parent.id && (reminderId ? d.reminderId === reminderId : d.medicineId === med.id)
      );
      if (dose) {
        dose.status = targetStatus;
        dose.takenAt = targetStatus === 'taken' ? new Date().toISOString() : null;
        dose.reportedVia = 'voice';
        dose.note = `Voice: "${recognizedText}"`;
      } else {
        const rem = reminderId ? this.data.reminder_schedules.find((r) => r.id === reminderId) : null;
        dose = {
          id: uid('dose'),
          parentId: parent.id,
          medicineId: med.id,
          reminderId: reminderId || null,
          caregiverId,
          date: today,
          scheduledTime: rem ? rem.reminderTime : 'Today',
          status: targetStatus,
          takenAt: targetStatus === 'taken' ? new Date().toISOString() : null,
          reportedVia: 'voice',
          note: `Voice: "${recognizedText}"`,
          isDemo: false,
          createdAt: new Date().toISOString()
        };
        this.data.dose_logs.push(dose);
      }
      updatedDose = dose;
    }

    // Create health alert if symptom reported
    let createdAlert = null;
    if (detectedIntent === 'REPORT_SYMPTOM') {
      createdAlert = {
        id: uid('alert'),
        parentId: parent.id,
        caregiverId,
        voiceInteractionId: interaction.id,
        symptom: recognizedText,
        severity: severity === 'critical' ? 'critical' : 'warning',
        status: 'open',
        guidanceNote: severity === 'critical'
          ? 'Serious symptom reported. Seek immediate medical assistance or contact emergency services right away.'
          : 'Symptom reported via voice. Contact parent to check on them and seek medical advice if symptoms persist.',
        acknowledgedAt: null,
        resolvedAt: null,
        isDemo: false,
        createdAt: new Date().toISOString()
      };
      this.data.health_alerts.unshift(createdAlert);
    }

    // Create in-app notification for caregiver
    const notifMap = {
      DOSE_TAKEN: {
        type: 'medicine_confirmed',
        title: `${parent.fullName} took ${med ? med.name : 'medicine'}`,
        message: `Confirmed via voice: "${recognizedText}"`
      },
      DELAY_REQUESTED: {
        type: 'medicine_delayed',
        title: `${parent.fullName} delayed ${med ? med.name : 'medicine'}`,
        message: `Requested delay via voice: "${recognizedText}"`
      },
      FOOD_NOT_EATEN: {
        type: 'medicine_delayed',
        title: `${parent.fullName} hasn't eaten yet`,
        message: `Advised to eat before taking ${med ? med.name : 'medicine'}.`
      },
      DOSE_NOT_TAKEN: {
        type: 'medicine_missed',
        title: `${parent.fullName} has not taken ${med ? med.name : 'medicine'}`,
        message: `Voice response: "${recognizedText}"`
      },
      REPORT_SYMPTOM: {
        type: 'health_alert',
        title: `Health Alert: ${parent.fullName} reported a symptom`,
        message: `Reported: "${recognizedText}". Please check immediately.`
      }
    };

    const notifInfo = notifMap[detectedIntent] || {
      type: 'voice_interaction',
      title: `Voice interaction from ${parent.fullName}`,
      message: `Spoke: "${recognizedText}"`
    };

    const notification = {
      id: uid('notif'),
      caregiverId,
      parentId: parent.id,
      type: notifInfo.type,
      title: notifInfo.title,
      message: notifInfo.message,
      isRead: false,
      isDemo: false,
      createdAt: new Date().toISOString()
    };
    this.data.notifications.unshift(notification);

    this.save();
    return { interaction, updatedDose, createdAlert, notification };
  }

  // -------------------- ALERTS & CONTACTS --------------------
  getAlerts(caregiverId, parentId = null) {
    return this.data.health_alerts
      .filter((a) => a.caregiverId === caregiverId && (!parentId || a.parentId === parentId))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  createManualAlert(caregiverId, { parentId, symptom, severity = 'warning' }) {
    const alert = {
      id: uid('alert'),
      parentId,
      caregiverId,
      voiceInteractionId: null,
      symptom,
      severity,
      status: 'open',
      guidanceNote: severity === 'critical'
        ? 'Serious symptom logged. Seek immediate medical assistance.'
        : 'Monitor parent closely and seek medical guidance if symptoms continue.',
      acknowledgedAt: null,
      resolvedAt: null,
      isDemo: false,
      createdAt: new Date().toISOString()
    };
    this.data.health_alerts.unshift(alert);
    this.data.notifications.unshift({
      id: uid('notif'),
      caregiverId,
      parentId,
      type: 'health_alert',
      title: 'New Health Alert Logged',
      message: symptom,
      isRead: false,
      isDemo: false,
      createdAt: new Date().toISOString()
    });
    this.save();
    return alert;
  }

  updateAlertStatus(caregiverId, alertId, status) {
    const alert = this.data.health_alerts.find((a) => a.id === alertId && a.caregiverId === caregiverId);
    if (!alert) return null;
    alert.status = status;
    if (status === 'acknowledged' && !alert.acknowledgedAt) {
      alert.acknowledgedAt = new Date().toISOString();
    }
    if (status === 'resolved') {
      if (!alert.acknowledgedAt) alert.acknowledgedAt = new Date().toISOString();
      alert.resolvedAt = new Date().toISOString();
    }
    this.save();
    return alert;
  }

  getEmergencyContacts(caregiverId, parentId = null) {
    return this.data.emergency_contacts.filter(
      (c) => c.caregiverId === caregiverId && (!parentId || c.parentId === parentId)
    );
  }

  addEmergencyContact(caregiverId, payload) {
    const contact = {
      id: uid('ec'),
      parentId: payload.parentId,
      caregiverId,
      name: (payload.name || '').trim(),
      relationshipType: payload.relationshipType || 'Secondary family contact',
      phone: (payload.phone || '').trim(),
      notes: payload.notes || '',
      isPrimary: Boolean(payload.isPrimary),
      isDemo: false,
      createdAt: new Date().toISOString()
    };
    this.data.emergency_contacts.push(contact);
    this.save();
    return contact;
  }

  deleteEmergencyContact(caregiverId, contactId) {
    const before = this.data.emergency_contacts.length;
    this.data.emergency_contacts = this.data.emergency_contacts.filter(
      (c) => !(c.id === contactId && c.caregiverId === caregiverId)
    );
    this.save();
    return this.data.emergency_contacts.length < before;
  }

  // -------------------- VOICE HISTORY & NOTIFICATIONS --------------------
  getVoiceHistory(caregiverId, parentId = null) {
    return this.data.voice_interactions
      .filter((v) => v.caregiverId === caregiverId && (!parentId || v.parentId === parentId))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  getNotifications(caregiverId) {
    return this.data.notifications
      .filter((n) => n.caregiverId === caregiverId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  markNotificationRead(caregiverId, notifId) {
    if (notifId === 'all') {
      this.data.notifications.forEach((n) => {
        if (n.caregiverId === caregiverId) n.isRead = true;
      });
      this.save();
      return true;
    }
    const notif = this.data.notifications.find((n) => n.id === notifId && n.caregiverId === caregiverId);
    if (!notif) return false;
    notif.isRead = true;
    this.save();
    return true;
  }

  // -------------------- DASHBOARD & REPORTS --------------------
  ensureTodayDosesForCaregiver(caregiverId) {
    const today = todayISO();
    const activeReminders = this.data.reminder_schedules.filter(
      (r) => r.caregiverId === caregiverId && r.status === 'active'
    );
    let changed = false;
    for (const rem of activeReminders) {
      const exists = this.data.dose_logs.some((d) => d.date === today && d.reminderId === rem.id);
      if (!exists) {
        const med = this.data.medicines.find((m) => m.id === rem.medicineId);
        if (med && med.status === 'active') {
          this.data.dose_logs.push({
            id: uid('dose'),
            parentId: rem.parentId,
            medicineId: rem.medicineId,
            reminderId: rem.id,
            caregiverId,
            date: today,
            scheduledTime: rem.reminderTime,
            status: 'pending',
            takenAt: null,
            reportedVia: 'scheduled',
            note: `${rem.foodInstructions} · Scheduled`,
            isDemo: rem.isDemo,
            createdAt: new Date().toISOString()
          });
          changed = true;
        }
      }
    }
    if (changed) this.save();
  }

  getDashboardOverview(caregiverId) {
    this.ensureTodayDosesForCaregiver(caregiverId);
    const today = todayISO();
    const parents = this.getParents(caregiverId).filter((p) => p.isActive);
    const medicines = this.getMedicines(caregiverId);
    const todayDoses = this.data.dose_logs.filter((d) => d.caregiverId === caregiverId && d.date === today);
    const alerts = this.getAlerts(caregiverId);
    const openAlerts = alerts.filter((a) => a.status !== 'resolved');
    const voiceHistory = this.getVoiceHistory(caregiverId);

    const takenToday = todayDoses.filter((d) => d.status === 'taken').length;
    const pendingToday = todayDoses.filter((d) => d.status === 'pending' || d.status === 'delayed').length;
    const missedToday = todayDoses.filter((d) => d.status === 'missed' || d.status === 'not_taken').length;

    const parentSummaries = parents.map((p) => {
      const pDoses = todayDoses.filter((d) => d.parentId === p.id);
      const pTaken = pDoses.filter((d) => d.status === 'taken').length;
      const pPending = pDoses.filter((d) => d.status === 'pending' || d.status === 'delayed').length;
      const pAdherence = pDoses.length > 0 ? Math.round((pTaken / pDoses.length) * 100) : 100;
      const lastVoice = voiceHistory.find((v) => v.parentId === p.id) || null;
      return {
        ...p,
        todayTotal: pDoses.length,
        todayTaken: pTaken,
        todayPending: pPending,
        todayAdherence: pAdherence,
        lastVoiceInteraction: lastVoice
      };
    });

    const timeline = todayDoses.map((d) => {
      const parent = parents.find((p) => p.id === d.parentId);
      const med = medicines.find((m) => m.id === d.medicineId);
      return {
        ...d,
        parentName: parent ? parent.fullName : 'Parent',
        relationship: parent ? parent.relationship : '',
        medicineName: med ? med.name : 'Medicine'
      };
    });

    // Recent activity combining voice interactions, dose events, and alerts
    const recentActivity = voiceHistory.slice(0, 10).map((v) => {
      const parent = parents.find((p) => p.id === v.parentId);
      const med = medicines.find((m) => m.id === v.medicineId);
      return {
        id: v.id,
        type: 'voice',
        parentId: v.parentId,
        parentName: parent ? parent.fullName : 'Parent',
        medicineName: med ? med.name : 'General',
        recognizedText: v.recognizedText,
        detectedIntent: v.detectedIntent,
        confirmationStatus: v.confirmationStatus,
        isDemo: v.isDemo,
        createdAt: v.createdAt
      };
    });

    return {
      metrics: {
        totalParents: parents.length,
        scheduledToday: todayDoses.length,
        takenToday,
        pendingToday,
        missedToday,
        activeAlerts: openAlerts.length
      },
      parents: parentSummaries,
      timeline,
      recentActivity
    };
  }

  getReports(caregiverId, range = 'weekly') {
    this.ensureTodayDosesForCaregiver(caregiverId);
    const daysCount = range === 'daily' ? 1 : range === 'monthly' ? 30 : 7;
    const dates = [];
    for (let i = daysCount - 1; i >= 0; i--) {
      dates.push(daysAgoISO(i));
    }

    const parents = this.getParents(caregiverId);
    const medicines = this.getMedicines(caregiverId);
    const logs = this.data.dose_logs.filter((d) => d.caregiverId === caregiverId && dates.includes(d.date));
    const alerts = this.getAlerts(caregiverId).filter((a) => dates.includes(a.createdAt.split('T')[0]));

    const total = logs.length;
    const taken = logs.filter((d) => d.status === 'taken').length;
    const pending = logs.filter((d) => d.status === 'pending' || d.status === 'delayed').length;
    const missed = logs.filter((d) => d.status === 'missed' || d.status === 'not_taken').length;
    const adherenceRate = total > 0 ? Math.round((taken / total) * 100) : 0;

    const dailySeries = dates.map((date) => {
      const dayLogs = logs.filter((l) => l.date === date);
      const dayTaken = dayLogs.filter((l) => l.status === 'taken').length;
      const dayMissed = dayLogs.filter((l) => l.status === 'missed' || l.status === 'not_taken').length;
      const dayPending = dayLogs.filter((l) => l.status === 'pending' || l.status === 'delayed').length;
      return {
        date: date.slice(5),
        fullDate: date,
        total: dayLogs.length,
        taken: dayTaken,
        missed: dayMissed,
        pending: dayPending,
        adherence: dayLogs.length > 0 ? Math.round((dayTaken / dayLogs.length) * 100) : 0
      };
    });

    const parentComparison = parents.map((p) => {
      const pLogs = logs.filter((l) => l.parentId === p.id);
      const pTaken = pLogs.filter((l) => l.status === 'taken').length;
      const pMissed = pLogs.filter((l) => l.status === 'missed' || l.status === 'not_taken').length;
      return {
        parentId: p.id,
        parentName: p.fullName,
        relationship: p.relationship,
        total: pLogs.length,
        taken: pTaken,
        missed: pMissed,
        adherence: pLogs.length > 0 ? Math.round((pTaken / pLogs.length) * 100) : 0
      };
    });

    const medicinePerformance = medicines.map((m) => {
      const mLogs = logs.filter((l) => l.medicineId === m.id);
      const mTaken = mLogs.filter((l) => l.status === 'taken').length;
      const mMissed = mLogs.filter((l) => l.status === 'missed' || l.status === 'not_taken').length;
      const parent = parents.find((p) => p.id === m.parentId);
      return {
        medicineId: m.id,
        medicineName: m.name,
        parentName: parent ? parent.fullName : '',
        total: mLogs.length,
        taken: mTaken,
        missed: mMissed,
        adherence: mLogs.length > 0 ? Math.round((mTaken / mLogs.length) * 100) : 0
      };
    });

    return {
      range,
      note: 'All statistics are calculated from stored parent-reported intake records.',
      summary: { total, taken, pending, missed, adherenceRate },
      dailySeries,
      parentComparison,
      medicinePerformance,
      missedLogs: logs.filter((l) => l.status === 'missed' || l.status === 'not_taken').map((l) => ({
        ...l,
        parentName: parents.find((p) => p.id === l.parentId)?.fullName || 'Parent',
        medicineName: medicines.find((m) => m.id === l.medicineId)?.name || 'Medicine'
      })),
      alertHistory: alerts.map((a) => ({
        ...a,
        parentName: parents.find((p) => p.id === a.parentId)?.fullName || 'Parent'
      }))
    };
  }
}

module.exports = new DualDatabase();
