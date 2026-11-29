import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Volume2,
  Keyboard,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  ArrowRight,
  RefreshCw,
  Phone,
  Sparkles,
  Pill
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const VOICE_STATES = {
  READY: 'Ready',
  SPEAKING: 'Speaking',
  LISTENING: 'Listening',
  PROCESSING: 'Processing',
  RESPONSE_RECEIVED: 'Response received',
  COMPLETED: 'Completed',
  MIC_UNAVAILABLE: 'Microphone unavailable',
  RECOGNITION_ERROR: 'Recognition error'
};

const LANGUAGES = [
  { code: 'ta-IN', label: 'தமிழ்', name: 'Tamil' },
  { code: 'hi-IN', label: 'हिंदी', name: 'Hindi' },
  { code: 'en-IN', label: 'EN', name: 'English' },
  { code: 'te-IN', label: 'తెలుగు', name: 'Telugu' }
];

const DOSE_STATUS_STYLE = {
  taken: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/40',
  delayed: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/40',
  not_taken: 'bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/40',
  missed: 'bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/40',
  pending: 'bg-[#202020] text-[#A1A1AA] border-[#2B2B2B]'
};

function findBestVoice(langCode) {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  const prefix = langCode.split('-')[0];
  return (
    voices.find((v) => v.lang === langCode) ||
    voices.find((v) => v.lang.startsWith(prefix)) ||
    null
  );
}

function notifyFamilyTabs(parentId) {
  const payload = { type: 'voice_updated', parentId, at: Date.now() };
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel('dawai_saathi_sync');
      ch.postMessage(payload);
      ch.close();
    }
    localStorage.setItem('dawai_saathi_sync_ts', String(payload.at));
  } catch {
    // ignore storage/channel errors
  }
}

export default function ParentVoicePage() {
  const { caregiver } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedParentId = searchParams.get('parentId') || '';

  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedLang, setSelectedLang] = useState('ta-IN');
  const [selectedDoseId, setSelectedDoseId] = useState('');
  const [voiceState, setVoiceState] = useState(VOICE_STATES.READY);
  const [statusNote, setStatusNote] = useState('Tap the microphone to respond');

  const [recognizedText, setRecognizedText] = useState('');
  const [assistantReply, setAssistantReply] = useState('');
  const [confirmationStatus, setConfirmationStatus] = useState('');
  const [detectedIntent, setDetectedIntent] = useState('');
  const [updatedMedicineName, setUpdatedMedicineName] = useState('');
  const [isEmergencyBanner, setIsEmergencyBanner] = useState(false);

  const [showTypeDrawer, setShowTypeDrawer] = useState(false);
  const [typedText, setTypedText] = useState('');
  const [speechSupported, setSpeechSupported] = useState(true);
  const [consentGranted, setConsentGranted] = useState(true);

  const recognitionRef = useRef(null);
  const lastTriggeredIdRef = useRef('');
  const repromptTimerRef = useRef(null);

  // Refs prevent stale closures inside Web Speech API event callbacks
  const ctxRef = useRef(null);
  const langRef = useRef('ta-IN');
  const consentRef = useRef(true);
  const selectedDoseIdRef = useRef('');

  useEffect(() => { ctxRef.current = ctx; }, [ctx]);
  useEffect(() => { langRef.current = selectedLang; }, [selectedLang]);
  useEffect(() => { consentRef.current = consentGranted; }, [consentGranted]);
  useEffect(() => { selectedDoseIdRef.current = selectedDoseId; }, [selectedDoseId]);

  const speakText = useCallback((text, langOverride, onDone) => {
    const lang = langOverride || langRef.current;
    if (!text) {
      if (onDone) onDone();
      return;
    }
    setAssistantReply(text);

    if (!('speechSynthesis' in window)) {
      if (onDone) onDone();
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang;
      utter.rate = ctxRef.current?.parent?.reminderPreferences?.voiceSpeed || 0.92;
      const voice = findBestVoice(lang);
      if (voice) utter.voice = voice;

      setVoiceState(VOICE_STATES.SPEAKING);
      setStatusNote('Dawai Saathi is speaking...');

      utter.onend = () => {
        setVoiceState(VOICE_STATES.READY);
        setStatusNote('Tap microphone to reply');
        if (onDone) onDone();
      };
      utter.onerror = () => {
        setVoiceState(VOICE_STATES.READY);
        if (onDone) onDone();
      };
      window.speechSynthesis.speak(utter);
    } catch {
      setVoiceState(VOICE_STATES.READY);
      if (onDone) onDone();
    }
  }, []);

  const loadContext = useCallback(async (silent = false) => {
    try {
      const qs = requestedParentId ? `?parentId=${encodeURIComponent(requestedParentId)}` : '';
      const data = await apiRequest(`/api/voice/context${qs}`);
      setCtx(data);
      ctxRef.current = data;
      setLoadError('');
      if (!silent && data.parent?.preferredLanguage) {
        setSelectedLang(data.parent.preferredLanguage);
        langRef.current = data.parent.preferredLanguage;
      }

      const queuedAt = data.activeReminder?.manualTriggerQueuedAt;
      const trigKey = data.activeReminder ? `${data.activeReminder.id}:${queuedAt}` : '';
      if (queuedAt && trigKey !== lastTriggeredIdRef.current) {
        lastTriggeredIdRef.current = trigKey;
        if (data.activeReminder?.id) {
          const matchingDose = data.todayDoses?.find((d) => d.reminderId === data.activeReminder.id);
          if (matchingDose) setSelectedDoseId(matchingDose.id);
        }
        speakText(data.reminderPrompt, data.parent?.preferredLanguage || 'ta-IN', () => {
          apiRequest('/api/voice/clear-trigger', {
            method: 'POST',
            body: JSON.stringify({ reminderId: data.activeReminder.id })
          }).catch(() => {});
        });
      }
    } catch (err) {
      setLoadError(err.message);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [requestedParentId, speakText]);

  useEffect(() => {
    loadContext(false);
    const interval = setInterval(() => loadContext(true), 4000);
    const onFocus = () => loadContext(true);
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      clearTimeout(repromptTimerRef.current);
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, [loadContext]);

  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setSpeechSupported(false);
      setShowTypeDrawer(true);
      setVoiceState(VOICE_STATES.MIC_UNAVAILABLE);
      setStatusNote('Browser speech recognition is unavailable here. Use "Type instead" below.');
    } else {
      setSpeechSupported(true);
    }
  }, []);

  const submitVoiceResponse = useCallback(async (rawText) => {
    const trimmed = (rawText || '').trim();
    const currentCtx = ctxRef.current;
    if (!trimmed || !currentCtx?.parent) return;

    clearTimeout(repromptTimerRef.current);
    setRecognizedText(trimmed);
    setVoiceState(VOICE_STATES.PROCESSING);
    setStatusNote('Understanding your response...');

    const manualDose = currentCtx.todayDoses?.find((d) => d.id === selectedDoseIdRef.current) || null;
    const targetMedicineId = manualDose?.medicineId || currentCtx.activeMedicine?.id || null;
    const targetReminderId = manualDose?.reminderId || currentCtx.activeReminder?.id || null;

    try {
      const data = await apiRequest('/api/voice/submit', {
        method: 'POST',
        body: JSON.stringify({
          parentId: currentCtx.parent.id,
          medicineId: targetMedicineId,
          reminderId: targetReminderId,
          text: trimmed,
          language: langRef.current,
          consentGranted: consentRef.current
        })
      });

      setDetectedIntent(data.intent);
      setConfirmationStatus(data.confirmationStatus);
      setIsEmergencyBanner(Boolean(data.isEmergency));
      setUpdatedMedicineName(data.updatedDose?.medicineName || '');
      setVoiceState(VOICE_STATES.RESPONSE_RECEIVED);
      setStatusNote(`Status updated: ${data.confirmationStatus}`);

      if (data.updatedContext) {
        setCtx(data.updatedContext);
        ctxRef.current = data.updatedContext;
        // Clear manual selection if that dose was just completed, so UI advances to next pending dose
        if (manualDose && data.updatedDose?.id === manualDose.id && data.intent === 'DOSE_TAKEN') {
          setSelectedDoseId('');
        }
      } else {
        loadContext(true);
      }

      notifyFamilyTabs(currentCtx.parent.id);

      if (data.spokenText) {
        speakText(data.spokenText, langRef.current, () => {
          setVoiceState(VOICE_STATES.COMPLETED);
          setStatusNote(`Recorded (${data.confirmationStatus}). Tap mic anytime.`);
        });
      } else {
        setVoiceState(VOICE_STATES.COMPLETED);
      }
    } catch (err) {
      setVoiceState(VOICE_STATES.RECOGNITION_ERROR);
      setStatusNote(err.message);
    }
  }, [loadContext, speakText]);

  const startListening = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SR) {
      setSpeechSupported(false);
      setShowTypeDrawer(true);
      setVoiceState(VOICE_STATES.MIC_UNAVAILABLE);
      setStatusNote('Speech recognition unsupported in this browser. Type your reply below.');
      return;
    }

    if (voiceState === VOICE_STATES.LISTENING && recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }

    try {
      const recognition = new SR();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = langRef.current;
      recognitionRef.current = recognition;

      recognition.onstart = () => {
        setVoiceState(VOICE_STATES.LISTENING);
        setStatusNote('Listening... please speak clearly');
      };

      recognition.onresult = (event) => {
        let interim = '';
        let finalText = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            finalText += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }
        const live = finalText || interim;
        if (live) setRecognizedText(live);
        if (finalText.trim()) {
          submitVoiceResponse(finalText.trim());
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'audio-capture') {
          setVoiceState(VOICE_STATES.MIC_UNAVAILABLE);
          setStatusNote('Microphone unavailable or permission denied. Use "Type instead" below.');
          setShowTypeDrawer(true);
        } else {
          setVoiceState(VOICE_STATES.RECOGNITION_ERROR);
          setStatusNote(`Could not recognize speech (${event.error}). Try again or type instead.`);
        }
      };

      recognition.onend = () => {
        setVoiceState((prev) => (prev === VOICE_STATES.LISTENING ? VOICE_STATES.READY : prev));
      };

      recognition.start();
    } catch {
      setVoiceState(VOICE_STATES.MIC_UNAVAILABLE);
      setShowTypeDrawer(true);
    }
  };

  const handleLanguageChange = async (langCode) => {
    setSelectedLang(langCode);
    langRef.current = langCode;
    if (ctx?.parent?.id) {
      try {
        await apiRequest('/api/voice/parent-language', {
          method: 'PATCH',
          body: JSON.stringify({ parentId: ctx.parent.id, language: langCode })
        });
        loadContext(true);
        notifyFamilyTabs(ctx.parent.id);
      } catch {
        // non-blocking
      }
    }
  };

  const handleSpeakReminder = () => {
    if (!ctx?.reminderPrompt) return;
    speakText(ctx.reminderPrompt, selectedLang, () => {
      if (speechSupported) {
        startListening();
        clearTimeout(repromptTimerRef.current);
        repromptTimerRef.current = setTimeout(() => {
          setStatusNote('No response heard yet — tap the microphone or type your reply.');
        }, 15000);
      }
    });
  };

  const handleParentSwitch = (newParentId) => {
    setSearchParams(newParentId ? { parentId: newParentId } : {});
    setSelectedDoseId('');
    setRecognizedText('');
    setAssistantReply('');
    setConfirmationStatus('');
    setDetectedIntent('');
    setUpdatedMedicineName('');
    setIsEmergencyBanner(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#090909] flex items-center justify-center text-white">
        <div className="flex items-center gap-3 text-lg text-[#A1A1AA]">
          <RefreshCw className="w-5 h-5 animate-spin text-[#0F9B83]" />
          Loading Dawai Saathi Voice Companion...
        </div>
      </div>
    );
  }

  if (loadError && !ctx) {
    return (
      <div className="min-h-screen bg-[#090909] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#181818] border border-[#2B2B2B] rounded-2xl p-6 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-[#F59E0B] mx-auto" />
          <h1 className="text-xl font-semibold text-white">Connection Notice</h1>
          <p className="text-[#A1A1AA] text-sm">{loadError}</p>
          <div className="flex flex-wrap gap-3 justify-center">
            <button
              onClick={() => loadContext(false)}
              className="px-4 py-2 rounded-xl bg-[#0F9B83] text-white font-medium hover:bg-[#0d8772]"
            >
              Retry Connection
            </button>
            <Link
              to="/family"
              className="px-4 py-2 rounded-xl bg-[#202020] border border-[#2B2B2B] text-white font-medium"
            >
              Open Family Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const parent = ctx?.parent;
  const todayDoses = ctx?.todayDoses || [];
  const selectedDose = todayDoses.find((d) => d.id === selectedDoseId) || null;
  const activeMed = selectedDose
    ? ctx?.medicines?.find((m) => m.id === selectedDose.medicineId) || ctx?.activeMedicine
    : ctx?.activeMedicine;
  const activeRem = selectedDose
    ? ctx?.reminders?.find((r) => r.id === selectedDose.reminderId) || ctx?.activeReminder
    : ctx?.activeReminder;
  const todayDose =
    selectedDose ||
    todayDoses.find((d) => (activeRem ? d.reminderId === activeRem.id : d.medicineId === activeMed?.id));

  const isListening = voiceState === VOICE_STATES.LISTENING;
  const isSpeaking = voiceState === VOICE_STATES.SPEAKING;

  return (
    <div className="min-h-screen bg-[#090909] text-white flex flex-col items-center justify-between px-4 py-5 sm:py-7">
      {/* Top Bar */}
      <header className="w-full max-w-2xl flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#2B2B2B]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0F9B83]/20 border border-[#0F9B83]/40 flex items-center justify-center text-[#0F9B83] font-bold text-lg">
            DS
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight text-white">Dawai Saathi</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-[#202020] border border-[#2B2B2B] text-[#0F9B83] font-medium">
                VEYA Voice
              </span>
              {parent?.isDemo && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#181818] text-[#F59E0B] border border-[#2B2B2B]">
                  DEMO
                </span>
              )}
            </div>
            <p className="text-xs text-[#A1A1AA]">
              Speaking with <strong className="text-white">{parent?.fullName}</strong> ({parent?.relationship})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-[#101010] border border-[#2B2B2B] rounded-full p-1">
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                onClick={() => handleLanguageChange(lang.code)}
                className={`px-3 py-1.5 rounded-full text-sm font-semibold transition ${
                  selectedLang === lang.code
                    ? 'bg-[#0F9B83] text-white'
                    : 'text-[#A1A1AA] hover:text-white'
                }`}
                title={lang.name}
              >
                {lang.label}
              </button>
            ))}
          </div>

          <Link
            to={caregiver ? '/family' : '/login'}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#181818] border border-[#2B2B2B] hover:border-[#0F9B83] text-sm font-medium text-white transition"
          >
            Family Portal <ArrowRight className="w-4 h-4 text-[#0F9B83]" />
          </Link>
        </div>
      </header>

      {/* Main Elderly-Friendly Voice Stage */}
      <main className="w-full max-w-xl flex-1 flex flex-col items-center justify-center py-6 space-y-5">
        {isEmergencyBanner && (
          <div className="w-full bg-[#EF4444]/15 border border-[#EF4444] rounded-2xl p-4 space-y-2">
            <div className="flex items-center gap-2 text-[#EF4444] font-bold text-base">
              <ShieldAlert className="w-5 h-5 shrink-0" />
              Health Alert Logged for Your Family
            </div>
            <p className="text-sm text-white">
              Please sit down calmly. Your symptom has been recorded on the Family Dashboard. If symptoms are severe or worsen, seek immediate medical assistance.
            </p>
            {ctx?.emergencyContacts?.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {ctx.emergencyContacts.map((c) => (
                  <a
                    key={c.id}
                    href={`tel:${c.phone}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EF4444] text-white text-xs font-semibold"
                  >
                    <Phone className="w-3.5 h-3.5" /> {c.name}: {c.phone}
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Active Medicine Reminder Card */}
        <div className="w-full bg-[#181818] border border-[#2B2B2B] rounded-2xl p-5 text-center space-y-3">
          <div className="flex items-center justify-center gap-2 text-xs uppercase tracking-wider text-[#A1A1AA]">
            <Clock className="w-4 h-4 text-[#0F9B83]" />
            <span>
              {activeRem ? `${activeRem.scheduleType} Reminder · ${activeRem.reminderTime}` : 'Medicine Reminder'}
            </span>
            {todayDose && (
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                  DOSE_STATUS_STYLE[todayDose.status] || DOSE_STATUS_STYLE.pending
                }`}
              >
                {todayDose.status.replace('_', ' ').toUpperCase()}
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold leading-snug text-white">
            {ctx?.reminderPrompt || `Hello ${parent?.fullName}, it is time for your medicine.`}
          </h1>

          {activeMed && (
            <p className="text-sm text-[#A1A1AA]">
              {activeMed.name} {activeMed.strength ? `(${activeMed.strength})` : ''} · {activeMed.dosage} ·{' '}
              <span className="text-[#0F9B83] font-medium">{activeMed.foodInstruction}</span>
            </p>
          )}

          <div className="pt-1 flex justify-center">
            <button
              onClick={handleSpeakReminder}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#202020] hover:bg-[#2B2B2B] border border-[#2B2B2B] text-sm font-medium text-white transition"
            >
              <Volume2 className="w-4 h-4 text-[#0F9B83]" />
              Listen to Reminder
            </button>
          </div>
        </div>

        {/* Large Concentric Ripple Microphone Centerpiece */}
        <div className="flex flex-col items-center space-y-4 py-1">
          <div className="relative flex items-center justify-center">
            <div
              className={`w-52 h-52 rounded-full flex items-center justify-center transition-all ${
                isListening
                  ? 'bg-[#0F9B83]/20 voice-ripple-listening'
                  : isSpeaking
                    ? 'bg-[#8B5CF6]/20 voice-ripple-speaking'
                    : 'bg-[#0F9B83]/10'
              }`}
            >
              <div
                className={`w-42 h-42 rounded-full flex items-center justify-center transition-all ${
                  isListening
                    ? 'bg-[#0F9B83]/35'
                    : isSpeaking
                      ? 'bg-[#8B5CF6]/30'
                      : 'bg-[#0F9B83]/20'
                }`}
              >
                <button
                  onClick={startListening}
                  aria-label="Tap to speak with Dawai Saathi"
                  className={`w-36 h-36 rounded-full flex flex-col items-center justify-center gap-2 text-white shadow-2xl transition transform active:scale-95 cursor-pointer ${
                    isListening
                      ? 'bg-[#0F9B83] ring-4 ring-[#0F9B83]/50'
                      : isSpeaking
                        ? 'bg-[#8B5CF6] ring-4 ring-[#8B5CF6]/40'
                        : voiceState === VOICE_STATES.MIC_UNAVAILABLE
                          ? 'bg-[#202020] border-2 border-[#F59E0B]'
                          : 'bg-[#0F9B83] hover:bg-[#11ad92]'
                  }`}
                >
                  {voiceState === VOICE_STATES.MIC_UNAVAILABLE ? (
                    <MicOff className="w-12 h-12 text-[#F59E0B]" />
                  ) : (
                    <Mic className="w-12 h-12" />
                  )}
                  <span className="text-sm font-semibold tracking-wide">
                    {isListening ? 'Listening...' : isSpeaking ? 'Speaking...' : 'Tap to Speak'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center gap-1.5 text-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#181818] border border-[#2B2B2B] text-[#A1A1AA]">
              <span
                className={`w-2 h-2 rounded-full ${
                  isListening
                    ? 'bg-[#22C55E] animate-pulse'
                    : isSpeaking
                      ? 'bg-[#8B5CF6] animate-pulse'
                      : voiceState === VOICE_STATES.RECOGNITION_ERROR || voiceState === VOICE_STATES.MIC_UNAVAILABLE
                        ? 'bg-[#F59E0B]'
                        : 'bg-[#0F9B83]'
                }`}
              />
              State: {voiceState}
            </span>
            <p className="text-lg font-medium text-white">{statusNote}</p>
          </div>
        </div>

        {/* Recognized Speech & Assistant Response Card */}
        <div className="w-full bg-[#181818] border border-[#2B2B2B] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-[#A1A1AA]">
            <span>YOU SAID</span>
            {detectedIntent && (
              <span className="px-2 py-0.5 rounded bg-[#202020] text-[#0F9B83] font-mono">
                {detectedIntent}
              </span>
            )}
          </div>

          <p className="text-xl font-semibold text-white min-h-[28px]">
            {recognizedText ? `“${recognizedText}”` : 'Waiting for your voice or typed reply...'}
          </p>

          {assistantReply && (
            <div className="pt-2 border-t border-[#2B2B2B]">
              <div className="text-xs uppercase tracking-wider text-[#A1A1AA] mb-1">Dawai Saathi</div>
              <p className="text-base text-[#E4E4E7]">{assistantReply}</p>
            </div>
          )}

          {confirmationStatus && (
            <div className="flex items-center gap-2 pt-1 text-sm font-semibold text-[#22C55E]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {updatedMedicineName ? `${updatedMedicineName}: ` : 'Medicine status: '}
                {confirmationStatus}
              </span>
            </div>
          )}
        </div>

        {/* Live Today's Medicines Action Status on Voice Screen */}
        {todayDoses.length > 0 && (
          <div className="w-full bg-[#181818] border border-[#2B2B2B] rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
              <span className="inline-flex items-center gap-1.5 font-medium text-white">
                <Pill className="w-3.5 h-3.5 text-[#0F9B83]" />
                Today&apos;s Medicines for {parent?.fullName}
              </span>
              <span>Tap one to select</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {todayDoses.map((dose) => {
                const isSelected = todayDose?.id === dose.id;
                return (
                  <button
                    key={dose.id}
                    type="button"
                    onClick={() => setSelectedDoseId(dose.id)}
                    className={`p-3 rounded-xl border text-left transition ${
                      isSelected
                        ? 'bg-[#0F9B83]/10 border-[#0F9B83]'
                        : 'bg-[#101010] border-[#2B2B2B] hover:border-[#0F9B83]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white truncate">
                        {dose.medicineName}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border capitalize shrink-0 ${
                          DOSE_STATUS_STYLE[dose.status] || DOSE_STATUS_STYLE.pending
                        }`}
                      >
                        {dose.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#A1A1AA] mt-0.5">{dose.scheduledTime}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Browser Speech Fallback & Type Instead Drawer */}
        {!speechSupported && (
          <div className="w-full bg-[#F59E0B]/10 border border-[#F59E0B]/40 rounded-xl px-4 py-3 text-sm text-[#F59E0B]">
            Web Speech recognition is not supported in this browser. The text input below works with the exact same voice intent engine.
          </div>
        )}

        <div className="w-full space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={() => setShowTypeDrawer((s) => !s)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#181818] hover:bg-[#202020] border border-[#2B2B2B] text-base font-medium text-white transition"
            >
              <Keyboard className="w-5 h-5 text-[#0F9B83]" />
              {showTypeDrawer ? 'Hide Type Input' : 'Type instead'}
            </button>

            <label className="inline-flex items-center gap-2 text-xs text-[#A1A1AA] cursor-pointer">
              <input
                type="checkbox"
                checked={consentGranted}
                onChange={(e) => setConsentGranted(e.target.checked)}
                className="accent-[#0F9B83] w-4 h-4"
              />
              Consent to save voice transcript for family
            </label>
          </div>

          {showTypeDrawer && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (typedText.trim()) {
                  const txt = typedText.trim();
                  setTypedText('');
                  submitVoiceResponse(txt);
                }
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={typedText}
                onChange={(e) => setTypedText(e.target.value)}
                placeholder='Type response (e.g. "I have taken it", "I feel dizzy", "Not taken")'
                className="flex-1 px-4 py-3 rounded-xl bg-[#181818] border border-[#2B2B2B] focus:border-[#0F9B83] outline-none text-base text-white placeholder-[#71717A]"
              />
              <button
                type="submit"
                className="px-5 py-3 rounded-xl bg-[#0F9B83] hover:bg-[#0d8772] text-white font-semibold text-base transition"
              >
                Send
              </button>
            </form>
          )}
        </div>
      </main>

      {/* Footer: Quick Controls & Medical Disclaimer */}
      <footer className="w-full max-w-2xl space-y-4 pt-4 border-t border-[#2B2B2B]">
        <div className="bg-[#101010] border border-[#2B2B2B] rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F9B83] uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              Prototype Quick Controls
            </div>
            {ctx?.availableParents?.length > 1 && (
              <select
                value={parent?.id || ''}
                onChange={(e) => handleParentSwitch(e.target.value)}
                className="bg-[#181818] border border-[#2B2B2B] rounded-lg px-2.5 py-1 text-xs text-white"
              >
                {ctx.availableParents.map((p) => (
                  <option key={p.id} value={p.id}>
                    Parent: {p.fullName} ({p.relationship})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleSpeakReminder}
              className="px-3 py-1.5 rounded-lg bg-[#181818] hover:bg-[#202020] border border-[#2B2B2B] text-xs font-medium text-white"
            >
              Speak Reminder
            </button>
            <button
              onClick={() => submitVoiceResponse('I have taken it.')}
              className="px-3 py-1.5 rounded-lg bg-[#22C55E]/15 hover:bg-[#22C55E]/25 border border-[#22C55E]/40 text-xs font-medium text-[#22C55E]"
            >
              “I have taken it.”
            </button>
            <button
              onClick={() => submitVoiceResponse('I feel dizzy')}
              className="px-3 py-1.5 rounded-lg bg-[#EF4444]/15 hover:bg-[#EF4444]/25 border border-[#EF4444]/40 text-xs font-medium text-[#EF4444]"
            >
              “I feel dizzy” (Health Alert)
            </button>
            <button
              onClick={() => submitVoiceResponse("I haven't eaten yet")}
              className="px-3 py-1.5 rounded-lg bg-[#F59E0B]/15 hover:bg-[#F59E0B]/25 border border-[#F59E0B]/40 text-xs font-medium text-[#F59E0B]"
            >
              “I haven't eaten yet”
            </button>
            <button
              onClick={() => submitVoiceResponse('Can I take this after tea?')}
              className="px-3 py-1.5 rounded-lg bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/25 border border-[#8B5CF6]/40 text-xs font-medium text-[#8B5CF6]"
            >
              “After tea?”
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-[#A1A1AA]">
          Dawai Saathi (VEYA) is an assistive voice companion, not a doctor. Always consult your doctor for dosage or treatment changes.
        </p>
      </footer>
    </div>
  );
}
