import React, { useState } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  Clock,
  AlertCircle,
  Plus,
  RotateCcw,
  Pill,
  User,
  Activity,
  Calendar,
  X,
  PhoneCall,
  Check,
  BellRing,
  Trash2,
  Search,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { AppState } from '../types';
import {
  addNewMedicine,
  markMedicineAsTaken,
  markMedicineAsMissed,
  deleteMedicineById,
  sendCaregiverNudge,
  resolveEmergencyAlert,
  resetDemoState,
  saveAppState,
} from '../services/storage';

interface CaregiverDashboardProps {
  appState: AppState;
  onStateChange: (newState: AppState) => void;
}

const PRESET_MEDICINES = [
  { name: 'Amlodipine 5mg', dosage: '1 Tablet', instructions: 'Take after breakfast with water' },
  { name: 'Vitamin D3 60K', dosage: '1 Capsule', instructions: 'Take after lunch with milk or water' },
  { name: 'Pantoprazole 40mg', dosage: '1 Tablet', instructions: 'Take 30 mins before breakfast' },
  { name: 'Paracetamol 500mg', dosage: '1 Tablet', instructions: 'Take after food if needed' },
];

const QUICK_SLOTS = [
  { label: '08:00 AM', raw: '08:00', cat: 'Morning' as const },
  { label: '01:30 PM', raw: '13:30', cat: 'Afternoon' as const },
  { label: '05:00 PM', raw: '17:00', cat: 'Evening' as const },
  { label: '08:30 PM', raw: '20:30', cat: 'Night' as const },
];

export const CaregiverDashboard: React.FC<CaregiverDashboardProps> = ({
  appState,
  onStateChange,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'All' | 'taken' | 'pending' | 'missed'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('1 Tablet');
  const [time12, setTime12] = useState('01:30 PM');
  const [rawTime24, setRawTime24] = useState('13:30');
  const [category, setCategory] = useState<'Morning' | 'Afternoon' | 'Evening' | 'Night'>('Afternoon');
  const [instructions, setInstructions] = useState('Take strictly after food with water');
  const [doctorNote, setDoctorNote] = useState('');

  // Adherence calculations
  const totalMedicines = appState.medicines.length;
  const takenCount = appState.medicines.filter((m) => m.status === 'taken').length;
  const pendingCount = appState.medicines.filter((m) => m.status === 'pending').length;
  const missedCount = appState.medicines.filter((m) => m.status === 'missed').length;
  const adherencePercentage =
    totalMedicines > 0 ? Math.round((takenCount / totalMedicines) * 100) : 0;

  // SVG Ring calculation
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (adherencePercentage / 100) * circumference;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleAddMedicineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const updatedState = addNewMedicine({
      name: name.trim(),
      dosage: dosage.trim() || '1 Tablet',
      time: time12,
      rawTime24: rawTime24 || '12:00',
      category,
      instructions: instructions.trim() || 'Take with water as advised',
      doctorNote: doctorNote.trim() || undefined,
    });

    onStateChange(updatedState);
    setShowAddModal(false);
    showToast(`Added ${name.trim()} (${time12}) to Amma's schedule`);

    setName('');
    setDosage('1 Tablet');
    setDoctorNote('');
  };

  const toggleMedicineStatus = (medId: string, currentStatus: string) => {
    if (currentStatus === 'taken') {
      const updatedMeds = appState.medicines.map((m) =>
        m.id === medId ? { ...m, status: 'pending' as const, takenAt: undefined } : m
      );
      const updatedState = { ...appState, medicines: updatedMeds };
      saveAppState(updatedState);
      onStateChange(updatedState);
      showToast('Dose marked as Pending');
    } else {
      const res = markMedicineAsTaken(medId);
      onStateChange(res.state);
      showToast(`Confirmed ${res.updatedMedicine?.name || 'medicine'} as Taken`);
    }
  };

  const handleMarkMissed = (medId: string, medName: string) => {
    const updated = markMedicineAsMissed(medId);
    onStateChange(updated);
    showToast(`${medName} marked as Missed`);
  };

  const handleDeleteMedicine = (medId: string, medName: string) => {
    const updated = deleteMedicineById(medId);
    onStateChange(updated);
    showToast(`Removed ${medName} from schedule`);
  };

  const handleSendNudge = (medName: string, time: string) => {
    const msg = `Amma, please remember to take your ${medName} (${time}) with water.`;
    const updated = sendCaregiverNudge(msg);
    onStateChange(updated);
    showToast(`Sent gentle reminder for ${medName} to Amma's screen!`);
  };

  const handleResolveEmergency = () => {
    const newState = resolveEmergencyAlert();
    onStateChange(newState);
    showToast('Emergency alert resolved & logged');
  };

  const handleResetDemo = () => {
    if (window.confirm('Reset all demo medicines and activity logs to standard sample data?')) {
      const fresh = resetDemoState();
      onStateChange(fresh);
      showToast('Demo data restored');
    }
  };

  const filteredMedicines = appState.medicines.filter((med) => {
    const matchesStatus = filterStatus === 'All' || med.status === filterStatus;
    const matchesSearch =
      !searchQuery.trim() ||
      med.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      med.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-5 md:py-8">
      {/* Live Action Toast */}
      {toastMsg && (
        <div className="fixed top-20 right-4 left-4 sm:left-auto sm:w-96 z-50 bg-[#0D665C] text-white px-4 py-3.5 rounded-2xl shadow-xl border border-[#B9CEC7] flex items-center gap-3 animate-pop-in">
          <Sparkles className="w-5 h-5 text-[#DCE5DC] shrink-0" />
          <p className="text-xs sm:text-sm font-bold">{toastMsg}</p>
        </div>
      )}

      {/* Active Emergency Banner */}
      {appState.emergencyActive && (
        <div className="mb-6 p-4 sm:p-6 bg-red-600 text-white rounded-3xl shadow-xl flex flex-col md:flex-row items-center justify-between gap-4 border-4 border-red-300 animate-pulse">
          <div className="flex items-center gap-3.5 w-full">
            <div className="p-3 bg-white/20 rounded-2xl shrink-0">
              <ShieldAlert className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
            </div>
            <div>
              <div className="inline-block px-2.5 py-0.5 rounded-full bg-white text-red-700 text-[10px] sm:text-xs font-extrabold uppercase tracking-wider mb-1">
                URGENT ALERT
              </div>
              <h3 className="text-lg sm:text-2xl font-extrabold">
                Emergency Alert by {appState.parentName}!
              </h3>
              <p className="text-red-100 text-xs sm:text-sm mt-0.5">
                Triggered at {appState.emergencyTimestamp || 'recently'}. Please check on Amma immediately.
              </p>
            </div>
          </div>
          <div className="flex gap-2.5 w-full md:w-auto shrink-0">
            <a
              href="tel:+919840012345"
              className="flex-1 md:flex-none px-4 py-3 bg-red-800 hover:bg-red-900 text-white font-bold rounded-2xl text-center shadow flex items-center justify-center gap-2 text-xs sm:text-sm"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Call Amma</span>
            </a>
            <button
              onClick={handleResolveEmergency}
              className="flex-1 md:flex-none px-5 py-3 bg-white text-red-700 font-extrabold rounded-2xl hover:bg-red-50 active:scale-95 transition shadow text-center text-xs sm:text-sm cursor-pointer"
            >
              Mark Safe & Resolve
            </button>
          </div>
        </div>
      )}

      {/* Caregiver Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 bg-white p-5 sm:p-7 rounded-3xl border border-[#DFD8C2] shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#0D665C] mb-1">
            <User className="w-3.5 h-3.5 text-[#0D665C]" />
            <span>Caregiver • {appState.caregiverName}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C2A39] tracking-tight">
            Caregiver Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-[#5A6B7C] mt-0.5 font-medium">
            Live adherence for <span className="font-bold text-[#1C2A39]">{appState.parentName}</span>
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleResetDemo}
            className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-2xl border border-[#DFD8C2] bg-[#FDF7E7] text-[#1C2A39] hover:bg-[#DCE5DC]/50 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#5A6B7C]" />
            <span>Reset</span>
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex-1 sm:flex-none px-5 py-2.5 rounded-2xl bg-[#0D665C] hover:bg-[#094D45] text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition shadow-md active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Medicine</span>
          </button>
        </div>
      </div>

      {/* METRIC CARDS GRID */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 mb-6">
        {/* Adherence Circular Gauge Card */}
        <div className="col-span-2 lg:col-span-1 bg-[#0D665C] text-white rounded-3xl p-5 shadow-md flex items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#B9CEC7]">
              Adherence Today
            </span>
            <div className="text-4xl font-extrabold tracking-tight mt-1">
              {adherencePercentage}%
            </div>
            <p className="text-xs text-[#DCE5DC] mt-1 font-medium">
              {takenCount} of {totalMedicines} doses taken
            </p>
          </div>

          <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
              <circle
                cx="40"
                cy="40"
                r={radius}
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="8"
                fill="transparent"
              />
              <circle
                cx="40"
                cy="40"
                r={radius}
                stroke="#DCE5DC"
                strokeWidth="8"
                strokeLinecap="round"
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <span className="absolute text-xs font-extrabold text-[#DCE5DC]">
              {takenCount}/{totalMedicines}
            </span>
          </div>
        </div>

        {/* Taken Card */}
        <button
          onClick={() => setFilterStatus(filterStatus === 'taken' ? 'All' : 'taken')}
          className={`text-left bg-white rounded-3xl p-4 sm:p-5 border transition active:scale-98 cursor-pointer ${
            filterStatus === 'taken'
              ? 'border-[#0D665C] ring-2 ring-[#B9CEC7]'
              : 'border-[#DFD8C2] hover:border-[#0D665C]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#1A6D3B]">
              Taken
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#DCE5DC] text-[#1A6D3B] flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-3xl sm:text-4xl font-extrabold text-[#1C2A39]">{takenCount}</span>
            <span className="text-[11px] text-[#5A6B7C] block mt-0.5">Confirmed by Amma</span>
          </div>
        </button>

        {/* Pending Card */}
        <button
          onClick={() => setFilterStatus(filterStatus === 'pending' ? 'All' : 'pending')}
          className={`text-left bg-white rounded-3xl p-4 sm:p-5 border transition active:scale-98 cursor-pointer ${
            filterStatus === 'pending'
              ? 'border-amber-500 ring-2 ring-amber-200'
              : 'border-[#DFD8C2] hover:border-amber-400'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
              Pending
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-3xl sm:text-4xl font-extrabold text-[#1C2A39]">{pendingCount}</span>
            <span className="text-[11px] text-[#5A6B7C] block mt-0.5">Upcoming today</span>
          </div>
        </button>

        {/* Missed Card */}
        <button
          onClick={() => setFilterStatus(filterStatus === 'missed' ? 'All' : 'missed')}
          className={`col-span-2 lg:col-span-1 text-left bg-white rounded-3xl p-4 sm:p-5 border transition active:scale-98 cursor-pointer ${
            filterStatus === 'missed'
              ? 'border-rose-500 ring-2 ring-rose-200'
              : 'border-[#DFD8C2] hover:border-rose-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A6B7C]">
              Missed
            </span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between lg:block">
            <span className="text-3xl sm:text-4xl font-extrabold text-[#1C2A39]">{missedCount}</span>
            <span className="text-[11px] text-[#5A6B7C] lg:block mt-0.5">
              {missedCount === 0 ? '✓ Zero missed today' : 'Needs follow-up'}
            </span>
          </div>
        </button>
      </div>

      {/* MAIN TWO-COLUMN SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* TODAY'S MEDICINE SCHEDULE */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-5 sm:p-7 border border-[#DFD8C2] shadow-xs">
          <div className="flex flex-col gap-3 pb-4 border-b border-[#EAE2CC] mb-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#1C2A39] flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#0D665C]" />
                Today's Schedule
              </h2>
              <span className="text-xs font-bold text-[#0D665C] bg-[#DCE5DC]/70 px-2.5 py-1 rounded-full">
                {filteredMedicines.length} shown
              </span>
            </div>

            {/* Search + Filter Chips */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#5A6B7C] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search medicine..."
                  className="w-full pl-9 pr-4 py-2 rounded-2xl border border-[#DFD8C2] bg-[#FDF7E7] text-xs sm:text-sm text-[#1C2A39] focus:outline-none focus:ring-2 focus:ring-[#0D665C]"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-[#FDF7E7] p-1 rounded-2xl border border-[#DFD8C2]">
                {(['All', 'taken', 'pending', 'missed'] as const).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setFilterStatus(filter)}
                    className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition cursor-pointer ${
                      filterStatus === filter
                        ? 'bg-[#0D665C] text-white shadow-xs'
                        : 'text-[#5A6B7C] hover:text-[#1C2A39]'
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3.5">
            {filteredMedicines.length === 0 ? (
              <div className="py-10 text-center text-[#5A6B7C]">
                <Pill className="w-10 h-10 text-[#B9CEC7] mx-auto mb-2" />
                <p className="font-semibold text-sm">No medicines match this filter.</p>
              </div>
            ) : (
              filteredMedicines.map((med) => {
                const isTaken = med.status === 'taken';
                const isMissed = med.status === 'missed';

                return (
                  <div
                    key={med.id}
                    className={`p-4 rounded-2xl border transition-all flex flex-col gap-3 ${
                      isTaken
                        ? 'bg-[#DCE5DC]/35 border-[#B9CEC7]'
                        : isMissed
                        ? 'bg-rose-50/70 border-rose-200'
                        : 'bg-[#FDF7E7]/60 border-[#DFD8C2] hover:border-[#0D665C]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <button
                          onClick={() => toggleMedicineStatus(med.id, med.status)}
                          className={`mt-0.5 w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 transition active:scale-90 cursor-pointer ${
                            isTaken
                              ? 'bg-[#0D665C] text-white'
                              : isMissed
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-white border border-[#DFD8C2] text-[#0D665C]'
                          }`}
                        >
                          {isTaken ? (
                            <Check className="w-5 h-5" />
                          ) : isMissed ? (
                            <AlertCircle className="w-5 h-5" />
                          ) : (
                            <Clock className="w-5 h-5" />
                          )}
                        </button>

                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="font-extrabold text-[#1C2A39] text-base">
                              {med.name}
                            </h3>
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#DCE5DC] text-[#0D665C] font-bold">
                              {med.dosage}
                            </span>
                          </div>
                          <p className="text-xs text-[#5A6B7C] mt-1 font-medium flex items-center gap-1.5">
                            <Utensils className="w-3.5 h-3.5 text-[#0D665C] shrink-0" />
                            <span>{med.instructions}</span>
                          </p>
                          {isTaken && med.takenAt && (
                            <p className="text-[11px] font-bold text-[#1A6D3B] mt-1">
                              ✓ Taken at {med.takenAt}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="font-extrabold text-[#0D665C] text-sm block">
                          {med.time}
                        </span>
                        <span className="text-[11px] text-[#5A6B7C] font-semibold">
                          {med.category}
                        </span>
                      </div>
                    </div>

                    {/* Interactive Action Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#EAE2CC]">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => toggleMedicineStatus(med.id, med.status)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer ${
                            isTaken
                              ? 'bg-[#DCE5DC] text-[#0D665C] hover:bg-[#B9CEC7]'
                              : 'bg-[#0D665C] text-white hover:bg-[#094D45]'
                          }`}
                        >
                          {isTaken ? 'Mark Pending' : 'Confirm Taken'}
                        </button>

                        {!isTaken && !isMissed && (
                          <button
                            onClick={() => handleMarkMissed(med.id, med.name)}
                            className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-rose-50 text-rose-700 hover:bg-rose-100 transition active:scale-95 cursor-pointer"
                          >
                            Mark Missed
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {!isTaken && (
                          <button
                            onClick={() => handleSendNudge(med.name, med.time)}
                            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white border border-[#DFD8C2] text-[#0D665C] hover:bg-[#DCE5DC]/50 flex items-center gap-1 transition active:scale-95 cursor-pointer"
                          >
                            <BellRing className="w-3.5 h-3.5" />
                            <span>Nudge Amma</span>
                          </button>
                        )}

                        <button
                          onClick={() => handleDeleteMedicine(med.id, med.name)}
                          className="p-1.5 rounded-xl text-[#5A6B7C] hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                          title="Remove medicine"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RECENT ACTIVITY & EMERGENCY ALERTS */}
        <div className="bg-white rounded-3xl p-5 sm:p-7 border border-[#DFD8C2] shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-[#EAE2CC] mb-4">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#1C2A39] flex items-center gap-2">
                <Activity className="w-5 h-5 text-[#0D665C]" />
                Recent Activity
              </h2>
              <span className="text-[11px] text-[#0D665C] font-bold bg-[#DCE5DC]/70 px-2.5 py-1 rounded-full flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0D665C] animate-ping" />
                Live
              </span>
            </div>

            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {appState.activities.length === 0 ? (
                <p className="text-xs text-[#5A6B7C] py-6 text-center">No recent activities recorded.</p>
              ) : (
                appState.activities.map((act) => {
                  const isEmerg = act.type === 'emergency' || act.isEmergency;
                  const isDose = act.type === 'dose_taken';
                  const isMissed = act.type === 'dose_missed';
                  return (
                    <div
                      key={act.id}
                      className={`p-3.5 rounded-2xl border text-xs animate-pop-in ${
                        isEmerg
                          ? 'bg-red-50 border-red-200 text-red-900'
                          : isMissed
                          ? 'bg-rose-50 border-rose-200 text-rose-900'
                          : isDose
                          ? 'bg-[#DCE5DC]/45 border-[#B9CEC7] text-[#1C2A39]'
                          : 'bg-[#FDF7E7] border-[#DFD8C2] text-[#1C2A39]'
                      }`}
                    >
                      <div className="flex items-start justify-between font-bold mb-1 gap-2">
                        <span className="flex items-center gap-1.5">
                          {isEmerg ? (
                            <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                          ) : isDose ? (
                            <CheckCircle2 className="w-4 h-4 text-[#1A6D3B] shrink-0" />
                          ) : (
                            <Activity className="w-4 h-4 text-[#0D665C] shrink-0" />
                          )}
                          <span>{act.message}</span>
                        </span>
                        <span className="text-[10px] text-[#5A6B7C] font-semibold shrink-0">
                          {act.timeFormatted}
                        </span>
                      </div>
                      {act.details && (
                        <p className="text-[11px] text-[#5A6B7C] pl-5 leading-relaxed">
                          {act.details}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ADD MEDICINE MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-[#1C2A39]/50 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4">
          <div className="bg-[#FDF7E7] w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#DFD8C2] overflow-hidden animate-pop-in max-h-[92vh] flex flex-col">
            <div className="p-5 bg-[#0D665C] text-white flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-lg sm:text-xl font-extrabold">Add New Medicine</h3>
                <p className="text-xs text-[#DCE5DC] mt-0.5">
                  Quick-fill or customize schedule for Amma
                </p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-2 rounded-full hover:bg-white/20 transition cursor-pointer"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>

            <form onSubmit={handleAddMedicineSubmit} className="p-5 space-y-4 overflow-y-auto bg-white">
              <div>
                <span className="block text-[11px] font-bold uppercase tracking-wider text-[#0D665C] mb-1.5">
                  Quick-Fill Common Medicines:
                </span>
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  {PRESET_MEDICINES.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => {
                        setName(preset.name);
                        setDosage(preset.dosage);
                        setInstructions(preset.instructions);
                      }}
                      className="shrink-0 px-3 py-1.5 rounded-xl bg-[#FDF7E7] hover:bg-[#DCE5DC] text-[#0D665C] text-xs font-bold border border-[#DFD8C2] transition active:scale-95 cursor-pointer"
                    >
                      + {preset.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#1C2A39] mb-1">
                  Medicine Name & Strength *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shelcal 500mg"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#DFD8C2] bg-[#FDF7E7]/50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D665C]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#1C2A39] mb-1">
                    Dosage *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 1 Tablet"
                    value={dosage}
                    onChange={(e) => setDosage(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl border border-[#DFD8C2] bg-[#FDF7E7]/50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D665C]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#1C2A39] mb-1">
                    Day Slot *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full px-4 py-2.5 rounded-2xl border border-[#DFD8C2] bg-[#FDF7E7]/50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D665C]"
                  >
                    <option value="Morning">Morning</option>
                    <option value="Afternoon">Afternoon</option>
                    <option value="Evening">Evening</option>
                    <option value="Night">Night</option>
                  </select>
                </div>
              </div>

              <div>
                <span className="block text-[11px] font-bold uppercase tracking-wider text-[#0D665C] mb-1.5">
                  Quick Time Slots:
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {QUICK_SLOTS.map((slot) => (
                    <button
                      key={slot.label}
                      type="button"
                      onClick={() => {
                        setTime12(slot.label);
                        setRawTime24(slot.raw);
                        setCategory(slot.cat);
                      }}
                      className={`py-2 px-1 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                        time12 === slot.label
                          ? 'bg-[#0D665C] text-white border-[#0D665C]'
                          : 'bg-[#FDF7E7] text-[#1C2A39] border-[#DFD8C2] hover:bg-[#DCE5DC]'
                      }`}
                    >
                      {slot.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#1C2A39] mb-1">
                    Display Time *
                  </label>
                  <input
                    type="text"
                    required
                    value={time12}
                    onChange={(e) => setTime12(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl border border-[#DFD8C2] bg-[#FDF7E7]/50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D665C]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#1C2A39] mb-1">
                    Sort Time (24h)
                  </label>
                  <input
                    type="time"
                    value={rawTime24}
                    onChange={(e) => setRawTime24(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl border border-[#DFD8C2] bg-[#FDF7E7]/50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D665C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#1C2A39] mb-1">
                  Instructions *
                </label>
                <input
                  type="text"
                  required
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#DFD8C2] bg-[#FDF7E7]/50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D665C]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-5 py-3 rounded-2xl border border-[#DFD8C2] text-[#1C2A39] font-bold text-sm hover:bg-[#FDF7E7] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 sm:flex-none px-6 py-3 rounded-2xl bg-[#0D665C] hover:bg-[#094D45] text-white font-extrabold text-sm shadow-md transition active:scale-95 cursor-pointer"
                >
                  Save Medicine
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
