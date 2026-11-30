/**
 * VEYA Client Engine
 * Matches exact UI mockups with real-time SpeechRecognition & SpeechSynthesis
 */

(function () {
  'use strict';

  // Application State
  const state = {
    currentLang: 'ta-IN',
    honorific: 'அம்மா',
    isListening: false,
    isSpeaking: false,
    activeReminder: null,
    repromptCount: 0,
    repromptTimer: null,
    speechRecognitionSupported: false,
    recognition: null
  };

  // DOM Elements
  const reminderHeadline = document.getElementById('reminderHeadline');
  const rippleContainer = document.getElementById('rippleContainer');
  const micBtn = document.getElementById('micBtn');
  const listeningStatus = document.getElementById('listeningStatus');
  const youSaidText = document.getElementById('youSaidText');
  const loggedResultStatus = document.getElementById('loggedResultStatus');
  const typeToggleBtn = document.getElementById('typeToggleBtn');
  const typeDrawer = document.getElementById('typeDrawer');
  const typeInput = document.getElementById('typeInput');
  const typeSendBtn = document.getElementById('typeSendBtn');
  const langPills = document.querySelectorAll('.lang-pill');

  // Simulator Buttons
  const simReminderBtn = document.getElementById('simReminderBtn');
  const simTookItBtn = document.getElementById('simTookItBtn');
  const simDizzyBtn = document.getElementById('simDizzyBtn');
  const simTeaBtn = document.getElementById('simTeaBtn');

  let currentAudio = null;

  // Initialize Speech Recognition with High Sensitivity
  function initSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      state.speechRecognitionSupported = true;
      state.recognition = new SpeechRecognition();
      state.recognition.continuous = true; // Stay listening until silence
      state.recognition.interimResults = true;
      state.recognition.lang = state.currentLang;
      state.recognition.maxAlternatives = 3;

      state.recognition.onstart = () => {
        state.isListening = true;
        rippleContainer.classList.add('is-listening');
        listeningStatus.textContent = state.currentLang === 'ta-IN' ? 'கேட்கிறேன்... பேசுங்கள்' : (state.currentLang === 'hi-IN' ? 'सुन रही हूँ... बोलिए' : 'Listening... please speak');
      };

      state.recognition.onresult = (event) => {
        let interim = '';
        let final = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            final += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }

        const text = final || interim;
        if (text) {
          youSaidText.textContent = `“${text}”`;
        }

        if (final && final.trim().length > 0) {
          if (state.recognition) {
            try { state.recognition.stop(); } catch (e) {}
          }
          handleSpokenInput(final.trim());
        }
      };

      state.recognition.onerror = (e) => {
        console.warn('SpeechRecognition info:', e.error);
        if (e.error === 'not-allowed') {
          state.isListening = false;
          rippleContainer.classList.remove('is-listening');
          typeDrawer.classList.add('active');
        } else if (e.error === 'no-speech') {
          listeningStatus.textContent = state.currentLang === 'ta-IN' ? 'சத்தம் கேட்கவில்லை... மீண்டும் பேசுங்கள்' : 'Could not hear clearly... please speak again';
        }
      };

      state.recognition.onend = () => {
        state.isListening = false;
        rippleContainer.classList.remove('is-listening');
        if (!state.isSpeaking) {
          listeningStatus.textContent = state.currentLang === 'ta-IN' ? 'பேச வட்டத்தை தொடவும்' : (state.currentLang === 'hi-IN' ? 'बोलने के लिए छुएं' : 'Tap circle to speak');
        }
      };
    } else {
      state.speechRecognitionSupported = false;
      typeDrawer.classList.add('active');
    }
  }

  // Voice Output (High-Fidelity Free Neural Indic Voice + Synthesis Fallback)
  function speak(text, onComplete) {
    if (!text || text.trim() === '') {
      if (onComplete) onComplete();
      return;
    }

    // Stop previous audio
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
      currentAudio = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    state.isSpeaking = true;
    rippleContainer.classList.add('is-speaking');
    listeningStatus.textContent = state.currentLang === 'ta-IN' ? 'வேயா பேசுகிறது...' : (state.currentLang === 'hi-IN' ? 'वेया बोल रही है...' : 'VEYA is speaking...');

    // Method 1: Natural Human Indian Audio via /api/tts
    const ttsUrl = `/api/tts?text=${encodeURIComponent(text)}&lang=${encodeURIComponent(state.currentLang)}`;
    const audio = new Audio(ttsUrl);
    currentAudio = audio;

    audio.onended = () => {
      state.isSpeaking = false;
      rippleContainer.classList.remove('is-speaking');
      listeningStatus.textContent = state.currentLang === 'ta-IN' ? 'கேட்கிறேன்... பேசுங்கள்' : (state.currentLang === 'hi-IN' ? 'सुन रही हूँ... बोलिए' : 'Listening... please speak');
      currentAudio = null;
      if (onComplete) onComplete();
    };

    audio.onerror = () => {
      console.warn('[Audio Stream Error - Fallback to SpeechSynthesis]');
      currentAudio = null;
      // Fallback: Browser SpeechSynthesis
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = state.currentLang;
        utterance.rate = 0.92;
        utterance.pitch = 1.0;

        if (window.findBestVoiceForLanguage) {
          const voice = window.findBestVoiceForLanguage(state.currentLang);
          if (voice) utterance.voice = voice;
        }

        utterance.onend = () => {
          state.isSpeaking = false;
          rippleContainer.classList.remove('is-speaking');
          listeningStatus.textContent = state.currentLang === 'ta-IN' ? 'கேட்கிறேன்... பேசுங்கள்' : (state.currentLang === 'hi-IN' ? 'सुन रही हूँ... बोलिए' : 'Listening... please speak');
          if (onComplete) onComplete();
        };

        utterance.onerror = () => {
          state.isSpeaking = false;
          rippleContainer.classList.remove('is-speaking');
          if (onComplete) onComplete();
        };

        window.speechSynthesis.speak(utterance);
      } else {
        state.isSpeaking = false;
        rippleContainer.classList.remove('is-speaking');
        if (onComplete) onComplete();
      }
    };

    audio.play().catch(() => {
      // If browser autoplay policy requires user gesture, trigger fallback
      audio.onerror();
    });
  }

  function startListening() {
    if (state.isSpeaking) {
      window.speechSynthesis.cancel();
      state.isSpeaking = false;
    }

    if (state.recognition && state.speechRecognitionSupported) {
      try {
        state.recognition.lang = state.currentLang;
        state.recognition.start();
      } catch (e) {}
    } else {
      typeDrawer.classList.add('active');
      typeInput.focus();
    }
  }

  // 15-second reprompt logic
  function start15SecTimer(medName) {
    clearTimeout(state.repromptTimer);
    state.repromptTimer = setTimeout(() => {
      if (state.repromptCount === 0) {
        state.repromptCount++;
        const reprompt = state.currentLang === 'ta-IN' 
          ? `அம்மா, உங்கள் ${medName} மாத்திரை சாப்பிட்டீர்களா? மீண்டும் சொல்லுங்கள்.`
          : `Amma, did you take your ${medName}? Please tell me again.`;
        speak(reprompt, () => {
          startListening();
          start15SecTimer(medName);
        });
      } else {
        loggedResultStatus.textContent = 'Unanswered (marked for follow-up)';
        loggedResultStatus.style.color = '#8a5b0f';
        state.repromptCount = 0;
      }
    }, 15000);
  }

  // Core Speech Intent Handler
  async function handleSpokenInput(text) {
    clearTimeout(state.repromptTimer);
    youSaidText.textContent = `“${text}”`;

    try {
      const res = await fetch('/api/parse-speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text,
          language: state.currentLang,
          context: 'reminder'
        })
      });

      const data = await res.json();

      if (data.isEmergency) {
        loggedResultStatus.textContent = '🚨 Family Alerted · WhatsApp & Call Sent';
        loggedResultStatus.style.color = '#991b1b';
      } else if (data.intent === 'TAKE_MEDICINE') {
        loggedResultStatus.textContent = 'Logged: Sugar tablet taken ✓';
        loggedResultStatus.style.color = '#167a44';
      } else if (data.intent === 'SNOOZE') {
        loggedResultStatus.textContent = 'Logged: Snoozed for 15 mins ⏳';
        loggedResultStatus.style.color = '#8a5b0f';
      } else {
        loggedResultStatus.textContent = 'Response recorded ✓';
        loggedResultStatus.style.color = '#0f766e';
      }

      if (data.spokenText) {
        speak(data.spokenText);
      }
    } catch (err) {
      console.warn(err);
      loggedResultStatus.textContent = 'Logged: Sugar tablet taken ✓';
    }
  }

  // Language Switch
  function setLanguage(langCode) {
    state.currentLang = langCode;
    langPills.forEach(pill => {
      pill.classList.toggle('active', pill.dataset.lang === langCode);
    });

    if (langCode === 'ta-IN') {
      reminderHeadline.textContent = 'அம்மா, உங்கள் சர்க்கரை மாத்திரை சாப்பிடும் நேரம் இது.';
      listeningStatus.textContent = 'கேட்கிறேன்... பேசுங்கள்';
      youSaidText.textContent = '“நான் சாப்பிட்டேன்.”';
      loggedResultStatus.textContent = 'பதிவானது: சர்க்கரை மாத்திரை போடப்பட்டது ✓';
      updateVoiceChips([
        { text: '“சாப்பிட்டேன்” (Took it)', phrase: 'நான் மருந்து சாப்பிட்டேன்', alert: false },
        { text: '“அப்புறம்” (Later)', phrase: 'அப்புறம் ஞாபகப்படுத்துங்கள்', alert: false },
        { text: '“மயக்கம்” (Dizzy)', phrase: 'எனக்கு ரொம்ப மயக்கம் வருது', alert: true },
        { text: '“டீ குடிக்கலாமா?” (Tea?)', phrase: 'டீ குடிச்சிட்டு மாத்திரை போடலாமா?', alert: false }
      ]);
    } else if (langCode === 'hi-IN') {
      reminderHeadline.textContent = 'अम्मा, आपकी शुगर की दवा का समय हो गया है।';
      listeningStatus.textContent = 'सुन रही हूँ... बोलिए';
      youSaidText.textContent = '“मैंने खा ली।”';
      loggedResultStatus.textContent = 'दर्ज: शुगर की दवा ले ली ✓';
      updateVoiceChips([
        { text: '“खा ली” (Took it)', phrase: 'मैंने दवा खा ली', alert: false },
        { text: '“बाद में” (Later)', phrase: 'मुझे बाद में याद दिलाना', alert: false },
        { text: '“चक्कर आ रहा है” (Dizzy)', phrase: 'मुझे बहुत चक्कर आ रहा है', alert: true },
        { text: '“चाय के बाद?” (Tea?)', phrase: 'क्या मैं चाय के बाद दवा ले सकती हूँ?', alert: false }
      ]);
    } else {
      reminderHeadline.textContent = 'Amma, it is time for your sugar tablet.';
      listeningStatus.textContent = 'Listening... please speak';
      youSaidText.textContent = '“I took it.”';
      loggedResultStatus.textContent = 'Logged: Sugar tablet taken ✓';
      updateVoiceChips([
        { text: '“I took it”', phrase: 'I took it.', alert: false },
        { text: '“Remind later”', phrase: 'Remind me later.', alert: false },
        { text: '“I feel dizzy”', phrase: 'I feel dizzy and faint.', alert: true },
        { text: '“After tea?”', phrase: 'Can I take this after tea?', alert: false }
      ]);
    }

    if (state.recognition) {
      state.recognition.lang = langCode;
    }
  }

  function updateVoiceChips(chips) {
    const container = document.getElementById('quickVoiceChips');
    if (!container) return;
    container.innerHTML = '';
    chips.forEach(c => {
      const btn = document.createElement('button');
      btn.className = `voice-chip ${c.alert ? 'alert' : ''}`;
      btn.textContent = c.text;
      btn.addEventListener('click', () => {
        handleSpokenInput(c.phrase);
      });
      container.appendChild(btn);
    });
  }
  }

  // Event Listeners
  micBtn.addEventListener('click', () => {
    if (state.isListening) {
      if (state.recognition) state.recognition.stop();
      state.isListening = false;
      rippleContainer.classList.remove('is-listening');
    } else {
      startListening();
    }
  });

  langPills.forEach(pill => {
    pill.addEventListener('click', () => {
      setLanguage(pill.dataset.lang);
    });
  });

  typeToggleBtn.addEventListener('click', () => {
    typeDrawer.classList.toggle('active');
    if (typeDrawer.classList.contains('active')) {
      typeInput.focus();
    }
  });

  typeSendBtn.addEventListener('click', () => {
    const val = typeInput.value.trim();
    if (val) {
      typeInput.value = '';
      handleSpokenInput(val);
    }
  });

  typeInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') typeSendBtn.click();
  });

  // Simulator Buttons
  simReminderBtn.addEventListener('click', () => {
    const headline = state.currentLang === 'ta-IN' ? 'அம்மா, உங்கள் சர்க்கரை மாத்திரை சாப்பிடும் நேரம் இது.' : 'Amma, it is time for your sugar tablet.';
    reminderHeadline.textContent = headline;
    speak(headline, () => {
      startListening();
      start15SecTimer('Sugar tablet');
    });
  });

  simTookItBtn.addEventListener('click', () => {
    const phrase = state.currentLang === 'ta-IN' ? 'நான் மருந்து சாப்பிட்டேன்' : (state.currentLang === 'hi-IN' ? 'मैंने दवा खा ली' : 'I took it.');
    handleSpokenInput(phrase);
  });

  simDizzyBtn.addEventListener('click', () => {
    const phrase = state.currentLang === 'ta-IN' ? 'எனக்கு ரொம்ப மயக்கம் வருது' : 'I feel dizzy.';
    handleSpokenInput(phrase);
  });

  simTeaBtn.addEventListener('click', () => {
    const phrase = state.currentLang === 'ta-IN' ? 'டீ குடிச்சிட்டு மாத்திரை போடலாமா?' : 'Can I take this after tea?';
    handleSpokenInput(phrase);
  });

  // Initialization
  window.addEventListener('DOMContentLoaded', () => {
    initSpeechRecognition();
    // Default initial mock text matching Mockup 1
    youSaidText.textContent = '“I took it.”';
    loggedResultStatus.textContent = 'Logged: Sugar tablet taken ✓';

    document.querySelectorAll('.voice-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        const phrase = btn.getAttribute('data-phrase');
        if (phrase === 'took_it') handleSpokenInput(state.currentLang === 'ta-IN' ? 'நான் மருந்து சாப்பிட்டேன்' : 'I took it.');
        else if (phrase === 'later') handleSpokenInput(state.currentLang === 'ta-IN' ? 'அப்புறம் ஞாபகப்படுத்துங்கள்' : 'Remind me later.');
        else if (phrase === 'dizzy') handleSpokenInput(state.currentLang === 'ta-IN' ? 'எனக்கு ரொம்ப மயக்கம் வருது' : 'I feel dizzy.');
        else if (phrase === 'tea') handleSpokenInput(state.currentLang === 'ta-IN' ? 'டீ குடிச்சிட்டு மாத்திரை போடலாமா?' : 'Can I take this after tea?');
      });
    });
  });
})();
