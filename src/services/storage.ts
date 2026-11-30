import { AppState, Medicine, ActivityLog } from '../types';

const STORAGE_KEY = 'veya_medicine_app_state_v1';
export const STATE_CHANGE_EVENT = 'veya_state_updated';

export const INITIAL_DEMO_MEDICINES: Medicine[] = [
  {
    id: 'med-1',
    name: 'Telmisartan 40mg',
    dosage: '1 Tablet',
    time: '08:00 AM',
    rawTime24: '08:00',
    instructions: 'Take after breakfast with warm water (for Blood Pressure)',
    status: 'taken',
    takenAt: '08:12 AM',
    category: 'Morning',
    doctorNote: 'Dr. Ramanathan - Regular BP check monthly',
  },
  {
    id: 'med-2',
    name: 'Metformin 500mg',
    dosage: '1 Tablet',
    time: '01:30 PM',
    rawTime24: '13:30',
    instructions: 'Take strictly after lunch with half glass of water',
    status: 'pending',
    category: 'Afternoon',
    doctorNote: 'Do not take on an empty stomach',
  },
  {
    id: 'med-3',
    name: 'Shelcal 500mg (Calcium + D3)',
    dosage: '1 Tablet',
    time: '04:30 PM',
    rawTime24: '16:30',
    instructions: 'Take after tea or evening snack',
    status: 'pending',
    category: 'Evening',
    doctorNote: 'For bone strength and joint support',
  },
  {
    id: 'med-4',
    name: 'Atorvastatin 10mg',
    dosage: '1 Tablet',
    time: '08:30 PM',
    rawTime24: '20:30',
    instructions: 'Take after light dinner before bedtime',
    status: 'pending',
    category: 'Night',
    doctorNote: 'Lipid control regimen',
  },
];

export const INITIAL_DEMO_ACTIVITIES: ActivityLog[] = [
  {
    id: 'act-1',
    timestamp: new Date(Date.now() - 4 * 3600000).toISOString(),
    timeFormatted: '08:12 AM',
    type: 'dose_taken',
    message: 'Amma confirmed Telmisartan 40mg taken',
    details: 'Verified via voice confirmation ("I took my morning tablet")',
  },
  {
    id: 'act-2',
    timestamp: new Date(Date.now() - 8 * 3600000).toISOString(),
    timeFormatted: '07:30 AM',
    type: 'voice_interaction',
    message: 'Parent asked: "Vanakkam VEYA, what is my first tablet today?"',
    details: 'VEYA responded: "Vanakkam Amma! Telmisartan 40mg after breakfast."',
  },
  {
    id: 'act-3',
    timestamp: new Date(Date.now() - 24 * 3600000).toISOString(),
    timeFormatted: 'Yesterday, 08:45 PM',
    type: 'dose_taken',
    message: 'Amma confirmed Atorvastatin 10mg taken',
    details: 'Marked on time by parent',
  },
];

export function getInitialState(): AppState {
  return {
    parentName: 'Kalyani Amma',
    caregiverName: 'Karthik (Son)',
    medicines: INITIAL_DEMO_MEDICINES,
    activities: INITIAL_DEMO_ACTIVITIES,
    emergencyActive: false,
  };
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const init = getInitialState();
      saveAppState(init);
      return init;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load app state from localStorage:', e);
    return getInitialState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent(STATE_CHANGE_EVENT, { detail: state }));
  } catch (e) {
    console.error('Failed to save app state to localStorage:', e);
  }
}

export function resetDemoState(): AppState {
  const fresh = getInitialState();
  saveAppState(fresh);
  return fresh;
}

export function getCurrentTimeFormatted(): string {
  const d = new Date();
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function markMedicineAsTaken(medicineId: string): { updatedMedicine: Medicine | null; state: AppState } {
  const state = loadAppState();
  const timeStr = getCurrentTimeFormatted();
  let updatedMed: Medicine | null = null;

  state.medicines = state.medicines.map((m) => {
    if (m.id === medicineId) {
      updatedMed = { ...m, status: 'taken', takenAt: timeStr };
      return updatedMed;
    }
    return m;
  });

  const targetMedicine = updatedMed as Medicine | null;
  if (targetMedicine) {
    const newActivity: ActivityLog = {
      id: 'act-' + Date.now(),
      timestamp: new Date().toISOString(),
      timeFormatted: timeStr,
      type: 'dose_taken',
      message: `Amma confirmed ${targetMedicine.name} taken`,
      details: `Scheduled for ${targetMedicine.time} • Marked at ${timeStr}`,
    };
    state.activities = [newActivity, ...state.activities];
    saveAppState(state);
  }

  return { updatedMedicine: targetMedicine, state };
}

export function markNextPendingMedicineTaken(): { updatedMedicine: Medicine | null; state: AppState } {
  const state = loadAppState();
  // Find first pending medicine
  const nextPending = state.medicines.find((m) => m.status === 'pending');
  if (!nextPending) {
    return { updatedMedicine: null, state };
  }
  return markMedicineAsTaken(nextPending.id);
}

export function addNewMedicine(med: Omit<Medicine, 'id' | 'status'>): AppState {
  const state = loadAppState();
  const timeStr = getCurrentTimeFormatted();
  const newMed: Medicine = {
    ...med,
    id: 'med-' + Date.now(),
    status: 'pending',
  };

  // Add and sort by rawTime24
  state.medicines = [...state.medicines, newMed].sort((a, b) => a.rawTime24.localeCompare(b.rawTime24));

  const newActivity: ActivityLog = {
    id: 'act-' + Date.now(),
    timestamp: new Date().toISOString(),
    timeFormatted: timeStr,
    type: 'medicine_added',
    message: `New medicine added: ${newMed.name} (${newMed.dosage})`,
    details: `Scheduled for ${newMed.time} (${newMed.category})`,
  };
  state.activities = [newActivity, ...state.activities];
  saveAppState(state);
  return state;
}

export function triggerEmergencyAlert(source: string = 'Parent Emergency Button'): AppState {
  const state = loadAppState();
  const timeStr = getCurrentTimeFormatted();
  state.emergencyActive = true;
  state.emergencyTimestamp = timeStr;

  const alertLog: ActivityLog = {
    id: 'act-' + Date.now(),
    timestamp: new Date().toISOString(),
    timeFormatted: timeStr,
    type: 'emergency',
    message: `EMERGENCY HELP ALERT triggered by Mom/Amma`,
    details: `Triggered via ${source}. Caregiver notification sent immediately.`,
    isEmergency: true,
  };

  state.activities = [alertLog, ...state.activities];
  saveAppState(state);
  return state;
}

export function resolveEmergencyAlert(): AppState {
  const state = loadAppState();
  const timeStr = getCurrentTimeFormatted();
  state.emergencyActive = false;
  state.emergencyTimestamp = undefined;

  const resolvedLog: ActivityLog = {
    id: 'act-' + Date.now(),
    timestamp: new Date().toISOString(),
    timeFormatted: timeStr,
    type: 'emergency',
    message: `Emergency alert resolved by Caregiver`,
    details: `Checked on Mom/Amma at ${timeStr}. Status back to normal.`,
    isEmergency: false,
  };

  state.activities = [resolvedLog, ...state.activities];
  saveAppState(state);
  return state;
}

export function logVoiceInteraction(query: string, reply: string): void {
  const state = loadAppState();
  const timeStr = getCurrentTimeFormatted();
  const log: ActivityLog = {
    id: 'act-' + Date.now(),
    timestamp: new Date().toISOString(),
    timeFormatted: timeStr,
    type: 'voice_interaction',
    message: `Voice: "${query}"`,
    details: `VEYA: "${reply}"`,
  };
  state.activities = [log, ...state.activities];
  saveAppState(state);
}

export function markMedicineAsMissed(medicineId: string): AppState {
  const state = loadAppState();
  const timeStr = getCurrentTimeFormatted();
  let targetName = '';

  state.medicines = state.medicines.map((m) => {
    if (m.id === medicineId) {
      targetName = m.name;
      return { ...m, status: 'missed', takenAt: undefined };
    }
    return m;
  });

  if (targetName) {
    state.activities = [
      {
        id: 'act-' + Date.now(),
        timestamp: new Date().toISOString(),
        timeFormatted: timeStr,
        type: 'dose_missed',
        message: `${targetName} marked as missed`,
        details: `Updated at ${timeStr} on Caregiver Dashboard`,
      },
      ...state.activities,
    ];
    saveAppState(state);
  }
  return state;
}

export function deleteMedicineById(medicineId: string): AppState {
  const state = loadAppState();
  const target = state.medicines.find((m) => m.id === medicineId);
  state.medicines = state.medicines.filter((m) => m.id !== medicineId);
  if (target) {
    state.activities = [
      {
        id: 'act-' + Date.now(),
        timestamp: new Date().toISOString(),
        timeFormatted: getCurrentTimeFormatted(),
        type: 'medicine_added',
        message: `Removed ${target.name} from schedule`,
        details: `Updated by ${state.caregiverName}`,
      },
      ...state.activities,
    ];
  }
  saveAppState(state);
  return state;
}

export function sendCaregiverNudge(message: string): AppState {
  const state = loadAppState();
  const timeStr = getCurrentTimeFormatted();
  state.activeNudge = {
    id: 'nudge-' + Date.now(),
    message,
    timestamp: timeStr,
  };
  state.activities = [
    {
      id: 'act-' + Date.now(),
      timestamp: new Date().toISOString(),
      timeFormatted: timeStr,
      type: 'voice_interaction',
      message: `Caregiver sent gentle reminder to Amma`,
      details: `"${message}"`,
    },
    ...state.activities,
  ];
  saveAppState(state);
  return state;
}

export function dismissCaregiverNudge(): AppState {
  const state = loadAppState();
  state.activeNudge = undefined;
  saveAppState(state);
  return state;
}
