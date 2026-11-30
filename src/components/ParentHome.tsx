import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Pill,
  PhoneCall,
  Send,
  Heart,
  MessageCircleHeart,
  Check,
  ChevronRight,
} from 'lucide-react';
import { AppState, Medicine } from '../types';
import { LanguageCode } from '../App';
import {
  markMedicineAsTaken,
  markNextPendingMedicineTaken,
  triggerEmergencyAlert,
  resolveEmergencyAlert,
  dismissCaregiverNudge,
} from '../services/storage';
import {
  isSpeechRecognitionSupported,
  speakText,
  stopSpeaking,
  processVoiceIntent,
} from '../services/voice';

interface ParentHomeProps {
  appState: AppState;
  onStateChange: (newState: AppState) => void;
  language: LanguageCode;
}

const LANG_COPY: Record<
  LanguageCode,
  {
    listening: string;
    tapPrompt: string;
    typeInstead: string;
    disclaimer: string;
  }
> = {
  ta: {
    listening: 'Listening... please speak (Vanakkam!)',
    tapPrompt: 'Tap microphone to talk to VEYA',
    typeInstead: 'Type instead',
    disclaimer: 'VEYA is not a doctor.\nAsk your doctor about dosage.',
  },
  hi: {
    listening: 'Listening... please speak (Namaste!)',
    tapPrompt: 'Tap microphone to talk to VEYA',
    typeInstead: 'Type instead',
    disclaimer: 'VEYA is not a doctor.\nAsk your doctor about dosage.',
  },
  en: {
    listening: 'Listening... please speak',
    tapPrompt: 'Tap microphone to talk to VEYA',
    typeInstead: 'Type instead',
    disclaimer: 'VEYA is not a doctor.\nAsk your doctor about dosage.',
  },
};

export const ParentHome: React.FC<ParentHomeProps> = ({
  appState,
  onStateChange,
  language,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState<string>('');
  const [veyaReply, setVeyaReply] = useState<string>(
    'Vanakkam Amma! Tap the microphone to talk, or tap “I have taken it” after your tablet.'
  );
  const [micError, setMicError] = useState<string | null>(null);
  const [showTypeBox, setShowTypeBox] = useState<boolean>(false);
  const [manualQuery, setManualQuery] = useState('');
  const [justConfirmedMed, setJustConfirmedMed] = useState<Medicine | null>(null);
  const [largeTextMode, setLargeTextMode] = useState<boolean>(false);

  const recognitionRef = useRef<any>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const nextMedicine = appState.medicines.find((m) => m.status === 'pending');
  const takenCount = appState.medicines.filter((m) => m.status === 'taken').length;
  const totalCount = appState.medicines.length;
  const progressPercent = totalCount > 0 ? Math.round((takenCount / totalCount) * 100) : 0;
  const allTaken = !nextMedicine && totalCount > 0;
  const copy = LANG_COPY[language];

  // Initialize Speech Recognition
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN';

        recognition.onstart = () => {
          setIsListening(true);
          setMicError(null);
        };

        recognition.onresult = (event: any) => {
          const text = event.results[0][0].transcript;
          setTranscript(text);
          handleProcessVoiceQuery(text);
        };

        recognition.onerror = (event: any) => {
          setIsListening(false);
          if (event.error === 'not-allowed') {
            setMicError('Microphone blocked. Tap “Type instead” or quick buttons below.');
            setShowTypeBox(true);
          } else {
            setMicError(`Voice input paused (${event.error}). Use “Type instead” or tap mic again.`);
          }
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = recognition;
      }
    }

    return () => {
      stopSpeaking();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {
          // ignore
        }
      }
    };
  }, [appState, language]);

  const handleProcessVoiceQuery = (query: string) => {
    if (!query.trim()) return;

    const res = processVoiceIntent(query, appState);
    setVeyaReply(res.replyText);

    if (res.newState) {
      onStateChange(res.newState);
    }
    if (res.targetMedicine && res.actionTaken === 'dose_marked') {
      setJustConfirmedMed(res.targetMedicine);
    }

    speakText(
      res.replyText,
      () => setIsSpeaking(true),
      () => setIsSpeaking(false),
      () => setIsSpeaking(false)
    );
  };

  const startVoiceInput = () => {
    setMicError(null);
    stopSpeaking();
    setIsSpeaking(false);

    if (!isSpeechRecognitionSupported()) {
      setMicError('Voice recognition unavailable in this browser. Use “Type instead” below!');
      setShowTypeBox(true);
      return;
    }

    if (recognitionRef.current) {
      try {
        if (isListening) {
          recognitionRef.current.stop();
          setIsListening(false);
        } else {
          recognitionRef.current.start();
        }
      } catch (err) {
        setIsListening(false);
        setMicError('Microphone busy. Use “Type instead” or quick buttons below.');
        setShowTypeBox(true);
      }
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualQuery.trim()) return;
    setTranscript(manualQuery);
    handleProcessVoiceQuery(manualQuery);
    setManualQuery('');
  };

  const handleConfirmNextTaken = () => {
    stopSpeaking();
    const res = markNextPendingMedicineTaken();
    if (res.updatedMedicine) {
      onStateChange(res.state);
      setJustConfirmedMed(res.updatedMedicine);
      setTranscript('I have taken it.');
      const text = `Wonderful, Amma! I have marked your ${res.updatedMedicine.name} as taken.`;
      setVeyaReply(text);
      speakText(
        text,
        () => setIsSpeaking(true),
        () => setIsSpeaking(false)
      );
    } else {
      const text = 'Amma, all your scheduled medicines for today are already taken!';
      setVeyaReply(text);
      speakText(
        text,
        () => setIsSpeaking(true),
        () => setIsSpeaking(false)
      );
    }
  };

  const handleConfirmSpecificMed = (med: Medicine) => {
    if (med.status === 'taken') {
      const text = `Amma, you already took ${med.name} at ${med.takenAt || med.time}.`;
      setVeyaReply(text);
      speakText(
        text,
        () => setIsSpeaking(true),
        () => setIsSpeaking(false)
      );
      return;
    }
    stopSpeaking();
    const res = markMedicineAsTaken(med.id);
    if (res.updatedMedicine) {
      onStateChange(res.state);
      setJustConfirmedMed(res.updatedMedicine);
      setTranscript(`I took ${res.updatedMedicine.name}.`);
      const text = `Good job, Amma! ${res.updatedMedicine.name} is now marked as taken.`;
      setVeyaReply(text);
      speakText(
        text,
        () => setIsSpeaking(true),
        () => setIsSpeaking(false)
      );
    }
  };

  const handleReadMedicineInstructions = (med: Medicine) => {
    stopSpeaking();
    const text = `Amma, your ${med.name}, ${med.dosage} is scheduled for ${med.time}. ${med.instructions}.`;
    setVeyaReply(text);
    speakText(
      text,
      () => setIsSpeaking(true),
      () => setIsSpeaking(false)
    );
  };

  const handleEmergencyTrigger = () => {
    stopSpeaking();
    const newState = triggerEmergencyAlert('Parent Emergency Help Button');
    onStateChange(newState);
    const text =
      'Emergency alert sent to Karthik, Amma! Please sit comfortably. Karthik is calling you now.';
    setVeyaReply(text);
    speakText(
      text,
      () => setIsSpeaking(true),
      () => setIsSpeaking(false)
    );
  };

  const handleEmergencyResolve = () => {
    const newState = resolveEmergencyAlert();
    onStateChange(newState);
    const text = 'Emergency alert is now resolved. I am glad you are safe, Amma.';
    setVeyaReply(text);
    speakText(
      text,
      () => setIsSpeaking(true),
      () => setIsSpeaking(false)
    );
  };

  const handleReplaySpeech = (textToSpeak: string = veyaReply) => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
    } else {
      speakText(
        textToSpeak,
        () => setIsSpeaking(true),
        () => setIsSpeaking(false)
      );
    }
  };

  const handleToggleTypeInstead = () => {
    setShowTypeBox((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => inputRef.current?.focus(), 80);
      }
      return next;
    });
  };

  return (
    <div
      className={`max-w-3xl mx-auto px-4 py-5 md:py-8 transition-all ${
        largeTextMode ? 'text-lg' : 'text-base'
      }`}
    >
      {/* Active Caregiver Nudge Banner */}
      {appState.activeNudge && (
        <div className="mb-5 p-4 sm:p-5 bg-[#0D665C] text-white rounded-3xl shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-pop-in">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-white/15 rounded-2xl shrink-0">
              <MessageCircleHeart className="w-6 h-6 text-[#DCE5DC]" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#B9CEC7]">
                Reminder from Karthik • {appState.activeNudge.timestamp}
              </span>
              <p className="font-bold text-base mt-0.5 leading-snug">
                "{appState.activeNudge.message}"
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => handleReplaySpeech(`Message from Karthik: ${appState.activeNudge?.message}`)}
              className="flex-1 sm:flex-none px-4 py-2 bg-white/20 hover:bg-white/30 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
            >
              <Volume2 className="w-4 h-4" />
              <span>Hear</span>
            </button>
            <button
              onClick={() => onStateChange(dismissCaregiverNudge())}
              className="flex-1 sm:flex-none px-4 py-2 bg-white text-[#0D665C] hover:bg-[#FDF7E7] rounded-xl text-xs font-extrabold transition"
            >
              Got It
            </button>
          </div>
        </div>
      )}

      {/* Emergency Active Alert Banner */}
      {appState.emergencyActive && (
        <div className="mb-5 p-4 sm:p-5 bg-red-600 text-white rounded-3xl shadow-lg flex flex-col md:flex-row items-center justify-between gap-4 border-2 border-red-300 animate-pulse">
          <div className="flex items-center gap-3.5 text-left w-full">
            <div className="p-2.5 bg-white/20 rounded-2xl shrink-0">
              <AlertTriangle className="w-7 h-7 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold tracking-tight">
                Emergency Alert Active!
              </h3>
              <p className="text-red-100 text-xs sm:text-sm">
                Karthik alerted at {appState.emergencyTimestamp || 'just now'}. Calling you now...
              </p>
            </div>
          </div>
          <button
            onClick={handleEmergencyResolve}
            className="w-full md:w-auto px-5 py-3 bg-white text-red-700 font-extrabold rounded-2xl hover:bg-red-50 active:scale-95 transition shadow text-sm shrink-0 cursor-pointer"
          >
            I am Safe Now
          </button>
        </div>
      )}

      {/* HERO VOICE COMPANION SECTION (Matches Reference Layout) */}
      <section className="flex flex-col items-center text-center pt-2 pb-6">
        {/* Greeting + Accessibility Pill */}
        <div className="flex items-center justify-center gap-2 mb-2">
          <span className="text-xs sm:text-sm font-bold text-[#0D665C] bg-[#DCE5DC]/70 px-3.5 py-1 rounded-full">
            Vanakkam, Amma! 🙏
          </span>
          <button
            onClick={() => setLargeTextMode(!largeTextMode)}
            className={`px-3 py-1 rounded-full text-xs font-bold border transition cursor-pointer ${
              largeTextMode
                ? 'bg-[#0D665C] text-white border-[#0D665C]'
                : 'bg-white text-[#0D665C] border-[#DFD8C2]'
            }`}
          >
            {largeTextMode ? 'Aa Normal' : 'Aa Large'}
          </button>
        </div>

        {/* Main Headline matching reference screenshot */}
        <h1
          className={`font-extrabold text-[#1C2A39] tracking-tight leading-tight max-w-md mx-auto mt-1 ${
            largeTextMode ? 'text-3xl sm:text-5xl' : 'text-[26px] sm:text-4xl'
          }`}
        >
          {nextMedicine
            ? `Amma, it is time for your ${nextMedicine.name}.`
            : 'Amma, all your tablets are taken today!'}
        </h1>

        {/* Concentric Sage & Deep Teal Microphone Button */}
        <div className="mt-7 sm:mt-9 mb-5 flex flex-col items-center">
          <button
            onClick={startVoiceInput}
            aria-label="Talk to VEYA"
            className="group relative flex items-center justify-center focus:outline-none cursor-pointer active:scale-95 transition-transform"
          >
            {/* Outer Soft Sage Ring */}
            <span
              className={`rounded-full p-5 sm:p-6 transition-all duration-300 ${
                isListening
                  ? 'bg-red-100 animate-listening-ring'
                  : isSpeaking
                  ? 'bg-[#DCE5DC] animate-speaking-ring'
                  : 'bg-[#DCE5DC] group-hover:scale-105'
              }`}
            >
              {/* Inner Sage Ring */}
              <span
                className={`block rounded-full p-5 sm:p-6 transition-all duration-300 ${
                  isListening
                    ? 'bg-red-200'
                    : 'bg-[#B9CEC7]'
                }`}
              >
                {/* Solid Deep Teal Center Circle */}
                <span
                  className={`w-28 h-28 sm:w-32 sm:h-32 rounded-full flex flex-col items-center justify-center shadow-lg transition-colors ${
                    isListening
                      ? 'bg-red-600 text-white'
                      : 'bg-[#0D665C] group-hover:bg-[#094D45] text-white'
                  }`}
                >
                  {isListening ? (
                    <MicOff className="w-11 h-11 sm:w-12 sm:h-12 animate-pulse" />
                  ) : isSpeaking ? (
                    <Volume2 className="w-11 h-11 sm:w-12 sm:h-12 animate-bounce" />
                  ) : (
                    <Mic className="w-12 h-12 sm:w-14 sm:h-14" />
                  )}
                </span>
              </span>
            </span>
          </button>

          {/* Animated Audio Equalizer when listening or speaking */}
          {(isListening || isSpeaking) && (
            <div className="flex items-center justify-center gap-1.5 h-7 mt-3">
              {[0, 0.15, 0.3, 0.1, 0.25].map((delay, i) => (
                <span
                  key={i}
                  className={`w-1.5 rounded-full eq-bar ${
                    isListening ? 'bg-red-600' : 'bg-[#0D665C]'
                  }`}
                  style={{ animationDelay: `${delay}s` }}
                />
              ))}
            </div>
          )}

          {/* Deep Teal Status Label */}
          <p className="mt-3 text-[#0D665C] font-extrabold text-base sm:text-lg tracking-tight">
            {isListening
              ? copy.listening
              : isSpeaking
              ? 'VEYA is speaking...'
              : copy.tapPrompt}
          </p>
          <span className="text-xs font-bold text-[#5A6B7C] mt-0.5">
            Tap “Talk to VEYA”
          </span>
        </div>

        {/* Crisp White "YOU SAID" + Logged Confirmation Card */}
        <div className="w-full max-w-lg bg-white border border-[#DFD8C2] rounded-3xl p-5 sm:p-6 text-left shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5A6B7C]">
              {transcript ? 'YOU SAID' : 'VEYA SAYS'}
            </span>
            <button
              onClick={() => handleReplaySpeech(veyaReply)}
              className="px-3 py-1 rounded-full bg-[#FDF7E7] hover:bg-[#DCE5DC] text-[#0D665C] border border-[#DFD8C2] text-xs font-bold flex items-center gap-1.5 transition cursor-pointer active:scale-95"
            >
              {isSpeaking ? (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-red-600" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Listen</span>
                </>
              )}
            </button>
          </div>

          {transcript && (
            <p
              className={`font-bold text-[#1C2A39] mb-2 ${
                largeTextMode ? 'text-2xl' : 'text-xl sm:text-2xl'
              }`}
            >
              “{transcript}”
            </p>
          )}

          {justConfirmedMed ? (
            <p className="text-[#1A6D3B] font-extrabold text-sm sm:text-base flex items-center gap-1.5">
              <span>Logged: {justConfirmedMed.name} taken ✓</span>
            </p>
          ) : (
            <p
              className={`text-[#1C2A39]/90 font-medium leading-relaxed ${
                largeTextMode ? 'text-lg' : 'text-sm sm:text-base'
              }`}
            >
              {veyaReply}
            </p>
          )}
        </div>

        {/* Bottom Action Row matching reference: "Type instead" + Disclaimer */}
        <div className="w-full max-w-lg mt-4 flex items-center justify-between gap-4 px-1">
          <button
            onClick={handleToggleTypeInstead}
            className="px-5 py-2.5 rounded-2xl bg-white border-2 border-[#1C2A39] text-[#1C2A39] font-extrabold text-sm hover:bg-[#1C2A39] hover:text-white transition active:scale-95 cursor-pointer shrink-0"
          >
            {showTypeBox ? 'Hide keyboard' : copy.typeInstead}
          </button>

          <p className="text-right text-xs text-[#5A6B7C] leading-snug whitespace-pre-line font-medium">
            {copy.disclaimer}
          </p>
        </div>

        {/* Expandable Fallback Input & Quick Voice Prompts */}
        {(showTypeBox || micError) && (
          <div className="w-full max-w-lg mt-4 bg-white border border-[#DFD8C2] rounded-3xl p-4 text-left shadow-xs animate-pop-in">
            {micError && (
              <p className="mb-3 text-xs text-amber-800 bg-amber-50 p-2.5 rounded-xl border border-amber-200">
                ℹ️ {micError}
              </p>
            )}

            <form onSubmit={handleManualSubmit} className="flex gap-2 mb-3">
              <input
                ref={inputRef}
                type="text"
                value={manualQuery}
                onChange={(e) => setManualQuery(e.target.value)}
                placeholder="Type to VEYA (e.g. I took my tablet)..."
                className="flex-1 px-4 py-2.5 rounded-2xl border border-[#DFD8C2] bg-[#FDF7E7] text-sm text-[#1C2A39] focus:outline-none focus:ring-2 focus:ring-[#0D665C]"
              />
              <button
                type="submit"
                className="px-4 py-2.5 bg-[#0D665C] text-white rounded-2xl hover:bg-[#094D45] transition font-bold text-sm flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Send className="w-4 h-4" />
                <span>Send</span>
              </button>
            </form>

            <div className="flex flex-wrap gap-1.5">
              {[
                'I have taken my medicine',
                'What is my next medicine?',
                'Vanakkam VEYA',
                'Help me',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => {
                    setTranscript(prompt);
                    handleProcessVoiceQuery(prompt);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer active:scale-95 ${
                    prompt === 'Help me'
                      ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                      : 'bg-[#FDF7E7] text-[#0D665C] border-[#DFD8C2] hover:bg-[#DCE5DC]'
                  }`}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* NEXT MEDICINE REMINDER & EMERGENCY CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-2">
        {/* Next Medicine Card + "I have taken it" */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-xs border border-[#DFD8C2] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-bold text-[#0D665C] mb-2">
              <span className="uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-4 h-4" />
                Next Medicine
              </span>
              <span>
                {takenCount}/{totalCount} taken ({progressPercent}%)
              </span>
            </div>

            <div className="w-full h-2 bg-[#DCE5DC] rounded-full overflow-hidden mb-4">
              <div
                className="h-full bg-[#0D665C] rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {nextMedicine ? (
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-extrabold text-[#1C2A39] text-xl sm:text-2xl">
                    {nextMedicine.name}
                  </h2>
                  <span className="font-extrabold text-[#0D665C] text-base shrink-0">
                    {nextMedicine.time}
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FDF7E7] border border-[#DFD8C2] rounded-xl text-[#1C2A39] font-bold text-xs">
                    <Pill className="w-3.5 h-3.5 text-[#0D665C]" />
                    {nextMedicine.dosage}
                  </span>
                  <button
                    onClick={() => handleReadMedicineInstructions(nextMedicine)}
                    className="inline-flex items-center gap-1 px-3 py-1 bg-[#DCE5DC]/60 hover:bg-[#DCE5DC] rounded-xl text-[#0D665C] font-bold text-xs transition cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Hear details
                  </button>
                </div>

                <p className="mt-3 text-sm text-[#5A6B7C] font-medium bg-[#FDF7E7] p-3 rounded-2xl border border-[#EAE2CC]">
                  🥣 {nextMedicine.instructions}
                </p>
              </div>
            ) : (
              <div className="py-5 text-center">
                <CheckCircle2 className="w-10 h-10 text-[#1A6D3B] mx-auto mb-2" />
                <h3 className="text-lg font-extrabold text-[#1C2A39]">All Done for Today!</h3>
                <p className="text-xs text-[#5A6B7C] mt-1">
                  Every scheduled medicine has been confirmed.
                </p>
              </div>
            )}
          </div>

          <button
            onClick={handleConfirmNextTaken}
            disabled={allTaken}
            className={`mt-5 w-full py-4 px-6 rounded-2xl font-extrabold flex items-center justify-center gap-2.5 shadow-md transition active:scale-95 cursor-pointer text-base sm:text-lg ${
              allTaken
                ? 'bg-gray-200 text-gray-500 cursor-not-allowed shadow-none'
                : 'bg-[#0D665C] hover:bg-[#094D45] text-white'
            }`}
          >
            <CheckCircle2 className="w-6 h-6" />
            <span>{allTaken ? 'All Taken Today' : 'I Have Taken It'}</span>
          </button>
        </div>

        {/* Right Column: Emergency SOS + Tap-to-Take Schedule */}
        <div className="flex flex-col gap-5">
          {/* Emergency Help Card */}
          <div className="bg-white rounded-3xl p-5 shadow-xs border border-[#DFD8C2] flex items-center justify-between gap-4">
            <div>
              <h3 className="font-extrabold text-red-700 text-base sm:text-lg flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                Emergency Help
              </h3>
              <p className="text-xs text-[#5A6B7C] mt-0.5">
                Immediately alerts {appState.caregiverName}
              </p>
            </div>
            <button
              onClick={handleEmergencyTrigger}
              className="px-5 py-3.5 bg-red-600 hover:bg-red-700 text-white font-extrabold rounded-2xl shadow-md transition active:scale-95 flex items-center gap-2 text-sm shrink-0 cursor-pointer"
            >
              <PhoneCall className="w-4 h-4 animate-pulse" />
              <span>SOS Help</span>
            </button>
          </div>

          {/* Interactive Daily Schedule */}
          <div className="bg-white rounded-3xl p-5 shadow-xs border border-[#DFD8C2] flex-1">
            <h4 className="font-extrabold text-[#1C2A39] text-sm mb-3 flex items-center gap-2">
              <Heart className="w-4 h-4 text-[#0D665C]" />
              Today's Medicines (Tap to Confirm)
            </h4>

            <div className="space-y-2">
              {appState.medicines.map((med) => {
                const isTaken = med.status === 'taken';
                return (
                  <button
                    key={med.id}
                    onClick={() => handleConfirmSpecificMed(med)}
                    className={`w-full text-left p-3 rounded-2xl flex items-center justify-between text-xs sm:text-sm border transition active:scale-98 cursor-pointer ${
                      isTaken
                        ? 'bg-[#DCE5DC]/40 border-[#B9CEC7] text-[#1C2A39]'
                        : 'bg-[#FDF7E7] border-[#DFD8C2] hover:border-[#0D665C] text-[#1C2A39]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                          isTaken ? 'bg-[#0D665C] text-white' : 'bg-white border border-[#DFD8C2] text-[#0D665C]'
                        }`}
                      >
                        {isTaken ? <Check className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                      </div>
                      <div className="truncate">
                        <p className="font-extrabold truncate">{med.name}</p>
                        <p className="text-[11px] text-[#5A6B7C]">
                          {med.time} • {med.dosage}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 ml-2">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          isTaken
                            ? 'bg-[#DCE5DC] text-[#1A6D3B]'
                            : 'bg-white border border-[#DFD8C2] text-[#0D665C]'
                        }`}
                      >
                        {isTaken ? 'Taken ✓' : 'Take'}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-[#5A6B7C]" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
