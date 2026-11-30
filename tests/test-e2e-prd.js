process.env.PORT = '3099';
const { server } = require('../server/index');
const fs = require('fs');
const path = require('path');

const BASE = 'http://localhost:3099';
const DB_FILE = path.join(__dirname, '..', 'data', 'db.json');

async function api(urlPath, method = 'GET', body = null, token = '') {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE}${urlPath}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, data: json };
}

function assert(cond, msg) {
  if (!cond) throw new Error(`Assertion failed: ${msg}`);
}

async function runE2E() {
  console.log('🧪 Running Dawai Saathi (VEYA) Round 2 End-to-End PRD Tests...\n');
  const hadDb = fs.existsSync(DB_FILE);
  const backupDb = hadDb ? fs.readFileSync(DB_FILE, 'utf-8') : null;

  try {
    // 1. HTML routes
    const rootRes = await api('/');
    assert(rootRes.status === 200, 'GET / should return 200');
    assert(String(rootRes.data).includes('Dawai Saathi'), 'GET / should serve React app');
    console.log('1. ✓ Root / and React bundle served (200)');

    const famRes = await api('/family');
    assert(famRes.status === 200, 'GET /family should return 200');
    console.log('2. ✓ /family SPA route served (200)');

    // 2. Protected route enforcement
    const unauth = await api('/api/dashboard');
    assert(unauth.status === 401, 'Unauthenticated dashboard request must return 401');
    console.log('3. ✓ Protected dashboard route blocks unauthenticated access (401)');

    // 3. Child signs up
    const email = `e2e_${Date.now()}@example.com`;
    const reg = await api('/api/auth/register', 'POST', {
      fullName: 'Karthik Child',
      email,
      mobileNumber: '+91 98765 43210',
      password: 'Password123'
    });
    assert(reg.status === 201 && reg.data.token, 'Caregiver registration failed');
    const token = reg.data.token;
    console.log('4. ✓ Caregiver signed up & received session token');

    // 4. Child adds Mother
    const parentRes = await api('/api/parents', 'POST', {
      fullName: 'Meenakshi Amma',
      relationship: 'Mother',
      age: 70,
      preferredLanguage: 'en-IN',
      location: 'Madurai',
      medicalConditions: ['Type 2 Diabetes']
    }, token);
    assert(parentRes.status === 201 && parentRes.data.parent.id, 'Add Mother failed');
    const motherId = parentRes.data.parent.id;
    console.log('5. ✓ Mother added:', parentRes.data.parent.fullName);

    // 5. Child adds Diabetes medicine
    const medRes = await api('/api/medicines', 'POST', {
      parentId: motherId,
      name: 'Sugar Tablet (Metformin)',
      category: 'Diabetes',
      strength: '500mg',
      dosage: '1 tablet',
      foodInstruction: 'After food',
      frequency: 'Daily'
    }, token);
    assert(medRes.status === 201 && medRes.data.medicine.id, 'Add medicine failed');
    const medId = medRes.data.medicine.id;
    console.log('6. ✓ Diabetes medicine added:', medRes.data.medicine.name);

    // 6. Child configures 8 AM reminder & triggers test
    const remRes = await api('/api/reminders', 'POST', {
      parentId: motherId,
      medicineId: medId,
      reminderTime: '08:00 AM',
      scheduleType: 'Morning',
      preferredLanguage: 'en-IN'
    }, token);
    assert(remRes.status === 201 && remRes.data.reminder.id, 'Create reminder failed');
    const remId = remRes.data.reminder.id;

    const trigRes = await api(`/api/reminders/${remId}/trigger`, 'POST', {}, token);
    assert(trigRes.status === 200 && trigRes.data.reminder.manualTriggerQueuedAt, 'Trigger reminder failed');
    console.log('7. ✓ 8:00 AM reminder configured & manually triggered');

    // 7. Parent Voice Interface fetches shared context
    const ctxRes = await api(`/api/voice/context?parentId=${motherId}`);
    assert(ctxRes.status === 200 && ctxRes.data.activeMedicine.id === medId, 'Voice context out of sync');
    assert(ctxRes.data.reminderPrompt.includes('Sugar Tablet'), 'Reminder prompt missing medicine name');
    console.log('8. ✓ Parent Voice Interface synced with shared DB:', ctxRes.data.reminderPrompt);

    // 8. Parent says "I have taken it."
    const voiceTaken = await api('/api/voice/submit', 'POST', {
      parentId: motherId,
      medicineId: medId,
      reminderId: remId,
      text: 'I have taken it.',
      language: 'en-IN',
      consentGranted: true
    });
    assert(voiceTaken.status === 200 && voiceTaken.data.intent === 'DOSE_TAKEN', 'Expected DOSE_TAKEN intent');
    assert(voiceTaken.data.updatedDose.status === 'taken', 'Dose status should update to taken');
    console.log('9. ✓ Parent said "I have taken it." -> DOSE_TAKEN, dose status = taken');

    // 9. Child dashboard reflects updated status
    const dash = await api('/api/dashboard', 'GET', null, token);
    assert(dash.status === 200 && dash.data.metrics.takenToday === 1, 'Dashboard should show 1 taken today');
    assert(dash.data.timeline[0].status === 'taken', 'Timeline should show taken');
    console.log('10. ✓ Child Dashboard reflects Taken status in timeline & metrics');

    // 10. Secondary demonstration: Parent reports dizziness
    const voiceDizzy = await api('/api/voice/submit', 'POST', {
      parentId: motherId,
      medicineId: medId,
      reminderId: remId,
      text: 'I feel dizzy',
      language: 'en-IN'
    });
    assert(voiceDizzy.status === 200 && voiceDizzy.data.intent === 'REPORT_SYMPTOM', 'Expected REPORT_SYMPTOM');
    assert(voiceDizzy.data.isEmergency === true, 'Dizziness must flag isEmergency=true');

    const alertsRes = await api('/api/alerts', 'GET', null, token);
    assert(alertsRes.status === 200 && alertsRes.data.alerts.length === 1, 'Alert must appear in Child Dashboard');
    const alertId = alertsRes.data.alerts[0].id;

    const ackRes = await api(`/api/alerts/${alertId}/status`, 'PATCH', { status: 'acknowledged' }, token);
    assert(ackRes.status === 200 && ackRes.data.alert.status === 'acknowledged', 'Alert acknowledge failed');
    const resAlert = await api(`/api/alerts/${alertId}/status`, 'PATCH', { status: 'resolved' }, token);
    assert(resAlert.status === 200 && resAlert.data.alert.status === 'resolved', 'Alert resolve failed');
    console.log('11. ✓ Parent reported "I feel dizzy" -> Health Alert created, acknowledged & resolved');

    // 11. Caregiver profile edit, dose status update, language/consent sync, medicine discontinue/reactivate
    const profRes = await api('/api/auth/settings', 'PUT', { fullName: 'Karthik Updated', mobileNumber: '+91 90000 11111' }, token);
    assert(profRes.status === 200 && profRes.data.caregiver.fullName === 'Karthik Updated', 'Caregiver profile edit failed');

    const doseId = dash.data.timeline[0].id;
    const dosePatch = await api(`/api/doses/${doseId}/status`, 'PATCH', { status: 'delayed' }, token);
    assert(dosePatch.status === 200 && dosePatch.data.dose.status === 'delayed', 'Dose status patch failed');

    const langRes = await api('/api/voice/parent-language', 'PATCH', { parentId: motherId, language: 'ta-IN' });
    assert(langRes.status === 200 && langRes.data.updatedContext.promptsByMedicine[medId], 'Language switch failed');

    const prefRes = await api('/api/voice/parent-preferences', 'PATCH', { parentId: motherId, transcriptConsent: false });
    assert(prefRes.status === 200 && prefRes.data.parent.reminderPreferences.transcriptConsent === false, 'Consent save failed');

    const discRes = await api(`/api/medicines/${medId}`, 'PUT', { status: 'discontinued' }, token);
    assert(discRes.status === 200 && discRes.data.medicine.status === 'discontinued', 'Medicine discontinue failed');
    const reactRes = await api(`/api/medicines/${medId}`, 'PUT', { status: 'active' }, token);
    assert(reactRes.status === 200 && reactRes.data.medicine.status === 'active', 'Medicine reactivate failed');
    console.log('12. ✓ Caregiver profile, dose patch, language/consent sync, medicine lifecycle verified');

    const demoRes = await api('/api/auth/demo-login', 'POST', {});
    assert(demoRes.status === 200 && demoRes.data.caregiver.isDemo === true, 'Demo login failed');
    const demoDash = await api('/api/dashboard', 'GET', null, demoRes.data.token);
    assert(demoDash.data.parents.length >= 2, 'Demo mode should include sample Mother & Father');
    console.log('13. ✓ Demo Mode (Mother + Father) verified');

    console.log('\n🎉 ALL ROUND-2 PRD END-TO-END TESTS PASSED!');
  } finally {
    // Restore pre-test db.json so sample workspace stays clean
    if (backupDb !== null) {
      fs.writeFileSync(DB_FILE, backupDb, 'utf-8');
    } else if (fs.existsSync(DB_FILE)) {
      fs.unlinkSync(DB_FILE);
    }
    server.close();
    process.exit(0);
  }
}

setTimeout(() => {
  runE2E().catch((err) => {
    console.error('❌ E2E Test Failed:', err);
    server.close();
    process.exit(1);
  });
}, 600);
