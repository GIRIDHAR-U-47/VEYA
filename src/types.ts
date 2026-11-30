export type MedicineStatus = 'taken' | 'pending' | 'missed';

export interface Medicine {
  id: string;
  name: string;
  dosage: string;
  time: string; // e.g. "08:30 AM", "01:30 PM", "08:00 PM"
  rawTime24: string; // "08:30", "13:30", "20:00" for sorting
  instructions: string; // e.g. "Take after breakfast with warm water"
  status: MedicineStatus;
  takenAt?: string; // Time string when taken
  category: 'Morning' | 'Afternoon' | 'Evening' | 'Night';
  doctorNote?: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  timeFormatted: string;
  type: 'dose_taken' | 'dose_missed' | 'emergency' | 'medicine_added' | 'voice_interaction';
  message: string;
  details?: string;
  isEmergency?: boolean;
}

export interface CaregiverNudge {
  id: string;
  message: string;
  timestamp: string;
}

export interface AppState {
  parentName: string;
  caregiverName: string;
  medicines: Medicine[];
  activities: ActivityLog[];
  emergencyActive: boolean;
  emergencyTimestamp?: string;
  activeNudge?: CaregiverNudge;
}
