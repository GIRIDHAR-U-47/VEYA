const fs = require('fs');
const os = require('os');
const path = require('path');

const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const BUNDLED_DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_DIR = IS_SERVERLESS ? path.join(os.tmpdir(), 'veya-data') : BUNDLED_DATA_DIR;
const ROOMS_FILE = path.join(DATA_DIR, 'sync-rooms.json');

try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch (err) {
  console.warn('[VEYA Sync] Directory init warning:', err.message);
}

function formatNowTime() {
  return new Date().toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function createInitialMedicines() {
  return [
    {
      id: 'med-1',
      name: 'Pantoprazole 40mg',
      strength: '40mg',
      dosage: '1 Tablet',
      time: '07:30 AM',
      rawTime24: '07:30',
      category: 'Morning',
      instructions: 'Take 30 mins before breakfast with plain water',
      foodTiming: 'before_food',
      doctorNote: 'Stomach & acidity protection',
      status: 'taken',
      takenAt: '07:38 AM',
      pillShape: 'oval',
      pillColor: '#FDE68A',
      pillAccentColor: '#F59E0B',
      pillsRemaining: 21,
      refillThreshold: 5,
      refillRequested: false,
    },
    {
      id: 'med-2',
      name: 'Telmisartan 40mg',
      strength: '40mg',
      dosage: '1 Tablet',
      time: '08:00 AM',
      rawTime24: '08:00',
      category: 'Morning',
      instructions: 'Take after breakfast with warm water (Blood Pressure)',
      foodTiming: 'after_food',
      doctorNote: 'Dr. Ramanathan • Regular BP check monthly',
      status: 'taken',
      takenAt: '08:12 AM',
      pillShape: 'round',
      pillColor: '#FFFFFF',
      pillAccentColor: '#CBD5E1',
      pillsRemaining: 18,
      refillThreshold: 5,
      refillRequested: false,
    },
    {
      id: 'med-3',
      name: 'Vitamin D3 60K',
      strength: '1000 IU',
      dosage: '1 Capsule',
      time: '01:00 PM',
      rawTime24: '13:00',
      category: 'Afternoon',
      instructions: 'Take after lunch with milk or warm water',
      foodTiming: 'after_food',
      doctorNote: 'Bone strength and joint support',
      status: 'taken',
      takenAt: '01:10 PM',
      pillShape: 'oval',
      pillColor: '#FBBF24',
      pillAccentColor: '#D97706',
      pillsRemaining: 4,
      refillThreshold: 5,
      refillRequested: false,
    },
    {
      id: 'med-4',
      name: 'Metformin 500mg',
      strength: '500mg',
      dosage: '1 Capsule',
      time: '09:00 PM',
      rawTime24: '21:00',
      category: 'Night',
      instructions: 'Take strictly after dinner with half glass of water',
      foodTiming: 'after_food',
      doctorNote: 'Blood sugar control — do not take on an empty stomach',
      status: 'pending',
      pillShape: 'capsule',
      pillColor: '#0D665C',
      pillAccentColor: '#FFFFFF',
      pillsRemaining: 14,
      refillThreshold: 5,
      refillRequested: false,
    },
  ];
}

function defaultCaregiverPermissions(overrides = {}) {
  return {
    canAddMedicine: true,
    canEditMedicine: true,
    canDeleteMedicine: true,
    canSendReminders: true,
    canViewAlerts: true,
    ...overrides,
  };
}

function createInitialRoomState(roomCode = 'VEYA-101', options = {}) {
  const now = Date.now();
  const medicines = options.emptyMedicines ? [] : createInitialMedicines();
  const parentName = options.parentName || 'Kalyani Amma';
  const honorific = options.honorific || (parentName.split(' ').pop() || 'Amma');
  const parentPhone = options.parentPhone || '+91 98401 11122';
  const language = options.language || 'en';
  const isDemo = roomCode === 'VEYA-101' && !options.custom;
  const members = isDemo
    ? [
        {
          id: 'cg-karthik',
          name: 'Karthik',
          phone: '+91 98401 23456',
          relation: 'Son',
          status: 'approved',
          joinedAt: 'Joined 2 weeks ago',
          permissions: defaultCaregiverPermissions(),
        },
        {
          id: 'cg-priya',
          name: 'Priya',
          phone: '+91 98401 23457',
          relation: 'Daughter',
          status: 'approved',
          joinedAt: 'Joined 2 weeks ago',
          permissions: defaultCaregiverPermissions(),
        },
        {
          id: 'cg-arjun',
          name: 'Arjun',
          phone: '+91 98401 23458',
          relation: 'Son',
          status: 'approved',
          joinedAt: 'Joined 1 week ago',
          permissions: defaultCaregiverPermissions({ canEditMedicine: false, canDeleteMedicine: false }),
        },
        {
          id: 'cg-divya',
          name: 'Divya',
          phone: '+91 98401 23459',
          relation: 'Daughter',
          status: 'pending',
          requestedAt: 'Just now',
          permissions: defaultCaregiverPermissions(),
        },
      ]
    : [];

  return {
    roomCode,
    parentId: options.parentId || 'parent-demo',
    version: 1,
    updatedAt: new Date().toISOString(),
    parentProfile: {
      name: parentName,
      honorific,
      age: 72,
      location: options.location || 'Madurai, Tamil Nadu',
      phone: parentPhone,
      preferredLanguage: language,
      conditions: ['Type 2 Diabetes', 'Hypertension', 'Bone Care'],
    },
    caregiverProfile: {
      name: members[0]?.name || 'Family Caregiver',
      relation: members[0]?.relation || 'Son / Daughter',
      phone: members[0]?.phone || '+91 98401 23456',
    },
    members,
    doctor: {
      name: 'Dr. Ramanathan',
      clinic: 'Meenakshi Family Care Clinic',
      phone: '+91 94432 10987',
    },
    medicines,
    weeklyAdherence: [
      { day: 'Mon', rate: 100, taken: 4, total: 4 },
      { day: 'Tue', rate: 100, taken: 4, total: 4 },
      { day: 'Wed', rate: 75, taken: 3, total: 4 },
      { day: 'Thu', rate: 100, taken: 4, total: 4 },
      { day: 'Fri', rate: 100, taken: 4, total: 4 },
      { day: 'Sat', rate: 100, taken: 4, total: 4 },
      { day: 'Today', rate: 75, taken: 3, total: 4 },
    ],
    vitals: {
      bloodPressure: { systolic: 126, diastolic: 80, status: 'Normal', updatedAt: '08:20 AM' },
      bloodSugar: { value: 118, unit: 'mg/dL', timing: 'Post-meal', status: 'Normal', updatedAt: '01:30 PM' },
      heartRate: { bpm: 74, status: 'Normal', updatedAt: '08:20 AM' },
    },
    wellness: {
      mood: 'great',
      moodUpdatedAt: '08:15 AM',
      hydrationGlasses: 5,
      hydrationTarget: 8,
    },
    emergency: {
      active: false,
      acknowledgedByCaregiver: false,
    },
    activeNudge: null,
    pendingVoiceRing: null,
    careNotes: [
      {
        id: 'note-1',
        author: 'Karthik',
        text: 'Amma, remember to drink a full glass of water after dinner before your 9:00 PM Metformin.',
        timestamp: '06:45 PM',
        category: 'Care Tip',
      },
      {
        id: 'note-2',
        author: 'Dr. Ramanathan',
        text: 'Next routine BP & HbA1c review scheduled on Saturday at 10:30 AM.',
        timestamp: 'Yesterday',
        category: 'Appointment',
      },
    ],
    activities: [
      {
        id: 'act-1',
        timestamp: new Date(now - 2 * 3600000).toISOString(),
        timeFormatted: '01:10 PM',
        type: 'dose_taken',
        title: 'Vitamin D3 60K Taken',
        message: 'Amma confirmed Vitamin D3 60K taken',
        details: 'Verified via voice confirmation ("Yes, I took it") • 4 pills remaining',
        isEmergency: false,
        read: false,
      },
      {
        id: 'act-2',
        timestamp: new Date(now - 5 * 3600000).toISOString(),
        timeFormatted: '08:12 AM',
        type: 'dose_taken',
        title: 'Telmisartan 40mg Taken',
        message: 'Amma confirmed Telmisartan 40mg taken',
        details: 'Taken after breakfast • BP recorded 126/80 mmHg',
        isEmergency: false,
        read: true,
      },
      {
        id: 'act-3',
        timestamp: new Date(now - 5.5 * 3600000).toISOString(),
        timeFormatted: '07:38 AM',
        type: 'dose_taken',
        title: 'Pantoprazole 40mg Taken',
        message: 'Amma confirmed Pantoprazole 40mg taken',
        details: 'Confirmed 30 mins before breakfast',
        isEmergency: false,
        read: true,
      },
      {
        id: 'act-4',
        timestamp: new Date(now - 6 * 3600000).toISOString(),
        timeFormatted: '07:20 AM',
        type: 'voice_interaction',
        title: 'Morning Voice Check-In',
        message: 'Amma asked: "What is my morning schedule?"',
        details: 'VEYA spoke morning schedule in English',
        isEmergency: false,
        read: true,
      },
    ],
    unreadAlertCount: 1,
    presence: {
      parentOnline: false,
      caregiverOnline: false,
      onlineCaregiverIds: [],
      onlineCaregiverCount: 0,
      parentLastSeen: 'Just now',
      caregiverLastSeen: 'Just now',
    },
  };
}

class SyncEngine {
  constructor() {
    this.rooms = new Map();
    this.accounts = new Map();
    this.wsClients = new Map(); // roomCode -> Set<{ ws, role, memberId, memberName }>
    this.loadFromDisk();
  }

  seedDemoAccounts() {
    const demoAccounts = [
      {
        id: 'parent-demo',
        role: 'parent',
        name: 'Kalyani Amma',
        phone: '+91 98401 11122',
        pin: '1234',
        roomCode: 'VEYA-101',
        language: 'en',
      },
      {
        id: 'cg-karthik',
        role: 'caregiver',
        name: 'Karthik',
        phone: '+91 98401 23456',
        relation: 'Son',
        pin: '1234',
        roomCode: 'VEYA-101',
      },
      {
        id: 'cg-priya',
        role: 'caregiver',
        name: 'Priya',
        phone: '+91 98401 23457',
        relation: 'Daughter',
        pin: '1234',
        roomCode: 'VEYA-101',
      },
      {
        id: 'cg-arjun',
        role: 'caregiver',
        name: 'Arjun',
        phone: '+91 98401 23458',
        relation: 'Son',
        pin: '1234',
        roomCode: 'VEYA-101',
      },
      {
        id: 'cg-divya',
        role: 'caregiver',
        name: 'Divya',
        phone: '+91 98401 23459',
        relation: 'Daughter',
        pin: '1234',
        roomCode: 'VEYA-101',
      },
    ];
    demoAccounts.forEach((acc) => {
      if (!this.accounts.has(acc.id)) {
        this.accounts.set(acc.id, acc);
      }
    });
  }

  loadFromDisk() {
    try {
      if (fs.existsSync(ROOMS_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(ROOMS_FILE, 'utf-8'));
        if (parsed && parsed.__v2 && parsed.rooms) {
          Object.entries(parsed.rooms).forEach(([code, state]) => {
            if (!Array.isArray(state.members)) state.members = [];
            this.rooms.set(code.toUpperCase(), state);
          });
          Object.entries(parsed.accounts || {}).forEach(([id, acc]) => {
            this.accounts.set(id, acc);
          });
        } else {
          Object.entries(parsed || {}).forEach(([code, state]) => {
            if (!Array.isArray(state.members)) state.members = [];
            this.rooms.set(code.toUpperCase(), state);
          });
        }
      }
    } catch (err) {
      console.warn('[VEYA Sync] Could not load sync-rooms.json:', err.message);
    }
    if (!this.rooms.has('VEYA-101')) {
      this.rooms.set('VEYA-101', createInitialRoomState('VEYA-101'));
    } else {
      const demo = this.rooms.get('VEYA-101');
      if (!Array.isArray(demo.members) || demo.members.length === 0) {
        demo.members = createInitialRoomState('VEYA-101').members;
      }
    }
    this.seedDemoAccounts();
    this.saveToDisk();
  }

  saveToDisk() {
    try {
      const roomsObj = {};
      this.rooms.forEach((val, key) => {
        roomsObj[key] = val;
      });
      const accountsObj = {};
      this.accounts.forEach((val, key) => {
        accountsObj[key] = val;
      });
      fs.writeFileSync(
        ROOMS_FILE,
        JSON.stringify({ __v2: true, rooms: roomsObj, accounts: accountsObj }, null, 2),
        'utf-8'
      );
    } catch (err) {
      console.error('[VEYA Sync] Save error:', err.message);
    }
  }

  normalizePhone(phone) {
    return String(phone || '').replace(/\s+/g, '').toLowerCase();
  }

  generateUniqueRoomCode() {
    for (let i = 0; i < 50; i += 1) {
      const num = Math.floor(1000 + Math.random() * 9000);
      const code = `VEYA-${num}`;
      if (!this.rooms.has(code)) return code;
    }
    return `VEYA-${Date.now().toString().slice(-4)}`;
  }

  registerParent({ name, phone, pin, language = 'en', honorific, location }) {
    const cleanName = String(name || '').trim();
    const cleanPhone = String(phone || '').trim();
    const cleanPin = String(pin || '1234').trim();
    if (!cleanName || !cleanPhone) {
      return { error: 'Please enter your name and phone number.' };
    }
    const existing = Array.from(this.accounts.values()).find(
      (a) => this.normalizePhone(a.phone) === this.normalizePhone(cleanPhone) && a.role === 'parent'
    );
    if (existing) {
      return { error: 'A parent account with this phone number already exists. Please Sign In.' };
    }
    const roomCode = this.generateUniqueRoomCode();
    const parentId = uid('parent');
    const account = {
      id: parentId,
      role: 'parent',
      name: cleanName,
      phone: cleanPhone,
      pin: cleanPin,
      roomCode,
      language: ['en', 'ta', 'hi', 'kn'].includes(language) ? language : 'en',
      createdAt: new Date().toISOString(),
    };
    const room = createInitialRoomState(roomCode, {
      custom: true,
      parentId,
      parentName: cleanName,
      honorific: honorific || cleanName.split(' ').pop() || 'Amma',
      parentPhone: cleanPhone,
      language: account.language,
      location: location || 'India',
    });
    this.accounts.set(parentId, account);
    this.rooms.set(roomCode, room);
    this.saveToDisk();
    return { user: account, room };
  }

  registerCaregiver({ name, phone, relation = 'Son / Daughter', pin, groupCode }) {
    const cleanName = String(name || '').trim();
    const cleanPhone = String(phone || '').trim();
    const cleanPin = String(pin || '1234').trim();
    const code = this.normalizeRoomCode(groupCode);
    if (!cleanName || !cleanPhone || !groupCode) {
      return { error: 'Please enter your name, phone number, and Family Group Code.' };
    }
    if (!this.rooms.has(code)) {
      return { error: `Family Group Code "${code}" was not found. Please check with your parent.` };
    }
    const room = this.getRoom(code);
    const existingMember = (room.members || []).find(
      (m) => this.normalizePhone(m.phone) === this.normalizePhone(cleanPhone)
    );
    if (existingMember) {
      return { error: 'This phone number has already requested or joined this family group. Please Sign In.' };
    }
    const caregiverId = uid('cg');
    const account = {
      id: caregiverId,
      role: 'caregiver',
      name: cleanName,
      phone: cleanPhone,
      relation: String(relation || 'Family').trim(),
      pin: cleanPin,
      roomCode: code,
      createdAt: new Date().toISOString(),
    };
    const memberEntry = {
      id: caregiverId,
      name: cleanName,
      phone: cleanPhone,
      relation: account.relation,
      status: 'pending',
      requestedAt: formatNowTime(),
      permissions: defaultCaregiverPermissions(),
    };
    room.members = [memberEntry, ...(room.members || [])];
    this.pushActivity(
      room,
      {
        type: 'family_request',
        title: `Join Request: ${cleanName}`,
        message: `${cleanName} (${account.relation}) requested to join Family Group ${code}`,
        details: 'Tap Approve in Family Group settings to grant access.',
      },
      true
    );
    room.version = (room.version || 1) + 1;
    room.updatedAt = new Date().toISOString();
    this.accounts.set(caregiverId, account);
    this.saveToDisk();
    this.broadcastRoom(code, 'STATE_SYNC', { lastAction: 'CAREGIVER_JOIN_REQUEST' });
    return { user: account, membership: memberEntry, room };
  }

  loginAccount({ phone, pin, role }) {
    const normPhone = this.normalizePhone(phone);
    const cleanPin = String(pin || '').trim();
    const matches = Array.from(this.accounts.values()).filter(
      (a) => this.normalizePhone(a.phone) === normPhone && (!role || a.role === role)
    );
    const account = matches[0];
    if (!account) {
      return { error: 'Account not found. Please check your phone number or register first.' };
    }
    if (account.pin && cleanPin && account.pin !== cleanPin) {
      return { error: 'Incorrect PIN. Please try again.' };
    }
    const room = this.getRoom(account.roomCode);
    let membership = null;
    if (account.role === 'caregiver') {
      membership = (room.members || []).find((m) => m.id === account.id) || null;
    }
    return { user: account, membership, room };
  }

  getAccountStatus(accountId) {
    const account = this.accounts.get(accountId);
    if (!account) return { error: 'Account not found' };
    const room = this.getRoom(account.roomCode);
    const membership =
      account.role === 'caregiver'
        ? (room.members || []).find((m) => m.id === account.id) || null
        : { status: 'approved' };
    return { user: account, membership, room };
  }

  normalizeRoomCode(code) {
    return String(code || 'VEYA-101')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '') || 'VEYA-101';
  }

  getRoom(roomCode) {
    const code = this.normalizeRoomCode(roomCode);
    if (!this.rooms.has(code)) {
      this.rooms.set(code, createInitialRoomState(code));
      this.saveToDisk();
    }
    return this.rooms.get(code);
  }

  syncTodayWeeklyBar(room) {
    const total = room.medicines.length;
    const taken = room.medicines.filter((m) => m.status === 'taken').length;
    const rate = total > 0 ? Math.round((taken / total) * 100) : 100;
    if (Array.isArray(room.weeklyAdherence) && room.weeklyAdherence.length > 0) {
      const last = room.weeklyAdherence[room.weeklyAdherence.length - 1];
      last.rate = rate;
      last.taken = taken;
      last.total = total;
    }
  }

  pushActivity(room, activity, incrementUnread = false) {
    const item = {
      id: uid('act'),
      timestamp: new Date().toISOString(),
      timeFormatted: formatNowTime(),
      isEmergency: false,
      read: !incrementUnread,
      ...activity,
    };
    room.activities = [item, ...(room.activities || [])].slice(0, 60);
    if (incrementUnread) {
      room.unreadAlertCount = (room.unreadAlertCount || 0) + 1;
    }
    return item;
  }

  checkDrugSafetyHints(room, newMedName) {
    const lower = String(newMedName || '').toLowerCase();
    const warnings = [];
    const duplicate = room.medicines.find(
      (m) => m.name.toLowerCase().split(' ')[0] === lower.split(' ')[0]
    );
    if (duplicate) {
      warnings.push(
        `Duplicate ingredient notice: ${duplicate.name} is already scheduled at ${duplicate.time}. Please confirm with your doctor.`
      );
    }
    if (lower.includes('metformin') || lower.includes('glimepiride') || lower.includes('sugar')) {
      warnings.push('Safety tip: Diabetes tablets should be taken strictly after food to prevent low blood sugar or acidity.');
    }
    if (lower.includes('ibuprofen') || lower.includes('diclofenac') || lower.includes('pain')) {
      const hasBP = room.medicines.some(
        (m) => m.name.toLowerCase().includes('telmisartan') || m.name.toLowerCase().includes('amlodipine')
      );
      if (hasBP) {
        warnings.push('Interaction reminder: Painkillers (NSAIDs) may reduce BP medication effectiveness. Consult doctor before long-term use.');
      }
    }
    return warnings;
  }

  registerWsClient(roomCode, ws, role = 'unknown', memberId = '', memberName = '') {
    const code = this.normalizeRoomCode(roomCode);
    const room = this.getRoom(code);
    if (!this.wsClients.has(code)) {
      this.wsClients.set(code, new Set());
    }
    const clientMeta = { ws, role, memberId, memberName };
    this.wsClients.get(code).add(clientMeta);

    this.recomputePresence(code);
    this.sendToClient(ws, { type: 'STATE_SYNC', room });
    this.broadcastPresence(code);

    ws.on('close', () => {
      const set = this.wsClients.get(code);
      if (set) {
        set.delete(clientMeta);
        this.recomputePresence(code);
        this.broadcastPresence(code);
      }
    });
  }

  recomputePresence(roomCode) {
    const code = this.normalizeRoomCode(roomCode);
    const room = this.getRoom(code);
    const set = this.wsClients.get(code) || new Set();
    let parentOnline = false;
    let caregiverOnline = false;
    const onlineCaregiverIds = new Set();
    set.forEach((c) => {
      if (c.ws.readyState === 1) {
        if (c.role === 'parent') parentOnline = true;
        if (c.role === 'caregiver') {
          caregiverOnline = true;
          if (c.memberId) onlineCaregiverIds.add(c.memberId);
        }
      }
    });
    room.presence = {
      parentOnline,
      caregiverOnline,
      onlineCaregiverIds: Array.from(onlineCaregiverIds),
      onlineCaregiverCount: onlineCaregiverIds.size,
      parentLastSeen: parentOnline ? 'Online now' : formatNowTime(),
      caregiverLastSeen: caregiverOnline ? 'Online now' : formatNowTime(),
    };
  }

  sendToClient(ws, payload) {
    if (ws && ws.readyState === 1) {
      try {
        ws.send(JSON.stringify(payload));
      } catch (err) {
        console.warn('[VEYA WS] Send failed:', err.message);
      }
    }
  }

  broadcastRoom(roomCode, eventType = 'STATE_SYNC', extra = {}) {
    const code = this.normalizeRoomCode(roomCode);
    const room = this.getRoom(code);
    const set = this.wsClients.get(code);
    if (!set) return;
    const message = JSON.stringify({ type: eventType, room, ...extra });
    set.forEach((c) => {
      if (c.ws.readyState === 1) {
        try {
          c.ws.send(message);
        } catch {
          // ignore closed socket
        }
      }
    });
  }

  broadcastPresence(roomCode) {
    const code = this.normalizeRoomCode(roomCode);
    const room = this.getRoom(code);
    this.broadcastRoom(code, 'PRESENCE_UPDATE', { presence: room.presence });
  }

  applyAction(roomCode, actionType, payload = {}) {
    const code = this.normalizeRoomCode(roomCode);
    const room = this.getRoom(code);
    const nowTime = formatNowTime();
    let resultMeta = {};

    // Enforce per-child caregiver permissions when actorRole === 'caregiver'
    if (payload.actorRole === 'caregiver' && payload.actorId) {
      const member = (room.members || []).find((m) => m.id === payload.actorId);
      if (member) {
        if (member.status !== 'approved') {
          return { error: 'Waiting for parent approval to perform this action.', status: 403, room };
        }
        const perms = member.permissions || defaultCaregiverPermissions();
        if (actionType === 'ADD_MEDICINE' && !perms.canAddMedicine) {
          return { error: 'Parent has restricted adding medicines for your account.', status: 403, room };
        }
        if ((actionType === 'UPDATE_MEDICINE' || actionType === 'RESTOCK_MEDICINE') && !perms.canEditMedicine) {
          return { error: 'Parent has restricted editing medicines for your account.', status: 403, room };
        }
        if (actionType === 'DELETE_MEDICINE' && !perms.canDeleteMedicine) {
          return { error: 'Parent has restricted removing medicines for your account.', status: 403, room };
        }
        if ((actionType === 'SEND_NUDGE' || actionType === 'TRIGGER_CHECKIN_RING') && !perms.canSendReminders) {
          return { error: 'Parent has restricted sending reminders for your account.', status: 403, room };
        }
      }
    }

    switch (actionType) {
      case 'MARK_DOSE_TAKEN': {
        const med = payload.medicineId
          ? room.medicines.find((m) => m.id === payload.medicineId)
          : room.medicines.find((m) => m.status === 'pending');
        if (med) {
          const alreadyTaken = med.status === 'taken';
          if (!alreadyTaken) {
            med.status = 'taken';
            med.takenAt = nowTime;
            med.snoozedUntil = undefined;
            if (typeof med.pillsRemaining === 'number' && med.pillsRemaining > 0) {
              med.pillsRemaining = Math.max(0, med.pillsRemaining - 1);
            }
            const sourceLabel = payload.source || 'Parent App';
            this.pushActivity(
              room,
              {
                type: 'dose_taken',
                title: `${med.name} Taken`,
                message: `${room.parentProfile.honorific} confirmed ${med.name} taken`,
                details: `Scheduled ${med.time} • Confirmed via ${sourceLabel} at ${nowTime}`,
              },
              false
            );
            if (typeof med.pillsRemaining === 'number' && med.pillsRemaining <= (med.refillThreshold || 5)) {
              this.pushActivity(
                room,
                {
                  type: 'refill',
                  title: `Low Stock: ${med.name}`,
                  message: `Only ${med.pillsRemaining} pills remaining for ${med.name}`,
                  details: 'Tap Refill in Caregiver Dashboard to restock soon.',
                },
                true
              );
            }
          }
          resultMeta = { updatedMedicine: med, alreadyTaken };
        }
        break;
      }

      case 'UNDO_DOSE': {
        const med = room.medicines.find((m) => m.id === payload.medicineId);
        if (med && med.status === 'taken') {
          med.status = 'pending';
          med.takenAt = undefined;
          if (typeof med.pillsRemaining === 'number') {
            med.pillsRemaining += 1;
          }
          this.pushActivity(room, {
            type: 'medicine_updated',
            title: `${med.name} Reset to Pending`,
            message: `${med.name} changed back to Pending`,
            details: `Updated by ${payload.source || 'Caregiver'} at ${nowTime}`,
          });
          resultMeta = { updatedMedicine: med };
        }
        break;
      }

      case 'SNOOZE_DOSE': {
        const minutes = Number(payload.minutes || 15);
        const med = payload.medicineId
          ? room.medicines.find((m) => m.id === payload.medicineId)
          : room.medicines.find((m) => m.status === 'pending');
        if (med) {
          const until = new Date(Date.now() + minutes * 60000).toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
          });
          med.snoozedUntil = until;
          this.pushActivity(room, {
            type: 'voice_interaction',
            title: `${med.name} Snoozed (${minutes}m)`,
            message: `${room.parentProfile.honorific} asked to remind again at ${until}`,
            details: 'Gentle reminder will prompt again shortly.',
          });
          resultMeta = { updatedMedicine: med, snoozedUntil: until };
        }
        break;
      }

      case 'MARK_DOSE_MISSED': {
        const med = room.medicines.find((m) => m.id === payload.medicineId);
        if (med) {
          med.status = 'missed';
          med.takenAt = undefined;
          this.pushActivity(
            room,
            {
              type: 'dose_missed',
              title: `Missed Dose: ${med.name}`,
              message: `${med.name} (${med.time}) marked as missed`,
              details: `Needs gentle follow-up from ${room.caregiverProfile.name}`,
            },
            true
          );
          resultMeta = { updatedMedicine: med };
        }
        break;
      }

      case 'ADD_MEDICINE': {
        const newMed = {
          id: uid('med'),
          name: String(payload.name || 'Medicine').trim(),
          strength: String(payload.strength || '').trim(),
          dosage: String(payload.dosage || '1 Tablet').trim(),
          time: String(payload.time || '01:30 PM').trim(),
          rawTime24: String(payload.rawTime24 || '13:30').trim(),
          category: payload.category || 'Afternoon',
          instructions: String(payload.instructions || 'Take after food with water').trim(),
          foodTiming: payload.foodTiming || 'after_food',
          doctorNote: payload.doctorNote ? String(payload.doctorNote).trim() : undefined,
          status: 'pending',
          pillShape: payload.pillShape || 'capsule',
          pillColor: payload.pillColor || '#0D665C',
          pillAccentColor: payload.pillAccentColor || '#FFFFFF',
          pillsRemaining: Number(payload.pillsRemaining ?? 30),
          refillThreshold: Number(payload.refillThreshold ?? 5),
          refillRequested: false,
        };
        const safetyWarnings = this.checkDrugSafetyHints(room, newMed.name);
        room.medicines = [...room.medicines, newMed].sort((a, b) =>
          (a.rawTime24 || '12:00').localeCompare(b.rawTime24 || '12:00')
        );
        this.pushActivity(room, {
          type: 'medicine_added',
          title: `New Medicine: ${newMed.name}`,
          message: `${room.caregiverProfile.name} added ${newMed.name} (${newMed.dosage})`,
          details: `Scheduled at ${newMed.time} • ${newMed.instructions}`,
        });
        resultMeta = { addedMedicine: newMed, safetyWarnings };
        break;
      }

      case 'UPDATE_MEDICINE': {
        const med = room.medicines.find((m) => m.id === payload.medicineId);
        if (med && payload.updates) {
          Object.assign(med, payload.updates);
          room.medicines.sort((a, b) => (a.rawTime24 || '12:00').localeCompare(b.rawTime24 || '12:00'));
          this.pushActivity(room, {
            type: 'medicine_updated',
            title: `Updated: ${med.name}`,
            message: `${room.caregiverProfile.name} updated ${med.name}`,
            details: `Schedule: ${med.time} • ${med.dosage}`,
          });
          resultMeta = { updatedMedicine: med };
        }
        break;
      }

      case 'DELETE_MEDICINE': {
        const target = room.medicines.find((m) => m.id === payload.medicineId);
        if (target) {
          room.medicines = room.medicines.filter((m) => m.id !== payload.medicineId);
          this.pushActivity(room, {
            type: 'medicine_updated',
            title: `Removed: ${target.name}`,
            message: `${target.name} removed from daily schedule`,
            details: `Updated by ${room.caregiverProfile.name}`,
          });
        }
        break;
      }

      case 'REQUEST_REFILL': {
        const med = room.medicines.find((m) => m.id === payload.medicineId);
        if (med) {
          med.refillRequested = true;
          this.pushActivity(
            room,
            {
              type: 'refill',
              title: `Refill Requested: ${med.name}`,
              message: `${payload.requestedBy || room.parentProfile.honorific} requested a refill for ${med.name}`,
              details: `${med.pillsRemaining} pills remaining`,
            },
            true
          );
          resultMeta = { updatedMedicine: med };
        }
        break;
      }

      case 'RESTOCK_MEDICINE': {
        const med = room.medicines.find((m) => m.id === payload.medicineId);
        if (med) {
          const addCount = Number(payload.addCount || 30);
          med.pillsRemaining = (med.pillsRemaining || 0) + addCount;
          med.refillRequested = false;
          this.pushActivity(room, {
            type: 'refill',
            title: `Refill Restocked: ${med.name}`,
            message: `${room.caregiverProfile.name} restocked +${addCount} pills of ${med.name}`,
            details: `New stock: ${med.pillsRemaining} pills`,
          });
          resultMeta = { updatedMedicine: med };
        }
        break;
      }

      case 'TRIGGER_SOS': {
        const reason = payload.reason || 'Emergency Help Button Pressed';
        room.emergency = {
          active: true,
          timestamp: nowTime,
          reason,
          source: payload.source || 'Parent SOS Button',
          acknowledgedByCaregiver: false,
        };
        this.pushActivity(
          room,
          {
            type: 'emergency',
            title: 'SOS EMERGENCY ALERT!',
            message: `${room.parentProfile.name} triggered SOS: ${reason}`,
            details: `Urgent family notification sent at ${nowTime}. Please call ${room.parentProfile.honorific} immediately.`,
            isEmergency: true,
          },
          true
        );
        break;
      }

      case 'ACKNOWLEDGE_SOS': {
        if (room.emergency.active) {
          room.emergency.acknowledgedByCaregiver = true;
          this.pushActivity(room, {
            type: 'emergency',
            title: 'Caregiver Responding',
            message: `${room.caregiverProfile.name} acknowledged SOS and is calling ${room.parentProfile.honorific}`,
            details: `Acknowledged at ${nowTime}`,
            isEmergency: false,
          });
        }
        break;
      }

      case 'RESOLVE_SOS': {
        room.emergency = {
          active: false,
          acknowledgedByCaregiver: false,
        };
        this.pushActivity(room, {
          type: 'emergency',
          title: 'Emergency Resolved',
          message: `Emergency alert resolved by ${payload.resolvedBy || room.caregiverProfile.name}`,
          details: `Checked on ${room.parentProfile.honorific} at ${nowTime}. All is well.`,
          isEmergency: false,
        });
        break;
      }

      case 'SEND_NUDGE': {
        const msg = String(payload.message || '').trim();
        if (msg) {
          room.activeNudge = {
            id: uid('nudge'),
            message: msg,
            timestamp: nowTime,
            senderName: payload.senderName || room.caregiverProfile.name,
            autoSpeak: payload.autoSpeak !== false,
          };
          this.pushActivity(room, {
            type: 'nudge',
            title: `Gentle Nudge Sent`,
            message: `${room.caregiverProfile.name} sent a reminder to ${room.parentProfile.honorific}`,
            details: `"${msg}"`,
          });
        }
        break;
      }

      case 'DISMISS_NUDGE': {
        room.activeNudge = null;
        break;
      }

      case 'TRIGGER_CHECKIN_RING': {
        const nextMed = room.medicines.find((m) => m.status === 'pending');
        const lang = payload.language || room.parentProfile.preferredLanguage || 'en';
        const defaultMsg =
          payload.message ||
          getCheckInPrompt(room, lang);
        room.pendingVoiceRing = {
          id: uid('ring'),
          message: defaultMsg,
          language: lang,
          medicineName: nextMed ? nextMed.name : null,
          timestamp: nowTime,
        };
        this.pushActivity(room, {
          type: 'voice_interaction',
          title: 'Live Voice Check-In Sent',
          message: `${room.caregiverProfile.name} initiated a VEYA voice check-in`,
          details: `"${defaultMsg}"`,
        });
        break;
      }

      case 'CLEAR_CHECKIN_RING': {
        room.pendingVoiceRing = null;
        break;
      }

      case 'LOG_HYDRATION': {
        const delta = typeof payload.delta === 'number' ? payload.delta : 1;
        const current = room.wellness.hydrationGlasses || 0;
        const nextVal = Math.max(0, Math.min(15, current + delta));
        room.wellness.hydrationGlasses = nextVal;
        if (delta > 0 && (nextVal === 4 || nextVal === room.wellness.hydrationTarget)) {
          this.pushActivity(room, {
            type: 'wellness',
            title: 'Hydration Milestone',
            message: `${room.parentProfile.honorific} drank ${nextVal} of ${room.wellness.hydrationTarget} glasses of water today`,
            details: 'Staying hydrated helps medicines absorb smoothly.',
          });
        }
        break;
      }

      case 'LOG_MOOD': {
        const mood = payload.mood;
        if (['great', 'okay', 'not_good'].includes(mood)) {
          room.wellness.mood = mood;
          room.wellness.moodUpdatedAt = nowTime;
          const moodLabel = mood === 'great' ? 'Feeling Great 😊' : mood === 'okay' ? 'Doing Okay 😐' : 'Not Feeling Good 😟';
          this.pushActivity(
            room,
            {
              type: 'wellness',
              title: `Daily Check-In: ${moodLabel}`,
              message: `${room.parentProfile.honorific} checked in as "${moodLabel}"`,
              details: payload.note || `Logged at ${nowTime}`,
            },
            mood === 'not_good'
          );
        }
        break;
      }

      case 'LOG_VITALS': {
        if (payload.systolic && payload.diastolic) {
          const sys = Number(payload.systolic);
          const dia = Number(payload.diastolic);
          const status = sys >= 140 || dia >= 90 ? 'Elevated' : sys < 95 ? 'Low' : 'Normal';
          room.vitals.bloodPressure = { systolic: sys, diastolic: dia, status, updatedAt: nowTime };
          this.pushActivity(
            room,
            {
              type: 'vitals',
              title: `Blood Pressure Logged: ${sys}/${dia}`,
              message: `BP updated to ${sys}/${dia} mmHg (${status})`,
              details: `Logged at ${nowTime}`,
            },
            status !== 'Normal'
          );
        }
        if (payload.sugar) {
          const val = Number(payload.sugar);
          const timing = payload.sugarTiming || 'Post-meal';
          const status = val >= 180 ? 'High' : val < 75 ? 'Low' : 'Normal';
          room.vitals.bloodSugar = { value: val, unit: 'mg/dL', timing, status, updatedAt: nowTime };
          this.pushActivity(
            room,
            {
              type: 'vitals',
              title: `Blood Sugar Logged: ${val} mg/dL`,
              message: `Blood sugar updated to ${val} mg/dL (${timing} • ${status})`,
              details: `Logged at ${nowTime}`,
            },
            status !== 'Normal'
          );
        }
        if (payload.heartRate) {
          const bpm = Number(payload.heartRate);
          const status = bpm > 105 || bpm < 55 ? 'Check' : 'Normal';
          room.vitals.heartRate = { bpm, status, updatedAt: nowTime };
        }
        break;
      }

      case 'ADD_CARE_NOTE': {
        const text = String(payload.text || '').trim();
        if (text) {
          const note = {
            id: uid('note'),
            author: payload.author || room.caregiverProfile.name,
            text,
            timestamp: nowTime,
            category: payload.category || 'Family Note',
          };
          room.careNotes = [note, ...(room.careNotes || [])].slice(0, 20);
          this.pushActivity(room, {
            type: 'note',
            title: `Care Note Added`,
            message: `${note.author}: "${text}"`,
            details: `Visible to family & ${room.parentProfile.honorific}`,
          });
        }
        break;
      }

      case 'MARK_ALERTS_READ': {
        room.unreadAlertCount = 0;
        room.activities = (room.activities || []).map((a) => ({ ...a, read: true }));
        break;
      }

      case 'SET_LANGUAGE': {
        if (['en', 'ta', 'hi', 'kn'].includes(payload.language)) {
          room.parentProfile.preferredLanguage = payload.language;
        }
        break;
      }

      case 'UPDATE_PROFILE': {
        if (payload.parentProfile) {
          room.parentProfile = { ...room.parentProfile, ...payload.parentProfile };
        }
        if (payload.caregiverProfile) {
          room.caregiverProfile = { ...room.caregiverProfile, ...payload.caregiverProfile };
        }
        if (payload.doctor) {
          room.doctor = { ...room.doctor, ...payload.doctor };
        }
        break;
      }

      case 'APPROVE_CAREGIVER': {
        const member = (room.members || []).find((m) => m.id === payload.caregiverId);
        if (member) {
          member.status = 'approved';
          member.joinedAt = `Approved ${nowTime}`;
          member.permissions = defaultCaregiverPermissions(payload.permissions || member.permissions);
          this.pushActivity(room, {
            type: 'family_approved',
            title: `${member.name} Joined Family Group`,
            message: `${room.parentProfile.honorific} approved ${member.name} (${member.relation})`,
            details: 'Can now monitor doses, receive SOS alerts, and coordinate care.',
          });
          resultMeta = { approvedMember: member };
        }
        break;
      }

      case 'REJECT_CAREGIVER': {
        const member = (room.members || []).find((m) => m.id === payload.caregiverId);
        if (member) {
          member.status = 'rejected';
          this.pushActivity(room, {
            type: 'family_rejected',
            title: `Request Declined: ${member.name}`,
            message: `${room.parentProfile.honorific} declined join request from ${member.name}`,
            details: `Updated at ${nowTime}`,
          });
        }
        break;
      }

      case 'UPDATE_CAREGIVER_PERMISSIONS': {
        const member = (room.members || []).find((m) => m.id === payload.caregiverId);
        if (member) {
          member.permissions = defaultCaregiverPermissions({
            ...(member.permissions || {}),
            ...(payload.permissions || {}),
          });
          resultMeta = { updatedMember: member };
        }
        break;
      }

      case 'REMOVE_CAREGIVER': {
        const member = (room.members || []).find((m) => m.id === payload.caregiverId);
        if (member) {
          room.members = (room.members || []).filter((m) => m.id !== payload.caregiverId);
          this.pushActivity(room, {
            type: 'family_removed',
            title: `Member Removed: ${member.name}`,
            message: `${member.name} was removed from Family Group ${code}`,
            details: `Updated at ${nowTime}`,
          });
        }
        break;
      }

      case 'REGENERATE_GROUP_CODE': {
        const newCode = this.generateUniqueRoomCode();
        room.roomCode = newCode;
        this.rooms.delete(code);
        this.rooms.set(newCode, room);
        this.accounts.forEach((acc) => {
          if (acc.roomCode === code) {
            acc.roomCode = newCode;
          }
        });
        const oldClients = this.wsClients.get(code);
        if (oldClients) {
          this.wsClients.set(newCode, oldClients);
          this.wsClients.delete(code);
        }
        room.version = (room.version || 1) + 1;
        room.updatedAt = new Date().toISOString();
        this.pushActivity(room, {
          type: 'family_code',
          title: `New Family Group Code: ${newCode}`,
          message: `Parent generated a new Family Group Code (${newCode})`,
          details: 'Share this code with family caregivers to join.',
        });
        this.saveToDisk();
        this.broadcastRoom(newCode, 'STATE_SYNC', { lastAction: 'REGENERATE_GROUP_CODE', oldCode: code });
        return { room, meta: { newCode } };
      }

      case 'RESET_DEMO': {
        const fresh = createInitialRoomState(code);
        fresh.presence = room.presence;
        this.rooms.set(code, fresh);
        this.seedDemoAccounts();
        this.saveToDisk();
        this.broadcastRoom(code, 'STATE_SYNC');
        return { room: fresh, meta: { reset: true } };
      }

      default:
        break;
    }

    this.syncTodayWeeklyBar(room);
    room.version = (room.version || 1) + 1;
    room.updatedAt = new Date().toISOString();
    this.saveToDisk();
    this.broadcastRoom(code, 'STATE_SYNC', { lastAction: actionType });
    return { room, meta: resultMeta };
  }

  processVoiceQuery(roomCode, query, language = 'en') {
    const code = this.normalizeRoomCode(roomCode);
    const room = this.getRoom(code);
    const lang = ['en', 'ta', 'hi', 'kn'].includes(language)
      ? language
      : room.parentProfile.preferredLanguage || 'en';
    const q = String(query || '').toLowerCase().trim();
    const honorific = room.parentProfile.honorific || 'Amma';
    const caregiver = room.caregiverProfile.name || 'Karthik';

    let replyText = '';
    let actionTaken = 'general';
    let targetMedicine = null;

    // 1. Emergency SOS keywords
    if (
      q.includes('help') ||
      q.includes('emergency') ||
      q.includes('sos') ||
      q.includes('dizzy') ||
      q.includes('pain') ||
      q.includes('fell') ||
      q.includes('urgent') ||
      q.includes('doctor') ||
      q.includes('call') ||
      q.includes('உதவி') ||
      q.includes('மயக்கம்') ||
      q.includes('வலி') ||
      q.includes('मदद') ||
      q.includes('चक्कर') ||
      q.includes('दर्द') ||
      q.includes('ಸಹಾಯ') ||
      q.includes('ತಲೆಸುತ್ತು') ||
      q.includes('ನೋವು')
    ) {
      this.applyAction(code, 'TRIGGER_SOS', {
        reason: `Voice request: "${query}"`,
        source: 'VEYA Voice Companion',
      });
      actionTaken = 'emergency_alerted';
      replyText =
        lang === 'ta'
          ? `பயப்படாதீங்க ${honorific}! நான் இப்பவே ${caregiver}-க்கு அவசர தகவல் அனுப்பிட்டேன். நீங்க அமைதியா உட்காருங்க, ${caregiver} இப்போ போன் பண்ணுவாரு.`
          : lang === 'hi'
          ? `घबराइए मत ${honorific}! मैंने ${caregiver} को तुरंत इमरजेंसी संदेश भेज दिया है। आप आराम से बैठिए, ${caregiver} अभी कॉल कर रहे हैं।`
          : lang === 'kn'
          ? `ಭಯಪಡಬೇಡಿ ${honorific}! ನಾನು ಈಗಲೇ ${caregiver} ಅವರಿಗೆ ತುರ್ತು ಸಂದೇಶ ಕಳುಹಿಸಿದ್ದೇನೆ. ದಯವಿಟ್ಟು ಕುಳಿತುಕೊಳ್ಳಿ, ಅವರು ಈಗ ಕರೆ ಮಾಡುತ್ತಾರೆ.`
          : `Help alert sent to ${caregiver}, Mom! Please sit comfortably and stay calm. ${caregiver} is calling you now.`;
    }
    // 2. Empty stomach / No food warning
    else if (
      q.includes('empty stomach') ||
      q.includes('no food') ||
      q.includes('not eaten') ||
      q.includes('hungry') ||
      q.includes('வெறும் வயிறு') ||
      q.includes('சாப்பிடல') ||
      q.includes('खाली पेट') ||
      q.includes('खाना नहीं') ||
      q.includes('ಖಾಲಿ ಹೊಟ್ಟೆ')
    ) {
      actionTaken = 'dose_not_yet';
      replyText =
        lang === 'ta'
          ? `வெறும் வயிற்றில் மாத்திரை போட வேண்டாம் ${honorific}. கொஞ்சம் இட்லி அல்லது சிற்றுண்டி சாப்பிட்டுட்டு, அப்புறம் தண்ணியோட போடுங்க.`
          : lang === 'hi'
          ? `खाली पेट दवा मत लीजिए ${honorific}। पहले थोड़ा हल्का नाश्ता कर लीजिए, फिर पानी के साथ दवा लीजिएगा।`
          : lang === 'kn'
          ? `ಖಾಲಿ ಹೊಟ್ಟೆಯಲ್ಲಿ ಮಾತ್ರೆ ತೆಗೆದುಕೊಳ್ಳಬೇಡಿ ${honorific}. ಮೊದಲು ಸ್ವಲ್ಪ ತಿಂಡಿ ತಿಂದು ನಂತರ ನೀರಿನೊಂದಿಗೆ ತೆಗೆದುಕೊಳ್ಳಿ.`
          : `Please don't take medicine on an empty stomach, Mom. Eat something light first, then take it with water.`;
    }
    // 3. Not yet / Snooze / Later
    else if (
      q.includes('not yet') ||
      q.includes('not taken') ||
      q.includes("didn't") ||
      q.includes('did not') ||
      q.includes('later') ||
      q.includes('snooze') ||
      q.includes('15 min') ||
      q === 'no' ||
      q.startsWith('no ') ||
      q.includes('no,') ||
      q.includes('இல்ல') ||
      q.includes('இன்னும்') ||
      q.includes('போடல') ||
      q.includes('அப்புறம்') ||
      q.includes('नहीं') ||
      q.includes('बाकी') ||
      q.includes('बाद में') ||
      q.includes('ಇಲ್ಲ') ||
      q.includes('ಇನ್ನೂ') ||
      q.includes('ಆಮೇಲೆ')
    ) {
      const nextMed = room.medicines.find((m) => m.status === 'pending');
      targetMedicine = nextMed || null;
      actionTaken = 'dose_not_yet';
      if (nextMed) {
        this.applyAction(code, 'SNOOZE_DOSE', { medicineId: nextMed.id, minutes: 15 });
        replyText =
          lang === 'ta'
            ? `பரவாயில்ல ${honorific}, ஒன்னும் அவசரம் இல்ல. சாப்பிட்ட அப்புறம் ${nextMed.name} போட்டுக்கோங்க. 15 நிமிஷத்துல மறுபடி ஞாபகப்படுத்துறேன்.`
            : lang === 'hi'
            ? `कोई बात नहीं ${honorific}, आराम से लीजिए। खाने के बाद ${nextMed.name} ले लीजिएगा। मैं 15 मिनट बाद फिर याद दिलाऊँगी।`
            : lang === 'kn'
            ? `ಪರವಾಗಿಲ್ಲ ${honorific}, ಆತುರವಿಲ್ಲ. ಊಟದ ನಂತರ ${nextMed.name} ತೆಗೆದುಕೊಳ್ಳಿ. 15 ನಿಮಿಷದಲ್ಲಿ ಮತ್ತೆ ನೆನಪಿಸುತ್ತೇನೆ.`
            : `No problem at all, Mom! Take your ${nextMed.name} after eating something light. I will remind you again in 15 minutes.`;
      } else {
        replyText =
          lang === 'ta'
            ? `பரவாயில்ல ${honorific}, இன்னைக்கு எல்லா மாத்திரையும் ஏற்கனவே போட்டாச்சு!`
            : lang === 'hi'
            ? `कोई बात नहीं ${honorific}, आज की सारी दवाइयाँ पहले ही हो चुकी हैं!`
            : lang === 'kn'
            ? `ಪರವಾಗಿಲ್ಲ ${honorific}, ಇಂದಿನ ಎಲ್ಲಾ ಮಾತ್ರೆಗಳನ್ನು ನೀವು ಈಗಾಗಲೇ ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ!`
            : `No worries, Mom! You have already completed all your medicines for today.`;
      }
    }
    // 4. Yes / Taken
    else if (
      q.includes('taken') ||
      q.includes('took') ||
      q.includes('had it') ||
      q.includes('done') ||
      q.includes('finished') ||
      q.includes('yes') ||
      q.includes('le li') ||
      q.includes('saapten') ||
      q.includes('potuten') ||
      q.includes('ஆமாம்') ||
      q.includes('ஆமா') ||
      q.includes('போட்டேன்') ||
      q.includes('போட்டுட்டேன்') ||
      q.includes('சாப்பிட்டேன்') ||
      q.includes('हाँ') ||
      q.includes('हां') ||
      q.includes('ले ली') ||
      q.includes('खा ली') ||
      q.includes('ಹೌದು') ||
      q.includes('ತೆಗೆದುಕೊಂಡೆ')
    ) {
      const target = room.medicines.find(
        (m) => m.status === 'pending' && q.includes(m.name.toLowerCase().split(' ')[0])
      );
      const { meta } = this.applyAction(code, 'MARK_DOSE_TAKEN', {
        medicineId: target ? target.id : undefined,
        source: 'Voice Assistant',
      });
      targetMedicine = meta.updatedMedicine || null;
      if (targetMedicine) {
        actionTaken = 'dose_marked';
        const upcoming = this.getRoom(code).medicines.find((m) => m.status === 'pending');
        replyText =
          lang === 'ta'
            ? upcoming
              ? `ரொம்ப நல்லது ${honorific}! ${targetMedicine.name} போட்டுட்டீங்கனு குறிச்சுட்டேன். கொஞ்சம் தண்ணி குடிங்க. அடுத்தது ${upcoming.time} மணிக்கு ${upcoming.name}.`
              : `ரொம்ப நல்லது ${honorific}! ${targetMedicine.name} போட்டுட்டீங்கனு குறிச்சுட்டேன். இன்னைக்கு எல்லா மாத்திரையும் முடிஞ்சது, ${caregiver} ரொம்ப சந்தோஷப்படுவாரு!`
            : lang === 'hi'
            ? upcoming
              ? `बहुत बढ़िया ${honorific}! मैंने ${targetMedicine.name} को दर्ज कर लिया है। थोड़ा पानी पी लीजिए। अगली दवा ${upcoming.time} बजे ${upcoming.name} है।`
              : `बहुत बढ़िया ${honorific}! मैंने ${targetMedicine.name} को दर्ज कर लिया है। आज की सारी दवाइयाँ पूरी हो गईं, ${caregiver} बहुत खुश होंगे!`
            : lang === 'kn'
            ? upcoming
              ? `ತುಂಬಾ ಒಳ್ಳೆಯದು ${honorific}! ${targetMedicine.name} ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ ಎಂದು ಗುರುತಿಸಿದ್ದೇನೆ. ಸ್ವಲ್ಪ ನೀರು ಕುಡಿಯಿರಿ. ಮುಂದಿನದು ${upcoming.time} ಕ್ಕೆ ${upcoming.name}.`
              : `ತುಂಬಾ ಒಳ್ಳೆಯದು ${honorific}! ${targetMedicine.name} ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ ಎಂದು ಗುರುತಿಸಿದ್ದೇನೆ. ಇಂದಿನ ಎಲ್ಲಾ ಮಾತ್ರೆಗಳು ಮುಗಿದವು, ${caregiver} ತುಂಬಾ ಖುಷಿಪಡುತ್ತಾರೆ!`
            : upcoming
            ? `Good job, Mom! I have marked your ${targetMedicine.name} as taken. Please drink some water. Your next medicine is ${upcoming.name} at ${upcoming.time}.`
            : `Good job, Mom! I marked your ${targetMedicine.name} as taken. You have completed all your medicines for today, and ${caregiver} will be so happy!`;
      } else {
        actionTaken = 'status_checked';
        replyText =
          lang === 'ta'
            ? `${honorific}, இன்னைக்கு எல்லா மாத்திரையும் நீங்க ஏற்கனவே போட்டுட்டீங்க!`
            : lang === 'hi'
            ? `${honorific}, आज की आपकी सारी दवाइयाँ पहले ही दर्ज हो चुकी हैं!`
            : lang === 'kn'
            ? `${honorific}, ಇಂದಿನ ನಿಮ್ಮ ಎಲ್ಲಾ ಮಾತ್ರೆಗಳು ಈಗಾಗಲೇ ಗುರುತಿಸಲ್ಪಟ್ಟಿವೆ!`
            : `Mom, all your scheduled medicines for today are already taken!`;
      }
    }
    // 5. Next medicine / schedule query
    else if (
      q.includes('next') ||
      q.includes('what') ||
      q.includes('which') ||
      q.includes('when') ||
      q.includes('schedule') ||
      q.includes('medicine') ||
      q.includes('tablet') ||
      q.includes('pill') ||
      q.includes('அடுத்த') ||
      q.includes('மாத்திரை') ||
      q.includes('என்ன') ||
      q.includes('अगली') ||
      q.includes('दवा') ||
      q.includes('ಮುಂದಿನ') ||
      q.includes('ಮಾತ್ರೆ')
    ) {
      const nextMed = room.medicines.find((m) => m.status === 'pending');
      targetMedicine = nextMed || null;
      actionTaken = 'status_checked';
      if (nextMed) {
        replyText =
          lang === 'ta'
            ? `${honorific}, உங்க அடுத்த மாத்திரை ${nextMed.name} (${nextMed.dosage}), ${nextMed.time} மணிக்கு போடணும். ${nextMed.instructions}. இப்போ போட்டுட்டீங்களா?`
            : lang === 'hi'
            ? `${honorific}, आपकी अगली दवा ${nextMed.name} (${nextMed.dosage}) है, जो ${nextMed.time} बजे लेनी है। ${nextMed.instructions}। क्या आपने ले ली?`
            : lang === 'kn'
            ? `${honorific}, ನಿಮ್ಮ ಮುಂದಿನ ಮಾತ್ರೆ ${nextMed.name} (${nextMed.dosage}), ${nextMed.time} ಗಂಟೆಗೆ ತೆಗೆದುಕೊಳ್ಳಬೇಕು. ${nextMed.instructions}. ತೆಗೆದುಕೊಂಡಿದ್ದೀರಾ?`
            : `Mom, your next medicine is ${nextMed.name}, ${nextMed.dosage} at ${nextMed.time}. ${nextMed.instructions}. Have you taken it yet?`;
      } else {
        replyText =
          lang === 'ta'
            ? `${honorific}, இன்னைக்கு உள்ள எல்லா மாத்திரையும் நீங்க போட்டுட்டீங்க! நல்லா ஓய்வெடுங்க.`
            : lang === 'hi'
            ? `${honorific}, आज की आपकी सारी दवाइयाँ पूरी हो चुकी हैं! अब आराम कीजिए।`
            : lang === 'kn'
            ? `${honorific}, ಇಂದಿನ ನಿಮ್ಮ ಎಲ್ಲಾ ಮಾತ್ರೆಗಳನ್ನು ನೀವು ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ! ವಿಶ್ರಾಂತಿ ಪಡೆಯಿರಿ.`
            : `Mom, you have taken all your medicines for today! Wonderful job.`;
      }
    }
    // 6. Water / Hydration
    else if (q.includes('water') || q.includes('thanni') || q.includes('தண்ணி') || q.includes('पानी') || q.includes('ನೀರು')) {
      this.applyAction(code, 'LOG_HYDRATION', { delta: 1 });
      actionTaken = 'hydration_logged';
      const glasses = this.getRoom(code).wellness.hydrationGlasses;
      replyText =
        lang === 'ta'
          ? `நல்லது ${honorific}! நீங்க குடிச்ச தண்ணி கணக்குல சேர்த்துட்டேன். இன்னைக்கு ${glasses} கிளாஸ் தண்ணி குடிச்சிருக்கீங்க.`
          : lang === 'hi'
          ? `बहुत अच्छा ${honorific}! मैंने एक गिलास पानी जोड़ दिया है। आज आपने ${glasses} गिलास पानी पिया है।`
          : lang === 'kn'
          ? `ಒಳ್ಳೆಯದು ${honorific}! ಒಂದು ಗ್ಲಾಸ್ ನೀರು ಸೇರಿಸಿದ್ದೇನೆ. ಇಂದು ನೀವು ${glasses} ಗ್ಲಾಸ್ ನೀರು ಕುಡಿದಿದ್ದೀರಿ.`
          : `Wonderful, Mom! I logged a glass of water for you. You have had ${glasses} glasses today.`;
    }
    // 7. Greeting / General fallback
    else {
      actionTaken = 'greeting';
      replyText = getCheckInPrompt(room, lang);
    }

    const latestRoom = this.getRoom(code);
    if (actionTaken !== 'dose_marked' && actionTaken !== 'emergency_alerted' && actionTaken !== 'dose_not_yet') {
      this.pushActivity(latestRoom, {
        type: 'voice_interaction',
        title: 'Voice Conversation',
        message: `${honorific} asked: "${query}"`,
        details: `VEYA: "${replyText}"`,
      });
      latestRoom.version = (latestRoom.version || 1) + 1;
      latestRoom.updatedAt = new Date().toISOString();
      this.saveToDisk();
      this.broadcastRoom(code, 'STATE_SYNC', { lastAction: 'VOICE_QUERY' });
    }

    return {
      replyText,
      actionTaken,
      targetMedicine,
      room: this.getRoom(code),
    };
  }

  generateWhatsappSummary(roomCode) {
    const room = this.getRoom(roomCode);
    const total = room.medicines.length;
    const taken = room.medicines.filter((m) => m.status === 'taken').length;
    const rate = total > 0 ? Math.round((taken / total) * 100) : 100;
    const lines = [
      `🌿 *VEYA Daily Family Care Summary*`,
      `👵 Parent: ${room.parentProfile.name} (${room.parentProfile.location})`,
      `📊 Today's Adherence: *${rate}% (${taken}/${total} doses taken)*`,
      `💧 Hydration: ${room.wellness.hydrationGlasses}/${room.wellness.hydrationTarget} glasses`,
      `🩺 Vitals: BP ${room.vitals.bloodPressure.systolic}/${room.vitals.bloodPressure.diastolic} | Sugar ${room.vitals.bloodSugar.value} mg/dL`,
      ``,
      `*Today's Schedule:*`,
      ...room.medicines.map((m) => {
        const icon = m.status === 'taken' ? '✅' : m.status === 'missed' ? '❌' : '⏳';
        return `${icon} ${m.time} — ${m.name} (${m.status === 'taken' && m.takenAt ? `Taken at ${m.takenAt}` : m.status.toUpperCase()})`;
      }),
    ];
    if (room.emergency.active) {
      lines.push(`\n🚨 *ACTIVE SOS ALERT*: ${room.emergency.reason} (${room.emergency.timestamp})`);
    }
    return lines.join('\n');
  }
}

function getCheckInPrompt(room, lang = 'en') {
  const nextMed = (room.medicines || []).find((m) => m.status === 'pending');
  const honorific = room.parentProfile?.honorific || 'Amma';
  if (!nextMed) {
    if (lang === 'ta') return `வணக்கம் ${honorific}! நீங்க இன்னைக்கு எல்லா மாத்திரையும் சரியான நேரத்துக்கு போட்டுட்டீங்க. ரொம்ப சந்தோஷம்!`;
    if (lang === 'hi') return `नमस्ते ${honorific}! आज आपने अपनी सारी दवाइयाँ समय पर ले ली हैं। बहुत बढ़िया!`;
    if (lang === 'kn') return `ನಮಸ್ಕಾರ ${honorific}! ಇಂದು ನೀವು ನಿಮ್ಮ ಎಲ್ಲಾ ಮಾತ್ರೆಗಳನ್ನು ಸಮಯಕ್ಕೆ ಸರಿಯಾಗಿ ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ!`;
    return `Hello Mom! You have taken all your medicines on time today. How are you feeling right now?`;
  }
  if (lang === 'ta') {
    return `வணக்கம் ${honorific}! ${nextMed.time} மணிக்கு போட வேண்டிய ${nextMed.name} (${nextMed.dosage}) மாத்திரையை நீங்க போட்டுட்டீங்களா, இல்ல இன்னும் போடலையா?`;
  }
  if (lang === 'hi') {
    return `नमस्ते ${honorific}! ${nextMed.time} बजे वाली ${nextMed.name} (${nextMed.dosage}) दवा आपने ले ली क्या, या अभी बाकी है?`;
  }
  if (lang === 'kn') {
    return `ನಮಸ್ಕಾರ ${honorific}! ${nextMed.time} ಗಂಟೆಗೆ ತೆಗೆದುಕೊಳ್ಳಬೇಕಾದ ${nextMed.name} (${nextMed.dosage}) ಮಾತ್ರೆಯನ್ನು ತೆಗೆದುಕೊಂಡಿದ್ದೀರಾ?`;
  }
  return `Mom, it is time for your ${nextMed.name} (${nextMed.dosage}) scheduled at ${nextMed.time}. Did you take it, or not yet?`;
}

module.exports = new SyncEngine();
