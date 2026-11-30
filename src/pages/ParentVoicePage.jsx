import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Volume2,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  ArrowRight,
  RefreshCw,
  Phone,
  Pill
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { broadcastSync, subscribeSync } from '../lib/sync';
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
  taken: 'bg-[#E8F5EE] text-[#167A44] border-[#BBE5CB]',
  delayed: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]',
  not_taken: 'bg-[#FDF2F2] text-[#991B1B] border-[#FECACA]',
  missed: 'bg-[#FDF2F2] text-[#991B1B] border-[#FECACA]',
  pending: 'bg-[#F4EFE4] text-[#5A6B82] border-[#E8DFCF]'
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
  const [statusNote, setStatusNote] = useState('Tap the microphone to speak');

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
      setStatusNote('VEYA is speaking...');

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

  const loadContext = useCallback(async (silent = false, overrideParentId = '') => {
    try {
      const pid = overrideParentId || requestedParentId;
      const qs = pid ? `?parentId=${encodeURIComponent(pid)}` : '';
      const data = await apiRequest(`/api/voice/context${qs}`);
      setCtx(data);
      ctxRef.current = data;
      setLoadError('');

      if (!silent) {
        if (data.parent?.preferredLanguage) {
          setSelectedLang(data.parent.preferredLanguage);
          langRef.current = data.parent.preferredLanguage;
        }
        if (data.parent?.reminderPreferences?.transcriptConsent !== undefined) {
          const savedConsent = Boolean(data.parent.reminderPreferences.transcriptConsent);
          setConsentGranted(savedConsent);
          consentRef.current = savedConsent;
        }
        // Hydrate from real latest interaction in DB (no static mock placeholder)
        const latest = data.recentInteractions?.[0];
        if (latest) {
          setRecognizedText(latest.recognizedText || '');
          setAssistantReply(latest.spokenResponse || '');
          setConfirmationStatus(latest.confirmationStatus || '');
          setDetectedIntent(latest.detectedIntent || '');
          setIsEmergencyBanner(latest.detectedIntent === 'REPORT_SYMPTOM');
        }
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
    const unsub = subscribeSync((evt) => {
      if (evt.type === 'test_reminder' && evt.parentId) {
        loadContext(true, evt.parentId);
      } else {
        loadContext(true);
      }
    });
    return () => {
      clearInterval(interval);
      unsub();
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
      setStatusNote('Speech recognition unavailable. Use "Type instead" below.');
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
      setStatusNote(`Logged: ${data.confirmationStatus}`);

      if (data.updatedContext) {
        setCtx(data.updatedContext);
        ctxRef.current = data.updatedContext;
        if (manualDose && data.updatedDose?.id === manualDose.id && data.intent === 'DOSE_TAKEN') {
          setSelectedDoseId('');
        }
      } else {
        loadContext(true);
      }

      broadcastSync('voice_updated', currentCtx.parent.id);

      if (data.spokenText) {
        speakText(data.spokenText, langRef.current, () => {
          setVoiceState(VOICE_STATES.COMPLETED);
          setStatusNote(`Logged: ${data.confirmationStatus} ✓`);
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
        setStatusNote('Listening... please speak');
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
          setStatusNote('Microphone unavailable. Use "Type instead" below.');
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
        const res = await apiRequest('/api/voice/parent-language', {
          method: 'PATCH',
          body: JSON.stringify({ parentId: ctx.parent.id, language: langCode })
        });
        if (res.updatedContext) {
          setCtx(res.updatedContext);
          ctxRef.current = res.updatedContext;
        }
        broadcastSync('parent_updated', ctx.parent.id);
      } catch {
        // non-blocking
      }
    }
  };

  const handleConsentChange = async (checked) => {
    setConsentGranted(checked);
    consentRef.current = checked;
    if (ctx?.parent?.id) {
      try {
        await apiRequest('/api/voice/parent-preferences', {
          method: 'PATCH',
          body: JSON.stringify({ parentId: ctx.parent.id, transcriptConsent: checked })
        });
      } catch {
        // non-blocking
      }
    }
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
    loadContext(false, newParentId);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF6EE] flex items-center justify-center text-[#1B2838]">
        <div className="flex items-center gap-3 text-lg text-[#5A6B82]">
          <RefreshCw className="w-5 h-5 animate-spin text-[#0F766E]" />
          Loading VEYA · Dawai Saathi...
        </div>
      </div>
    );
  }

  if (loadError && !ctx) {
    return (
      <div className="min-h-screen bg-[#FAF6EE] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#E8DFCF] rounded-2xl p-6 text-center space-y-4 shadow-sm">
          <AlertTriangle className="w-10 h-10 text-[#B45309] mx-auto" />
          <h1 className="text-xl font-semibold text-[#1B2838]">Connection Notice</h1>
          <p className="text-[#5A6B82] text-sm">{loadError}</p>
          <div className="flex flex-wrap gap-3 justify-center">
            <button
              onClick={() => loadContext(false)}
              className="px-4 py-2 rounded-xl bg-[#0F766E] text-white font-medium hover:bg-[#0B5852]"
            >
              Retry Connection
            </button>
            <Link
              to="/family"
              className="px-4 py-2 rounded-xl bg-[#F4EFE4] border border-[#E8DFCF] text-[#1B2838] font-medium"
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

  const displayedPrompt =
    (activeMed && ctx?.promptsByMedicine?.[activeMed.id]) ||
    ctx?.reminderPrompt ||
    `Amma, it is time for your medicine.`;

  const handleSpeakReminder = () => {
    speakText(displayedPrompt, selectedLang, () => {
      if (speechSupported) {
        startListening();
        clearTimeout(repromptTimerRef.current);
        repromptTimerRef.current = setTimeout(() => {
          setStatusNote('No response heard yet — tap the microphone or type your reply.');
        }, 15000);
      }
    });
  };

  const isListening = voiceState === VOICE_STATES.LISTENING;
  const isSpeaking = voiceState === VOICE_STATES.SPEAKING;

  return (
    <div className="min-h-screen bg-[#FAF6EE] text-[#1B2838] flex flex-col items-center justify-between px-4 py-5 sm:py-7">
      {/* Top Bar matching VEYA Warm Cream Theme */}
      <header className="w-full max-w-2xl flex flex-wrap items-center justify-between gap-3 pb-3">
        <div className="flex items-center gap-3">
          <span className="text-2xl font-black tracking-wider text-[#0F766E]">VEYA</span>
          {ctx?.availableParents?.length > 1 ? (
            <select
              aria-label="Select parent"
              value={parent?.id || ''}
              onChange={(e) => handleParentSwitch(e.target.value)}
              className="bg-[#E6F3F0] border border-[#B7D7CE] rounded-full px-3 py-1 text-xs font-bold text-[#0F766E] cursor-pointer"
            >
              {ctx.availableParents.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} ({p.relationship})
                </option>
              ))}
            </select>
          ) : (
            <span className="hidden sm:inline-block text-xs px-2.5 py-0.5 rounded-full bg-[#E6F3F0] text-[#0F766E] font-semibold">
              Dawai Saathi · {parent?.fullName}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                onClick={() => handleLanguageChange(lang.code)}
                className={`px-3.5 py-1.5 rounded-full text-sm font-bold border-2 transition cursor-pointer ${
                  selectedLang === lang.code
                    ? 'bg-[#0F766E] border-[#0F766E] text-white'
                    : 'bg-transparent border-[#0F766E] text-[#0F766E] hover:bg-[#E6F3F0]'
                }`}
                title={lang.name}
              >
                {lang.label}
              </button>
            ))}
          </div>

          <Link
            to={caregiver ? '/family' : '/login'}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#E6F3F0] hover:bg-[#d5ebe6] text-xs font-bold text-[#0F766E] transition"
          >
            Family <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* Main Elderly-Friendly Voice Stage */}
      <main className="w-full max-w-md flex-1 flex flex-col items-center justify-center py-4 space-y-5">
        {isEmergencyBanner && (
          <div className="w-full bg-[#FDF2F2] border-2 border-[#FECACA] rounded-2xl p-4 space-y-2">
            <div className="flex items-center gap-2 text-[#991B1B] font-bold text-base">
              <ShieldAlert className="w-5 h-5 shrink-0" />
              Health Alert Logged for Your Family
            </div>
            <p className="text-sm text-[#1B2838]">
              Please sit down calmly. Your symptom has been recorded on the Family Dashboard. If symptoms are severe or worsen, seek immediate medical assistance.
            </p>
            {ctx?.emergencyContacts?.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {ctx.emergencyContacts.map((c) => (
                  <a
                    key={c.id}
                    href={`tel:${c.phone}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#991B1B] text-white text-xs font-semibold"
                  >
                    <Phone className="w-3.5 h-3.5" /> {c.name}: {c.phone}
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Spoken Reminder Headline */}
        <div className="text-center space-y-2 px-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold leading-snug text-[#1B2838]">
            {displayedPrompt}
          </h1>

          {activeMed ? (
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-[#5A6B82]">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#0F766E]" />
                {activeRem ? `${activeRem.reminderTime}` : 'Scheduled'}
              </span>
              <span>·</span>
              <span>
                {activeMed.name} ({activeMed.foodInstruction})
              </span>
              {todayDose && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    DOSE_STATUS_STYLE[todayDose.status] || DOSE_STATUS_STYLE.pending
                  }`}
                >
                  {todayDose.status.replace('_', ' ').toUpperCase()}
                </span>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#5A6B82]">
              No active medicines scheduled yet. Add one in Family Dashboard.
            </p>
          )}

          <div className="pt-1">
            <button
              onClick={handleSpeakReminder}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#E8DFCF] hover:border-[#0F766E] text-xs font-semibold text-[#0F766E] shadow-xs transition cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Listen to Reminder
            </button>
          </div>
        </div>

        {/* Concentric Ripple Microphone Centerpiece */}
        <div className="flex flex-col items-center space-y-3 py-1">
          <div className="relative flex items-center justify-center">
            <div
              className={`w-56 h-56 rounded-full flex items-center justify-center bg-[#E3ECE8] transition-all ${
                isListening ? 'voice-ripple-listening' : ''
              }`}
            >
              <div
                className={`w-44 h-44 rounded-full flex items-center justify-center bg-[#B7D7CE] transition-all ${
                  isSpeaking ? 'voice-ripple-speaking' : ''
                }`}
              >
                <button
                  onClick={startListening}
                  aria-label="Tap to speak with VEYA"
                  className={`w-32 h-32 rounded-full flex flex-col items-center justify-center text-white shadow-lg transition transform active:scale-95 cursor-pointer ${
                    voiceState === VOICE_STATES.MIC_UNAVAILABLE
                      ? 'bg-[#B45309]'
                      : 'bg-[#0F766E] hover:bg-[#0B5852]'
                  }`}
                >
                  {voiceState === VOICE_STATES.MIC_UNAVAILABLE ? (
                    <MicOff className="w-12 h-12 text-white" />
                  ) : (
                    <Mic className="w-12 h-12 text-white" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <p className="text-xl font-bold text-[#0F766E] text-center">{statusNote}</p>
          <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#F4EFE4] border border-[#E8DFCF] text-[#5A6B82]">
            State: {voiceState}
          </span>
        </div>

        {/* "YOU SAID" Card */}
        <div className="w-full bg-white border border-[#D8CFC0] rounded-2xl p-5 space-y-2 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#5A6B82]">
            <span>YOU SAID</span>
            {detectedIntent && (
              <span className="px-2 py-0.5 rounded bg-[#E6F3F0] text-[#0F766E] font-mono text-[10px]">
                {detectedIntent}
              </span>
            )}
          </div>

          <p className="text-2xl font-medium text-[#1B2838] min-h-[32px]">
            {recognizedText ? `“${recognizedText}”` : 'Tap microphone or type below'}
          </p>

          {assistantReply && (
            <div className="pt-2 border-t border-[#F0E9DC] text-sm text-[#5A6B82]">
              <span className="font-semibold text-[#1B2838]">VEYA:</span> {assistantReply}
            </div>
          )}

          <div className="flex items-center gap-1.5 pt-1 text-base font-bold text-[#167A44]">
            {confirmationStatus ? (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Logged: {updatedMedicineName ? `${updatedMedicineName} — ` : ''}
                  {confirmationStatus} ✓
                </span>
              </>
            ) : (
              <span className="text-sm font-medium text-[#5A6B82]">Ready to record your dose</span>
            )}
          </div>
        </div>

        {/* Bottom Row: Type Instead Button + Medical Disclaimer */}
        <div className="w-full flex items-center justify-between gap-3 pt-1">
          <button
            onClick={() => setShowTypeDrawer((s) => !s)}
            className="px-5 py-2.5 rounded-xl bg-white hover:bg-[#F4EFE4] border-2 border-[#1B2838] text-sm font-bold text-[#1B2838] transition cursor-pointer shrink-0"
          >
            {showTypeDrawer ? 'Hide input' : 'Type instead'}
          </button>

          <p className="text-right text-xs leading-snug text-[#5A6B82]">
            VEYA is not a doctor.
            <br />
            Ask your doctor about dosage.
          </p>
        </div>

        {/* Type Instead Input Drawer */}
        {(!speechSupported || showTypeDrawer) && (
          <div className="w-full space-y-2">
            {!speechSupported && (
              <div className="bg-[#FEF3C7] border border-[#FDE68A] rounded-xl px-3.5 py-2 text-xs text-[#B45309]">
                Speech recognition is unavailable in this browser. Type your response below.
              </div>
            )}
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
                placeholder='Type reply (e.g. "I took it", "I feel dizzy")'
                className="flex-1 px-4 py-2.5 rounded-xl bg-white border border-[#D8CFC0] focus:border-[#0F766E] outline-none text-sm text-[#1B2838] placeholder-[#8A99AD]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0B5852] text-white font-semibold text-sm transition cursor-pointer"
              >
                Send
              </button>
            </form>
            <label className="inline-flex items-center gap-2 text-xs text-[#5A6B82] cursor-pointer">
              <input
                type="checkbox"
                checked={consentGranted}
                onChange={(e) => handleConsentChange(e.target.checked)}
                className="accent-[#0F766E] w-3.5 h-3.5"
              />
              Consent to save voice transcript for family dashboard
            </label>
          </div>
        )}

        {/* Today's Medicines Live Cards */}
        {todayDoses.length > 0 && (
          <div className="w-full bg-white border border-[#E8DFCF] rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[#5A6B82]">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#1B2838]">
                <Pill className="w-3.5 h-3.5 text-[#0F766E]" />
                Today&apos;s Medicines ({parent?.fullName})
              </span>
              <span>Tap to select</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {todayDoses.map((dose) => {
                const isSelected = todayDose?.id === dose.id;
                return (
                  <button
                    key={dose.id}
                    type="button"
                    onClick={() => setSelectedDoseId(dose.id)}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#E6F3F0] border-[#0F766E]'
                        : 'bg-[#FAF6EE] border-[#E8DFCF] hover:border-[#0F766E]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#1B2838] truncate">
                        {dose.medicineName}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold border capitalize shrink-0 ${
                          DOSE_STATUS_STYLE[dose.status] || DOSE_STATUS_STYLE.pending
                        }`}
                      >
                        {dose.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#5A6B82] mt-0.5">{dose.scheduledTime}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
