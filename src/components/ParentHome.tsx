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
  Sparkles,
  Utensils,
  Info,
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
  getLocaleForLang,
  speakText,
  stopSpeaking,
  processVoiceIntent,
  getAgentCheckInPrompt,
} from '../services/voice';

interface ParentHomeProps {
  appState: AppState;
  onStateChange: (newState: AppState) => void;
  language: LanguageCode;
}

const LANG_UI: Record<
  LanguageCode,
  {
    greeting: string;
    headlinePending: (medName: string) => string;
    headlineDone: string;
    listening: string;
    speaking: string;
    tapPrompt: string;
    tapMicSub: string;
    askRoutineBtn: string;
    typeInstead: string;
    hideKeyboard: string;
    typePlaceholder: string;
    sendBtn: string;
    takenBtn: string;
    allTakenBtn: string;
    disclaimer: string;
    quickReplies: { label: string; query: string; icon: 'check' | 'clock' | 'pill' | 'alert'; isEmergency?: boolean }[];
  }
> = {
  ta: {
    greeting: 'வணக்கம், அம்மா!',
    headlinePending: (med) => `அம்மா, உங்க ${med} மாத்திரை போட வேண்டிய நேரம்.`,
    headlineDone: 'அம்மா, இன்னைக்கு எல்லா மாத்திரையும் போட்டாச்சு!',
    listening: 'கேட்கிறேன்... அம்மா பேசுங்க',
    speaking: 'VEYA பேசுகிறது...',
    tapPrompt: 'பேச மைக்ரோஃபோனை அழுத்துங்க',
    tapMicSub: 'Tap “Talk to VEYA”',
    askRoutineBtn: 'அம்மாவிடம் கேளுங்க (Check-In)',
    typeInstead: 'Type instead',
    hideKeyboard: 'Hide keyboard',
    typePlaceholder: 'இங்கே டைப் செய்யவும் (உதா: போட்டுட்டேன்)...',
    sendBtn: 'அனுப்பு',
    takenBtn: 'நான் போட்டுட்டேன் (I Have Taken It)',
    allTakenBtn: 'இன்னைக்கு எல்லாம் போட்டாச்சு',
    disclaimer: 'VEYA is not a doctor.\nAsk your doctor about dosage.',
    quickReplies: [
      { label: 'ஆமாம், போட்டுட்டேன்', query: 'ஆமாம், மாத்திரை போட்டுட்டேன்', icon: 'check' },
      { label: 'இல்ல, இன்னும் போடல', query: 'இல்ல, இன்னும் போடல', icon: 'clock' },
      { label: 'அடுத்த மாத்திரை என்ன?', query: 'அடுத்த மாத்திரை என்ன?', icon: 'pill' },
      { label: 'உதவி வேணும்', query: 'உதவி வேணும்', icon: 'alert', isEmergency: true },
    ],
  },
  hi: {
    greeting: 'नमस्ते, अम्मा!',
    headlinePending: (med) => `अम्मा, आपकी ${med} दवा लेने का समय हो गया है।`,
    headlineDone: 'अम्मा, आज की सारी दवाइयाँ पूरी हो गईं!',
    listening: 'सुन रही हूँ... अम्मा बोलिए',
    speaking: 'VEYA बोल रही है...',
    tapPrompt: 'बात करने के लिए माइक दबाएँ',
    tapMicSub: 'Tap “Talk to VEYA”',
    askRoutineBtn: 'अम्मा से पूछें (AI Check-In)',
    typeInstead: 'Type instead',
    hideKeyboard: 'Hide keyboard',
    typePlaceholder: 'यहाँ लिखें (जैसे: हाँ ले ली)...',
    sendBtn: 'भेजें',
    takenBtn: 'मैंने दवा ले ली (I Have Taken It)',
    allTakenBtn: 'आज की सारी दवाइयाँ हो गईं',
    disclaimer: 'VEYA is not a doctor.\nAsk your doctor about dosage.',
    quickReplies: [
      { label: 'हाँ, मैंने ले ली', query: 'हाँ, मैंने दवा ले ली', icon: 'check' },
      { label: 'नहीं, अभी नहीं ली', query: 'नहीं, अभी नहीं ली', icon: 'clock' },
      { label: 'अगली दवा कौन सी है?', query: 'अगली दवा कौन सी है?', icon: 'pill' },
      { label: 'मदद चाहिए', query: 'मदद चाहिए', icon: 'alert', isEmergency: true },
    ],
  },
  en: {
    greeting: 'Hello, Mom!',
    headlinePending: (med) => `Mom, it is time for your ${med}.`,
    headlineDone: 'Mom, all your tablets are taken today!',
    listening: 'Listening... please speak',
    speaking: 'VEYA is speaking...',
    tapPrompt: 'Tap microphone to talk to VEYA',
    tapMicSub: 'Tap “Talk to VEYA”',
    askRoutineBtn: 'VEYA Check-In (Ask Mom)',
    typeInstead: 'Type instead',
    hideKeyboard: 'Hide keyboard',
    typePlaceholder: 'Type to VEYA (e.g. Yes I took it / Not yet)...',
    sendBtn: 'Send',
    takenBtn: 'I Have Taken It',
    allTakenBtn: 'All Taken Today',
    disclaimer: 'VEYA is not a doctor.\nAsk your doctor about dosage.',
    quickReplies: [
      { label: 'Yes, I took it', query: 'Yes, I took my medicine', icon: 'check' },
      { label: 'No, not yet', query: 'No, not yet', icon: 'clock' },
      { label: 'What is my next tablet?', query: 'What is my next medicine?', icon: 'pill' },
      { label: 'I need help', query: 'Help me', icon: 'alert', isEmergency: true },
    ],
  },
  kn: {
    greeting: 'ನಮಸ್ಕಾರ, ಅಮ್ಮ!',
    headlinePending: (med) => `ಅಮ್ಮ, ನಿಮ್ಮ ${med} ಮಾತ್ರೆ ತೆಗೆದುಕೊಳ್ಳುವ ಸಮಯವಾಗಿದೆ.`,
    headlineDone: 'ಅಮ್ಮ, ಇಂದಿನ ಎಲ್ಲಾ ಮಾತ್ರೆಗಳನ್ನು ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ!',
    listening: 'ಕೇಳುತ್ತಿದ್ದೇನೆ... ಅಮ್ಮ ಮಾತನಾಡಿ',
    speaking: 'VEYA ಮಾತನಾಡುತ್ತಿದೆ...',
    tapPrompt: 'ಮಾತನಾಡಲು ಮೈಕ್ರೋಫೋನ್ ಒತ್ತಿ',
    tapMicSub: 'Tap “Talk to VEYA”',
    askRoutineBtn: 'ಅಮ್ಮನನ್ನು ಕೇಳಿ (AI Check-In)',
    typeInstead: 'Type instead',
    hideKeyboard: 'Hide keyboard',
    typePlaceholder: 'ಇಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ (ಉದಾ: ಹೌದು ತೆಗೆದುಕೊಂಡೆ)...',
    sendBtn: 'ಕಳುಹಿಸಿ',
    takenBtn: 'ನಾನು ತೆಗೆದುಕೊಂಡೆ (I Have Taken It)',
    allTakenBtn: 'ಇಂದಿನ ಎಲ್ಲಾ ಮಾತ್ರೆ ಮುಗಿದಿದೆ',
    disclaimer: 'VEYA is not a doctor.\nAsk your doctor about dosage.',
    quickReplies: [
      { label: 'ಹೌದು, ತೆಗೆದುಕೊಂಡೆ', query: 'ಹೌದು, ಮಾತ್ರೆ ತೆಗೆದುಕೊಂಡೆ', icon: 'check' },
      { label: 'ಇಲ್ಲ, ಇನ್ನೂ ಇಲ್ಲ', query: 'ಇಲ್ಲ, ಇನ್ನೂ ಇಲ್ಲ', icon: 'clock' },
      { label: 'ಮುಂದಿನ ಮಾತ್ರೆ ಯಾವುದು?', query: 'ಮುಂದಿನ ಮಾತ್ರೆ ಯಾವುದು?', icon: 'pill' },
      { label: 'ಸಹಾಯ ಬೇಕು', query: 'ಸಹಾಯ ಬೇಕು', icon: 'alert', isEmergency: true },
    ],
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
  const [veyaReply, setVeyaReply] = useState<string>(() =>
    getAgentCheckInPrompt(appState, language)
  );
  const [micError, setMicError] = useState<string | null>(null);
  const [showTypeBox, setShowTypeBox] = useState<boolean>(false);
  const [manualQuery, setManualQuery] = useState('');
  const [justConfirmedMed, setJustConfirmedMed] = useState<Medicine | null>(null);
  const [largeTextMode, setLargeTextMode] = useState<boolean>(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState<boolean>(false);

  const recognitionRef = useRef<any>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const prevLangRef = useRef<LanguageCode>(language);
  const initialSpeakDoneRef = useRef<boolean>(false);

  const nextMedicine = appState.medicines.find((m) => m.status === 'pending');
  const takenCount = appState.medicines.filter((m) => m.status === 'taken').length;
  const totalCount = appState.medicines.length;
  const progressPercent = totalCount > 0 ? Math.round((takenCount / totalCount) * 100) : 0;
  const allTaken = !nextMedicine && totalCount > 0;
  const ui = LANG_UI[language];

  // Speak automatically once on page load/reload in the selected language!
  useEffect(() => {
    if (initialSpeakDoneRef.current) return;
    initialSpeakDoneRef.current = true;
    const initialPrompt = getAgentCheckInPrompt(appState, language);
    setVeyaReply(initialPrompt);

    const timer = setTimeout(() => {
      speakText(
        initialPrompt,
        language,
        () => {
          setAutoplayBlocked(false);
          setIsSpeaking(true);
        },
        () => setIsSpeaking(false),
        (err) => {
          setIsSpeaking(false);
          if (err?.name === 'NotAllowedError') {
            setAutoplayBlocked(true);
          }
        }
      );
    }, 350);

    return () => clearTimeout(timer);
  }, []);

  // If browser blocked autoplay on reload, speak as soon as user interacts anywhere
  useEffect(() => {
    if (!autoplayBlocked) return;
    const handleFirstTap = () => {
      setAutoplayBlocked(false);
      const text = getAgentCheckInPrompt(appState, language);
      speakText(
        text,
        language,
        () => setIsSpeaking(true),
        () => setIsSpeaking(false),
        () => setIsSpeaking(false)
      );
    };
    window.addEventListener('pointerdown', handleFirstTap, { once: true });
    return () => window.removeEventListener('pointerdown', handleFirstTap);
  }, [autoplayBlocked, appState, language]);

  // When user switches language (EN / தமிழ் / हिंदी / ಕನ್ನಡ), update VEYA's natural prompt and speak in that language!
  useEffect(() => {
    if (prevLangRef.current !== language) {
      prevLangRef.current = language;
      setAutoplayBlocked(false);
      const checkInText = getAgentCheckInPrompt(appState, language);
      setVeyaReply(checkInText);
      setTranscript('');
      setJustConfirmedMed(null);
      speakText(
        checkInText,
        language,
        () => setIsSpeaking(true),
        () => setIsSpeaking(false),
        () => setIsSpeaking(false)
      );
    }
  }, [language, appState]);

  // Initialize Speech Recognition in the selected language
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = getLocaleForLang(language);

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
            setMicError('Microphone blocked. Tap any quick reply below or “Type instead”.');
            setShowTypeBox(true);
          } else {
            setMicError(`Voice input paused (${event.error}). Tap a quick reply or mic again.`);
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

    const res = processVoiceIntent(query, appState, language);
    setVeyaReply(res.replyText);

    if (res.newState) {
      onStateChange(res.newState);
    }
    if (res.targetMedicine && res.actionTaken === 'dose_marked') {
      setJustConfirmedMed(res.targetMedicine);
    } else if (res.actionTaken === 'dose_not_yet') {
      setJustConfirmedMed(null);
    }

    speakText(
      res.replyText,
      language,
      () => setIsSpeaking(true),
      () => setIsSpeaking(false),
      () => setIsSpeaking(false)
    );
  };

  // VEYA AI Agent proactive check-in: Speaks naturally asking Amma if she took her medicine, then listens!
  const handleAgentCheckIn = () => {
    setMicError(null);
    stopSpeaking();
    const checkInText = getAgentCheckInPrompt(appState, language);
    setVeyaReply(checkInText);
    setTranscript('');

    speakText(
      checkInText,
      language,
      () => setIsSpeaking(true),
      () => {
        setIsSpeaking(false);
        // After VEYA finishes asking, automatically open mic so Amma can answer naturally!
        if (isSpeechRecognitionSupported() && recognitionRef.current) {
          try {
            recognitionRef.current.start();
          } catch {
            // ignore if mic cannot auto-start without gesture
          }
        }
      },
      () => setIsSpeaking(false)
    );
  };

  const startVoiceInput = () => {
    setMicError(null);
    stopSpeaking();
    setIsSpeaking(false);

    if (!isSpeechRecognitionSupported()) {
      setMicError('Voice recognition unavailable in this browser. Tap a quick reply below!');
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
        setMicError('Microphone busy. Use quick replies or “Type instead”.');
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
    const query =
      language === 'ta'
        ? 'ஆமாம், மாத்திரை போட்டுட்டேன்'
        : language === 'hi'
        ? 'हाँ, मैंने दवा ले ली'
        : language === 'kn'
        ? 'ಹೌದು, ಮಾತ್ರೆ ತೆಗೆದುಕೊಂಡೆ'
        : 'Yes, I have taken it';
    setTranscript(query);
    const res = markNextPendingMedicineTaken();
    if (res.updatedMedicine) {
      onStateChange(res.state);
      setJustConfirmedMed(res.updatedMedicine);
      const reply =
        language === 'ta'
          ? `ரொம்ப நல்லது அம்மா! ${res.updatedMedicine.name} போட்டுட்டீங்கனு குறிச்சுட்டேன். கொஞ்சம் தண்ணி குடிங்க.`
          : language === 'hi'
          ? `बहुत बढ़िया अम्मा! मैंने ${res.updatedMedicine.name} को दर्ज कर लिया है। थोड़ा पानी पी लीजिए।`
          : language === 'kn'
          ? `ತುಂಬಾ ಒಳ್ಳೆಯದು ಅಮ್ಮ! ${res.updatedMedicine.name} ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ ಎಂದು ಗುರುತಿಸಿದ್ದೇನೆ. ಸ್ವಲ್ಪ ನೀರು ಕುಡಿಯಿರಿ.`
          : `Wonderful, Mom! I have marked your ${res.updatedMedicine.name} as taken. Please drink some water.`;
      setVeyaReply(reply);
      speakText(
        reply,
        language,
        () => setIsSpeaking(true),
        () => setIsSpeaking(false)
      );
    } else {
      const reply =
        language === 'ta'
          ? 'அம்மா, இன்னைக்கு எல்லா மாத்திரையும் நீங்க போட்டுட்டீங்க!'
          : language === 'hi'
          ? 'अम्मा, आज की सारी दवाइयाँ पहले ही हो चुकी हैं!'
          : language === 'kn'
          ? 'ಅಮ್ಮ, ಇಂದಿನ ಎಲ್ಲಾ ಮಾತ್ರೆಗಳನ್ನು ನೀವು ಈಗಾಗಲೇ ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ!'
          : 'Mom, all your scheduled medicines for today are already taken!';
      setVeyaReply(reply);
      speakText(
        reply,
        language,
        () => setIsSpeaking(true),
        () => setIsSpeaking(false)
      );
    }
  };

  const handleConfirmSpecificMed = (med: Medicine) => {
    if (med.status === 'taken') {
      const text =
        language === 'ta'
          ? `அம்மா, ${med.name} மாத்திரையை நீங்க ${med.takenAt || med.time} மணிக்கு போட்டுட்டீங்க.`
          : language === 'hi'
          ? `अम्मा, आपने ${med.name} दवा ${med.takenAt || med.time} बजे ले ली है।`
          : language === 'kn'
          ? `ಅಮ್ಮ, ನೀವು ${med.name} ಮಾತ್ರೆಯನ್ನು ${med.takenAt || med.time} ಗಂಟೆಗೆ ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ.`
          : `Mom, you already took ${med.name} at ${med.takenAt || med.time}.`;
      setVeyaReply(text);
      speakText(
        text,
        language,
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
      setTranscript(res.updatedMedicine.name);
      const text =
        language === 'ta'
          ? `நல்லது அம்மா! ${res.updatedMedicine.name} போட்டுட்டீங்கனு குறிச்சுட்டேன்.`
          : language === 'hi'
          ? `शाबाश अम्मा! ${res.updatedMedicine.name} को दर्ज कर लिया गया है।`
          : language === 'kn'
          ? `ಶಹಬ್ಬಾಸ್ ಅಮ್ಮ! ${res.updatedMedicine.name} ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ ಎಂದು ಗುರುತಿಸಲಾಗಿದೆ.`
          : `Good job, Mom! ${res.updatedMedicine.name} is now marked as taken.`;
      setVeyaReply(text);
      speakText(
        text,
        language,
        () => setIsSpeaking(true),
        () => setIsSpeaking(false)
      );
    }
  };

  const handleReadMedicineInstructions = (med: Medicine) => {
    stopSpeaking();
    const text =
      language === 'ta'
        ? `அம்மா, ${med.name} (${med.dosage}), ${med.time} மணிக்கு போடணும். ${med.instructions}. இப்போ போட்டுட்டீங்களா?`
        : language === 'hi'
        ? `अम्मा, ${med.name} (${med.dosage}), ${med.time} बजे लेनी है। ${med.instructions}। क्या आपने ले ली?`
        : language === 'kn'
        ? `ಅಮ್ಮ, ನಿಮ್ಮ ${med.name} (${med.dosage}) ಮಾತ್ರೆಯನ್ನು ${med.time} ಗಂಟೆಗೆ ತೆಗೆದುಕೊಳ್ಳಬೇಕು. ${med.instructions}. ತೆಗೆದುಕೊಂಡಿದ್ದೀರಾ?`
        : `Mom, your ${med.name}, ${med.dosage} is scheduled for ${med.time}. ${med.instructions}. Have you taken it?`;
    setVeyaReply(text);
    speakText(
      text,
      language,
      () => setIsSpeaking(true),
      () => setIsSpeaking(false)
    );
  };

  const handleEmergencyTrigger = () => {
    stopSpeaking();
    const newState = triggerEmergencyAlert('Parent Emergency Help Button');
    onStateChange(newState);
    const text =
      language === 'ta'
        ? 'பயப்படாதீங்க அம்மா! கார்த்திக்குக்கு அவசர தகவல் அனுப்பிட்டேன். நீங்க அமைதியா உட்காருங்க, கார்த்திக் இப்போ கால் பண்ணுவாரு.'
        : language === 'hi'
        ? 'घबराइए मत अम्मा! मैंने कार्तिक को तुरंत इमरजेंसी अलर्ट भेज दिया है। आप आराम से बैठें, वे अभी कॉल कर रहे हैं।'
        : language === 'kn'
        ? 'ಭಯಪಡಬೇಡಿ ಅಮ್ಮ! ಕಾರ್ತಿಕ್‌ಗೆ ತುರ್ತು ಸಂದೇಶ ಕಳುಹಿಸಿದ್ದೇನೆ. ದಯವಿಟ್ಟು ಆರಾಮವಾಗಿ ಕುಳಿತುಕೊಳ್ಳಿ, ಕಾರ್ತಿಕ್ ಈಗ ಕರೆ ಮಾಡುತ್ತಾರೆ.'
        : 'Emergency alert sent to Karthik, Mom! Please sit comfortably. Karthik is calling you now.';
    setVeyaReply(text);
    speakText(
      text,
      language,
      () => setIsSpeaking(true),
      () => setIsSpeaking(false)
    );
  };

  const handleEmergencyResolve = () => {
    const newState = resolveEmergencyAlert();
    onStateChange(newState);
    const text =
      language === 'ta'
        ? 'அவசர நிலை சரியாயிடுச்சு அம்மா. நீங்க பாதுகாப்பா இருக்கீங்கனு தெரிஞ்சு ரொம்ப சந்தோஷம்.'
        : language === 'hi'
        ? 'इमरजेंसी अलर्ट बंद कर दिया गया है। आप सुरक्षित हैं यह जानकर अच्छा लगा अम्मा।'
        : language === 'kn'
        ? 'ತುರ್ತು ಎಚ್ಚರಿಕೆ ಮುಗಿದಿದೆ ಅಮ್ಮ. ನೀವು ಸುರಕ್ಷಿತವಾಗಿದ್ದೀರಿ ಎಂದು ತಿಳಿದು ತುಂಬಾ ಸಂತೋಷವಾಯಿತು.'
        : 'Emergency alert is now resolved. I am glad you are safe, Mom.';
    setVeyaReply(text);
    speakText(
      text,
      language,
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
        language,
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
      {/* Autoplay-blocked friendly tap prompt on reload */}
      {autoplayBlocked && (
        <button
          onClick={() => {
            setAutoplayBlocked(false);
            handleReplaySpeech(getAgentCheckInPrompt(appState, language));
          }}
          className="mb-4 w-full py-2.5 px-4 rounded-2xl bg-[#0D665C] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-md animate-pulse cursor-pointer"
        >
          <Volume2 className="w-4 h-4" />
          <span>Tap anywhere to hear VEYA speak</span>
        </button>
      )}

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
              onClick={() => handleReplaySpeech(appState.activeNudge?.message || '')}
              className="flex-1 sm:flex-none px-4 py-2 bg-white/20 hover:bg-white/30 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              <span>Hear</span>
            </button>
            <button
              onClick={() => onStateChange(dismissCaregiverNudge())}
              className="flex-1 sm:flex-none px-4 py-2 bg-white text-[#0D665C] hover:bg-[#FDF7E7] rounded-xl text-xs font-extrabold transition cursor-pointer"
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

      {/* HERO VOICE COMPANION SECTION */}
      <section className="flex flex-col items-center text-center pt-2 pb-6">
        {/* Greeting + Accessibility Pill */}
        <div className="flex items-center justify-center gap-2 mb-2">
          <span className="text-xs sm:text-sm font-bold text-[#0D665C] bg-[#DCE5DC]/70 px-3.5 py-1 rounded-full">
            {ui.greeting}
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

        {/* Main Headline in Selected Language */}
        <h1
          className={`font-extrabold text-[#1C2A39] tracking-tight leading-tight max-w-lg mx-auto mt-1 ${
            largeTextMode ? 'text-3xl sm:text-4xl' : 'text-[24px] sm:text-3xl'
          }`}
        >
          {nextMedicine ? ui.headlinePending(nextMedicine.name) : ui.headlineDone}
        </h1>

        {/* Proactive AI Agent Check-In Button */}
        <button
          onClick={handleAgentCheckIn}
          className="mt-4 px-4 py-2 rounded-full bg-white border border-[#0D665C]/40 hover:border-[#0D665C] text-[#0D665C] text-xs sm:text-sm font-extrabold flex items-center gap-2 shadow-xs hover:bg-[#DCE5DC]/40 transition active:scale-95 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-[#0D665C]" />
          <span>{ui.askRoutineBtn}</span>
        </button>

        {/* Concentric Sage & Deep Teal Microphone Button */}
        <div className="mt-6 sm:mt-7 mb-4 flex flex-col items-center">
          <button
            onClick={startVoiceInput}
            aria-label="Talk to VEYA"
            className="group relative flex items-center justify-center focus:outline-none cursor-pointer active:scale-95 transition-transform"
          >
            <span
              className={`rounded-full p-5 sm:p-6 transition-all duration-300 ${
                isListening
                  ? 'bg-red-100 animate-listening-ring'
                  : isSpeaking
                  ? 'bg-[#DCE5DC] animate-speaking-ring'
                  : 'bg-[#DCE5DC] group-hover:scale-105'
              }`}
            >
              <span
                className={`block rounded-full p-5 sm:p-6 transition-all duration-300 ${
                  isListening ? 'bg-red-200' : 'bg-[#B9CEC7]'
                }`}
              >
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

          {/* Animated Audio Equalizer */}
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

          <p className="mt-3 text-[#0D665C] font-extrabold text-base sm:text-lg tracking-tight">
            {isListening ? ui.listening : isSpeaking ? ui.speaking : ui.tapPrompt}
          </p>
          <span className="text-xs font-bold text-[#5A6B7C] mt-0.5">{ui.tapMicSub}</span>
        </div>

        {/* Conversational Quick-Reply Chips in Selected Language */}
        <div className="w-full max-w-lg mb-4">
          <div className="flex sm:flex-wrap gap-2 overflow-x-auto no-scrollbar pb-1 sm:justify-center">
            {ui.quickReplies.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setTranscript(item.query);
                  handleProcessVoiceQuery(item.query);
                }}
                className={`shrink-0 px-3.5 py-2 rounded-2xl text-xs sm:text-sm font-bold border transition active:scale-95 cursor-pointer shadow-xs inline-flex items-center gap-1.5 ${
                  item.isEmergency
                    ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                    : 'bg-white text-[#0D665C] border-[#DFD8C2] hover:bg-[#DCE5DC]/50'
                }`}
              >
                {item.icon === 'check' && <Check className="w-3.5 h-3.5 text-[#1A6D3B]" />}
                {item.icon === 'clock' && <Clock className="w-3.5 h-3.5 text-amber-600" />}
                {item.icon === 'pill' && <Pill className="w-3.5 h-3.5 text-[#0D665C]" />}
                {item.icon === 'alert' && <AlertTriangle className="w-3.5 h-3.5 text-red-600" />}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Crisp White "YOU SAID / VEYA ASKS" Card */}
        <div className="w-full max-w-lg bg-white border border-[#DFD8C2] rounded-3xl p-5 sm:p-6 text-left shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5A6B7C]">
              {transcript ? 'YOU SAID' : 'VEYA COMPANION'}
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

          {justConfirmedMed && (
            <p className="text-[#1A6D3B] font-extrabold text-sm sm:text-base mb-1.5">
              Logged: {justConfirmedMed.name} taken ✓
            </p>
          )}

          <p
            className={`text-[#1C2A39]/90 font-medium leading-relaxed ${
              largeTextMode ? 'text-lg' : 'text-sm sm:text-base'
            }`}
          >
            {veyaReply}
          </p>
        </div>

        {/* Bottom Action Row: "Type instead" + Disclaimer */}
        <div className="w-full max-w-lg mt-4 flex items-center justify-between gap-4 px-1">
          <button
            onClick={handleToggleTypeInstead}
            className="px-5 py-2.5 rounded-2xl bg-white border-2 border-[#1C2A39] text-[#1C2A39] font-extrabold text-sm hover:bg-[#1C2A39] hover:text-white transition active:scale-95 cursor-pointer shrink-0"
          >
            {showTypeBox ? ui.hideKeyboard : ui.typeInstead}
          </button>

          <p className="text-right text-xs text-[#5A6B7C] leading-snug whitespace-pre-line font-medium">
            {ui.disclaimer}
          </p>
        </div>

        {/* Expandable Fallback Input */}
        {(showTypeBox || micError) && (
          <div className="w-full max-w-lg mt-4 bg-white border border-[#DFD8C2] rounded-3xl p-4 text-left shadow-xs animate-pop-in">
            {micError && (
              <p className="mb-3 text-xs text-amber-800 bg-amber-50 p-2.5 rounded-xl border border-amber-200 flex items-center gap-2">
                <Info className="w-4 h-4 shrink-0 text-amber-700" />
                <span>{micError}</span>
              </p>
            )}

            <form onSubmit={handleManualSubmit} className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                value={manualQuery}
                onChange={(e) => setManualQuery(e.target.value)}
                placeholder={ui.typePlaceholder}
                className="flex-1 px-4 py-2.5 rounded-2xl border border-[#DFD8C2] bg-[#FDF7E7] text-sm text-[#1C2A39] focus:outline-none focus:ring-2 focus:ring-[#0D665C]"
              />
              <button
                type="submit"
                className="px-4 py-2.5 bg-[#0D665C] text-white rounded-2xl hover:bg-[#094D45] transition font-bold text-sm flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Send className="w-4 h-4" />
                <span>{ui.sendBtn}</span>
              </button>
            </form>
          </div>
        )}
      </section>

      {/* NEXT MEDICINE REMINDER & EMERGENCY CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-2">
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
                    Hear in {language === 'ta' ? 'தமிழ்' : language === 'hi' ? 'हिंदी' : language === 'kn' ? 'ಕನ್ನಡ' : 'EN'}
                  </button>
                </div>

                <p className="mt-3 text-sm text-[#5A6B7C] font-medium bg-[#FDF7E7] p-3 rounded-2xl border border-[#EAE2CC] flex items-center gap-2">
                  <Utensils className="w-4 h-4 text-[#0D665C] shrink-0" />
                  <span>{nextMedicine.instructions}</span>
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
            <span>{allTaken ? ui.allTakenBtn : ui.takenBtn}</span>
          </button>
        </div>

        {/* Right Column: Emergency SOS + Tap-to-Take Schedule */}
        <div className="flex flex-col gap-5">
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
