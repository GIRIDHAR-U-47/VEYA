const express = require('express');
const router = express.Router();
const store = require('./store');
const { parseSpeechInput, generateSafeMedicineAdvice, INTENTS } = require('./intentParser');
const syncEngine = require('./syncEngine');

const db = require('./db');

function getAuthToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }
  return req.query.token || req.headers['x-auth-token'] || null;
}

function requireAuth(req, res, next) {
  const token = getAuthToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const caregiver = db.getCaregiverByToken(token);
  if (!caregiver) {
    return res.status(401).json({ error: 'Invalid or expired session token' });
  }
  req.caregiver = caregiver;
  next();
}

function optionalAuth(req, res, next) {
  const token = getAuthToken(req);
  if (token) {
    const caregiver = db.getCaregiverByToken(token);
    if (caregiver) req.caregiver = caregiver;
  }
  next();
}

const upload = {
  single: () => (req, res, next) => next(),
  array: () => (req, res, next) => next(),
  fields: () => (req, res, next) => next()
};

// -------------------- AUTH ROUTES --------------------
router.post('/auth/register', (req, res) => {
  const result = db.registerCaregiver(req.body);
  if (result.error) return res.status(400).json(result);
  res.status(201).json(result);
});

router.post('/auth/login', (req, res) => {
  const result = db.loginCaregiver(req.body);
  if (result.error) return res.status(401).json(result);
  res.json(result);
});

router.post('/auth/demo', (req, res) => {
  const result = db.loginDemo();
  if (result.error) return res.status(500).json(result);
  res.json(result);
});

router.get('/auth/me', requireAuth, (req, res) => {
  res.json({ caregiver: req.caregiver });
});

router.post('/auth/logout', requireAuth, (req, res) => {
  res.json({ success: true });
});


// 1. System Status & AI Mode
router.get('/status', (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const hasGemini = Boolean(apiKey && apiKey !== 'your_key_here' && apiKey.trim() !== '');

  res.json({
    appName: 'VEYA - Voice-First Elder Medicine Companion',
    status: 'online',
    aiMode: hasGemini ? 'Google Gemini AI (Live)' : 'Offline Multilingual Rule Engine (Zero-Key Active)',
    geminiKeyConfigured: hasGemini,
    notice: hasGemini
      ? 'Gemini API key detected: full conversational speech processing active.'
      : 'GEMINI_API_KEY not set. Using offline multilingual rule engine. Zero-key mode works 100% offline!',
    supportedLanguages: [
      { code: 'ta-IN', name: 'தமிழ் (Tamil)', region: 'Tamil Nadu' },
      { code: 'hi-IN', name: 'हिंदी (Hindi)', region: 'North India' },
      { code: 'te-IN', name: 'తెలుగు (Telugu)', region: 'Andhra & Telangana' },
      { code: 'en-IN', name: 'English (India)', region: 'Pan-India' }
    ]
  });
});

// 2. Profile endpoints
router.get('/profile', (req, res) => {
  res.json(store.getProfile());
});

router.post('/profile', (req, res) => {
  const updated = store.updateProfile(req.body);
  res.json({ success: true, profile: updated });
});

// 3. Medicines endpoints
router.get('/medicines', (req, res) => {
  res.json(store.getMedicines());
});

router.post('/medicines', (req, res) => {
  const created = store.addMedicine(req.body);
  res.status(201).json(created);
});

router.delete('/medicines/:id', (req, res) => {
  const remaining = store.deleteMedicine(req.params.id);
  res.json({ success: true, medicines: remaining });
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

function buildPromptsMap(parent, medicines, language) {
  const map = {};
  (medicines || []).forEach((m) => {
    map[m.id] = buildReminderPrompt({ parent, medicine: m, language });
  });
  return map;
}

router.get('/voice/context', optionalAuth, (req, res) => {
  const parentId = req.query.parentId || null;
  const requestedMedId = req.query.medicineId || null;
  const caregiverId = req.caregiver ? req.caregiver.id : null;
  const ctx = db.getParentVoiceContext(parentId, caregiverId);
  if (!ctx) {
    return res.status(404).json({ error: 'No parent profile found. Add a parent in the Family Dashboard first.' });
  }

  const language = ctx.parent.preferredLanguage || 'ta-IN';
  const targetMed = (requestedMedId && ctx.medicines.find((m) => m.id === requestedMedId)) || ctx.activeMedicine;
  const reminderPrompt = buildReminderPrompt({
    parent: ctx.parent,
    medicine: targetMed,
    language
  });

  res.json({
    ...ctx,
    reminderPrompt,
    promptsByMedicine: buildPromptsMap(ctx.parent, ctx.medicines, language)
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
        }),
        promptsByMedicine: buildPromptsMap(updatedContext.parent, updatedContext.medicines, language)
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
  const updatedContext = db.getParentVoiceContext(parent.id, parent.caregiverId);
  res.json({
    parent: updated,
    updatedContext: updatedContext ? {
      ...updatedContext,
      reminderPrompt: buildReminderPrompt({
        parent: updatedContext.parent,
        medicine: updatedContext.activeMedicine,
        language
      }),
      promptsByMedicine: buildPromptsMap(updatedContext.parent, updatedContext.medicines, language)
    } : null
  });
});

router.patch('/voice/parent-preferences', optionalAuth, (req, res) => {
  const { parentId, transcriptConsent } = req.body;
  const parent = db.getParentById(parentId);
  if (!parent) return res.status(404).json({ error: 'Parent not found.' });
  const updated = db.updateParent(parent.caregiverId, parent.id, {
    reminderPreferences: {
      ...(parent.reminderPreferences || {}),
      transcriptConsent: Boolean(transcriptConsent)
    }
  });
  res.json({ parent: updated });
});

router.patch('/doses/:id/status', requireAuth, (req, res) => {
  const { status } = req.body;
  if (!['pending', 'taken', 'delayed', 'not_taken', 'missed'].includes(status)) {
    return res.status(400).json({ error: 'Invalid dose status.' });
  }
  const dose = db.updateDoseStatus(req.caregiver.id, req.params.id, status);
  if (!dose) return res.status(404).json({ error: 'Dose log not found.' });
  res.json({ dose });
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

    const result = await parseSpeechInput(text, {
      language,
      context,
      patientName: honorific
    });

    // Provide localized response texts based on intent and language
    let spokenText = '';
    let shouldEscalate = false;

    switch (result.intent) {
      case INTENTS.EMERGENCY:
        shouldEscalate = true;
        // Log critical alert in store
        store.addAlert({
          type: 'EMERGENCY_SYMPTOM',
          severity: 'critical',
          title: `Emergency Symptom Spoken: "${text}"`,
          message: `${honorific} reported "${text}". Simulated urgent WhatsApp & phone call dispatched to ${profile.emergencyContact.name}.`,
          channel: 'Voice Trigger'
        });

        if (language === 'ta-IN') {
          spokenText = `${honorific}, பயப்படாதீங்க, உடனே உட்காருங்க. நான் இப்போதே உங்கள் மகன் ராம்குமாருக்கு தகவல் அனுப்பிவிட்டேன். உதவி வருகிறது.`;
        } else if (language === 'hi-IN') {
          spokenText = `${honorific}, घबराइए मत, आराम से बैठ जाइए। मैंने आपके बेटे और डॉक्टर को तुरंत अलर्ट भेज दिया है।`;
        } else if (language === 'te-IN') {
          spokenText = `${honorific}, భయపడవద్దు, ప్రశాంతంగా కూర్చోండి. నేను మీ కుటుంబ సభ్యులకు వెంటనే సమాచారం అందించాను.`;
        } else {
          spokenText = `${honorific}, please sit down comfortably. I have alerted your family and doctor immediately. Help is on the way.`;
        }
        break;

      case INTENTS.TAKE_MEDICINE:
        // Automatically mark current pending dose as taken
        store.logDose('med-1', 'taken', `Confirmed by voice: "${text}"`);
        if (language === 'ta-IN') {
          spokenText = `ரொம்ப நல்லது ${honorific}! நீங்கள் மருந்து சாப்பிட்டதாக குறித்துக் கொண்டேன்.`;
        } else if (language === 'hi-IN') {
          spokenText = `बहुत अच्छा ${honorific}! मैंने दर्ज कर लिया है कि आपने दवा ले ली है।`;
        } else if (language === 'te-IN') {
          spokenText = `చాలా మంచిది ${honorific}! మీరు మందులు తీసుకున్నట్లు నమోదు చేశాను.`;
        } else {
          spokenText = `Very good, ${honorific}! I have marked your medicine as taken.`;
        }
        break;

      case INTENTS.SNOOZE:
        store.logDose('med-1', 'snoozed', `Snoozed by voice: "${text}"`);
        if (language === 'ta-IN') {
          spokenText = `சரி ${honorific}, இன்னும் 15 நிமிடம் கழித்து மீண்டும் நினைவூட்டுகிறேன்.`;
        } else if (language === 'hi-IN') {
          spokenText = `ठीक है ${honorific}, मैं 15 मिनट बाद आपको दोबारा याद दिलाऊँगी।`;
        } else if (language === 'te-IN') {
          spokenText = `సరే ${honorific}, నేను 15 నిమిషాల తర్వాత మళ్లీ గుర్తుచేస్తాను.`;
        } else {
          spokenText = `Understood, ${honorific}. I will remind you again in 15 minutes.`;
        }
        break;

      case INTENTS.NOT_YET:
        if (language === 'ta-IN') {
          spokenText = `சரி ${honorific}, மறந்துவிடாதீர்கள். தயவுசெய்து இப்போது மாத்திரை எடுத்துக்கொள்ளுங்கள்.`;
        } else if (language === 'hi-IN') {
          spokenText = `ठीक है ${honorific}, कृपया अभी पानी के साथ अपनी दवा ले लीजिए।`;
        } else if (language === 'te-IN') {
          spokenText = `సరే ${honorific}, దయచేసి ఇప్పుడు మీ టాబ్లెట్ వేసుకోండి.`;
        } else {
          spokenText = `Okay ${honorific}, please take your tablet with water now before you forget.`;
        }
        break;

      case INTENTS.NO_FOOD:
        store.addAlert({
          type: 'NO_FOOD_WARNING',
          severity: 'warning',
          title: 'Empty Stomach Warning',
          message: `${honorific} noted she has not eaten yet. Advised not to take diabetes tablets on an empty stomach.`,
          channel: 'Voice Care'
        });
        if (language === 'ta-IN') {
          spokenText = `வெறும் வயிற்றில் மாத்திரை எடுக்க வேண்டாம் ${honorific}. லேசாக இட்லி அல்லது கஞ்சி சாப்பிட்டுவிட்டு, பிறகு மாத்திரை போடுங்கள்.`;
        } else if (language === 'hi-IN') {
          spokenText = `खाली पेट दवा बिल्कुल मत लीजिए ${honorific}। पहले कुछ हल्का खा लीजिए, फिर दवा लें।`;
        } else if (language === 'te-IN') {
          spokenText = `ఖాళీ కడుపుతో టాబ్లెట్ వేసుకోవద్దు ${honorific}. కొద్దిగా ఏదైనా తిన్న తర్వాతే వేసుకోండి.`;
        } else {
          spokenText = `Please do not take medicine on an empty stomach, ${honorific}. Have a light meal first, then take it.`;
        }
        break;

      case INTENTS.MEDICINE_QUERY:
        spokenText = generateSafeMedicineAdvice(text, language);
        break;

      case INTENTS.CONFIRM_YES:
        if (language === 'ta-IN') {
          spokenText = `நன்றி ${honorific}! அனைத்தும் சரியாக பதிவு செய்யப்பட்டுள்ளது.`;
        } else if (language === 'hi-IN') {
          spokenText = `धन्यवाद ${honorific}! सब कुछ सही तरीके से दर्ज हो गया है।`;
        } else if (language === 'te-IN') {
          spokenText = `ధన్యవాదాలు ${honorific}! వివరాలు సరిగ్గా నమోదయ్యాయి.`;
        } else {
          spokenText = `Thank you, ${honorific}! Everything is properly confirmed.`;
        }
        break;

      case INTENTS.CONFIRM_NO:
        if (language === 'ta-IN') {
          spokenText = `சரி ${honorific}, மீண்டும் சொல்லுங்கள். நான் மாற்றிக் கொள்கிறேன்.`;
        } else if (language === 'hi-IN') {
          spokenText = `कोई बात नहीं ${honorific}, कृपया दोबारा बताइए, मैं सुधार कर लेती हूँ।`;
        } else if (language === 'te-IN') {
          spokenText = `సరే ${honorific}, మళ్లీ చెప్పండి, నేను సరిదిద్దుతాను.`;
        } else {
          spokenText = `No problem ${honorific}. Please tell me again and I will correct it.`;
        }
        break;

      case INTENTS.ONBOARDING_MEDS:
        // Update user medicines
        if (result.parsedMedicines && result.parsedMedicines.length > 0) {
          store.setMedicines(result.parsedMedicines);
          const medNames = result.parsedMedicines.map((m) => `${m.name} (${m.timeOfDay})`).join(', ');
          if (language === 'ta-IN') {
            spokenText = `நான் குறித்துக் கொண்டேன்: ${medNames}. இது சரியா அம்மா? 'ஆம்' அல்லது 'இல்லை' என்று சொல்லுங்கள்.`;
          } else if (language === 'hi-IN') {
            spokenText = `मैंने दर्ज किया है: ${medNames}। क्या यह सही है? 'हाँ' या 'नहीं' बोलिए।`;
          } else if (language === 'te-IN') {
            spokenText = `నేను నమోదు చేశాను: ${medNames}. ఇది సరైనదేనా? 'అవును' లేదా 'కాదు' అని చెప్పండి.`;
          } else {
            spokenText = `I heard: ${medNames}. Is this correct, ${honorific}? Please say yes or no.`;
          }
        }
        break;

      default:
        if (language === 'ta-IN') {
          spokenText = `மன்னிக்கவும் ${honorific}, சரியாக கேட்கவில்லை. நீங்கள் மருந்து சாப்பிட்டீர்களா என்று மீண்டும் சொல்லுங்கள்.`;
        } else if (language === 'hi-IN') {
          spokenText = `माफ़ कीजिए ${honorific}, मैं ठीक से सुन नहीं पाई। क्या आपने दवा ली? कृपया दोबारा बोलें।`;
        } else if (language === 'te-IN') {
          spokenText = `క్షమించండి ${honorific}, సరిగ్గా వినిపించలేదు. మీరు మందులు వేసుకున్నారా? మళ్లీ చెప్పండి.`;
        } else {
          spokenText = `I didn't quite catch that, ${honorific}. Did you take your medicine? Please speak again.`;
        }
        break;
    }

    res.json({
      success: true,
      intent: result.intent,
      isEmergency: shouldEscalate,
      spokenText,
      engine: result.engine,
      parsedMedicines: result.parsedMedicines || []
    });
  } catch (error) {
    console.error('[Parse-Speech Error]', error);
    res.status(500).json({ error: error.message });
  }
});

// 5. Log Dose Action
router.post('/log-dose', (req, res) => {
  const { medicineId = 'med-1', status = 'taken', note = '' } = req.body;
  const dose = store.logDose(medicineId, status, note);
  res.json({ success: true, dose });
});

// 6. Direct Safety Escalation
router.post('/escalate', (req, res) => {
  const { symptom = 'Dizziness and instability reported', language = 'ta-IN' } = req.body;
  const profile = store.getProfile();

  const alert = store.addAlert({
    type: 'EMERGENCY_SYMPTOM',
    severity: 'critical',
    title: 'Urgent Safety Escalation',
    message: `${profile.preferredName || 'Amma'} reported: "${symptom}". Family & Doctor automatically alerted via simulated WhatsApp & phone call.`,
    channel: 'Emergency Protocol'
  });

  res.json({
    success: true,
    alert,
    dispatchNotice: `Simulated SOS sent to ${profile.emergencyContact.name} (${profile.emergencyContact.phone}) and ${profile.doctor.name}`
  });
});

// 7. Family Dashboard Data
router.get('/family/dashboard', (req, res) => {
  const todayStr = new Date().toISOString().split('T')[0];
  const profile = store.getProfile();
  const medicines = store.getMedicines();
  const todayDoses = store.getDoses(todayStr);
  const weekly = store.getWeeklyAdherence();
  const alerts = store.getAlerts(15);
  const dailySummary = store.generateDailySummary();

  res.json({
    profile,
    medicines,
    todayDoses,
    weekly,
    alerts,
    dailySummary,
    currentTime: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  });
});

// 8. Demo Helper: Simulate Reminder
router.post('/simulate-reminder', (req, res) => {
  const { medicineId, language = 'ta-IN' } = req.body;
  const profile = store.getProfile();
  const medicines = store.getMedicines();
  const med = medicines.find((m) => m.id === medicineId) || medicines[0] || {
    id: 'med-demo',
    name: 'Sugar Tablet (Metformin)'
  };

  const honorific = profile.preferredName || 'Amma';
  let reminderPrompt = '';

  if (language === 'ta-IN') {
    reminderPrompt = `${honorific}, உங்கள் ${med.name} மாத்திரை சாப்பிடும் நேரம் இது. மாத்திரை சாப்பிட்டீர்களா?`;
  } else if (language === 'hi-IN') {
    reminderPrompt = `${honorific}, आपकी ${med.name} दवा का समय हो गया है। क्या आपने दवा ली?`;
  } else if (language === 'te-IN') {
    reminderPrompt = `${honorific}, మీ ${med.name} మందులు వేసుకునే సమయం అయింది. మీరు మందులు వేసుకున్నారా?`;
  } else {
    reminderPrompt = `${honorific}, it is time for your ${med.name}. Did you take it?`;
  }

  res.json({
    success: true,
    medicine: med,
    reminderPrompt,
    timestamp: new Date().toISOString()
  });
});

// 9. Reset Demo Data
router.post('/reset', (req, res) => {
  const fresh = store.resetDemo();
  res.json({ success: true, message: 'Store reset to fresh demo state', state: fresh });
});

// 10. Zero-Key Multilingual Neural TTS Audio Proxy (English, Tamil, Hindi, Kannada)
function splitTtsChunks(text, maxLen = 175) {
  const words = String(text || '').trim().split(/\s+/);
  const chunks = [];
  let current = '';
  for (const word of words) {
    if ((current + ' ' + word).trim().length > maxLen) {
      if (current) chunks.push(current.trim());
      current = word;
    } else {
      current = (current + ' ' + word).trim();
    }
  }
  if (current) chunks.push(current.trim());
  return chunks.length ? chunks : [''];
}

router.get('/tts', async (req, res) => {
  const text = String(req.query.text || '').trim();
  const lang = String(req.query.lang || 'en').toLowerCase();
  if (!text) {
    return res.status(400).json({ error: 'Missing text parameter' });
  }

  const tlMap = {
    en: 'en-IN',
    ta: 'ta',
    hi: 'hi',
    kn: 'kn',
  };
  const tl = tlMap[lang] || 'en-IN';

  try {
    const chunks = splitTtsChunks(text, 175);
    const buffers = [];
    for (const chunk of chunks) {
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(chunk)}`;
      const upstream = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          Referer: 'https://translate.google.com/',
        },
      });
      if (!upstream.ok) {
        return res.status(502).json({ error: `Upstream TTS failed (${upstream.status})` });
      }
      const arr = await upstream.arrayBuffer();
      buffers.push(Buffer.from(arr));
    }

    const merged = Buffer.concat(buffers);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.send(merged);
  } catch (err) {
    console.error('[TTS Proxy Error]', err.message);
    return res.status(500).json({ error: 'TTS generation failed' });
  }
});

// -------------------- 11. REAL-TIME UNIFIED APP SYNC & FAMILY AUTH --------------------
router.get('/sync/health', (req, res) => {
  res.json({
    ok: true,
    service: 'VEYA Real-Time Family Care Sync',
    timestamp: new Date().toISOString(),
  });
});

router.post('/sync/auth/register-parent', (req, res) => {
  const result = syncEngine.registerParent(req.body || {});
  if (result.error) {
    return res.status(400).json({ error: result.error });
  }
  res.status(201).json({ success: true, ...result });
});

router.post('/sync/auth/register-caregiver', (req, res) => {
  const result = syncEngine.registerCaregiver(req.body || {});
  if (result.error) {
    return res.status(400).json({ error: result.error });
  }
  res.status(201).json({ success: true, ...result });
});

router.post('/sync/auth/login', (req, res) => {
  const result = syncEngine.loginAccount(req.body || {});
  if (result.error) {
    return res.status(401).json({ error: result.error });
  }
  res.json({ success: true, ...result });
});

router.get('/sync/auth/account/:id', (req, res) => {
  const result = syncEngine.getAccountStatus(req.params.id);
  if (result.error) {
    return res.status(404).json({ error: result.error });
  }
  res.json({ success: true, ...result });
});

router.get('/sync/room/:code', (req, res) => {
  const room = syncEngine.getRoom(req.params.code);
  res.json({ room });
});

router.post('/sync/room/:code/action', (req, res) => {
  const { type, payload = {} } = req.body || {};
  if (!type) {
    return res.status(400).json({ error: 'Missing action type' });
  }
  const result = syncEngine.applyAction(req.params.code, type, payload);
  if (result && result.error) {
    return res.status(result.status || 403).json({ error: result.error, room: result.room });
  }
  res.json({ success: true, ...result });
});

router.post('/sync/room/:code/voice', (req, res) => {
  const { query = '', language = 'en' } = req.body || {};
  if (!String(query).trim()) {
    return res.status(400).json({ error: 'Missing voice query text' });
  }
  const result = syncEngine.processVoiceQuery(req.params.code, query, language);
  res.json({ success: true, ...result });
});

router.get('/sync/room/:code/summary', (req, res) => {
  const summary = syncEngine.generateWhatsappSummary(req.params.code);
  res.json({ summary });
});

module.exports = router;
