const fs = require('fs');
const os = require('os');
const path = require('path');

const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const BUNDLED_DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_DIR = IS_SERVERLESS ? path.join(os.tmpdir(), 'veya-data') : BUNDLED_DATA_DIR;
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const SEED_STORE_FILE = path.join(BUNDLED_DATA_DIR, 'store.json');

try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch (err) {
  console.warn('[VEYA Store] Directory init warning:', err.message);
}

function getInitialState() {
  const todayStr = new Date().toISOString().split('T')[0];
  
  // Seed past 7 days with realistic doses so weekly adherence is meaningful
  const pastDoses = [];
  const daysAgo = (n) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString().split('T')[0];
  };

  // Generate 7 days of dose history (approx 85-90% adherence)
  for (let i = 6; i >= 1; i--) {
    const day = daysAgo(i);
    pastDoses.push(
      {
        id: `dose-${day}-1`,
        medicineId: 'med-1',
        medicineName: 'Sugar Tablet (Metformin 500mg)',
        date: day,
        scheduledTime: '08:00 AM',
        takenAt: `${day}T08:14:20Z`,
        status: 'taken',
        note: 'Taken after idli'
      },
      {
        id: `dose-${day}-2`,
        medicineId: 'med-2',
        medicineName: 'BP Tablet (Amlodipine 5mg)',
        date: day,
        scheduledTime: '08:00 AM',
        takenAt: `${day}T08:15:02Z`,
        status: 'taken',
        note: 'Taken with water'
      },
      {
        id: `dose-${day}-3`,
        medicineId: 'med-3',
        medicineName: 'Night Sugar Tablet (Metformin 500mg)',
        date: day,
        scheduledTime: '08:30 PM',
        takenAt: i === 3 ? null : `${day}T20:34:11Z`,
        status: i === 3 ? 'missed' : 'taken',
        note: i === 3 ? 'User was asleep early' : 'Taken after dinner'
      }
    );
  }

  // Today's initial doses
  pastDoses.push(
    {
      id: `dose-${todayStr}-1`,
      medicineId: 'med-1',
      medicineName: 'Sugar Tablet (Metformin 500mg)',
      date: todayStr,
      scheduledTime: '08:00 AM',
      takenAt: `${todayStr}T08:22:15Z`,
      status: 'taken',
      note: 'Confirmed by voice ("saaptuten")'
    },
    {
      id: `dose-${todayStr}-2`,
      medicineId: 'med-2',
      medicineName: 'BP Tablet (Amlodipine 5mg)',
      date: todayStr,
      scheduledTime: '08:00 AM',
      takenAt: `${todayStr}T08:22:30Z`,
      status: 'taken',
      note: 'Confirmed by voice'
    },
    {
      id: `dose-${todayStr}-3`,
      medicineId: 'med-3',
      medicineName: 'Night Sugar Tablet (Metformin 500mg)',
      date: todayStr,
      scheduledTime: '08:30 PM',
      takenAt: null,
      status: 'pending',
      note: 'Scheduled for tonight after dinner'
    }
  );

  return {
    profile: {
      name: 'Parvathi Amma',
      preferredName: 'Amma',
      gender: 'female',
      age: 72,
      location: 'Madurai, Tamil Nadu',
      language: 'ta-IN', // Default to Tamil, can be changed to hi-IN, te-IN, en-IN
      onboardingCompleted: true,
      emergencyContact: {
        name: 'Ramkumar (Son)',
        relation: 'Son (Bengaluru)',
        phone: '+91 98401 23456',
        whatsapp: '+91 98401 23456'
      },
      doctor: {
        name: 'Dr. R. Soundararajan',
        clinic: 'Meenakshi Health Clinic, Madurai',
        phone: '+91 94432 10987'
      }
    },
    medicines: [
      {
        id: 'med-1',
        name: 'Sugar Tablet (Metformin 500mg)',
        dosage: '1 tablet',
        timeOfDay: 'morning',
        scheduledTime: '08:00 AM',
        notes: 'Take after breakfast with water. Never on empty stomach.',
        category: 'Diabetes'
      },
      {
        id: 'med-2',
        name: 'BP Tablet (Amlodipine 5mg)',
        dosage: '1 tablet',
        timeOfDay: 'morning',
        scheduledTime: '08:00 AM',
        notes: 'Take in the morning with lukewarm water.',
        category: 'Blood Pressure'
      },
      {
        id: 'med-3',
        name: 'Night Sugar Tablet (Metformin 500mg)',
        dosage: '1 tablet',
        timeOfDay: 'night',
        scheduledTime: '08:30 PM',
        notes: 'Take right after dinner before sleeping.',
        category: 'Diabetes'
      }
    ],
    doses: pastDoses,
    alerts: [
      {
        id: 'alert-sample-1',
        type: 'ROUTINE',
        severity: 'info',
        timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
        title: 'Morning Medicines Confirmed',
        message: 'Amma confirmed taking Sugar & BP tablets by voice.',
        channel: 'Voice Log'
      }
    ]
  };
}

class Store {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const sourceFile = fs.existsSync(STORE_FILE)
        ? STORE_FILE
        : (fs.existsSync(SEED_STORE_FILE) ? SEED_STORE_FILE : null);
      if (sourceFile) {
        const raw = fs.readFileSync(sourceFile, 'utf-8');
        return JSON.parse(raw);
      }
    } catch (err) {
      console.warn('[VEYA Store] Could not parse existing store file, initializing fresh:', err.message);
    }
    const fresh = getInitialState();
    this.save(fresh);
    return fresh;
  }

  save(dataToSave = this.data) {
    try {
      fs.writeFileSync(STORE_FILE, JSON.stringify(dataToSave, null, 2), 'utf-8');
    } catch (err) {
      console.error('[VEYA Store] Error saving store file:', err.message);
    }
  }

  getProfile() {
    return this.data.profile;
  }

  updateProfile(updates) {
    this.data.profile = { ...this.data.profile, ...updates };
    this.save();
    return this.data.profile;
  }

  getMedicines() {
    return this.data.medicines || [];
  }

  addMedicine(med) {
    const newMed = {
      id: `med-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: med.name || 'Medicine',
      dosage: med.dosage || '1 tablet',
      timeOfDay: med.timeOfDay || 'morning',
      scheduledTime: med.scheduledTime || (med.timeOfDay === 'night' ? '08:30 PM' : '08:00 AM'),
      notes: med.notes || 'Take as advised with water.',
      category: med.category || 'General'
    };
    this.data.medicines.push(newMed);
    this.save();
    return newMed;
  }

  setMedicines(medicinesList) {
    this.data.medicines = medicinesList;
    this.save();
    return this.data.medicines;
  }

  deleteMedicine(id) {
    this.data.medicines = this.data.medicines.filter((m) => m.id !== id);
    this.save();
    return this.data.medicines;
  }

  getDoses(dateStr) {
    const targetDate = dateStr || new Date().toISOString().split('T')[0];
    return this.data.doses.filter((d) => d.date === targetDate);
  }

  logDose(medicineId, status, note = '') {
    const todayStr = new Date().toISOString().split('T')[0];
    let med = this.data.medicines.find((m) => m.id === medicineId);
    if (!med && this.data.medicines.length > 0) {
      med = this.data.medicines[0];
    }
    const medName = med ? med.name : 'Prescribed Tablet';

    // Check if an entry already exists for today & this medicine
    let doseEntry = this.data.doses.find(
      (d) => d.date === todayStr && (d.medicineId === medicineId || d.medicineName === medName)
    );

    if (doseEntry) {
      doseEntry.status = status;
      doseEntry.takenAt = status === 'taken' ? new Date().toISOString() : null;
      doseEntry.note = note || doseEntry.note;
    } else {
      doseEntry = {
        id: `dose-${Date.now()}`,
        medicineId: med ? med.id : medicineId,
        medicineName: medName,
        date: todayStr,
        scheduledTime: med ? med.scheduledTime : 'Today',
        takenAt: status === 'taken' ? new Date().toISOString() : null,
        status: status,
        note: note
      };
      this.data.doses.push(doseEntry);
    }

    this.save();
    return doseEntry;
  }

  getWeeklyAdherence() {
    const daysAgo = (n) => {
      const d = new Date();
      d.setDate(d.getDate() - n);
      return d.toISOString().split('T')[0];
    };

    const past7Days = [];
    for (let i = 6; i >= 0; i--) {
      past7Days.push(daysAgo(i));
    }

    const relevantDoses = this.data.doses.filter((d) => past7Days.includes(d.date));
    const totalScheduled = relevantDoses.length;
    const totalTaken = relevantDoses.filter((d) => d.status === 'taken').length;
    const totalMissed = relevantDoses.filter((d) => d.status === 'missed').length;
    const totalPending = relevantDoses.filter((d) => d.status === 'pending').length;

    const rate = totalScheduled > 0 ? Math.round((totalTaken / totalScheduled) * 100) : 100;

    // Daily breakdown for visual chart in family dashboard
    const dailyBreakdown = past7Days.map((date) => {
      const dayDoses = relevantDoses.filter((d) => d.date === date);
      const taken = dayDoses.filter((d) => d.status === 'taken').length;
      const missed = dayDoses.filter((d) => d.status === 'missed').length;
      const pending = dayDoses.filter((d) => d.status === 'pending').length;
      return {
        date,
        total: dayDoses.length,
        taken,
        missed,
        pending,
        adherence: dayDoses.length > 0 ? Math.round((taken / dayDoses.length) * 100) : 100
      };
    });

    return {
      rate,
      totalScheduled,
      totalTaken,
      totalMissed,
      totalPending,
      dailyBreakdown
    };
  }

  addAlert(alertData) {
    const newAlert = {
      id: `alert-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: alertData.type || 'HEALTH_EVENT',
      severity: alertData.severity || 'warning', // info | warning | critical
      title: alertData.title || 'Elder Event Logged',
      message: alertData.message || '',
      channel: alertData.channel || 'Voice Escalation',
      simulatedDispatch: {
        smsSent: true,
        whatsappSent: true,
        callTriggered: alertData.severity === 'critical',
        recipients: [
          this.data.profile.emergencyContact.name,
          this.data.profile.doctor.name
        ]
      }
    };
    this.data.alerts.unshift(newAlert);
    // Keep max 50 alerts
    if (this.data.alerts.length > 50) {
      this.data.alerts = this.data.alerts.slice(0, 50);
    }
    this.save();
    return newAlert;
  }

  getAlerts(limit = 20) {
    return (this.data.alerts || []).slice(0, limit);
  }

  generateDailySummary() {
    const todayStr = new Date().toISOString().split('T')[0];
    const todayDoses = this.getDoses(todayStr);
    const profile = this.data.profile;
    const adherence = this.getWeeklyAdherence();

    const taken = todayDoses.filter((d) => d.status === 'taken');
    const missed = todayDoses.filter((d) => d.status === 'missed');
    const pending = todayDoses.filter((d) => d.status === 'pending');

    const lines = [
      `👵 *VEYA Elder Daily Care Summary*`,
      `📅 Date: ${todayStr}`,
      `👤 Patient: ${profile.name} (${profile.location})`,
      `━━━━━━━━━━━━━━━━━━━━`,
      `📊 *Today's Medicine Status:*`,
      ...todayDoses.map((d) => {
        const symbol = d.status === 'taken' ? '✅' : d.status === 'missed' ? '❌' : '⏳';
        return `• ${symbol} *${d.medicineName}*: ${d.status.toUpperCase()} (${d.scheduledTime})`;
      }),
      `━━━━━━━━━━━━━━━━━━━━`,
      `📈 *7-Day Adherence Score:* ${adherence.rate}% (${adherence.totalTaken}/${adherence.totalScheduled} doses)`,
      `🚨 *Alerts Today:* ${todayDoses.length === 0 ? 'None' : missed.length > 0 ? `${missed.length} dose(s) missed` : 'All scheduled doses on track'}`
    ];

    const criticalAlerts = this.data.alerts.filter(
      (a) => a.severity === 'critical' && a.timestamp.startsWith(todayStr)
    );

    if (criticalAlerts.length > 0) {
      lines.push(`⚠️ *Critical Alerts Logged Today:*`);
      criticalAlerts.forEach((a) => {
        lines.push(`  - 🚨 ${a.title}: ${a.message}`);
      });
    }

    lines.push(`━━━━━━━━━━━━━━━━━━━━`);
    lines.push(`💬 _Sent via VEYA Voice Companion for Elders_`);

    return lines.join('\n');
  }

  resetDemo() {
    this.data = getInitialState();
    this.save();
    return this.data;
  }
}

module.exports = new Store();
