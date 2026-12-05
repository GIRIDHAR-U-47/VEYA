import { FamilyRoomState, LanguageCode } from './types';

export const LANGUAGE_OPTIONS: {
  code: LanguageCode;
  shortLabel: string;
  nativeLabel: string;
}[] = [
  { code: 'en', shortLabel: 'EN', nativeLabel: 'English' },
  { code: 'ta', shortLabel: 'தமிழ்', nativeLabel: 'தமிழ்' },
  { code: 'hi', shortLabel: 'हिंदी', nativeLabel: 'हिंदी' },
  { code: 'kn', shortLabel: 'ಕನ್ನಡ', nativeLabel: 'ಕನ್ನಡ' },
];

export interface ParentLocaleStrings {
  greetingPill: string;
  headlinePendingPrefix: string;
  headlineDone: string;
  tapToTalk: string;
  listening: string;
  speaking: string;
  quickYes: string;
  quickNotYet: string;
  quickNext: string;
  quickYesQuery: string;
  quickNotYetQuery: string;
  quickNextQuery: string;
  nextMedicineTitle: string;
  nextReminderTitle: string;
  needHelpTitle: string;
  needHelpSub: string;
  typeInstead: string;
  hideKeyboard: string;
  typePlaceholder: string;
  send: string;
  homeTab: string;
  sosTab: string;
  scheduleTitle: string;
  wellnessTitle: string;
  moodPrompt: string;
  moodGreat: string;
  moodOkay: string;
  moodNotGood: string;
  waterTitle: string;
  waterAddBtn: string;
  markTakenBtn: string;
  allTakenBtn: string;
  snooze15Btn: string;
  disclaimer: string;
  checkInPromptBtn: string;
}

export const PARENT_I18N: Record<LanguageCode, ParentLocaleStrings> = {
  en: {
    greetingPill: 'Hello, Amma!',
    headlinePendingPrefix: 'Mom, it is time for',
    headlineDone: 'Mom, all your medicines are taken today!',
    tapToTalk: 'Tap to talk to VEYA',
    listening: 'Listening... please speak',
    speaking: 'VEYA is speaking...',
    quickYes: 'Yes,\nI took it',
    quickNotYet: 'No,\nnot yet',
    quickNext: 'What is\nnext?',
    quickYesQuery: 'Yes, I took it',
    quickNotYetQuery: 'No, not yet',
    quickNextQuery: 'What is my next medicine?',
    nextMedicineTitle: 'Next Medicine',
    nextReminderTitle: 'Next Reminder',
    needHelpTitle: 'Need Help?',
    needHelpSub: 'Tap for Emergency',
    typeInstead: 'Type instead',
    hideKeyboard: 'Hide keyboard',
    typePlaceholder: 'Type to VEYA (e.g. Yes I took it)...',
    send: 'Send',
    homeTab: 'Home',
    sosTab: 'SOS Help',
    scheduleTitle: "Today's Medicines",
    wellnessTitle: 'Daily Wellness Check-In',
    moodPrompt: 'How are you feeling today?',
    moodGreat: 'Great',
    moodOkay: 'Okay',
    moodNotGood: 'Not Good',
    waterTitle: 'Water Intake',
    waterAddBtn: '+1 Glass',
    markTakenBtn: 'Yes, I Took It',
    allTakenBtn: 'All Taken Today',
    snooze15Btn: 'Remind in 15m',
    disclaimer: 'VEYA is not a doctor. Ask your doctor about dosage.',
    checkInPromptBtn: 'Hear VEYA Check-In',
  },
  ta: {
    greetingPill: 'வணக்கம், அம்மா!',
    headlinePendingPrefix: 'அம்மா, உங்க மாத்திரை நேரம்:',
    headlineDone: 'அம்மா, இன்னைக்கு எல்லா மாத்திரையும் போட்டாச்சு!',
    tapToTalk: 'பேச VEYA-வைத் தட்டுங்கள்',
    listening: 'கேட்கிறேன்... அம்மா பேசுங்க',
    speaking: 'VEYA பேசுகிறது...',
    quickYes: 'ஆமாம்,\nபோட்டுட்டேன்',
    quickNotYet: 'இல்ல,\nஇன்னும் இல்ல',
    quickNext: 'அடுத்த\nமாத்திரை?',
    quickYesQuery: 'ஆமாம், மாத்திரை போட்டுட்டேன்',
    quickNotYetQuery: 'இல்ல, இன்னும் போடல',
    quickNextQuery: 'அடுத்த மாத்திரை என்ன?',
    nextMedicineTitle: 'அடுத்த மாத்திரை',
    nextReminderTitle: 'அடுத்த நினைவூட்டல்',
    needHelpTitle: 'உதவி வேணுமா?',
    needHelpSub: 'அவசர உதவிக்கு அழுத்தவும்',
    typeInstead: 'டைப் செய்யவும்',
    hideKeyboard: 'கீபோர்டு மறை',
    typePlaceholder: 'இங்கே எழுதுங்கள் (உதா: போட்டுட்டேன்)...',
    send: 'அனுப்பு',
    homeTab: 'முகப்பு',
    sosTab: 'அவசரம் SOS',
    scheduleTitle: 'இன்றைய மாத்திரைகள்',
    wellnessTitle: 'தினசரி நலன்',
    moodPrompt: 'இப்போ எப்படி இருக்கீங்க அம்மா?',
    moodGreat: 'நல்லா இருக்கேன்',
    moodOkay: 'பரவாயில்ல',
    moodNotGood: 'சரியில்ல',
    waterTitle: 'தண்ணீர் அளவு',
    waterAddBtn: '+1 கிளாஸ்',
    markTakenBtn: 'ஆமாம், போட்டுட்டேன்',
    allTakenBtn: 'எல்லாம் போட்டாச்சு',
    snooze15Btn: '15 நிமிடம் கழித்து',
    disclaimer: 'VEYA மருத்துவர் அல்ல. அளவுக்கு மருத்துவரிடம் கேளுங்கள்.',
    checkInPromptBtn: 'VEYA கேட்கட்டும்',
  },
  hi: {
    greetingPill: 'नमस्ते, अम्मा!',
    headlinePendingPrefix: 'अम्मा, आपकी दवा का समय:',
    headlineDone: 'अम्मा, आज की सारी दवाइयाँ हो गईं!',
    tapToTalk: 'बात करने के लिए दबाएँ',
    listening: 'सुन रही हूँ... अम्मा बोलिए',
    speaking: 'VEYA बोल रही है...',
    quickYes: 'हाँ,\nले ली',
    quickNotYet: 'अभी\nनहीं',
    quickNext: 'अगली\nदवा क्या?',
    quickYesQuery: 'हाँ, मैंने दवा ले ली',
    quickNotYetQuery: 'नहीं, अभी नहीं ली',
    quickNextQuery: 'अगली दवा कौन सी है?',
    nextMedicineTitle: 'अगली दवा',
    nextReminderTitle: 'अगला रिमाइंडर',
    needHelpTitle: 'मदद चाहिए?',
    needHelpSub: 'इमरजेंसी के लिए दबाएँ',
    typeInstead: 'लिखकर बताएँ',
    hideKeyboard: 'कीबोर्ड बंद',
    typePlaceholder: 'यहाँ लिखें (जैसे: हाँ ले ली)...',
    send: 'भेजें',
    homeTab: 'होम',
    sosTab: 'SOS मदद',
    scheduleTitle: 'आज की दवाइयाँ',
    wellnessTitle: 'दैनिक स्वास्थ्य जाँच',
    moodPrompt: 'आज आप कैसा महसूस कर रही हैं?',
    moodGreat: 'बहुत अच्छा',
    moodOkay: 'ठीक हूँ',
    moodNotGood: 'अच्छा नहीं',
    waterTitle: 'पानी पिया',
    waterAddBtn: '+1 गिलास',
    markTakenBtn: 'हाँ, ले ली',
    allTakenBtn: 'सारी दवा हो गई',
    snooze15Btn: '15 मिनट बाद',
    disclaimer: 'VEYA डॉक्टर नहीं है। खुराक के लिए डॉक्टर से पूछें।',
    checkInPromptBtn: 'VEYA से सुनें',
  },
  kn: {
    greetingPill: 'ನಮಸ್ಕಾರ, ಅಮ್ಮ!',
    headlinePendingPrefix: 'ಅಮ್ಮ, ನಿಮ್ಮ ಮಾತ್ರೆಯ ಸಮಯ:',
    headlineDone: 'ಅಮ್ಮ, ಇಂದಿನ ಎಲ್ಲಾ ಮಾತ್ರೆಗಳನ್ನು ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ!',
    tapToTalk: 'ಮಾತನಾಡಲು ಒತ್ತಿ',
    listening: 'ಕೇಳುತ್ತಿದ್ದೇನೆ... ಅಮ್ಮ ಮಾತನಾಡಿ',
    speaking: 'VEYA ಮಾತನಾಡುತ್ತಿದೆ...',
    quickYes: 'ಹೌದು,\nತೆಗೆದುಕೊಂಡೆ',
    quickNotYet: 'ಇಲ್ಲ,\nಇನ್ನೂ ಇಲ್ಲ',
    quickNext: 'ಮುಂದಿನ\nಮಾತ್ರೆ?',
    quickYesQuery: 'ಹೌದು, ಮಾತ್ರೆ ತೆಗೆದುಕೊಂಡೆ',
    quickNotYetQuery: 'ಇಲ್ಲ, ಇನ್ನೂ ಇಲ್ಲ',
    quickNextQuery: 'ಮುಂದಿನ ಮಾತ್ರೆ ಯಾವುದು?',
    nextMedicineTitle: 'ಮುಂದಿನ ಮಾತ್ರೆ',
    nextReminderTitle: 'ಮುಂದಿನ ನೆನಪು',
    needHelpTitle: 'ಸಹಾಯ ಬೇಕೇ?',
    needHelpSub: 'ತುರ್ತು ಸಹಾಯಕ್ಕೆ ಒತ್ತಿ',
    typeInstead: 'ಟೈಪ್ ಮಾಡಿ',
    hideKeyboard: 'ಕೀಬೋರ್ಡ್ ಮುಚ್ಚಿ',
    typePlaceholder: 'ಇಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ...',
    send: 'ಕಳುಹಿಸಿ',
    homeTab: 'ಮುಖಪುಟ',
    sosTab: 'SOS ಸಹಾಯ',
    scheduleTitle: 'ಇಂದಿನ ಮಾತ್ರೆಗಳು',
    wellnessTitle: 'ದೈನಂದಿನ ಆರೋಗ್ಯ',
    moodPrompt: 'ಇಂದು ನಿಮಗೆ ಹೇಗೆ ಅನಿಸುತ್ತಿದೆ?',
    moodGreat: 'ತುಂಬಾ ಚೆನ್ನಾಗಿದೆ',
    moodOkay: 'ಪರವಾಗಿಲ್ಲ',
    moodNotGood: 'ಸರಿ ಇಲ್ಲ',
    waterTitle: 'ನೀರು ಕುಡಿದದ್ದು',
    waterAddBtn: '+1 ಗ್ಲಾಸ್',
    markTakenBtn: 'ಹೌದು, ತೆಗೆದುಕೊಂಡೆ',
    allTakenBtn: 'ಎಲ್ಲಾ ಮುಗಿದಿದೆ',
    snooze15Btn: '15 ನಿಮಿಷ ಬಿಟ್ಟು',
    disclaimer: 'VEYA ವೈದ್ಯರಲ್ಲ. ಪ್ರಮಾಣಕ್ಕಾಗಿ ವೈದ್ಯರನ್ನು ಕೇಳಿ.',
    checkInPromptBtn: 'VEYA ಕೇಳಲಿ',
  },
};

export function getCheckInPromptForRoom(
  room: FamilyRoomState | null,
  lang: LanguageCode = 'en'
): string {
  const honorific = room?.parentProfile?.honorific || 'Amma';
  const nextMed = room?.medicines?.find((m) => m.status === 'pending');

  if (!nextMed) {
    if (lang === 'ta') {
      return `வணக்கம் ${honorific}! நீங்க இன்னைக்கு எல்லா மாத்திரையும் சரியான நேரத்துக்கு போட்டுட்டீங்க. ரொம்ப சந்தோஷம்!`;
    }
    if (lang === 'hi') {
      return `नमस्ते ${honorific}! आज आपने अपनी सारी दवाइयाँ समय पर ले ली हैं। बहुत बढ़िया!`;
    }
    if (lang === 'kn') {
      return `ನಮಸ್ಕಾರ ${honorific}! ಇಂದು ನೀವು ನಿಮ್ಮ ಎಲ್ಲಾ ಮಾತ್ರೆಗಳನ್ನು ಸಮಯಕ್ಕೆ ಸರಿಯಾಗಿ ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ!`;
    }
    return `Hello Mom! You have taken all your medicines on time today. How are you feeling right now?`;
  }

  if (lang === 'ta') {
    return `வணக்கம் ${honorific}! ${nextMed.time} மணிக்கு போட வேண்டிய ${nextMed.name} (${nextMed.dosage}) மாத்திரையை நீங்க போட்டுட்டீங்களா?`;
  }
  if (lang === 'hi') {
    return `नमस्ते ${honorific}! ${nextMed.time} बजे वाली ${nextMed.name} (${nextMed.dosage}) दवा आपने ले ली क्या?`;
  }
  if (lang === 'kn') {
    return `ನಮಸ್ಕಾರ ${honorific}! ${nextMed.time} ಗಂಟೆಗೆ ತೆಗೆದುಕೊಳ್ಳಬೇಕಾದ ${nextMed.name} (${nextMed.dosage}) ಮಾತ್ರೆಯನ್ನು ತೆಗೆದುಕೊಂಡಿದ್ದೀರಾ?`;
  }
  return `Mom, it is time for your ${nextMed.name}. Did you take it, or not yet?`;
}

export function getSpeechLocale(lang: LanguageCode): string {
  if (lang === 'ta') return 'ta-IN';
  if (lang === 'hi') return 'hi-IN';
  if (lang === 'kn') return 'kn-IN';
  return 'en-IN';
}
