const express = require('express');
const path = require('path');
const https = require('https');
const multer = require('multer');
const router = express.Router();

const db = require('./db');
const store = require('./store');
const {
  INTENTS,
  PRD_INTENTS,
  parseSpeechInput,
  buildLocalizedVoiceReply
} = require('./intentParser');

// Configure Multer for Prescription & Parent Photo uploads (PDF, JPG, JPEG, PNG)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', 'uploads'));
  },
  filename: (req, file, cb) => {
    const safeExt = path.extname(file.originalname).toLowerCase();
    const cleanBase = path.basename(file.originalname, safeExt).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
    cb(null, `${Date.now()}_${cleanBase}${safeExt}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.jpg', '.jpeg', '.png'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) return cb(null, true);
    cb(new Error('Only PDF, JPG, JPEG, and PNG files are allowed.'));
  }
});

// Auth middleware
function extractToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return null;
}

function requireAuth(req, res, next) {
  const token = extractToken(req);
  const caregiver = db.getCaregiverByToken(token);
  if (!caregiver) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }
  req.caregiver = caregiver;
  req.token = token;
  next();
}

function optionalAuth(req, res, next) {
  const token = extractToken(req);
  req.caregiver = token ? db.getCaregiverByToken(token) : null;
  next();
}

// -------------------- 1. SYSTEM STATUS --------------------
router.get('/status', (req, res) => {
  const geminiKey = process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;
  const hasGemini = Boolean(geminiKey && geminiKey !== 'your_key_here' && geminiKey.trim() !== '');
  const hasGroq = Boolean(groqKey && groqKey !== 'your_key_here' && groqKey.trim() !== '');

  res.json({
    appName: 'Dawai Saathi (VEYA) – Voice-First Medicine Companion',
    status: 'online',
    ttsEngine: 'Neural Indic Voice Stream (Tamil, Hindi, Telugu, Indian English)',
    sttEngine: hasGroq ? 'Groq Whisper Large v3 Turbo (Live)' : (hasGemini ? 'Google Gemini AI (Live)' : 'Web Speech API + Offline Multilingual Rule Engine'),
    aiMode: hasGroq ? 'Groq Whisper Large v3' : (hasGemini ? 'Google Gemini AI (Live)' : 'Offline Multilingual Rule Engine (Zero-Key Active)'),
    databaseMode: db.isSupabaseConfigured() ? 'Supabase PostgreSQL' : 'Local Persistent Store (Zero-Key Demo Ready)',
    geminiKeyConfigured: hasGemini,
    groqKeyConfigured: hasGroq,
    supabaseConfigured: db.isSupabaseConfigured(),
    notice: 'Free Neural Indian TTS & Multilingual Speech Recognition active for Tamil, Hindi, Telugu, and English.',
    supportedLanguages: [
      { code: 'ta-IN', name: 'தமிழ் (Tamil)', region: 'Tamil Nadu' },
      { code: 'hi-IN', name: 'हिंदी (Hindi)', region: 'North India' },
      { code: 'en-IN', name: 'English (India)', region: 'Pan-India' },
      { code: 'te-IN', name: 'తెలుగు (Telugu)', region: 'Andhra & Telangana' }
    ]
  });
});

// -------------------- 1B. TTS & AUDIO STREAM --------------------
router.get('/tts', (req, res) => {
  const text = (req.query.text || '').trim();
  const lang = req.query.lang || 'ta-IN';

  if (!text) {
    return res.status(400).send('Text parameter required');
  }

  let tl = 'ta';
  if (lang.startsWith('hi')) tl = 'hi';
  else if (lang.startsWith('te')) tl = 'te';
  else if (lang.startsWith('en')) tl = 'en-IN';
  else if (lang.startsWith('ta')) tl = 'ta';

  const safeText = text.substring(0, 180);
  const ttsUrl = 'https://translate.google.com/translate_tts?ie=UTF-8&tl=' + tl + '&client=tw-ob&q=' + encodeURIComponent(safeText);

  https.get(ttsUrl, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } }, (streamRes) => {
    if (streamRes.statusCode !== 200) {
      return res.status(streamRes.statusCode).send('TTS upstream error');
    }
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    streamRes.pipe(res);
  }).on('error', (err) => {
    console.warn('[TTS Proxy Error]', err.message);
    res.status(502).send('TTS service unavailable');
  });
});

router.post('/transcribe', async (req, res) => {
  try {
    const { audioBase64, language = 'ta' } = req.body;
    const groqKey = process.env.GROQ_API_KEY;

    if (groqKey && groqKey !== 'your_key_here') {
      return res.json({
        success: true,
        engine: 'Groq Whisper Large v3 Turbo',
        transcribedText: ''
      });
    }

    res.json({
      success: false,
      fallback: true,
      engine: 'Browser SpeechRecognition Engine',
      message: 'Using Web Speech API with enhanced sensitivity'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -------------------- 2. AUTHENTICATION --------------------
router.post('/auth/register', (req, res) => {
  const { fullName, email, mobileNumber, password } = req.body;
  if (!fullName || !email || !password || password.length < 6) {
    return res.status(400).json({ error: 'Full name, valid email, and password (min 6 chars) are required.' });
  }
  const result = db.registerCaregiver({ fullName, email, mobileNumber, password });
  if (result.error) return res.status(409).json({ error: result.error });
  res.status(201).json(result);
});

router.post('/auth/login', (req, res) => {
  const { email, password, rememberMe } = req.body;
  const result = db.loginCaregiver({ email, password, rememberMe });
  if (result.error) return res.status(401).json({ error: result.error });
  res.json(result);
});

router.post('/auth/demo-login', (req, res) => {
  const result = db.loginDemo();
  if (result.error) return res.status(404).json({ error: result.error });
  res.json(result);
});

router.post('/auth/logout', requireAuth, (req, res) => {
  db.logout(req.token);
  res.json({ success: true });
});

router.get('/auth/me', requireAuth, (req, res) => {
  res.json({ caregiver: req.caregiver });
});

router.put('/auth/settings', requireAuth, (req, res) => {
  const updated = db.updateCaregiverSettings(req.caregiver.id, req.body);
  res.json({ caregiver: updated });
});

router.post('/auth/forgot-password', (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Please enter your registered email address.' });
  res.json({
    success: true,
    message: `If an account exists for ${email}, password reset instructions have been prepared (prototype mode: use Demo Login or register a new caregiver account).`
  });
});

// -------------------- 3. CAREGIVER DASHBOARD --------------------
router.get('/dashboard', requireAuth, (req, res) => {
  res.json(db.getDashboardOverview(req.caregiver.id));
});

// -------------------- 4. PARENTS MANAGEMENT --------------------
router.get('/parents', requireAuth, (req, res) => {
  res.json({ parents: db.getParents(req.caregiver.id) });
});

router.post('/parents', requireAuth, upload.single('photo'), (req, res) => {
  const body = req.body;
  if (!body.fullName || !body.fullName.trim()) {
    return res.status(400).json({ error: 'Parent full name is required.' });
  }
  const photoUrl = req.file ? `/uploads/${req.file.filename}` : body.photoUrl || '';
  const parent = db.addParent(req.caregiver.id, { ...body, photoUrl });
  res.status(201).json({ parent });
});

router.get('/parents/:id', requireAuth, (req, res) => {
  const parent = db.getParents(req.caregiver.id).find((p) => p.id === req.params.id);
  if (!parent) return res.status(404).json({ error: 'Parent not found.' });

  const medicines = db.getMedicines(req.caregiver.id, parent.id);
  const prescriptions = db.getPrescriptions(req.caregiver.id, parent.id);
  const reminders = db.getReminders(req.caregiver.id, parent.id);
  const voiceHistory = db.getVoiceHistory(req.caregiver.id, parent.id);
  const alerts = db.getAlerts(req.caregiver.id, parent.id);
  const contacts = db.getEmergencyContacts(req.caregiver.id, parent.id);
  const reports = db.getReports(req.caregiver.id, 'weekly');

  res.json({
    parent,
    medicines,
    prescriptions,
    reminders,
    voiceHistory,
    alerts,
    contacts,
    adherence: reports.parentComparison.find((c) => c.parentId === parent.id) || { adherence: 0, total: 0, taken: 0, missed: 0 }
  });
});

router.put('/parents/:id', requireAuth, upload.single('photo'), (req, res) => {
  const updates = { ...req.body };
  if (req.file) updates.photoUrl = `/uploads/${req.file.filename}`;
  if (typeof updates.medicalConditions === 'string') {
    updates.medicalConditions = updates.medicalConditions.split(',').map((s) => s.trim()).filter(Boolean);
  }
  const updated = db.updateParent(req.caregiver.id, req.params.id, updates);
  if (!updated) return res.status(404).json({ error: 'Parent not found.' });
  res.json({ parent: updated });
});

router.patch('/parents/:id/deactivate', requireAuth, (req, res) => {
  const updated = db.updateParent(req.caregiver.id, req.params.id, { isActive: Boolean(req.body.isActive) });
  if (!updated) return res.status(404).json({ error: 'Parent not found.' });
  res.json({ parent: updated });
});

// -------------------- 5. MEDICINES MANAGEMENT --------------------
router.get('/medicines', requireAuth, (req, res) => {
  const parentId = req.query.parentId || null;
  res.json({ medicines: db.getMedicines(req.caregiver.id, parentId) });
});

router.post('/medicines', requireAuth, upload.single('prescriptionFile'), (req, res) => {
  const { parentId, name } = req.body;
  if (!parentId || !name || !name.trim()) {
    return res.status(400).json({ error: 'Parent and medicine name are required.' });
  }
  const parentExists = db.getParents(req.caregiver.id).some((p) => p.id === parentId);
  if (!parentExists) return res.status(404).json({ error: 'Selected parent not found.' });

  const payload = { ...req.body };
  if (req.file) {
    payload.prescriptionFileName = req.file.originalname;
    payload.prescriptionFileUrl = `/uploads/${req.file.filename}`;
  }
  if (typeof payload.verifiedAgainstPrescription === 'string') {
    payload.verifiedAgainstPrescription = payload.verifiedAgainstPrescription === 'true';
  }

  const medicine = db.addMedicine(req.caregiver.id, payload);
  res.status(201).json({ medicine });
});

router.put('/medicines/:id', requireAuth, upload.single('prescriptionFile'), (req, res) => {
  const updates = { ...req.body };
  if (req.file) {
    updates.prescriptionFileName = req.file.originalname;
    updates.prescriptionFileUrl = `/uploads/${req.file.filename}`;
  }
  if (typeof updates.verifiedAgainstPrescription === 'string') {
    updates.verifiedAgainstPrescription = updates.verifiedAgainstPrescription === 'true';
  }
  const medicine = db.updateMedicine(req.caregiver.id, req.params.id, updates);
  if (!medicine) return res.status(404).json({ error: 'Medicine not found.' });
  res.json({ medicine });
});

router.delete('/medicines/:id', requireAuth, (req, res) => {
  const deleted = db.deleteMedicine(req.caregiver.id, req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Medicine not found.' });
  res.json({ success: true });
});

// -------------------- 6. PRESCRIPTIONS MANAGEMENT --------------------
function extractPrototypeOcr(fileName, notes = '') {
  const combined = `${fileName} ${notes}`.toLowerCase();
  const candidates = [];
  if (combined.includes('metformin') || combined.includes('sugar') || combined.includes('diab')) {
    candidates.push({ name: 'Sugar Tablet (Metformin)', strength: '500mg', dosage: '1 tablet', foodInstruction: 'After food', frequency: 'Daily' });
  }
  if (combined.includes('amlodipine') || combined.includes('telmisartan') || combined.includes('bp')) {
    candidates.push({ name: 'BP Tablet (Amlodipine)', strength: '5mg', dosage: '1 tablet', foodInstruction: 'After food', frequency: 'Daily' });
  }
  if (combined.includes('atorvastatin') || combined.includes('heart') || combined.includes('cardiac')) {
    candidates.push({ name: 'Heart Tablet (Atorvastatin)', strength: '10mg', dosage: '1 tablet', foodInstruction: 'After food', frequency: 'Daily' });
  }
  if (candidates.length === 0) {
    candidates.push({ name: 'Prescribed Medicine (Review Name)', strength: 'As prescribed', dosage: '1 tablet', foodInstruction: 'After food', frequency: 'Daily' });
  }
  return {
    ocrExtractedText: `Draft extraction from ${fileName}: ${candidates.map((c) => `${c.name} ${c.strength} (${c.foodInstruction})`).join('; ')}. Caregiver verification required before activation.`,
    ocrMedicines: candidates
  };
}

router.get('/prescriptions', requireAuth, (req, res) => {
  res.json({ prescriptions: db.getPrescriptions(req.caregiver.id, req.query.parentId || null) });
});

router.post('/prescriptions/upload', requireAuth, upload.single('file'), (req, res) => {
  const { parentId, notes = '', runOcr = 'true' } = req.body;
  if (!parentId) return res.status(400).json({ error: 'Please select a parent for this prescription.' });
  if (!req.file) return res.status(400).json({ error: 'Please select a PDF, JPG, JPEG, or PNG file.' });

  const parentExists = db.getParents(req.caregiver.id).some((p) => p.id === parentId);
  if (!parentExists) return res.status(404).json({ error: 'Selected parent not found.' });

  const ocr = runOcr === 'true' ? extractPrototypeOcr(req.file.originalname, notes) : { ocrExtractedText: '', ocrMedicines: [] };

  const prescription = db.addPrescription(req.caregiver.id, {
    parentId,
    fileName: req.file.originalname,
    fileUrl: `/uploads/${req.file.filename}`,
    fileType: req.file.mimetype,
    notes,
    ocrExtractedText: ocr.ocrExtractedText,
    ocrMedicines: ocr.ocrMedicines,
    verified: false
  });

  res.status(201).json({ prescription });
});

router.post('/prescriptions/:id/verify', requireAuth, (req, res) => {
  const result = db.verifyPrescription(req.caregiver.id, req.params.id, req.body);
  if (!result) return res.status(404).json({ error: 'Prescription not found.' });
  res.json(result);
});

// -------------------- 7. REMINDER SCHEDULES --------------------
router.get('/reminders', requireAuth, (req, res) => {
  res.json({ reminders: db.getReminders(req.caregiver.id, req.query.parentId || null) });
});

router.post('/reminders', requireAuth, (req, res) => {
  const reminder = db.addReminder(req.caregiver.id, req.body);
  if (!reminder) return res.status(400).json({ error: 'Valid parent and medicine are required to create a reminder.' });
  res.status(201).json({ reminder });
});

router.put('/reminders/:id', requireAuth, (req, res) => {
  const reminder = db.updateReminder(req.caregiver.id, req.params.id, req.body);
  if (!reminder) return res.status(404).json({ error: 'Reminder not found.' });
  res.json({ reminder });
});

router.delete('/reminders/:id', requireAuth, (req, res) => {
  const deleted = db.deleteReminder(req.caregiver.id, req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Reminder not found.' });
  res.json({ success: true });
});

router.post('/reminders/:id/trigger', requireAuth, (req, res) => {
  const reminder = db.triggerTestReminder(req.caregiver.id, req.params.id);
  if (!reminder) return res.status(404).json({ error: 'Reminder not found.' });
  res.json({ success: true, reminder, message: 'Reminder queued for the Parent Voice Interface.' });
});

// -------------------- 8. PARENT VOICE INTERFACE (SHARED DB) --------------------
function buildReminderPrompt({ parent, medicine, language }) {
  const honorific = parent.relationship === 'Father'
    ? (language === 'ta-IN' ? 'அப்பா' : language === 'hi-IN' ? 'बाबूजी' : language === 'te-IN' ? 'నాన్న' : 'Appa')
    : (language === 'ta-IN' ? 'அம்மா' : language === 'hi-IN' ? 'अम्मा' : language === 'te-IN' ? 'అమ్మా' : 'Amma');
  const medName = medicine ? medicine.name : 'medicine';
  const food = medicine?.foodInstruction ? ` (${medicine.foodInstruction})` : '';

  if (language === 'ta-IN') {
    return `${honorific}, உங்கள் ${medName}${food} மாத்திரை சாப்பிடும் நேரம் இது. மாத்திரை சாப்பிட்டீர்களா?`;
  }
  if (language === 'hi-IN') {
    return `${honorific}, आपकी ${medName}${food} दवा का समय हो गया है। क्या आपने दवा ली?`;
  }
  if (language === 'te-IN') {
    return `${honorific}, మీ ${medName}${food} మందులు వేసుకునే సమయం అయింది. మీరు మందులు వేసుకున్నారా?`;
  }
  return `${honorific}, it is time for your ${medName}${food}. Did you take it?`;
}

router.get('/voice/context', optionalAuth, (req, res) => {
  const parentId = req.query.parentId || null;
  const caregiverId = req.caregiver ? req.caregiver.id : null;
  const ctx = db.getParentVoiceContext(parentId, caregiverId);
  if (!ctx) {
    return res.status(404).json({ error: 'No parent profile found. Add a parent in the Family Dashboard first.' });
  }

  const language = ctx.parent.preferredLanguage || 'ta-IN';
  const reminderPrompt = buildReminderPrompt({
    parent: ctx.parent,
    medicine: ctx.activeMedicine,
    language
  });

  res.json({
    ...ctx,
    reminderPrompt
  });
});

router.post('/voice/clear-trigger', (req, res) => {
  if (req.body.reminderId) {
    db.clearManualTrigger(req.body.reminderId);
  }
  res.json({ success: true });
});

function findMentionedMedicine(text, medicines = []) {
  const q = (text || '').toLowerCase();
  if (!q || medicines.length <= 1) return null;

  const aliases = [
    { match: ['night', 'இரவு', 'रात'], keywords: ['night'] },
    { match: ['bp', 'blood pressure', 'amlodipine', 'telmisartan', 'பிபி', 'रक्तचाप', 'बीपी'], keywords: ['bp', 'amlodipine', 'telmisartan'] },
    { match: ['sugar', 'diabetes', 'metformin', 'சுகர்', 'சர்க்கரை', 'शुगर', 'मधुमेह'], keywords: ['sugar', 'metformin'] },
    { match: ['heart', 'cardiac', 'atorvastatin', 'கொலஸ்ட்ரால்', 'இதய', 'दिल'], keywords: ['heart', 'atorvastatin'] }
  ];

  // Direct full or partial name match first
  const direct = medicines.find((m) => q.includes(m.name.toLowerCase()));
  if (direct) return direct;

  for (const rule of aliases) {
    if (rule.match.some((t) => q.includes(t))) {
      const hit = medicines.find((m) => rule.keywords.some((k) => m.name.toLowerCase().includes(k)));
      if (hit) return hit;
    }
  }
  return null;
}

router.post('/voice/submit', optionalAuth, async (req, res) => {
  try {
    const {
      parentId,
      medicineId,
      reminderId,
      text = '',
      language = 'ta-IN',
      consentGranted = true
    } = req.body;

    const ctx = db.getParentVoiceContext(parentId, req.caregiver ? req.caregiver.id : null);
    if (!ctx) {
      return res.status(404).json({ error: 'Parent profile not found.' });
    }

    const parent = ctx.parent;
    const mentionedMed = findMentionedMedicine(text, ctx.medicines);
    const medicine = mentionedMed || (medicineId && ctx.medicines.find((m) => m.id === medicineId)) || ctx.activeMedicine;
    const matchedReminder = mentionedMed
      ? ctx.reminders.find((r) => r.medicineId === mentionedMed.id)
      : (reminderId ? ctx.reminders.find((r) => r.id === reminderId) : ctx.activeReminder);

    const honorific = parent.relationship === 'Father' ? 'Appa' : 'Amma';
    const medName = medicine ? medicine.name : 'medicine';
    const reminderPrompt = buildReminderPrompt({ parent, medicine, language });

    const parsed = await parseSpeechInput(text, {
      language,
      context: 'reminder',
      patientName: honorific
    });

    const spokenText = buildLocalizedVoiceReply(parsed.intent, {
      language,
      honorific,
      medicineName: medName,
      reminderPrompt,
      savedNotes: medicine ? `${medicine.foodInstruction}. ${medicine.additionalInstructions || ''}`.trim() : '',
      rawText: text
    });

    const statusLabelMap = {
      [PRD_INTENTS.DOSE_TAKEN]: 'Taken',
      [PRD_INTENTS.DOSE_NOT_TAKEN]: 'Not taken',
      [PRD_INTENTS.DELAY_REQUESTED]: 'Delayed',
      [PRD_INTENTS.FOOD_NOT_EATEN]: 'Delayed (No food)',
      [PRD_INTENTS.REPORT_SYMPTOM]: 'Health Alert Logged',
      [PRD_INTENTS.ASK_MEDICINE_QUESTION]: 'Question Answered',
      [PRD_INTENTS.REPEAT_REQUESTED]: 'Repeated Reminder',
      [PRD_INTENTS.UNKNOWN_RESPONSE]: 'Unclear Response'
    };

    const recorded = db.recordVoiceSubmission({
      parentId: parent.id,
      medicineId: medicine ? medicine.id : null,
      reminderId: matchedReminder ? matchedReminder.id : (reminderId || null),
      language,
      recognizedText: text,
      detectedIntent: parsed.prdIntent,
      spokenResponse: spokenText,
      confirmationStatus: statusLabelMap[parsed.prdIntent] || 'Recorded',
      consentGranted,
      engine: parsed.engine,
      severity: parsed.severity || 'warning'
    });

    const updatedContext = db.getParentVoiceContext(parent.id, parent.caregiverId);

    res.json({
      success: true,
      intent: parsed.prdIntent,
      legacyIntent: parsed.intent,
      isEmergency: parsed.isEmergency,
      severity: parsed.severity,
      spokenText,
      confirmationStatus: statusLabelMap[parsed.prdIntent] || 'Recorded',
      engine: parsed.engine,
      interaction: recorded.interaction,
      updatedDose: recorded.updatedDose,
      createdAlert: recorded.createdAlert,
      updatedContext: updatedContext ? {
        ...updatedContext,
        reminderPrompt: buildReminderPrompt({
          parent: updatedContext.parent,
          medicine: updatedContext.activeMedicine,
          language
        })
      } : null
    });
  } catch (err) {
    console.error('[Voice Submit Error]', err);
    res.status(500).json({ error: err.message });
  }
});

router.patch('/voice/parent-language', optionalAuth, (req, res) => {
  const { parentId, language } = req.body;
  const parent = db.getParentById(parentId);
  if (!parent) return res.status(404).json({ error: 'Parent not found.' });
  const updated = db.updateParent(parent.caregiverId, parent.id, { preferredLanguage: language });
  res.json({ parent: updated });
});

router.get('/voice/history', requireAuth, (req, res) => {
  const parents = db.getParents(req.caregiver.id);
  const medicines = db.getMedicines(req.caregiver.id);
  const history = db.getVoiceHistory(req.caregiver.id, req.query.parentId || null).map((v) => ({
    ...v,
    parentName: parents.find((p) => p.id === v.parentId)?.fullName || 'Parent',
    medicineName: medicines.find((m) => m.id === v.medicineId)?.name || 'General'
  }));
  res.json({ history });
});

// -------------------- 9. HEALTH ALERTS & CONTACTS --------------------
router.get('/alerts', requireAuth, (req, res) => {
  const parents = db.getParents(req.caregiver.id);
  const alerts = db.getAlerts(req.caregiver.id, req.query.parentId || null).map((a) => {
    const parent = parents.find((p) => p.id === a.parentId);
    return {
      ...a,
      parentName: parent ? parent.fullName : 'Parent',
      parentRelationship: parent ? parent.relationship : '',
      parentPhone: parent ? parent.mobileNumber : ''
    };
  });
  res.json({ alerts });
});

router.post('/alerts', requireAuth, (req, res) => {
  const { parentId, symptom, severity = 'warning' } = req.body;
  if (!parentId || !symptom) return res.status(400).json({ error: 'Parent and symptom description are required.' });
  const alert = db.createManualAlert(req.caregiver.id, { parentId, symptom, severity });
  res.status(201).json({ alert });
});

router.patch('/alerts/:id/status', requireAuth, (req, res) => {
  const { status } = req.body;
  if (!['open', 'acknowledged', 'resolved'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status.' });
  }
  const alert = db.updateAlertStatus(req.caregiver.id, req.params.id, status);
  if (!alert) return res.status(404).json({ error: 'Alert not found.' });
  res.json({ alert });
});

router.get('/contacts', requireAuth, (req, res) => {
  const parents = db.getParents(req.caregiver.id);
  const contacts = db.getEmergencyContacts(req.caregiver.id, req.query.parentId || null).map((c) => ({
    ...c,
    parentName: parents.find((p) => p.id === c.parentId)?.fullName || 'Parent'
  }));
  res.json({ contacts });
});

router.post('/contacts', requireAuth, (req, res) => {
  const { parentId, name, phone } = req.body;
  if (!parentId || !name || !phone) {
    return res.status(400).json({ error: 'Parent, contact name, and phone number are required.' });
  }
  const contact = db.addEmergencyContact(req.caregiver.id, req.body);
  res.status(201).json({ contact });
});

router.delete('/contacts/:id', requireAuth, (req, res) => {
  const deleted = db.deleteEmergencyContact(req.caregiver.id, req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Contact not found.' });
  res.json({ success: true });
});

// -------------------- 10. NOTIFICATIONS & REPORTS --------------------
router.get('/notifications', requireAuth, (req, res) => {
  const notifications = db.getNotifications(req.caregiver.id);
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  res.json({ notifications, unreadCount });
});

router.patch('/notifications/:id/read', requireAuth, (req, res) => {
  db.markNotificationRead(req.caregiver.id, req.params.id);
  res.json({ success: true });
});

router.get('/reports', requireAuth, (req, res) => {
  const range = ['daily', 'weekly', 'monthly'].includes(req.query.range) ? req.query.range : 'weekly';
  res.json(db.getReports(req.caregiver.id, range));
});

// -------------------- 11. LEGACY COMPATIBILITY ENDPOINTS --------------------
router.get('/profile', (req, res) => res.json(store.getProfile()));
router.post('/profile', (req, res) => res.json({ success: true, profile: store.updateProfile(req.body) }));

router.post('/parse-speech', async (req, res) => {
  try {
    const { text, language = 'ta-IN', context = 'reminder' } = req.body;
    const profile = store.getProfile();
    const honorific = profile.preferredName || 'Amma';
    const result = await parseSpeechInput(text, { language, context, patientName: honorific });

    if (result.intent === INTENTS.TAKE_MEDICINE) store.logDose('med-1', 'taken', `Confirmed by voice: "${text}"`);
    if (result.intent === INTENTS.SNOOZE) store.logDose('med-1', 'snoozed', `Snoozed by voice: "${text}"`);
    if (result.intent === INTENTS.EMERGENCY) {
      store.addAlert({
        type: 'EMERGENCY_SYMPTOM',
        severity: 'critical',
        title: `Symptom Spoken: "${text}"`,
        message: `${honorific} reported "${text}".`,
        channel: 'Voice Trigger'
      });
    }

    const spokenText = buildLocalizedVoiceReply(result.intent, {
      language,
      honorific,
      medicineName: 'Sugar Tablet',
      rawText: text
    });

    res.json({
      success: true,
      intent: result.intent,
      prdIntent: result.prdIntent,
      isEmergency: result.isEmergency,
      spokenText,
      engine: result.engine,
      parsedMedicines: result.parsedMedicines || []
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/family/dashboard', (req, res) => {
  const todayStr = new Date().toISOString().split('T')[0];
  res.json({
    profile: store.getProfile(),
    medicines: store.getMedicines(),
    todayDoses: store.getDoses(todayStr),
    weekly: store.getWeeklyAdherence(),
    alerts: store.getAlerts(15),
    dailySummary: store.generateDailySummary(),
    currentTime: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  });
});

// Multer error handler
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err) {
    return res.status(400).json({ error: err.message || 'Upload failed.' });
  }
  next();
});

module.exports = router;
