/**
 * VEYA Intent Parser
 * 
 * Supports two processing engines:
 * 1. Offline Multilingual Rule Engine (Zero keys, instant, high-accuracy across 4 languages)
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
  GREETING: 'GREETING',
  UNKNOWN: 'UNKNOWN'
};

// Multilingual keyword sets for the 4 target languages (English-India, Tamil, Hindi, Telugu)
const KEYWORD_RULES = {
  EMERGENCY: [
    // English
    'dizzy', 'dizziness', 'chest pain', 'pain in chest', 'heart pain', 'breathless', 'breathlessness',
    'cannot breathe', 'fainting', 'fainted', 'collapsing', 'severe pain', 'emergency', 'help me',
    // Tamil (Transliterated & Script)
    'mayakkam', 'mayakkama', 'thalasuthu', 'thala suthudhu', 'nenju vali', 'nenjula vali', 'nenjil vali',
    'moochu thinaral', 'moochu vida mudila', 'moochu vaangudhu', 'bayama irukku',
    'மயக்கம்', 'தலைசுற்றல்', 'நெஞ்சு வலி', 'மூச்சு திணறல்', 'மூச்சு விட முடியவில்லை',
    // Hindi (Transliterated & Script)
    'chakkar', 'chakkar aa raha', 'seene mein dard', 'seene me dard', 'chhati me dard', 'chhati mein dard',
    'saas phool rahi', 'saas lene me takleef', 'ghabrahat', 'behoshi', 'gir gaya', 'dard bahut hai',
    'चक्कर', 'सीने में दर्द', 'छाती में दर्द', 'सांस फूल रही है', 'घबराहट', 'बेहोश',
    // Telugu (Transliterated & Script)
    'kallu tirugutunnayi', 'kallu tiruguthunayi', 'gunde noppi', 'gundelo noppi', 'aayasam',
    'swasa andatam ledu', 'upiri aadatam ledu', 'padipoyanu', 'bhayamga undi',
    'కళ్ళు తిరుగుతున్నాయి', 'గుండె నొప్పి', 'ఆయాసం', 'శ్వాస ఆడటం లేదు'
  ],

  TAKE_MEDICINE: [
    // English
    'took it', 'taken', 'i took', 'i have taken', 'already took', 'had it', 'swallowed', 'finished', 'done',
    // Tamil
    'saaptuten', 'saapten', 'saaptachu', 'potuten', 'pottuten', 'potachu', 'kudichiten', 'kudichten', 'eduthukuten',
<<<<<<< Updated upstream
    'சாப்பிட்டேன்', 'சாப்பிட்டாச்சு', 'சாப்பிட்டேன்', 'போட்டுட்டேன்', 'போட்டாச்சு', 'குடிச்சிட்டேன்', 'எடுத்துக்கிட்டேன்', 'மருந்து சாப்பிட்டேன்',
    // Hindi
=======
    'சாப்பிட்டேன்', 'சாப்பிட்டு விட்டேன்', 'சாப்பிட்டுவிட்டேன்', 'சாப்பிட்டாச்சு', 'போட்டுட்டேன்', 'போட்டு விட்டேன்', 'போட்டுவிட்டேன்', 'போட்டேன்', 'போட்டாச்சு', 'குடிச்சிட்டேன்', 'எடுத்துக்கிட்டேன்', 'எடுத்துக் கொண்டேன்', 'எடுத்துக்கொண்டேன்', 'மருந்து சாப்பிட்டேன்',
>>>>>>> Stashed changes
    'kha liya', 'khali', 'khaa li', 'kha li', 'le li', 'le liya', 'peeli', 'pee li', 'ho gaya', 'kha chuki', 'kha chuka',
    'खा लिया', 'खा ली', 'ले ली', 'ले लिया', 'पी ली', 'हो गया', 'दवा खा ली', 'दवा ले ली',
    // Telugu
    'teesukunna', 'teesukuna', 'vesukunna', 'vesukuna', 'tinnanu', 'tinesanu', 'minganu', 'aipoindi',
    'తీసుకున్నాను', 'వేసుకున్నాను', 'తినేసాను', 'మింగాను', 'అయిపోయింది', 'టాబ్లెట్ వేసుకున్నాను'
  ],

  NOT_YET: [
    // English
    'not yet', 'haven\'t taken', 'not now', 'have not taken', 'no i did not',
    // Tamil
    'innum illa', 'innum saapidala', 'innum podala', 'podala', 'saapidala innum',
    'இன்னும் இல்லை', 'இன்னும் சாப்பிடவில்லை', 'இல்லை',
    // Hindi
    'abhi nahi', 'nahi li', 'nahi khaya', 'nahi peeli', 'abhi baki hai',
    'अभी नहीं', 'नहीं ली', 'नहीं खाया', 'अभी बाकी है',
    // Telugu
    'inka ledu', 'vesukoledu', 'tinaledu inka', 'inka teesukoledu',
    'ఇంకా లేదు', 'వేసుకోలేదు', 'ఇంకా తీసుకోలేదు'
  ],

  SNOOZE: [
    // English
    'remind me later', 'remind later', 'later', 'after 10 minutes', 'after 15 minutes', 'after sometime', 'snooze', 'call back',
    // Tamil
    'apram', 'aprom', 'pinbu', 'konjam kalichu', 'thirumba sollu', 'thirumba koopidu',
    'அப்புறம்', 'கொஞ்சம் கழிச்சு', 'பிறகு', 'மறுபடி சொல்',
    // Hindi
    'baad mein', 'baad me', 'thodi der baad', 'thoda ruk ke', 'fir batana', 'fir bolna',
    'बाद में', 'थोड़ी देर बाद', 'फिर बताना',
    // Telugu
    'taruvatha', 'tarvata', 'konchem aagi', 'malli cheppu', 'malli gurtucheyi',
    'తరువాత', 'మళ్లీ చెప్పు', 'కొంచెం ఆగి'
  ],

<<<<<<< Updated upstream
  NO_FOOD: [
    // English
    'ate no food', 'no food', 'empty stomach', 'haven\'t eaten', 'did not eat', 'nothing in stomach', 'haven\'t had breakfast',
    // Tamil
    'saapudala', 'saapdala', 'onnum saapudala', 'verum vayiru', 'verum vayithula',
    'சாப்பிடல', 'சாப்பிடவில்லை', 'ஒன்றும் சாப்பிடவில்லை', 'வெறும் வயிறு',
    // Hindi
    'khana nahi khaya', 'kuch nahi khaya', 'khali pet', 'bhookh nahi', 'nashta nahi kiya',
    'खाना नहीं खाया', 'कुछ नहीं खाया', 'खाली पेट', 'नाश्ता नहीं किया',
    // Telugu
    'tinaledu', 'annam tinaledu', 'bhojanam cheyaledu', 'khali kadupu', 'tiffin cheyaledu',
    'తినలేదు', 'అన్నం తినలేదు', 'ఖాళీ కడుపు'
=======
  NOT_YET: [
    'not yet', 'not taken', 'didn\'t take', 'did not take', 'haven\'t taken', 'not now', 'have not taken', 'no i did not', 'forgot', 'i forgot', 'missed it',
    'innum illa', 'innum saapidala', 'innum podala', 'podala', 'saapidala innum', 'marandhutten', 'edukkala',
    'இன்னும் இல்லை', 'இன்னும் சாப்பிடவில்லை', 'மருந்து சாப்பிடவில்லை', 'மாத்திரை சாப்பிடவில்லை', 'மருந்து போடவில்லை', 'மாத்திரை போடவில்லை', 'மருந்து எடுக்கவில்லை', 'மாத்திரை எடுக்கவில்லை', 'இன்னும் போடல', 'இன்னும் எடுக்கல', 'மாத்திரை போடல', 'மருந்து போடல', 'மருந்து சாப்பிடல', 'போடல', 'எடுக்கல', 'மறந்துட்டேன்',
    'abhi nahi', 'nahi li', 'nahi liya', 'nahi khaya', 'nahi khayi', 'nahi peeli', 'abhi baki hai', 'bhool gaya', 'bhool gayi', 'dava nahi li',
    'अभी नहीं', 'नहीं ली', 'नहीं लिया', 'नहीं खाया', 'अभी बाकी है', 'भूल गया', 'भूल गई', 'दवा नहीं ली',
    'inka ledu', 'vesukoledu', 'tinaledu inka', 'inka teesukoledu', 'marchipoyanu',
    'ఇంకా లేదు', 'వేసుకోలేదు', 'ఇంకా తీసుకోలేదు', 'మర్చిపోయాను'
>>>>>>> Stashed changes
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
    'can i take', 'can i have', 'after tea', 'with tea', 'after coffee', 'with milk', 'empty stomach', 'side effect',
    'headache', 'drowsy', 'water', 'food', 'when should i take', 'before food',
    'tea kudichitu', 'paal oda', 'kaapi', 'saapattu ku apram', 'சாப்பாட்டுக்கு அப்புறம்', 'டீ குடித்து விட்டு',
    'chai ke baad', 'doodh ke sath', 'khana khane ke baad', 'चाय के बाद', 'दूध के साथ',
    'tea thagina taruvatha', 'paalu tho', 'bhojanam taruvatha', 'టీ తాగిన తరువాత'
  ]
};

/**
 * Checks for matches in keyword rules
 */
function matchRuleIntent(text) {
  const clean = text.toLowerCase().trim();

  // 1. Emergency is top priority
  for (const kw of KEYWORD_RULES.EMERGENCY) {
    if (clean.includes(kw)) {
      return {
        intent: INTENTS.EMERGENCY,
        matchedKeyword: kw,
        severity: 'critical'
      };
    }
  }

  // 2. No Food check before general take/snooze
  for (const kw of KEYWORD_RULES.NO_FOOD) {
    if (clean.includes(kw)) {
      return { intent: INTENTS.NO_FOOD, matchedKeyword: kw };
    }
  }

  // 3. Take Medicine
  for (const kw of KEYWORD_RULES.TAKE_MEDICINE) {
    if (clean.includes(kw)) {
      return { intent: INTENTS.TAKE_MEDICINE, matchedKeyword: kw };
    }
  }

  // 4. Snooze / Remind Later
  for (const kw of KEYWORD_RULES.SNOOZE) {
    if (clean.includes(kw)) {
      return { intent: INTENTS.SNOOZE, matchedKeyword: kw };
    }
  }

  // 5. Not Yet
  for (const kw of KEYWORD_RULES.NOT_YET) {
    if (clean.includes(kw)) {
      return { intent: INTENTS.NOT_YET, matchedKeyword: kw };
    }
  }

  // 6. Confirmations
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

  // 7. Medicine Question
  for (const kw of KEYWORD_RULES.MEDICINE_QUERY) {
    if (clean.includes(kw)) {
      return { intent: INTENTS.MEDICINE_QUERY, matchedKeyword: kw };
    }
  }

  return { intent: INTENTS.UNKNOWN };
}

/**
 * Parses free-form spoken onboarding text:
 * e.g. "sugar tablet morning and night, BP tablet morning"
 */
function parseOnboardingText(text) {
  const clean = text.toLowerCase();
  const parsedMedicines = [];

  // Patterns for medicine recognition
  const commonMedPatterns = [
    { name: 'Sugar Tablet (Metformin)', keywords: ['sugar', 'diabetes', 'metformin', 'sukkar', 'சுகர்', 'शुगर', 'షుగర్'] },
    { name: 'BP Tablet (Amlodipine)', keywords: ['bp', 'blood pressure', 'amlodipine', 'telmisartan', 'ரத்த அழுத்தம்', 'बीपी', 'బీపీ'] },
    { name: 'Cholesterol Tablet (Atorvastatin)', keywords: ['cholesterol', 'heart', 'atorvastatin', 'கொலஸ்ட்ரால்', 'कोलेस्ट्रॉल'] },
    { name: 'Calcium & Vitamin D', keywords: ['calcium', 'vitamin', 'bone', 'வைட்டமின்', 'कैल्शियम'] },
    { name: 'Thyroid Tablet (Thyronorm)', keywords: ['thyroid', 'thyronorm', 'தைராய்டு', 'थायराइड'] }
  ];

  // Detect time of day indicators
  const hasMorning = clean.includes('morning') || clean.includes('kaalai') || clean.includes('subah') || clean.includes('udayam') || clean.includes('காலை') || clean.includes('सुबह') || clean.includes('ఉదయం');
  const hasAfternoon = clean.includes('afternoon') || clean.includes('madhyanam') || clean.includes('dopahar') || clean.includes('மதியம்') || clean.includes('दोपहर') || clean.includes('మధ్యాహ్నం');
  const hasNight = clean.includes('night') || clean.includes('iravu') || clean.includes('raat') || clean.includes('ratri') || clean.includes('இரவு') || clean.includes('रात') || clean.includes('రాత్రి');

  // Match against known patterns or create generic medicine
  let matchedAny = false;
  for (const p of commonMedPatterns) {
    if (p.keywords.some((k) => clean.includes(k))) {
      matchedAny = true;
      if (hasMorning && hasNight) {
        parsedMedicines.push({
          name: `${p.name} (Morning)`,
          dosage: '1 tablet',
          timeOfDay: 'morning',
          scheduledTime: '08:00 AM',
          notes: 'Take after breakfast with water'
        });
        parsedMedicines.push({
          name: `${p.name} (Night)`,
          dosage: '1 tablet',
          timeOfDay: 'night',
          scheduledTime: '08:30 PM',
          notes: 'Take after dinner before sleeping'
        });
      } else if (hasNight) {
        parsedMedicines.push({
          name: p.name,
          dosage: '1 tablet',
          timeOfDay: 'night',
          scheduledTime: '08:30 PM',
          notes: 'Take after dinner'
        });
      } else {
        parsedMedicines.push({
          name: p.name,
          dosage: '1 tablet',
          timeOfDay: 'morning',
          scheduledTime: '08:00 AM',
          notes: 'Take in the morning with water'
        });
      }
    }
  }

  // If user spoke something generic like "one tablet morning and night"
  if (!matchedAny && (hasMorning || hasNight || clean.length > 5)) {
    if (hasMorning && hasNight) {
      parsedMedicines.push(
        { name: 'Morning Prescribed Tablet', dosage: '1 tablet', timeOfDay: 'morning', scheduledTime: '08:00 AM', notes: 'Take after breakfast' },
        { name: 'Night Prescribed Tablet', dosage: '1 tablet', timeOfDay: 'night', scheduledTime: '08:30 PM', notes: 'Take after dinner' }
      );
    } else if (hasNight) {
      parsedMedicines.push(
        { name: 'Night Prescribed Tablet', dosage: '1 tablet', timeOfDay: 'night', scheduledTime: '08:30 PM', notes: 'Take after dinner' }
      );
    } else {
      parsedMedicines.push(
        { name: 'Daily Prescribed Tablet', dosage: '1 tablet', timeOfDay: 'morning', scheduledTime: '08:00 AM', notes: 'Take in the morning' }
      );
    }
  }

  return parsedMedicines;
}

/**
 * Answering medicine queries safely without hallucinating medical advice
 */
function generateSafeMedicineAdvice(query, lang = 'en-IN', savedNotes = '') {
  const q = query.toLowerCase();

  // Tea or coffee interaction
  if (q.includes('tea') || q.includes('coffee') || q.includes('chai') || q.includes('kaapi')) {
    if (lang === 'ta-IN') {
      return 'டீ அல்லது காபி குடித்தவுடன் மருந்து எடுக்க வேண்டாம் அம்மா. 30 நிமிடம் கழித்து சாதாரண தண்ணீரில் எடுப்பது நல்லது. தயவுசெய்து உங்கள் மருத்துவரிடம் சரிபார்க்கவும்.';
    }
    if (lang === 'hi-IN') {
      return 'अम्मा, चाय या कॉफी के तुरंत बाद दवा न लें। 30 मिनट बाद सादे पानी के साथ लेना बेहतर है। कृपया अपने डॉक्टर से भी पूछें।';
    }
    if (lang === 'te-IN') {
      return 'అమ్మా, టీ లేదా కాఫీ తాగిన వెంటనే టాబ్లెట్ వేసుకోవద్దు. 30 నిమిషాల తర్వాత మామూలు నీటితో వేసుకోండి. దయచేసి మీ డాక్టర్‌ని కూడా అడగండి.';
    }
    return 'Amma, please avoid taking tablets immediately with tea or coffee. It is best to wait 30 minutes and take with plain water. Please confirm with your doctor.';
  }

  // Empty stomach / food query
  if (q.includes('empty stomach') || q.includes('food') || q.includes('khali pet') || q.includes('verum vayiru')) {
    if (lang === 'ta-IN') {
      return 'பெரும்பாலான மருந்துகள், குறிப்பாக சர்க்கரை மற்றும் பிபி மாத்திரைகள் வெறும் வயிற்றில் எடுக்கக்கூடாது அம்மா. இட்லி அல்லது லேசான உணவு சாப்பிட்ட பிறகு எடுக்கவும்.';
    }
    if (lang === 'hi-IN') {
      return 'अम्मा, बीपी और शुगर की दवाएं खाली पेट न लें। पहले कुछ हल्का नाश्ता या खाना खाएं, फिर दवा लें।';
    }
    if (lang === 'te-IN') {
      return 'అమ్మా, షుగర్ మరియు బీపీ మందులు ఖాళీ కడుపుతో తీసుకోకూడదు. కొద్దిగా అల్పాహారం తిన్న తర్వాతే వేసుకోండి.';
    }
    return 'Amma, sugar and BP medicines should not be taken on an empty stomach. Please have a light meal first, then take them.';
  }

  // General or doctor escalation fallback
  if (lang === 'ta-IN') {
    return 'மருந்தளவு மாற்றங்கள் குறித்து உங்கள் குடும்ப மருத்துவரிடம் மட்டுமே கேட்க வேண்டும் அம்மா. நான் உங்கள் நினைவூட்டல் மட்டுமே. நலமாக ஓய்வெடுங்கள்.';
  }
  if (lang === 'hi-IN') {
    return 'दवा की खुराक में किसी भी बदलाव के लिए कृपया अपने डॉक्टर से सलाह लें। मैं केवल आपकी देखभाल सहायक हूँ।';
  }
  if (lang === 'te-IN') {
    return 'మందుల మోతాదు మార్పుల కోసం దయచేసి మీ డాక్టర్‌ను సంప్రదించండి. నేను కేవలం మీ రిమైండర్ సహాయకురాలిని.';
  }
  return 'Amma, for specific medical questions and dosage changes, please consult your doctor. I am here to help you remember your medicines safely.';
}

/**
 * Optional Gemini API call
 */
async function callGeminiIfAvailable(text, context, lang) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_key_here' || apiKey.trim() === '') {
    return null; // Signals fallback to rule engine
  }

  const prompt = `You are VEYA, a compassionate Indian elderly medicine voice companion.
Analyze this spoken input from an elderly patient in India.
Spoken Text: "${text}"
Language: ${lang}
Context: ${context}

Determine the intent among:
- EMERGENCY (dizziness, chest pain, breathlessness, fainting)
- TAKE_MEDICINE (patient says they took it)
- SNOOZE (wants reminder in 15 mins)
- NOT_YET (hasn't taken yet)
- NO_FOOD (hasn't eaten food yet)
- CONFIRM_YES (confirming yes)
- CONFIRM_NO (saying no or wants correction)
- MEDICINE_QUERY (asking about tea, food, side effects)
- ONBOARDING_MEDS (listing medicines they take)

Respond ONLY in valid JSON format:
{
  "intent": "INTENT_NAME",
  "confidence": 0.95,
  "spokenResponse": "Short, warm, respectful sentence addressing them as Amma or Ayya in language ${lang}",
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
          console.warn('[Gemini Parse Error]', e.message);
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

/**
 * Primary parse function
 */
async function parseSpeechInput(text, options = {}) {
  const { language = 'en-IN', context = 'reminder', patientName = 'Amma' } = options;

  if (!text || text.trim() === '') {
    return {
      intent: INTENTS.UNKNOWN,
      spokenResponse: '',
      isEmergency: false,
      rawText: text,
      engine: 'Rule-Engine (Offline)'
    };
  }

  // 1. Try Gemini if configured
  try {
    const geminiResult = await callGeminiIfAvailable(text, context, language);
    if (geminiResult && geminiResult.intent) {
      return {
        intent: geminiResult.intent,
        confidence: geminiResult.confidence || 0.95,
        spokenResponse: geminiResult.spokenResponse,
        isEmergency: geminiResult.intent === INTENTS.EMERGENCY || geminiResult.isEmergency === true,
        rawText: text,
        engine: 'Google Gemini AI'
      };
    }
  } catch (err) {
    console.log('[IntentParser] Continuing with offline rule engine...');
  }

  // 2. Offline Rule-based Intent Engine
  const ruleResult = matchRuleIntent(text);

  // If in onboarding context, check for medicine list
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
    confidence: 0.99,
    isEmergency,
    matchedKeyword: ruleResult.matchedKeyword,
    parsedMedicines,
    rawText: text,
    engine: 'Rule-Engine (Offline Zero-Key)'
  };
}

module.exports = {
  INTENTS,
  parseSpeechInput,
  parseOnboardingText,
  generateSafeMedicineAdvice
};
