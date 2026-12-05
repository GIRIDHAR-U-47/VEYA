import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import { LanguageCode } from './types';
import { getSpeechLocale } from './i18n';

let activeToken = 0;
let activeWebAudio: HTMLAudioElement | null = null;

export function stopVeyaSpeech(): void {
  activeToken += 1;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    if (activeWebAudio) {
      try {
        activeWebAudio.pause();
        activeWebAudio.src = '';
      } catch {
        // ignore
      }
      activeWebAudio = null;
    }
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  } else {
    try {
      Speech.stop();
    } catch {
      // ignore
    }
  }
}

export function speakVeyaText(
  text: string,
  language: LanguageCode,
  serverUrl: string,
  callbacks?: {
    onStart?: () => void;
    onDone?: () => void;
    onBlocked?: () => void;
  }
): void {
  const cleanText = String(text || '').trim();
  if (!cleanText) {
    callbacks?.onDone?.();
    return;
  }

  stopVeyaSpeech();
  const token = ++activeToken;
  const locale = getSpeechLocale(language);

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const ttsUrl = `${serverUrl}/api/tts?lang=${encodeURIComponent(language)}&text=${encodeURIComponent(cleanText)}`;
    try {
      const audio = new Audio(ttsUrl);
      activeWebAudio = audio;
      let settled = false;

      audio.onplay = () => {
        if (token === activeToken) callbacks?.onStart?.();
      };
      audio.onended = () => {
        if (settled) return;
        settled = true;
        if (activeWebAudio === audio) activeWebAudio = null;
        if (token === activeToken) callbacks?.onDone?.();
      };
      audio.onerror = () => {
        if (settled) return;
        settled = true;
        if (activeWebAudio === audio) activeWebAudio = null;
        if (token === activeToken) {
          speakWithWebSynthesis(cleanText, locale, token, callbacks);
        }
      };

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch((err) => {
          if (settled) return;
          settled = true;
          if (activeWebAudio === audio) activeWebAudio = null;
          if (token !== activeToken) return;
          if (err?.name === 'NotAllowedError') {
            callbacks?.onBlocked?.();
            callbacks?.onDone?.();
            return;
          }
          speakWithWebSynthesis(cleanText, locale, token, callbacks);
        });
      }
      return;
    } catch {
      speakWithWebSynthesis(cleanText, locale, token, callbacks);
      return;
    }
  }

  // Native iOS / Android: Expo Speech
  try {
    callbacks?.onStart?.();
    Speech.speak(cleanText, {
      language: locale,
      rate: 0.9,
      pitch: 1.03,
      onDone: () => {
        if (token === activeToken) callbacks?.onDone?.();
      },
      onStopped: () => {
        if (token === activeToken) callbacks?.onDone?.();
      },
      onError: () => {
        if (token === activeToken) callbacks?.onDone?.();
      },
    });
  } catch {
    callbacks?.onDone?.();
  }
}

function speakWithWebSynthesis(
  text: string,
  locale: string,
  token: number,
  callbacks?: {
    onStart?: () => void;
    onDone?: () => void;
  }
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    callbacks?.onDone?.();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = locale;
    utterance.rate = 0.92;
    utterance.pitch = 1.04;
    const voices = window.speechSynthesis.getVoices();
    const shortLang = locale.split('-')[0].toLowerCase();
    const match =
      voices.find((v) => v.lang.toLowerCase() === locale.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(shortLang));
    if (match) utterance.voice = match;
    utterance.onstart = () => {
      if (token === activeToken) callbacks?.onStart?.();
    };
    utterance.onend = () => {
      if (token === activeToken) callbacks?.onDone?.();
    };
    utterance.onerror = () => {
      if (token === activeToken) callbacks?.onDone?.();
    };
    window.speechSynthesis.speak(utterance);
  } catch {
    callbacks?.onDone?.();
  }
}

export function isWebSpeechRecognitionAvailable(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  const w = window as any;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function startWebSpeechRecognition(
  language: LanguageCode,
  handlers: {
    onStart?: () => void;
    onResult: (transcript: string) => void;
    onError: (message: string) => void;
    onEnd?: () => void;
  }
): (() => void) | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return null;
  }
  const w = window as any;
  const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!SR) return null;

  try {
    const recognition = new SR();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = getSpeechLocale(language);

    recognition.onstart = () => handlers.onStart?.();
    recognition.onresult = (event: any) => {
      const text = event?.results?.[0]?.[0]?.transcript || '';
      if (text) handlers.onResult(text);
    };
    recognition.onerror = (event: any) => {
      handlers.onError(event?.error || 'mic-error');
    };
    recognition.onend = () => handlers.onEnd?.();
    recognition.start();

    return () => {
      try {
        recognition.stop();
      } catch {
        // ignore
      }
    };
  } catch {
    return null;
  }
}
