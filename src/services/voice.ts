import { AppState, Medicine } from '../types';
import {
  markNextPendingMedicineTaken,
  markMedicineAsTaken,
  triggerEmergencyAlert,
  logVoiceInteraction,
} from './storage';

export type SupportedLang = 'ta' | 'hi' | 'en';

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export interface VoiceAssistantResponse {
  replyText: string;
  actionTaken?:
    | 'dose_marked'
    | 'dose_not_yet'
    | 'emergency_alerted'
    | 'status_checked'
    | 'greeting'
    | 'general';
  targetMedicine?: Medicine | null;
  newState?: AppState;
}

export function isSpeechRecognitionSupported(): boolean {
  return typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function getLocaleForLang(lang: SupportedLang): string {
  if (lang === 'ta') return 'ta-IN';
  if (lang === 'hi') return 'hi-IN';
  return 'en-IN';
}

function findBestVoice(voices: SpeechSynthesisVoice[], lang: SupportedLang): SpeechSynthesisVoice | undefined {
  const locale = getLocaleForLang(lang);
  const shortLang = lang === 'ta' ? 'ta' : lang === 'hi' ? 'hi' : 'en';

  return (
    voices.find((v) => v.lang.toLowerCase() === locale.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(shortLang)) ||
    (lang === 'en' ? voices.find((v) => v.name.toLowerCase().includes('india')) : undefined)
  );
}

/**
 * Speak text using browser SpeechSynthesis in the selected language at a warm, human-like pace
 */
export function speakText(
  text: string,
  language: SupportedLang = 'en',
  onStart?: () => void,
  onEnd?: () => void,
  onError?: (err: any) => void
): void {
  if (!isSpeechSynthesisSupported()) {
    onEnd?.();
    return;
  }

  try {
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = getLocaleForLang(language);
    utterance.rate = 0.92; // Warm, clear, human-paced speech for elders
    utterance.pitch = 1.04;

    const voices = window.speechSynthesis.getVoices();
    const matchedVoice = findBestVoice(voices, language);
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    utterance.onstart = () => onStart?.();
    utterance.onend = () => onEnd?.();
    utterance.onerror = (e) => {
      onError?.(e);
      onEnd?.();
    };

    window.speechSynthesis.speak(utterance);
  } catch (err) {
    console.error('TTS error:', err);
    onEnd?.();
  }
}

export function stopSpeaking(): void {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Generates a natural, human-like AI companion check-in asking whether Amma took her medicine or not
 */
export function getAgentCheckInPrompt(currentState: AppState, language: SupportedLang = 'en'): string {
  const nextMed = currentState.medicines.find((m) => m.status === 'pending');

  if (!nextMed) {
    if (language === 'ta') {
      return 'வணக்கம் அம்மா! நீங்க இன்னைக்கு எல்லா மாத்திரையும் சரியான நேரத்துக்கு போட்டுட்டீங்க. ரொம்ப சந்தோஷம்! இப்போ எப்படி இருக்கீங்க அம்மா?';
    }
    if (language === 'hi') {
      return 'नमस्ते अम्मा! आज आपने अपनी सारी दवाइयाँ समय पर ले ली हैं। बहुत बढ़िया! अभी आप कैसा महसूस कर रही हैं?';
    }
    return 'Vanakkam Amma! You have taken all your medicines on time today. How are you feeling right now?';
  }

  if (language === 'ta') {
    return `வணக்கம் அம்மா! எப்படி இருக்கீங்க? ${nextMed.time} மணிக்கு போட வேண்டிய ${nextMed.name} (${nextMed.dosage}) மாத்திரையை நீங்க போட்டுட்டீங்களா, இல்ல இன்னும் போடலையா?`;
  }
  if (language === 'hi') {
    return `नमस्ते अम्मा! आप कैसी हैं? ${nextMed.time} बजे वाली ${nextMed.name} (${nextMed.dosage}) दवा आपने ले ली क्या, या अभी बाकी है?`;
  }
  return `Vanakkam Amma! How are you feeling? For your ${nextMed.time} routine, did you take your ${nextMed.name} (${nextMed.dosage}), or not yet?`;
}

/**
 * Process user's spoken/typed response in Tamil, Hindi, or English like a caring AI voice companion
 */
export function processVoiceIntent(
  query: string,
  currentState: AppState,
  language: SupportedLang = 'en'
): VoiceAssistantResponse {
  const q = query.toLowerCase().trim();

  // 1. Emergency intent (English, Tamil, Hindi)
  if (
    q.includes('help') ||
    q.includes('emergency') ||
    q.includes('sos') ||
    q.includes('danger') ||
    q.includes('call son') ||
    q.includes('call karthik') ||
    q.includes('pain') ||
    q.includes('dizzy') ||
    q.includes('urgent') ||
    q.includes('doctor') ||
    q.includes('உதவி') ||
    q.includes('மயக்கம்') ||
    q.includes('வலி') ||
    q.includes('मदद') ||
    q.includes('चक्कर') ||
    q.includes('दर्द') ||
    q.includes('बचाओ')
  ) {
    const updatedState = triggerEmergencyAlert(`Voice Assistant ("${query}")`);
    let reply = '';
    if (language === 'ta') {
      reply =
        'பயப்படாதீங்க அம்மா! நான் இப்பவே கார்த்திக்குக்கு அவசர தகவல் அனுப்பிட்டேன். நீங்க அமைதியா உட்காருங்க, கார்த்திக் உங்களுக்கு போன் பண்ணுவாரு.';
    } else if (language === 'hi') {
      reply =
        'घबराइए मत अम्मा! मैंने कार्तिक को तुरंत इमरजेंसी संदेश भेज दिया है। आप आराम से बैठ जाइए, कार्तिक अभी आपको कॉल कर रहे हैं।';
    } else {
      reply =
        'Help alert has been sent to Karthik, Amma! Please sit comfortably and stay calm. Karthik is calling you now.';
    }
    logVoiceInteraction(query, reply);
    return {
      replyText: reply,
      actionTaken: 'emergency_alerted',
      newState: updatedState,
    };
  }

  // 2. "No / Not yet / Later / Forgot" intent (must check BEFORE "taken" because "not taken" contains "taken")
  if (
    q.includes('not yet') ||
    q.includes('not taken') ||
    q.includes("didn't") ||
    q.includes('did not') ||
    q.includes('later') ||
    q.includes('forgot') ||
    q === 'no' ||
    q.startsWith('no ') ||
    q.includes('no,') ||
    q.includes('இல்ல') ||
    q.includes('இன்னும்') ||
    q.includes('போடல') ||
    q.includes('அப்புறம்') ||
    q.includes('மறந்து') ||
    q.includes('नहीं') ||
    q.includes('अभी नहीं') ||
    q.includes('बाकी') ||
    q.includes('बाद में') ||
    q.includes('भूल')
  ) {
    const nextMed = currentState.medicines.find((m) => m.status === 'pending');
    let reply = '';
    if (nextMed) {
      if (language === 'ta') {
        reply = `பரவாயில்ல அம்மா, ஒன்னும் அவசரம் இல்ல. கொஞ்சம் சாப்பிட்ட அப்புறம் ${nextMed.name} மாத்திரையை தண்ணியோட போட்டுக்கோங்க. போட்டுட்ட அப்புறம் எனக்கு சொல்லுங்க அம்மா!`;
      } else if (language === 'hi') {
        reply = `कोई बात नहीं अम्मा, आराम से लीजिए। थोड़ा खाने के बाद ${nextMed.name} दवा पानी के साथ ले लीजिएगा। लेने के बाद मुझे जरूर बताइएगा!`;
      } else {
        reply = `No problem at all, Amma! Please take your ${nextMed.name} after eating something light, with a glass of water. Just tell me once you've taken it!`;
      }
    } else {
      if (language === 'ta') {
        reply = 'பரவாயில்ல அம்மா, இன்னைக்கு போட வேண்டிய எல்லா மாத்திரையும் நீங்க ஏற்கனவே போட்டுட்டீங்க!';
      } else if (language === 'hi') {
        reply = 'कोई बात नहीं अम्मा, आज की आपकी सारी दवाइयाँ पहले ही पूरी हो चुकी हैं!';
      } else {
        reply = 'No worries, Amma! You have actually already completed all your medicines for today.';
      }
    }
    logVoiceInteraction(query, reply);
    return {
      replyText: reply,
      actionTaken: 'dose_not_yet',
      targetMedicine: nextMed || null,
      newState: currentState,
    };
  }

  // 3. "Yes / Taken / Done" intent (English, Tamil, Hindi)
  if (
    q.includes('taken') ||
    q.includes('took') ||
    q.includes('had it') ||
    q.includes('done') ||
    q.includes('finished') ||
    q.includes('ate') ||
    q === 'yes' ||
    q.startsWith('yes ') ||
    q.includes('yes,') ||
    q.includes('le li') ||
    q.includes('saapitten') ||
    q.includes('ஆமாம்') ||
    q.includes('ஆமா') ||
    q.includes('போட்டேன்') ||
    q.includes('போட்டுட்டேன்') ||
    q.includes('சாப்பிட்டேன்') ||
    q.includes('எடுத்துட்டேன்') ||
    q.includes('हाँ') ||
    q.includes('हां') ||
    q.includes('ले ली') ||
    q.includes('खा ली') ||
    q.includes('हो गया')
  ) {
    const target = currentState.medicines.find(
      (m) => m.status === 'pending' && q.includes(m.name.toLowerCase().split(' ')[0])
    );

    const res = target ? markMedicineAsTaken(target.id) : markNextPendingMedicineTaken();

    if (res.updatedMedicine) {
      const upcoming = res.state.medicines.find((m) => m.status === 'pending');
      let reply = '';
      if (language === 'ta') {
        reply = upcoming
          ? `ரொம்ப நல்லது அம்மா! ${res.updatedMedicine.name} போட்டுட்டீங்கனு குறிச்சுட்டேன். கொஞ்சம் தண்ணி குடிங்க. அடுத்த மாத்திரை ${upcoming.time} மணிக்கு ${upcoming.name} இருக்கு.`
          : `ரொம்ப நல்லது அம்மா! ${res.updatedMedicine.name} போட்டுட்டீங்கனு குறிச்சுட்டேன். இன்னைக்கு எல்லா மாத்திரையும் முடிஞ்சது, கார்த்திக்கும் ரொம்ப சந்தோஷப்படுவாரு!`;
      } else if (language === 'hi') {
        reply = upcoming
          ? `बहुत बढ़िया अम्मा! मैंने ${res.updatedMedicine.name} को दर्ज कर लिया है। थोड़ा पानी पी लीजिए। आपकी अगली दवा ${upcoming.time} बजे ${upcoming.name} है।`
          : `बहुत बढ़िया अम्मा! मैंने ${res.updatedMedicine.name} को दर्ज कर लिया है। आज की सारी दवाइयाँ पूरी हो गईं, कार्तिक भी खुश होंगे!`;
      } else {
        reply = upcoming
          ? `Good job, Amma! I have marked your ${res.updatedMedicine.name} as taken. Please drink some water. Your next medicine is ${upcoming.name} at ${upcoming.time}.`
          : `Good job, Amma! I have marked your ${res.updatedMedicine.name} as taken. You have completed all your medicines for today, and Karthik will be very happy!`;
      }
      logVoiceInteraction(query, reply);
      return {
        replyText: reply,
        actionTaken: 'dose_marked',
        targetMedicine: res.updatedMedicine,
        newState: res.state,
      };
    } else {
      let reply = '';
      if (language === 'ta') {
        reply = 'அம்மா, இன்னைக்கு போட வேண்டிய எல்லா மாத்திரையும் நீங்க ஏற்கனவே போட்டுட்டீங்க!';
      } else if (language === 'hi') {
        reply = 'अम्मा, आज की आपकी सभी दवाइयाँ पहले ही दर्ज हो चुकी हैं!';
      } else {
        reply = 'Amma, all your scheduled medicines for now are already marked as taken!';
      }
      logVoiceInteraction(query, reply);
      return {
        replyText: reply,
        actionTaken: 'status_checked',
        newState: currentState,
      };
    }
  }

  // 4. Query Next Medicine / Routine intent
  if (
    q.includes('next') ||
    q.includes('what') ||
    q.includes('which') ||
    q.includes('when') ||
    q.includes('schedule') ||
    q.includes('reminder') ||
    q.includes('tablet') ||
    q.includes('medicine') ||
    q.includes('pill') ||
    q.includes('அடுத்த') ||
    q.includes('மாத்திரை') ||
    q.includes('என்ன') ||
    q.includes('எப்போ') ||
    q.includes('अगली') ||
    q.includes('दवा') ||
    q.includes('कौन') ||
    q.includes('कब')
  ) {
    const nextMed = currentState.medicines.find((m) => m.status === 'pending');
    let reply = '';
    if (nextMed) {
      if (language === 'ta') {
        reply = `அம்மா, உங்க அடுத்த மாத்திரை ${nextMed.name} (${nextMed.dosage}), ${nextMed.time} மணிக்கு போடணும். சாப்பிட்ட அப்புறம் வெந்நீரோட போட்டுக்கோங்க. இப்போ போட்டுட்டீங்களா அம்மா?`;
      } else if (language === 'hi') {
        reply = `अम्मा, आपकी अगली दवा ${nextMed.name} (${nextMed.dosage}) है, जो ${nextMed.time} बजे लेनी है। कृपया खाने के बाद पानी के साथ लें। क्या आपने यह दवा ले ली?`;
      } else {
        reply = `Amma, your next medicine is ${nextMed.name}, ${nextMed.dosage} scheduled at ${nextMed.time}. Remember: ${nextMed.instructions}. Have you taken it yet?`;
      }
    } else {
      if (language === 'ta') {
        reply = 'அம்மா, இன்னைக்கு உள்ள எல்லா மாத்திரையும் நீங்க போட்டுட்டீங்க! ரொம்ப நல்லது, ஓய்வெடுங்க.';
      } else if (language === 'hi') {
        reply = 'अम्मा, आज की आपकी सारी दवाइयाँ पूरी हो चुकी हैं! बहुत बढ़िया, अब आराम कीजिए।';
      } else {
        reply = 'Amma, you have taken all your medicines for today! Wonderful adherence.';
      }
    }
    logVoiceInteraction(query, reply);
    return {
      replyText: reply,
      actionTaken: 'status_checked',
      targetMedicine: nextMed || null,
      newState: currentState,
    };
  }

  // 5. Greeting intent (Vanakkam / Namaste / Hello)
  if (
    q.includes('vanakkam') ||
    q.includes('hello') ||
    q.includes('hi') ||
    q.includes('namaste') ||
    q.includes('good morning') ||
    q.includes('good afternoon') ||
    q.includes('good evening') ||
    q.includes('வணக்கம்') ||
    q.includes('नमस्ते')
  ) {
    const reply = getAgentCheckInPrompt(currentState, language);
    logVoiceInteraction(query, reply);
    return {
      replyText: reply,
      actionTaken: 'greeting',
      newState: currentState,
    };
  }

  // 6. Default warm conversational companion response asking about routine
  const nextMed = currentState.medicines.find((m) => m.status === 'pending');
  let reply = '';
  if (nextMed) {
    if (language === 'ta') {
      reply = `சொல்லுங்க அம்மா, நான் கேக்குறேன். ${nextMed.time} மணிக்கு போட வேண்டிய ${nextMed.name} மாத்திரையை நீங்க போட்டுட்டீங்களா?`;
    } else if (language === 'hi') {
      reply = `जी अम्मा, मैं सुन रही हूँ। क्या आपने ${nextMed.time} बजे वाली ${nextMed.name} दवा ले ली है?`;
    } else {
      reply = `I hear you, Amma. Just checking in — did you take your ${nextMed.name} scheduled for ${nextMed.time}?`;
    }
  } else {
    if (language === 'ta') {
      reply = 'வணக்கம் அம்மா! உங்க தினசரி மாத்திரை நேரத்தை ஞாபகப்படுத்த நான் எப்பவும் இங்க இருக்கேன்.';
    } else if (language === 'hi') {
      reply = 'नमस्ते अम्मा! आपकी दवाइयों का ध्यान रखने के लिए मैं हमेशा यहाँ हूँ।';
    } else {
      reply = 'Vanakkam Amma! I am always here to help you stay on track with your daily medicines.';
    }
  }
  logVoiceInteraction(query, reply);

  return {
    replyText: reply,
    actionTaken: 'general',
    newState: currentState,
  };
}
