/**
 * Dawai Saathi (VEYA) Intent Parser
 *
 * Dual-engine intent recognition:
 * 1. Offline Multilingual Rule Engine (Zero keys, instant across Tamil, Hindi, Telugu, English)
 * 2. Optional Google Gemini API (if GEMINI_API_KEY is configured in environment)
 */

const https = require('https');

const INTENTS = {
  TAKE_MEDICINE: 'TAKE_MEDICINE',
  NOT_YET: 'NOT_YET',
  SNOOZE: 'SNOOZE',
  NO_FOOD: 'NO_FOOD',
  EMERGENCY: 'EMERGENCY',
  CONFIRM_YES: 'CONFIRM_YES',
  CONFIRM_NO: 'CONFIRM_NO',
  MEDICINE_QUERY: 'MEDICINE_QUERY',
  ONBOARDING_MEDS: 'ONBOARDING_MEDS',
  REPEAT_REQUESTED: 'REPEAT_REQUESTED',
  GREETING: 'GREETING',
  UNKNOWN: 'UNKNOWN'
};

const PRD_INTENTS = {
  DOSE_TAKEN: 'DOSE_TAKEN',
  DOSE_NOT_TAKEN: 'DOSE_NOT_TAKEN',
  DELAY_REQUESTED: 'DELAY_REQUESTED',
  FOOD_NOT_EATEN: 'FOOD_NOT_EATEN',
  REPORT_SYMPTOM: 'REPORT_SYMPTOM',
  ASK_MEDICINE_QUESTION: 'ASK_MEDICINE_QUESTION',
  REPEAT_REQUESTED: 'REPEAT_REQUESTED',
  UNKNOWN_RESPONSE: 'UNKNOWN_RESPONSE'
};

function toPrdIntent(intent) {
  switch (intent) {
    case INTENTS.TAKE_MEDICINE:
    case INTENTS.CONFIRM_YES:
      return PRD_INTENTS.DOSE_TAKEN;
    case INTENTS.NOT_YET:
    case INTENTS.CONFIRM_NO:
      return PRD_INTENTS.DOSE_NOT_TAKEN;
    case INTENTS.SNOOZE:
      return PRD_INTENTS.DELAY_REQUESTED;
    case INTENTS.NO_FOOD:
      return PRD_INTENTS.FOOD_NOT_EATEN;
    case INTENTS.EMERGENCY:
      return PRD_INTENTS.REPORT_SYMPTOM;
    case INTENTS.MEDICINE_QUERY:
      return PRD_INTENTS.ASK_MEDICINE_QUESTION;
    case INTENTS.REPEAT_REQUESTED:
      return PRD_INTENTS.REPEAT_REQUESTED;
    default:
      return PRD_INTENTS.UNKNOWN_RESPONSE;
  }
}

// Multilingual keyword sets (English-India, Tamil, Hindi, Telugu)
const KEYWORD_RULES = {
  EMERGENCY: [
    // English
    'dizzy', 'dizziness', 'chest pain', 'pain in chest', 'heart pain', 'breathless', 'breathlessness',
    'breathing difficulty', 'cannot breathe', 'hard to breathe', 'fainting', 'fainted', 'collapsing',
    'severe pain', 'severe weakness', 'weakness', 'weak', 'fall', 'fell down', 'injury', 'injured',
    'feeling unwell', 'unwell', 'emergency', 'help me', 'giddy', 'spinning',
    // Tamil
    'mayakkam', 'mayakkama', 'thalasuthu', 'thala suthudhu', 'nenju vali', 'nenjula vali', 'nenjil vali',
    'moochu thinaral', 'moochu vida mudila', 'moochu vaangudhu', 'bayama irukku', 'vizhundhutten', 'sornthu',
    'மயக்கம்', 'மயக்கமா', 'தலைசுற்றல்', 'தலை சுற்றல்', 'தலைசுத்துது', 'தலை சுத்துது', 'தலை சுற்றுது', 'தலை சுற்றுகிறது',
    'நெஞ்சு வலி', 'நெஞ்சு வலிக்குது', 'மூச்சு திணறல்', 'மூச்சு விட முடியவில்லை', 'மூச்சு விட முடியல',
    'உடம்பு சரியில்லை', 'விழுந்துட்டேன்', 'காய்ச்சல்', 'வாந்தி',
    // Hindi
    'chakkar', 'chakkar aa raha', 'seene mein dard', 'seene me dard', 'chhati me dard', 'chhati mein dard',
    'saas phool rahi', 'saas lene me takleef', 'ghabrahat', 'behoshi', 'gir gaya', 'gir gayi', 'kamzori', 'tabiyat kharab',
    'चक्कर', 'सीने में दर्द', 'छाती में दर्द', 'सांस फूल रही है', 'घबराहट', 'बेहोश', 'कमजोरी', 'तबीयत खराब', 'गिर गया', 'गिर गई',
    // Telugu
    'kallu tirugutunnayi', 'kallu tiruguthunayi', 'gunde noppi', 'gundelo noppi', 'aayasam',
    'swasa andatam ledu', 'upiri aadatam ledu', 'padipoyanu', 'bhayamga undi', 'neerasam',
    'కళ్ళు తిరుగుతున్నాయి', 'గుండె నొప్పి', 'ఆయాసం', 'శ్వాస ఆడటం లేదు', 'నీరసం'
  ],

  REPEAT_REQUESTED: [
    'repeat', 'say again', 'say that again', 'pardon', 'what did you say', 'come again', 'didn\'t hear', 'did not hear',
    'marupadi sollu', 'thirumba sollu', 'ennadhu', 'மறுபடி சொல்லு', 'திரும்ப சொல்லு', 'மீண்டும் சொல்லு',
    'dobara bolo', 'dubara bolo', 'phir se bolo', 'fir se bolo', 'kya kaha', 'दोबारा बोलो', 'फिर से बोलो', 'क्या कहा',
    'malli cheppu', 'malli cheppandi', 'మళ్లీ చెప్పు', 'మళ్లీ చెప్పండి'
  ],

  TAKE_MEDICINE: [
    'took it', 'taken', 'i took', 'i have taken', 'already took', 'had it', 'swallowed', 'finished', 'done',
    'saaptuten', 'saapten', 'saaptachu', 'potuten', 'pottuten', 'potachu', 'kudichiten', 'kudichten', 'eduthukuten',
    'சாப்பிட்டேன்', 'சாப்பிட்டாச்சு', 'போட்டுட்டேன்', 'போட்டேன்', 'போட்டாச்சு', 'குடிச்சிட்டேன்', 'எடுத்துக்கிட்டேன்', 'மருந்து சாப்பிட்டேன்',
    'kha liya', 'khali', 'khaa li', 'kha li', 'le li', 'le liya', 'peeli', 'pee li', 'ho gaya', 'kha chuki', 'kha chuka',
    'खा लिया', 'खा ली', 'ले ली', 'ले लिया', 'पी ली', 'हो गया', 'दवा खा ली', 'दवा ले ली',
    'teesukunna', 'teesukuna', 'vesukunna', 'vesukuna', 'tinnanu', 'tinesanu', 'minganu', 'aipoindi',
    'తీసుకున్నాను', 'వేసుకున్నాను', 'తినేసాను', 'మింగాను', 'అయిపోయింది', 'టాబ్లెట్ వేసుకున్నాను'
  ],

  NO_FOOD: [
    'ate no food', 'no food', 'empty stomach', 'haven\'t eaten', 'have not eaten', 'did not eat', 'didn\'t eat',
    'nothing in stomach', 'haven\'t had breakfast', 'not eaten',
    'saapudala', 'saapdala', 'onnum saapudala', 'verum vayiru', 'verum vayithula',
    'சாப்பிடல', 'சாப்பிடவில்லை', 'ஒன்றும் சாப்பிடவில்லை', 'வெறும் வயிறு',
    'khana nahi khaya', 'kuch nahi khaya', 'khali pet', 'bhookh nahi', 'nashta nahi kiya',
    'खाना नहीं खाया', 'कुछ नहीं खाया', 'खाली पेट', 'नाश्ता नहीं किया',
    'tinaledu', 'annam tinaledu', 'bhojanam cheyaledu', 'khali kadupu', 'tiffin cheyaledu',
    'తినలేదు', 'అన్నం తినలేదు', 'ఖాళీ కడుపు'
  ],

  SNOOZE: [
    'remind me later', 'remind later', 'later', 'after 10 minutes', 'after 15 minutes', 'after sometime',
    'snooze', 'delay', 'wait', 'in a bit', 'after lunch', 'after breakfast', 'after dinner',
    'apram', 'aprom', 'pinbu', 'konjam kalichu', 'thirumba koopidu',
    'அப்புறம்', 'கொஞ்சம் கழிச்சு', 'பிறகு',
    'baad mein', 'baad me', 'thodi der baad', 'thoda ruk ke', 'fir batana', 'fir bolna',
    'बाद में', 'थोड़ी देर बाद', 'फिर बताना',
    'taruvatha', 'tarvata', 'konchem aagi', 'malli gurtucheyi',
    'తరువాత', 'కొంచెం ఆగి'
  ],

  NOT_YET: [
    'not yet', 'not taken', 'didn\'t take', 'did not take', 'haven\'t taken', 'not now', 'have not taken', 'no i did not', 'forgot', 'i forgot', 'missed it',
    'innum illa', 'innum saapidala', 'innum podala', 'podala', 'saapidala innum', 'marandhutten', 'edukkala',
    'இன்னும் இல்லை', 'இன்னும் சாப்பிடவில்லை', 'இன்னும் போடல', 'இன்னும் எடுக்கல', 'மாத்திரை போடல', 'மருந்து போடல', 'மருந்து சாப்பிடல', 'போடல', 'எடுக்கல', 'மறந்துட்டேன்',
    'abhi nahi', 'nahi li', 'nahi liya', 'nahi khaya', 'nahi khayi', 'nahi peeli', 'abhi baki hai', 'bhool gaya', 'bhool gayi', 'dava nahi li',
    'अभी नहीं', 'नहीं ली', 'नहीं लिया', 'नहीं खाया', 'अभी बाकी है', 'भूल गया', 'भूल गई', 'दवा नहीं ली',
    'inka ledu', 'vesukoledu', 'tinaledu inka', 'inka teesukoledu', 'marchipoyanu',
    'ఇంకా లేదు', 'వేసుకోలేదు', 'ఇంకా తీసుకోలేదు', 'మర్చిపోయాను'
  ],

  CONFIRM_YES: [
    'yes', 'yeah', 'yep', 'correct', 'right', 'ok', 'okay', 'sure', 'fine',
    'aama', 'aamam', 'sari', 'seri', 'nalladhu', 'aam', 'ஆம்', 'ஆமாம்', 'சரி',
    'haan', 'ha', 'sahi', 'theek', 'theek hai', 'accha', 'हाँ', 'सही', 'ठीक है',
    'avunu', 'sare', 'nijam', 'alage', 'correcte', 'అవును', 'సరే'
  ],

  CONFIRM_NO: [
    'no', 'nope', 'wrong', 'not correct', 'incorrect', 'change',
    'illa', 'illai', 'thappu', 'maatru', 'இல்லை', 'தவறு',
    'nahi', 'na', 'galat', 'badlo', 'nahin', 'नहीं', 'गलत',
    'ledu', 'kaadhu', 'thappu', 'vaddu', 'లేదు', 'కాదు'
  ],

  MEDICINE_QUERY: [
    'can i take', 'can i have', 'after tea', 'with tea', 'after coffee', 'with milk', 'side effect',
    'headache', 'drowsy', 'when should i take', 'before food', 'how to take', 'which tablet', 'with water',
    'tea kudichitu', 'paal oda', 'kaapi', 'saapattu ku apram', 'சாப்பாட்டுக்கு அப்புறம்', 'டீ குடித்து விட்டு', 'டீ குடிச்சிட்டு',
    'chai ke baad', 'doodh ke sath', 'khana khane ke baad', 'चाय के बाद', 'दूध के साथ',
    'tea thagina taruvatha', 'paalu tho', 'bhojanam taruvatha', 'టీ తాగిన తరువాత'
  ]
};

function classifySymptomSeverity(text) {
  const t = text.toLowerCase();
  const criticalWords = [
    'chest pain', 'pain in chest', 'heart pain', 'breathless', 'breathlessness', 'cannot breathe',
    'breathing difficulty', 'hard to breathe', 'fainting', 'fainted', 'collapsing', 'fall', 'fell down',
    'nenju vali', 'moochu', 'நெஞ்சு வலி', 'மூச்சு', 'seene', 'saas', 'सीने में दर्द', 'सांस', 'बेहोश',
    'gunde noppi', 'swasa', 'గుండె నొప్పి', 'శ్వాస'
  ];
  return criticalWords.some((w) => t.includes(w)) ? 'critical' : 'warning';
}

function matchRuleIntent(text) {
  const clean = text.toLowerCase().trim();

  // 1. Symptom / emergency always takes top priority (never dismissed)
  for (const kw of KEYWORD_RULES.EMERGENCY) {
    if (clean.includes(kw)) {
      return {
        intent: INTENTS.EMERGENCY,
        matchedKeyword: kw,
        severity: classifySymptomSeverity(clean)
      };
    }
  }

  // 2. Repeat request
  for (const kw of KEYWORD_RULES.REPEAT_REQUESTED) {
    if (clean.includes(kw)) {
      return { intent: INTENTS.REPEAT_REQUESTED, matchedKeyword: kw };
    }
  }

  // 3. Not yet / forgot / negative before positive "taken" match
  for (const kw of KEYWORD_RULES.NOT_YET) {
    if (clean.includes(kw)) {
      return { intent: INTENTS.NOT_YET, matchedKeyword: kw };
    }
  }

  // 4. No food check before take/snooze
  for (const kw of KEYWORD_RULES.NO_FOOD) {
    if (clean.includes(kw)) {
      return { intent: INTENTS.NO_FOOD, matchedKeyword: kw };
    }
  }

  // 5. Take medicine
  for (const kw of KEYWORD_RULES.TAKE_MEDICINE) {
    if (clean.includes(kw)) {
      return { intent: INTENTS.TAKE_MEDICINE, matchedKeyword: kw };
    }
  }

  // 6. Snooze / delay
  for (const kw of KEYWORD_RULES.SNOOZE) {
    if (clean.includes(kw)) {
      return { intent: INTENTS.SNOOZE, matchedKeyword: kw };
    }
  }

  // 7. Medicine query (e.g. "after tea?")
  for (const kw of KEYWORD_RULES.MEDICINE_QUERY) {
    if (clean.includes(kw)) {
      return { intent: INTENTS.MEDICINE_QUERY, matchedKeyword: kw };
    }
  }

  // 8. Yes / No confirmations
  for (const kw of KEYWORD_RULES.CONFIRM_YES) {
    if (clean === kw || clean.startsWith(kw + ' ') || clean.endsWith(' ' + kw)) {
      return { intent: INTENTS.CONFIRM_YES, matchedKeyword: kw };
    }
  }

  for (const kw of KEYWORD_RULES.CONFIRM_NO) {
    if (clean === kw || clean.startsWith(kw + ' ') || clean.endsWith(' ' + kw)) {
      return { intent: INTENTS.CONFIRM_NO, matchedKeyword: kw };
    }
  }

  return { intent: INTENTS.UNKNOWN };
}

function parseOnboardingText(text) {
  const clean = text.toLowerCase();
  const parsedMedicines = [];

  const commonMedPatterns = [
    { name: 'Sugar Tablet (Metformin)', keywords: ['sugar', 'diabetes', 'metformin', 'sukkar', 'சுகர்', 'शुगर', 'షుగర్'] },
    { name: 'BP Tablet (Amlodipine)', keywords: ['bp', 'blood pressure', 'amlodipine', 'telmisartan', 'ரத்த அழுத்தம்', 'बीपी', 'బీపీ'] },
    { name: 'Cholesterol Tablet (Atorvastatin)', keywords: ['cholesterol', 'heart', 'atorvastatin', 'கொலஸ்ட்ரால்', 'कोलेस्ट्रॉल'] },
    { name: 'Calcium & Vitamin D', keywords: ['calcium', 'vitamin', 'bone', 'வைட்டமின்', 'कैल्शियम'] },
    { name: 'Thyroid Tablet (Thyronorm)', keywords: ['thyroid', 'thyronorm', 'தைராய்டு', 'थायराइड'] }
  ];

  const hasMorning = clean.includes('morning') || clean.includes('kaalai') || clean.includes('subah') || clean.includes('udayam') || clean.includes('காலை') || clean.includes('सुबह') || clean.includes('ఉదయం');
  const hasNight = clean.includes('night') || clean.includes('iravu') || clean.includes('raat') || clean.includes('ratri') || clean.includes('இரவு') || clean.includes('रात') || clean.includes('రాత్రి');

  let matchedAny = false;
  for (const p of commonMedPatterns) {
    if (p.keywords.some((k) => clean.includes(k))) {
      matchedAny = true;
      if (hasMorning && hasNight) {
        parsedMedicines.push(
          { name: `${p.name} (Morning)`, dosage: '1 tablet', timeOfDay: 'morning', scheduledTime: '08:00 AM', notes: 'Take after breakfast with water' },
          { name: `${p.name} (Night)`, dosage: '1 tablet', timeOfDay: 'night', scheduledTime: '08:30 PM', notes: 'Take after dinner before sleeping' }
        );
      } else if (hasNight) {
        parsedMedicines.push({ name: p.name, dosage: '1 tablet', timeOfDay: 'night', scheduledTime: '08:30 PM', notes: 'Take after dinner' });
      } else {
        parsedMedicines.push({ name: p.name, dosage: '1 tablet', timeOfDay: 'morning', scheduledTime: '08:00 AM', notes: 'Take in the morning with water' });
      }
    }
  }

  if (!matchedAny && (hasMorning || hasNight || clean.length > 5)) {
    if (hasMorning && hasNight) {
      parsedMedicines.push(
        { name: 'Morning Prescribed Tablet', dosage: '1 tablet', timeOfDay: 'morning', scheduledTime: '08:00 AM', notes: 'Take after breakfast' },
        { name: 'Night Prescribed Tablet', dosage: '1 tablet', timeOfDay: 'night', scheduledTime: '08:30 PM', notes: 'Take after dinner' }
      );
    } else if (hasNight) {
      parsedMedicines.push({ name: 'Night Prescribed Tablet', dosage: '1 tablet', timeOfDay: 'night', scheduledTime: '08:30 PM', notes: 'Take after dinner' });
    } else {
      parsedMedicines.push({ name: 'Daily Prescribed Tablet', dosage: '1 tablet', timeOfDay: 'morning', scheduledTime: '08:00 AM', notes: 'Take in the morning' });
    }
  }

  return parsedMedicines;
}

function generateSafeMedicineAdvice(query, lang = 'en-IN', savedNotes = '', honorific = 'Amma') {
  const q = query.toLowerCase();

  if (q.includes('tea') || q.includes('coffee') || q.includes('chai') || q.includes('kaapi') || q.includes('டீ') || q.includes('चाय') || q.includes('టీ')) {
    if (lang === 'ta-IN') {
      return `டீ அல்லது காபி குடித்தவுடன் மருந்து எடுக்க வேண்டாம் ${honorific}. 30 நிமிடம் கழித்து சாதாரண தண்ணீரில் எடுப்பது நல்லது. தயவுசெய்து உங்கள் மருத்துவரிடம் சரிபார்க்கவும்.`;
    }
    if (lang === 'hi-IN') {
      return `${honorific}, चाय या कॉफी के तुरंत बाद दवा न लें। 30 मिनट बाद सादे पानी के साथ लेना बेहतर है। कृपया अपने डॉक्टर से भी पूछें।`;
    }
    if (lang === 'te-IN') {
      return `${honorific}, టీ లేదా కాఫీ తాగిన వెంటనే టాబ్లెట్ వేసుకోవద్దు. 30 నిమిషాల తర్వాత మామూలు నీటితో వేసుకోండి. దయచేసి మీ డాక్టర్‌ని కూడా అడగండి.`;
    }
    return `${honorific}, please avoid taking tablets immediately with tea or coffee. It is best to wait 30 minutes and take with plain water. Please confirm with your doctor.`;
  }

  if (q.includes('empty stomach') || q.includes('food') || q.includes('khali pet') || q.includes('verum vayiru') || q.includes('before food')) {
    if (savedNotes) {
      return `${honorific}, your saved prescription note says: "${savedNotes}". Please consult your doctor for any dosage or timing changes.`;
    }
    if (lang === 'ta-IN') {
      return `பெரும்பாலான சர்க்கரை மற்றும் பிபி மாத்திரைகள் வெறும் வயிற்றில் எடுக்கக்கூடாது ${honorific}. லேசான உணவு சாப்பிட்ட பிறகு எடுக்கவும்.`;
    }
    if (lang === 'hi-IN') {
      return `${honorific}, बीपी और शुगर की दवाएं खाली पेट न लें। पहले कुछ हल्का नाश्ता या खाना खाएं, फिर दवा लें।`;
    }
    if (lang === 'te-IN') {
      return `${honorific}, షుగర్ మరియు బీపీ మందులు ఖాళీ కడుపుతో తీసుకోకూడదు. కొద్దిగా అల్పాహారం తిన్న తర్వాతే వేసుకోండి.`;
    }
    return `${honorific}, sugar and BP medicines should generally not be taken on an empty stomach. Please follow your prescription food instructions.`;
  }

  if (savedNotes) {
    return `${honorific}, your saved medicine instructions state: "${savedNotes}". Please consult your doctor for any dosage changes.`;
  }

  if (lang === 'ta-IN') {
    return `மருந்தளவு மாற்றங்கள் குறித்து உங்கள் குடும்ப மருத்துவரிடம் மட்டுமே கேட்க வேண்டும் ${honorific}. நான் உங்கள் நினைவூட்டல் உதவி மட்டுமே.`;
  }
  if (lang === 'hi-IN') {
    return `दवा की खुराक में किसी भी बदलाव के लिए कृपया अपने डॉक्टर से सलाह लें ${honorific}। मैं केवल आपकी देखभाल सहायक हूँ।`;
  }
  if (lang === 'te-IN') {
    return `మందుల మోతాదు మార్పుల కోసం దయచేసి మీ డాక్టర్‌ను సంప్రదించండి ${honorific}. నేను కేవలం మీ రిమైండర్ సహాయకురాలిని.`;
  }
  return `${honorific}, for specific medical questions or dosage changes, please consult your doctor. I am an assistive reminder companion.`;
}

async function callGeminiIfAvailable(text, context, lang, patientName) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_key_here' || apiKey.trim() === '') {
    return null;
  }

  const prompt = `You are Dawai Saathi (VEYA), a compassionate Indian elderly medicine voice companion.
Analyze this spoken input from an elderly patient (${patientName}).
Spoken Text: "${text}"
Language: ${lang}
Context: ${context}

IMPORTANT SAFETY RULES:
- Never invent or modify medicine dosages.
- Never dismiss any reported physical symptom (dizziness, chest pain, breathlessness, weakness, fall). Always classify symptoms as EMERGENCY.

Determine the intent among:
- EMERGENCY (dizziness, chest pain, breathlessness, fainting, weakness, fall, feeling unwell)
- TAKE_MEDICINE (patient says they took the medicine)
- SNOOZE (wants reminder later / delayed)
- NOT_YET (hasn't taken yet / forgot)
- NO_FOOD (hasn't eaten food yet)
- REPEAT_REQUESTED (asks to repeat the reminder)
- CONFIRM_YES (confirming yes)
- CONFIRM_NO (saying no or wants correction)
- MEDICINE_QUERY (asking about tea, food, how to take)
- ONBOARDING_MEDS (listing medicines they take)

Respond ONLY in valid JSON format:
{
  "intent": "INTENT_NAME",
  "confidence": 0.95,
  "spokenResponse": "Short, warm, respectful sentence addressing them as ${patientName} in language ${lang}",
  "isEmergency": false
}`;

  return new Promise((resolve) => {
    const postData = JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.1
      }
    });

    const options = {
      hostname: 'generativelanguage.googleapis.com',
      port: 443,
      path: `/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      },
      timeout: 4000
    };

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (d) => { body += d; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          const rawText = parsed.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawText) {
            resolve(JSON.parse(rawText));
          } else {
            resolve(null);
          }
        } catch (e) {
          resolve(null);
        }
      });
    });

    req.on('error', () => resolve(null));
    req.on('timeout', () => {
      req.destroy();
      resolve(null);
    });
    req.write(postData);
    req.end();
  });
}

async function parseSpeechInput(text, options = {}) {
  const { language = 'en-IN', context = 'reminder', patientName = 'Amma' } = options;

  if (!text || text.trim() === '') {
    return {
      intent: INTENTS.UNKNOWN,
      prdIntent: PRD_INTENTS.UNKNOWN_RESPONSE,
      spokenResponse: '',
      isEmergency: false,
      rawText: text,
      engine: 'Rule-Engine (Offline)'
    };
  }

  // Always check rule-based emergency first so AI never misses or dismisses a symptom
  const ruleResult = matchRuleIntent(text);
  if (ruleResult.intent === INTENTS.EMERGENCY) {
    return {
      intent: INTENTS.EMERGENCY,
      prdIntent: PRD_INTENTS.REPORT_SYMPTOM,
      confidence: 0.99,
      isEmergency: true,
      severity: ruleResult.severity || 'warning',
      matchedKeyword: ruleResult.matchedKeyword,
      parsedMedicines: [],
      rawText: text,
      engine: 'Rule-Engine Safety Guard (Offline Zero-Key)'
    };
  }

  try {
    const geminiResult = await callGeminiIfAvailable(text, context, language, patientName);
    if (geminiResult && geminiResult.intent) {
      const isEmergency = geminiResult.intent === INTENTS.EMERGENCY || geminiResult.isEmergency === true;
      return {
        intent: geminiResult.intent,
        prdIntent: toPrdIntent(geminiResult.intent),
        confidence: geminiResult.confidence || 0.95,
        spokenResponse: geminiResult.spokenResponse,
        isEmergency,
        severity: isEmergency ? classifySymptomSeverity(text) : undefined,
        rawText: text,
        engine: 'Google Gemini AI'
      };
    }
  } catch (err) {
    // Fallback to offline rule engine
  }

  let parsedMedicines = [];
  if (context === 'onboarding' && ruleResult.intent === INTENTS.UNKNOWN) {
    parsedMedicines = parseOnboardingText(text);
    if (parsedMedicines.length > 0) {
      ruleResult.intent = INTENTS.ONBOARDING_MEDS;
    }
  }

  const isEmergency = ruleResult.intent === INTENTS.EMERGENCY;

  return {
    intent: ruleResult.intent,
    prdIntent: toPrdIntent(ruleResult.intent),
    confidence: 0.99,
    isEmergency,
    severity: ruleResult.severity,
    matchedKeyword: ruleResult.matchedKeyword,
    parsedMedicines,
    rawText: text,
    engine: 'Rule-Engine (Offline Zero-Key)'
  };
}

function buildLocalizedVoiceReply(intent, { language = 'en-IN', honorific = 'Amma', medicineName = 'medicine', reminderPrompt = '', savedNotes = '', rawText = '' }) {
  switch (intent) {
    case INTENTS.EMERGENCY:
      if (language === 'ta-IN') {
        return `${honorific}, பயப்படாதீங்க, உடனே அமைதியாக உட்காருங்க. உங்கள் குடும்ப டாஷ்போர்டில் அவசர சுகாதார எச்சரிக்கை பதிவு செய்யப்பட்டுள்ளது. அறிகுறி தொடர்ந்தால் உடனடியாக மருத்துவ உதவி பெறுங்கள்.`;
      }
      if (language === 'hi-IN') {
        return `${honorific}, घबराइए मत, आराम से बैठ जाइए। मैंने परिवार के डैशबोर्ड पर स्वास्थ्य चेतावनी दर्ज कर दी है। यदि तकलीफ बनी रहे तो कृपया तुरंत चिकित्सकीय सहायता लें।`;
      }
      if (language === 'te-IN') {
        return `${honorific}, భయపడవద్దు, ప్రశాంతంగా కూర్చోండి. కుటుంబ డ్యాష్‌బోర్డ్‌లో ఆరోగ్య హెచ్చరిక నమోదు చేయబడింది. లక్షణాలు కొనసాగితే వెంటనే వైద్య సహాయం తీసుకోండి.`;
      }
      return `${honorific}, please sit down calmly. I have logged an urgent health alert for your family. If symptoms persist or worsen, please seek immediate medical assistance.`;

    case INTENTS.TAKE_MEDICINE:
    case INTENTS.CONFIRM_YES:
      if (language === 'ta-IN') {
        return `நல்லது ${honorific}! உங்கள் ${medicineName} மருந்து எடுத்துக் கொண்டதாக பதிவு செய்யப்பட்டது.`;
      }
      if (language === 'hi-IN') {
        return `बहुत अच्छा ${honorific}! आपकी ${medicineName} दवा लेने की पुष्टि दर्ज कर ली गई है।`;
      }
      if (language === 'te-IN') {
        return `చాలా మంచిది ${honorific}! మీరు ${medicineName} తీసుకున్నట్లు నమోదు చేశాను.`;
      }
      return `Okay ${honorific}, your ${medicineName} confirmation has been recorded.`;

    case INTENTS.SNOOZE:
      if (language === 'ta-IN') {
        return `சரி ${honorific}, உங்கள் ${medicineName} நினைவூட்டலை தள்ளிவைத்ததாக குறித்துக் கொண்டேன்.`;
      }
      if (language === 'hi-IN') {
        return `ठीक है ${honorific}, मैंने आपकी ${medicineName} दवा को बाद के लिए चिह्नित कर दिया है।`;
      }
      if (language === 'te-IN') {
        return `సరే ${honorific}, మీ ${medicineName} రిమైండర్‌ను కాసేపటి తర్వాతకు వాయిదా వేశాను.`;
      }
      return `Understood, ${honorific}. I have marked your ${medicineName} as delayed and will remind you shortly.`;

    case INTENTS.NOT_YET:
    case INTENTS.CONFIRM_NO:
      if (language === 'ta-IN') {
        return `சரி ${honorific}, மறந்துவிடாதீர்கள். தயவுசெய்து இப்போது தண்ணீருடன் மருந்து எடுத்துக்கொள்ளுங்கள்.`;
      }
      if (language === 'hi-IN') {
        return `ठीक है ${honorific}, कृपया अभी पानी के साथ अपनी ${medicineName} दवा ले लीजिए।`;
      }
      if (language === 'te-IN') {
        return `సరే ${honorific}, దయచేసి ఇప్పుడు నీటితో మీ ${medicineName} వేసుకోండి.`;
      }
      return `Okay ${honorific}, I noted it is not taken yet. Please take your ${medicineName} with water when ready.`;

    case INTENTS.NO_FOOD:
      if (language === 'ta-IN') {
        return `வெறும் வயிற்றில் மாத்திரை எடுக்க வேண்டாம் ${honorific}. லேசான உணவு சாப்பிட்டுவிட்டு பிறகு மாத்திரை போடுங்கள்.`;
      }
      if (language === 'hi-IN') {
        return `खाली पेट दवा बिल्कुल मत लीजिए ${honorific}। पहले कुछ हल्का खा लीजिए, फिर दवा लें।`;
      }
      if (language === 'te-IN') {
        return `ఖాళీ కడుపుతో టాబ్లెట్ వేసుకోవద్దు ${honorific}. కొద్దిగా ఏదైనా తిన్న తర్వాతే వేసుకోండి.`;
      }
      return `Please do not take this medicine on an empty stomach, ${honorific}. Have a light meal first, then take it.`;

    case INTENTS.MEDICINE_QUERY:
      return generateSafeMedicineAdvice(rawText, language, savedNotes, honorific);

    case INTENTS.REPEAT_REQUESTED:
      return reminderPrompt || `${honorific}, it is time for your ${medicineName}. Did you take it?`;

    default:
      if (language === 'ta-IN') {
        return `மன்னிக்கவும் ${honorific}, சரியாக கேட்கவில்லை. நீங்கள் மருந்து சாப்பிட்டீர்களா என்று மீண்டும் சொல்லுங்கள்.`;
      }
      if (language === 'hi-IN') {
        return `माफ़ कीजिए ${honorific}, मैं ठीक से सुन नहीं पाई। क्या आपने दवा ली? कृपया दोबारा बोलें।`;
      }
      if (language === 'te-IN') {
        return `క్షమించండి ${honorific}, సరిగ్గా వినిపించలేదు. మీరు మందులు వేసుకున్నారా? మళ్లీ చెప్పండి.`;
      }
      return `I didn't quite catch that, ${honorific}. Did you take your ${medicineName}? Please speak again or type instead.`;
  }
}

module.exports = {
  INTENTS,
  PRD_INTENTS,
  toPrdIntent,
  parseSpeechInput,
  parseOnboardingText,
  generateSafeMedicineAdvice,
  buildLocalizedVoiceReply
};
