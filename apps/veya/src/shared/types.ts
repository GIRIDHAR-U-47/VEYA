export type LanguageCode = 'en' | 'ta' | 'hi' | 'kn';

export type MedicineStatus = 'taken' | 'pending' | 'missed';
export type PillShape = 'capsule' | 'oval' | 'round';
export type DaySlot = 'Morning' | 'Afternoon' | 'Evening' | 'Night';
export type MoodLevel = 'great' | 'okay' | 'not_good';

export interface MedicineItem {
  id: string;
  name: string;
  strength?: string;
  dosage: string;
  time: string;
  rawTime24: string;
  category: DaySlot;
  instructions: string;
  foodTiming?: 'after_food' | 'before_food' | 'anytime';
  doctorNote?: string;
  status: MedicineStatus;
  takenAt?: string;
  snoozedUntil?: string;
  pillShape?: PillShape;
  pillColor?: string;
  pillAccentColor?: string;
  pillsRemaining?: number;
  refillThreshold?: number;
  refillRequested?: boolean;
}

export interface VitalsSnapshot {
  bloodPressure: {
    systolic: number;
    diastolic: number;
    status: string;
    updatedAt: string;
  };
  bloodSugar: {
    value: number;
    unit: string;
    timing: string;
    status: string;
    updatedAt: string;
  };
  heartRate: {
    bpm: number;
    status: string;
    updatedAt: string;
  };
}

export interface WellnessSnapshot {
  mood: MoodLevel | null;
  moodUpdatedAt?: string;
  hydrationGlasses: number;
  hydrationTarget: number;
}

export interface EmergencyState {
  active: boolean;
  timestamp?: string;
  reason?: string;
  source?: string;
  acknowledgedByCaregiver?: boolean;
}

export interface CaregiverNudge {
  id: string;
  message: string;
  timestamp: string;
  senderName: string;
  autoSpeak?: boolean;
}

export interface VoiceRingEvent {
  id: string;
  message: string;
  language: LanguageCode;
  medicineName?: string | null;
  timestamp: string;
}

export interface CareNote {
  id: string;
  author: string;
  text: string;
  timestamp: string;
  category: string;
}

export interface ActivityItem {
  id: string;
  timestamp: string;
  timeFormatted: string;
  type:
    | 'dose_taken'
    | 'dose_missed'
    | 'emergency'
    | 'medicine_added'
    | 'medicine_updated'
    | 'voice_interaction'
    | 'nudge'
    | 'refill'
    | 'wellness'
    | 'vitals'
    | 'note'
    | 'family_request'
    | 'family_approved'
    | 'family_rejected'
    | 'family_removed'
    | 'family_code';
  title: string;
  message: string;
  details?: string;
  isEmergency?: boolean;
  read?: boolean;
}

export interface WeeklyDayAdherence {
  day: string;
  rate: number;
  taken: number;
  total: number;
}

export type UserRole = 'parent' | 'caregiver';
export type MembershipStatus = 'approved' | 'pending' | 'rejected';

export interface CaregiverPermissions {
  canAddMedicine: boolean;
  canEditMedicine: boolean;
  canDeleteMedicine: boolean;
  canSendReminders: boolean;
  canViewAlerts: boolean;
}

export interface FamilyMember {
  id: string;
  name: string;
  phone: string;
  relation: string;
  status: MembershipStatus;
  requestedAt?: string;
  joinedAt?: string;
  permissions: CaregiverPermissions;
}

export interface VeyaAccount {
  id: string;
  role: UserRole;
  name: string;
  phone: string;
  relation?: string;
  roomCode: string;
  language?: LanguageCode;
}

export interface PresenceInfo {
  parentOnline: boolean;
  caregiverOnline: boolean;
  onlineCaregiverIds?: string[];
  onlineCaregiverCount?: number;
  parentLastSeen: string;
  caregiverLastSeen: string;
}

export interface FamilyRoomState {
  roomCode: string;
  parentId?: string;
  version: number;
  updatedAt: string;
  parentProfile: {
    name: string;
    honorific: string;
    age: number;
    location: string;
    phone: string;
    preferredLanguage: LanguageCode;
    conditions: string[];
  };
  caregiverProfile: {
    name: string;
    relation: string;
    phone: string;
  };
  members?: FamilyMember[];
  doctor: {
    name: string;
    clinic: string;
    phone: string;
  };
  medicines: MedicineItem[];
  weeklyAdherence: WeeklyDayAdherence[];
  vitals: VitalsSnapshot;
  wellness: WellnessSnapshot;
  emergency: EmergencyState;
  activeNudge: CaregiverNudge | null;
  pendingVoiceRing: VoiceRingEvent | null;
  careNotes: CareNote[];
  activities: ActivityItem[];
  unreadAlertCount: number;
  presence: PresenceInfo;
}

export interface VoiceQueryResult {
  success: boolean;
  replyText: string;
  actionTaken:
    | 'dose_marked'
    | 'dose_not_yet'
    | 'emergency_alerted'
    | 'status_checked'
    | 'greeting'
    | 'hydration_logged'
    | 'general';
  targetMedicine?: MedicineItem | null;
  room: FamilyRoomState;
}
