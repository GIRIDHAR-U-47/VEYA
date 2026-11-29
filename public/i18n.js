/**
 * VEYA Multilingual Voice & UI Matrix
 * Languages:
 *   - ta-IN: தமிழ் (Tamil)
 *   - hi-IN: हिंदी (Hindi)
 *   - te-IN: తెలుగు (Telugu)
 *   - en-IN: English (India)
 */

const VEYA_I18N = {
  'ta-IN': {
    code: 'ta-IN',
    label: 'தமிழ்',
    honorific: 'அம்மா',
    greeting: 'வணக்கம்! நான் வேயா (VEYA). உங்கள் மாத்திரை நினைவூட்டல் தோழி.',
    onboardingNamePrompt: 'உங்களை நான் எப்படி அழைக்க வேண்டும்? அம்மா அல்லது ஐயா?',
    onboardingLangPrompt: 'நீங்கள் எந்த மொழியில் பேச விரும்புகிறீர்கள்?',
    onboardingMedsPrompt: 'நீங்கள் என்னென்ன மருந்துகள், எந்தெந்த நேரத்தில் சாப்பிடுகிறீர்கள் அம்மா? சொல்லுங்கள்.',
    onboardingConfirm: 'நான் கேட்ட மருந்துகள்: {meds}. இது சரியா அம்மா? "ஆம்" அல்லது "இல்லை" என்று சொல்லுங்கள்.',
    reminderPrompt: '{honorific}, உங்கள் {name} மாத்திரை சாப்பிடும் நேரம் இது. மாத்திரை சாப்பிட்டீர்களா?',
    repeatPrompt: '{honorific}, சரியாக கேட்கவில்லை. உங்கள் {name} மாத்திரை சாப்பிட்டீர்களா என்று மீண்டும் சொல்லுங்கள்.',
    unansweredTimeout: '{honorific}, உங்களிடமிருந்து பதில் வரவில்லை. பின்னர் மீண்டும் நினைவூட்டுகிறேன்.',
    takenAck: 'ரொம்ப நல்லது {honorific}! நீங்கள் {name} மாத்திரை சாப்பிட்டதாக குறித்துக் கொண்டேன். நலமாக இருங்கள்!',
    snoozeAck: 'சரி {honorific}, இன்னும் 15 நிமிடம் கழித்து மீண்டும் நினைவூட்டுகிறேன்.',
    notYetAck: 'சரி {honorific}, மறந்துவிடாதீர்கள். தயவுசெய்து இப்போது மாத்திரை எடுத்துக்கொள்ளுங்கள்.',
    noFoodWarning: 'வெறும் வயிற்றில் மாத்திரை எடுக்க வேண்டாம் {honorific}. லேசாக இட்லி அல்லது உணவு சாப்பிட்ட பிறகு மாத்திரை போடுங்கள்.',
    emergencyAlert: 'பயப்படாதீங்க {honorific}! உடனே அமைதியாக உட்காருங்கள். உங்கள் குடும்பத்தினருக்கும் மருத்துவருக்கும் இப்போதே தகவல் அனுப்பிவிட்டேன். உதவி வருகிறது.',
    doctorDisclaimer: 'கவனிக்க: வேயா ஒரு நினைவூட்டல் மட்டுமே, மருத்துவர் அல்ல. மருத்துவ ஆலோசனைகளுக்கு உங்கள் குடும்ப மருத்துவரை அணுகவும்.',
    listeningStatus: 'கேட்கிறேன்... பேசுங்கள்',
    speakingStatus: 'வேயா பேசுகிறது...',
    tapToSpeak: 'பேச வட்டத்தை தொடவும்',
    micDenied: 'மைக் அனுமதி மறுக்கப்பட்டுள்ளது. தயவுசெய்து பிரவுசரில் மைக்கை அனுமதிக்கவும் அல்லது கீழே தட்டச்சு செய்யவும்.',
    unsupportedBrowser: 'இந்த பிரவுசரில் குரல் அறிதல் ஆதரிக்கப்படவில்லை. குரல் உரையாடலுக்கு கூகுள் குரோம் (Google Chrome) பயன்படுத்தவும்.'
  },

  'hi-IN': {
    code: 'hi-IN',
    label: 'हिंदी',
    honorific: 'अम्मा',
    greeting: 'नमस्ते! मैं वेया (VEYA) हूँ। आपकी दवाइयों की देखभाल साथी।',
    onboardingNamePrompt: 'मैं आपको किस नाम से पुकारूँ? अम्मा या बापूजी?',
    onboardingLangPrompt: 'आप मुझसे किस भाषा में बात करना पसंद करेंगे?',
    onboardingMedsPrompt: 'आप कौन-सी दवाइयाँ किस समय लेते हैं? बताइए अम्मा।',
    onboardingConfirm: 'मैंने यह दर्ज किया है: {meds}। क्या यह सही है अम्मा? "हाँ" या "नहीं" बोलिए।',
    reminderPrompt: '{honorific}, आपकी {name} दवा का समय हो गया है। क्या आपने दवा ली?',
    repeatPrompt: '{honorific}, आवाज़ नहीं आई। क्या आपने अपनी {name} दवा ले ली है? कृपया दोबारा बोलें।',
    unansweredTimeout: '{honorific}, कोई आवाज़ नहीं आई। मैं थोड़ी देर बाद आपको दोबारा याद दिलाऊँगी।',
    takenAck: 'बहुत अच्छा {honorific}! मैंने दर्ज कर लिया है कि आपने {name} दवा ले ली है। स्वस्थ रहिए!',
    snoozeAck: 'ठीक है {honorific}, मैं 15 मिनट बाद आपको दोबारा याद दिलाऊँगी।',
    notYetAck: 'ठीक है {honorific}, भूलिएगा मत। कृपया अभी पानी के साथ अपनी दवा ले लीजिए।',
    noFoodWarning: 'खाली पेट दवा बिल्कुल मत लीजिए {honorific}। पहले कुछ हल्का खा लीजिए, फिर दवा लें।',
    emergencyAlert: 'घबराइए मत {honorific}! आराम से बैठ जाइए। मैंने आपके बेटे और डॉक्टर को तुरंत अलर्ट भेज दिया है।',
    doctorDisclaimer: 'ध्यान दें: वेया केवल एक साथी है, डॉक्टर नहीं। चिकित्सा सलाह के लिए अपने डॉक्टर से संपर्क करें।',
    listeningStatus: 'सुन रही हूँ... बोलिए',
    speakingStatus: 'वेया बोल रही है...',
    tapToSpeak: 'बोलने के लिए गोले को छुएं',
    micDenied: 'माइक्रोफ़ोन की अनुमति नहीं मिली। कृपया ब्राउज़र में अनुमति दें या नीचे लिखें।',
    unsupportedBrowser: 'इस ब्राउज़र में आवाज़ पहचान उपलब्ध नहीं है। कृपया Google Chrome का उपयोग करें।'
  },

  'te-IN': {
    code: 'te-IN',
    label: 'తెలుగు',
    honorific: 'అమ్మా',
    greeting: 'నమస్కారం! నేను వేయా (VEYA). మీ మందుల సమయ సహాయకురాలిని.',
    onboardingNamePrompt: 'మిమ్మల్ని నేను ఏమని పిలవాలి? అమ్మా లేదా అయ్యా?',
    onboardingLangPrompt: 'మీరు ఏ భాషలో మాట్లాడాలనుకుంటున్నారు?',
    onboardingMedsPrompt: 'మీరు ఏ మందులు ఏ సమయంలో వేసుకుంటారు అమ్మా? చెప్పండి.',
    onboardingConfirm: 'నేను నమోదు చేసినవి: {meds}. ఇది సరైనదేనా? "అవును" లేదా "కాదు" అని చెప్పండి.',
    reminderPrompt: '{honorific}, మీ {name} మందులు వేసుకునే సమయం అయింది. మీరు మందులు వేసుకున్నారా?',
    repeatPrompt: '{honorific}, నాకు సరిగ్గా వినిపించలేదు. మీరు {name} మందులు వేసుకున్నారా? మళ్లీ చెప్పండి.',
    unansweredTimeout: '{honorific}, మీ నుండి స్పందన రాలేదు. కొద్దిసేపటి తర్వాత మళ్లీ గుర్తుచేస్తాను.',
    takenAck: 'చాలా మంచిది {honorific}! మీరు {name} మందులు తీసుకున్నట్లు నమోదు చేశాను. జాగ్రత్తగా ఉండండి!',
    snoozeAck: 'సరే {honorific}, నేను 15 నిమిషాల తర్వాత మళ్లీ గుర్తుచేస్తాను.',
    notYetAck: 'సరే {honorific}, మర్చిపోవద్దు. దయచేసి ఇప్పుడు మీ టాబ్లెట్ వేసుకోండి.',
    noFoodWarning: 'ఖాళీ కడుపుతో టాబ్లెట్ వేసుకోవద్దు {honorific}. కొద్దిగా అల్పాహారం తిన్న తర్వాతే వేసుకోండి.',
    emergencyAlert: 'భయపడవద్దు {honorific}! ప్రశాంతంగా కూర్చోండి. మీ కుటుంబ సభ్యులకు మరియు డాక్టర్‌కు వెంటనే సమాచారం అందించాను.',
    doctorDisclaimer: 'గమనిక: వేయా మీ సహాయకురాలు మాత్రమే, డాక్టర్ కాదు. వైద్య సలహాల కోసం మీ వైద్యుడిని సంప్రదించండి.',
    listeningStatus: 'వింటున్నాను... మాట్లాడండి',
    speakingStatus: 'వేయా మాట్లాడుతోంది...',
    tapToSpeak: 'మాట్లాడటానికి తాకండి',
    micDenied: 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. దయచేసి బ్రౌజర్‌లో అనుమతించండి లేదా కింద టైప్ చేయండి.',
    unsupportedBrowser: 'ఈ బ్రౌజర్‌లో వాయిస్ రికగ్నిషన్ సపోర్ట్ లేదు. దయచేసి Google Chrome ఉపయోగించండి.'
  },

  'en-IN': {
    code: 'en-IN',
    label: 'English (India)',
    honorific: 'Amma',
    greeting: 'Namaste! I am VEYA, your voice-first medicine companion.',
    onboardingNamePrompt: 'What should I call you? Amma or Ayya?',
    onboardingLangPrompt: 'Which language would you like to speak in?',
    onboardingMedsPrompt: 'Which medicines do you take, and when? Speak now, Amma.',
    onboardingConfirm: 'I heard you take: {meds}. Is this correct? Say yes or no.',
    reminderPrompt: '{honorific}, it is time for your {name}. Did you take it?',
    repeatPrompt: '{honorific}, I could not hear you. Did you take your {name}? Please tell me again.',
    unansweredTimeout: '{honorific}, I did not hear a response. I will remind you again shortly.',
    takenAck: 'Very good, {honorific}! I have marked your {name} as taken. Stay healthy!',
    snoozeAck: 'Understood {honorific}, I will remind you again in 15 minutes.',
    notYetAck: 'Okay {honorific}, please do not forget. Take your tablet with water now.',
    noFoodWarning: 'Please do not take medicine on an empty stomach, {honorific}. Have a light meal first, then take it.',
    emergencyAlert: 'Do not panic, {honorific}! Please sit down calmly. I have alerted your family and doctor immediately. Help is on the way.',
    doctorDisclaimer: 'Disclaimer: VEYA is an assistive companion, not a doctor. Always consult your physician for medical advice.',
    listeningStatus: 'Listening... speak clearly',
    speakingStatus: 'VEYA is speaking...',
    tapToSpeak: 'Tap circle to speak',
    micDenied: 'Microphone permission was denied. Please allow microphone in browser or type below.',
    unsupportedBrowser: 'Web Speech API is not supported in this browser. Please use Google Chrome.'
  }
};

/**
 * Voice synthesis helper to pick the best Indian voice
 */
function findBestVoiceForLanguage(langCode) {
  const voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
  if (!voices || voices.length === 0) return null;

  // 1. Direct language match (e.g. ta-IN, hi-IN, te-IN, en-IN)
  const exact = voices.find((v) => v.lang === langCode || v.lang.replace('_', '-') === langCode);
  if (exact) return exact;

  // 2. Base language match (e.g. ta, hi, te, en)
  const base = langCode.split('-')[0];
  const langMatch = voices.find((v) => v.lang.startsWith(base));
  if (langMatch) return langMatch;

  // 3. Indian English fallback if Indian voice exists
  const indianEng = voices.find((v) => v.lang === 'en-IN' || v.name.includes('India'));
  if (indianEng) return indianEng;

  // 4. Default voice
  return voices.find((v) => v.default) || voices[0];
}

// Export for browser
if (typeof window !== 'undefined') {
  window.VEYA_I18N = VEYA_I18N;
  window.findBestVoiceForLanguage = findBestVoiceForLanguage;
}
