import { AppState, Medicine } from '../types';
import {
  markNextPendingMedicineTaken,
  markMedicineAsTaken,
  triggerEmergencyAlert,
  logVoiceInteraction,
} from './storage';

// Types for Web Speech API
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export interface VoiceAssistantResponse {
  replyText: string;
  actionTaken?: 'dose_marked' | 'emergency_alerted' | 'status_checked' | 'greeting' | 'general';
  targetMedicine?: Medicine | null;
  newState?: AppState;
}

/**
 * Check if browser supports Speech Recognition
 */
export function isSpeechRecognitionSupported(): boolean {
  return typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

/**
 * Check if browser supports Speech Synthesis
 */
export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/**
 * Speak a text using browser SpeechSynthesis with elder-friendly warm pace
 */
export function speakText(
  text: string,
  onStart?: () => void,
  onEnd?: () => void,
  onError?: (err: any) => void
): void {
  if (!isSpeechSynthesisSupported()) {
    console.warn('Speech synthesis not supported on this browser.');
    onEnd?.();
    return;
  }

  try {
    window.speechSynthesis.cancel(); // Stop prior speech

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9; // Slightly slower, clear and comfortable for elderly listeners
    utterance.pitch = 1.05; // Friendly, warm tone

    // Try finding an en-IN voice, otherwise default
    const voices = window.speechSynthesis.getVoices();
    const indianVoice = voices.find((v) => v.lang === 'en-IN' || v.name.includes('India'));
    if (indianVoice) {
      utterance.voice = indianVoice;
    }

    utterance.onstart = () => {
      onStart?.();
    };

    utterance.onend = () => {
      onEnd?.();
    };

    utterance.onerror = (e) => {
      console.warn('SpeechSynthesis error:', e);
      onError?.(e);
      onEnd?.();
    };

    window.speechSynthesis.speak(utterance);
  } catch (err) {
    console.error('TTS error:', err);
    onEnd?.();
  }
}

/**
 * Stop any ongoing TTS
 */
export function stopSpeaking(): void {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Process a voice query string and execute the corresponding companion action
 */
export function processVoiceIntent(query: string, currentState: AppState): VoiceAssistantResponse {
  const q = query.toLowerCase().trim();

  // 1. Emergency intent check
  if (
    q.includes('help') ||
    q.includes('emergency') ||
    q.includes('sos') ||
    q.includes('danger') ||
    q.includes('call son') ||
    q.includes('call karthik') ||
    q.includes('pain') ||
    q.includes('urgent') ||
    q.includes('doctor')
  ) {
    const updatedState = triggerEmergencyAlert('Voice Assistant ("' + query + '")');
    const reply = 'Help alert has been sent to Karthik, Amma! Please sit comfortably and stay calm. Karthik is calling you now.';
    logVoiceInteraction(query, reply);
    return {
      replyText: reply,
      actionTaken: 'emergency_alerted',
      newState: updatedState,
    };
  }

  // 2. Medicine confirmation intent ("I took it", "Taken", "Done", "Dawai le li", "Marunthu saapitten")
  if (
    q.includes('taken') ||
    q.includes('took') ||
    q.includes('had it') ||
    q.includes('have taken') ||
    q.includes('done') ||
    q.includes('finished') ||
    q.includes('ate') ||
    q.includes('le li') ||
    q.includes('saapitten') ||
    q.includes('yes i did')
  ) {
    // Check if a specific medicine is mentioned
    let target = currentState.medicines.find((m) =>
      m.status === 'pending' && q.includes(m.name.toLowerCase().split(' ')[0])
    );

    let res;
    if (target) {
      res = markMedicineAsTaken(target.id);
    } else {
      res = markNextPendingMedicineTaken();
    }

    if (res.updatedMedicine) {
      const reply = `Good job, Amma! I have marked your ${res.updatedMedicine.name} as taken. Karthik will be very happy to see you are on time!`;
      logVoiceInteraction(query, reply);
      return {
        replyText: reply,
        actionTaken: 'dose_marked',
        targetMedicine: res.updatedMedicine,
        newState: res.state,
      };
    } else {
      const reply = 'Amma, all your scheduled medicines for now are already marked as taken! You are completely up to date.';
      logVoiceInteraction(query, reply);
      return {
        replyText: reply,
        actionTaken: 'status_checked',
        newState: currentState,
      };
    }
  }

  // 3. Query Next Medicine intent ("What is my next medicine?", "Which tablet?", "When is medicine?")
  if (
    q.includes('next') ||
    q.includes('what') ||
    q.includes('which') ||
    q.includes('when') ||
    q.includes('schedule') ||
    q.includes('reminder') ||
    q.includes('tablet') ||
    q.includes('medicine') ||
    q.includes('pill')
  ) {
    const nextMed = currentState.medicines.find((m) => m.status === 'pending');
    if (nextMed) {
      const reply = `Amma, your next medicine is ${nextMed.name}, ${nextMed.dosage} scheduled at ${nextMed.time}. Remember: ${nextMed.instructions}.`;
      logVoiceInteraction(query, reply);
      return {
        replyText: reply,
        actionTaken: 'status_checked',
        targetMedicine: nextMed,
        newState: currentState,
      };
    } else {
      const reply = 'Amma, you have taken all your medicines for today! Wonderful adherence.';
      logVoiceInteraction(query, reply);
      return {
        replyText: reply,
        actionTaken: 'status_checked',
        newState: currentState,
      };
    }
  }

  // 4. Greeting intent ("Vanakkam", "Hello", "Hi VEYA", "Good morning")
  if (
    q.includes('vanakkam') ||
    q.includes('hello') ||
    q.includes('hi') ||
    q.includes('namaste') ||
    q.includes('good morning') ||
    q.includes('good afternoon') ||
    q.includes('good evening')
  ) {
    const nextMed = currentState.medicines.find((m) => m.status === 'pending');
    let extra = '';
    if (nextMed) {
      extra = ` Your upcoming medicine is ${nextMed.name} at ${nextMed.time}.`;
    } else {
      extra = ' All your medicines are up to date today!';
    }
    const reply = `Vanakkam, Amma! I am VEYA, your medicine companion.${extra} How are you feeling right now?`;
    logVoiceInteraction(query, reply);
    return {
      replyText: reply,
      actionTaken: 'greeting',
      newState: currentState,
    };
  }

  // 5. Default elder-friendly assistant answer
  const nextMed = currentState.medicines.find((m) => m.status === 'pending');
  const reply = nextMed
    ? `I hear you, Amma. Just a gentle reminder: your next medicine is ${nextMed.name} at ${nextMed.time}. Tell me whenever you have taken it!`
    : 'Vanakkam Amma! I am here to help you remember your daily medicines on time.';
  logVoiceInteraction(query, reply);

  return {
    replyText: reply,
    actionTaken: 'general',
    newState: currentState,
  };
}
