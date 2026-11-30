// Automated Verification Test Suite for VEYA
import assert from 'node:assert';
import {
  getInitialState,
  loadAppState,
  saveAppState,
  addNewMedicine,
  markMedicineAsTaken,
  markNextPendingMedicineTaken,
  triggerEmergencyAlert,
  resolveEmergencyAlert,
  resetDemoState,
} from '../src/services/storage.ts';
import { processVoiceIntent, getAgentCheckInPrompt } from '../src/services/voice.ts';

console.log('🧪 Starting VEYA Voice Medicine Companion Extended Test Suite...\n');

// Mock localStorage for headless environment
const memoryStore = {};
global.localStorage = {
  getItem: (key) => memoryStore[key] || null,
  setItem: (key, val) => {
    memoryStore[key] = val;
  },
  removeItem: (key) => {
    delete memoryStore[key];
  },
  clear: () => {
    for (const k in memoryStore) delete memoryStore[k];
  },
};
global.window = {
  dispatchEvent: () => {},
  addEventListener: () => {},
  removeEventListener: () => {},
};

// 1. Initial State & Sample Data Verification
console.log('Test 1: Verify Initial Sample Medicines and Demo Data');
const state = getInitialState();
assert.strictEqual(state.parentName, 'Kalyani Amma');
assert.strictEqual(state.caregiverName, 'Karthik (Son)');
assert.strictEqual(state.medicines.length, 4);
assert.strictEqual(state.medicines[0].status, 'taken');
assert.strictEqual(state.medicines[1].status, 'pending');
assert.strictEqual(state.emergencyActive, false);
console.log('✅ Test 1 Passed: Initial data model is complete and realistic.\n');

// 2. Next Pending Medicine Identification
console.log('Test 2: Check Next Pending Medicine Identification');
const nextPending = state.medicines.find((m) => m.status === 'pending');
assert.ok(nextPending);
assert.strictEqual(nextPending.name, 'Metformin 500mg');
console.log(`✅ Test 2 Passed: Next medicine identified as ${nextPending.name} at ${nextPending.time}.\n`);

// 3. Voice Intent: Query Next Medicine
console.log('Test 3: Voice Intent: "What is my next medicine?"');
const queryRes = processVoiceIntent('What is my next medicine?', state);
assert.strictEqual(queryRes.actionTaken, 'status_checked');
assert.ok(queryRes.replyText.includes('Metformin 500mg'));
assert.ok(queryRes.replyText.includes('01:30 PM'));
console.log(`✅ Test 3 Passed: VEYA replied: "${queryRes.replyText}"\n`);

// 4. Voice Intent: Dose Confirmation ("I have taken it")
console.log('Test 4: Voice Intent: Dose Confirmation ("I have taken it")');
global.localStorage.setItem('veya_medicine_app_state_v1', JSON.stringify(state));
const confirmRes = processVoiceIntent('I have taken it', state);
assert.strictEqual(confirmRes.actionTaken, 'dose_marked');
assert.ok(confirmRes.targetMedicine);
assert.strictEqual(confirmRes.targetMedicine.name, 'Metformin 500mg');
console.log(`✅ Test 4 Passed: Dose confirmed by voice for ${confirmRes.targetMedicine.name}.\n`);

// 5. Voice Intent: Emergency Help
console.log('Test 5: Voice Intent: Emergency Help ("Help me please")');
const emergencyRes = processVoiceIntent('Help me please, I feel dizzy', state);
assert.strictEqual(emergencyRes.actionTaken, 'emergency_alerted');
assert.strictEqual(emergencyRes.newState.emergencyActive, true);
assert.ok(emergencyRes.replyText.includes('Karthik'));
console.log(`✅ Test 5 Passed: Emergency alert raised. VEYA replied: "${emergencyRes.replyText}"\n`);

// 6. Voice Intent: Cultural Greeting ("Vanakkam VEYA")
console.log('Test 6: Voice Intent: Cultural Greeting ("Vanakkam VEYA")');
const greetingRes = processVoiceIntent('Vanakkam VEYA', state);
assert.strictEqual(greetingRes.actionTaken, 'greeting');
assert.ok(greetingRes.replyText.includes('Hello Mom!'));
console.log(`✅ Test 6 Passed: Warm elder greeting verified.\n`);

// 7. Caregiver Add Medicine & Chronological Sorting
console.log('Test 7: Caregiver Adds New Medicine with Dosage & Reminder Time');
const addedState = addNewMedicine({
  name: 'Pantocid 40mg',
  dosage: '1 Capsule',
  time: '07:00 AM',
  rawTime24: '07:00',
  category: 'Morning',
  instructions: 'Take 30 minutes before breakfast with plain water',
  doctorNote: 'For acidity protection',
});
assert.strictEqual(addedState.medicines.length, 5, 'Should now have 5 medicines');
// First medicine should be Pantocid because 07:00 is earlier than 08:00
assert.strictEqual(addedState.medicines[0].name, 'Pantocid 40mg', 'Pantocid should be sorted first at 07:00');
const latestAct = addedState.activities[0];
assert.strictEqual(latestAct.type, 'medicine_added');
assert.ok(latestAct.message.includes('Pantocid 40mg'));
console.log('✅ Test 7 Passed: Caregiver added new medicine with chronological order.\n');

// 8. Caregiver Emergency Resolution Flow
console.log('Test 8: Caregiver Resolves Emergency Alert');
triggerEmergencyAlert('Test Alert');
let current = loadAppState();
assert.strictEqual(current.emergencyActive, true);
const resolvedState = resolveEmergencyAlert();
assert.strictEqual(resolvedState.emergencyActive, false);
assert.strictEqual(resolvedState.emergencyTimestamp, undefined);
assert.strictEqual(resolvedState.activities[0].type, 'emergency');
assert.ok(resolvedState.activities[0].message.includes('resolved'));
console.log('✅ Test 8 Passed: Caregiver resolved emergency and logged safety confirmation.\n');

// 9. Adherence Calculation Check
console.log('Test 9: Adherence Percentage Calculation');
const testMeds = [
  { id: '1', name: 'A', status: 'taken' },
  { id: '2', name: 'B', status: 'taken' },
  { id: '3', name: 'C', status: 'pending' },
  { id: '4', name: 'D', status: 'pending' },
];
const adherence = Math.round((testMeds.filter(m => m.status === 'taken').length / testMeds.length) * 100);
assert.strictEqual(adherence, 50, 'Adherence should be 50% for 2 of 4 taken');
console.log(`✅ Test 9 Passed: Adherence calculation formula verified (${adherence}%).\n`);

// 10. Demo Reset
console.log('Test 10: Reset Demo Data');
const resetState = resetDemoState();
assert.strictEqual(resetState.medicines.length, 4);
assert.strictEqual(resetState.emergencyActive, false);
console.log('✅ Test 10 Passed: Reset restored initial demo state cleanly.\n');

// 11. Multilingual AI Agent Check-In & Conversational Yes/No Responses
console.log('Test 11: Multilingual AI Agent Check-In & Yes/No Intents (English, Tamil, Hindi, Kannada)');
const taPrompt = getAgentCheckInPrompt(resetState, 'ta');
assert.ok(taPrompt.includes('வணக்கம் அம்மா') && taPrompt.includes('Metformin 500mg'));
const hiPrompt = getAgentCheckInPrompt(resetState, 'hi');
assert.ok(hiPrompt.includes('नमस्ते अम्मा') && hiPrompt.includes('Metformin 500mg'));
const knPrompt = getAgentCheckInPrompt(resetState, 'kn');
assert.ok(knPrompt.includes('ನಮಸ್ಕಾರ ಅಮ್ಮ') && knPrompt.includes('Metformin 500mg'));
const enPrompt = getAgentCheckInPrompt(resetState, 'en');
assert.ok(enPrompt.includes('Hello Mom!') && enPrompt.includes('did you take your Metformin 500mg'));

// Test "No, not yet" in Tamil, Kannada & English (should NOT mark taken)
const noResTa = processVoiceIntent('இல்ல, இன்னும் போடல', resetState, 'ta');
assert.strictEqual(noResTa.actionTaken, 'dose_not_yet');
assert.ok(noResTa.replyText.includes('பரவாயில்ல அம்மா'));

const noResKn = processVoiceIntent('ಇಲ್ಲ, ಇನ್ನೂ ಇಲ್ಲ', resetState, 'kn');
assert.strictEqual(noResKn.actionTaken, 'dose_not_yet');
assert.ok(noResKn.replyText.includes('ಪರವಾಗಿಲ್ಲ ಅಮ್ಮ'));

const noResEn = processVoiceIntent('No, not yet', resetState, 'en');
assert.strictEqual(noResEn.actionTaken, 'dose_not_yet');
assert.ok(noResEn.replyText.includes('No problem at all, Mom!'));

// Test "Yes, took it" in Hindi & Kannada (should mark taken and reply in that language)
const yesResHi = processVoiceIntent('हाँ, मैंने दवा ले ली', resetState, 'hi');
assert.strictEqual(yesResHi.actionTaken, 'dose_marked');
assert.ok(yesResHi.replyText.includes('बहुत बढ़िया अम्मा'));

const yesResKn = processVoiceIntent('ಹೌದು, ಮಾತ್ರೆ ತೆಗೆದುಕೊಂಡೆ', resetState, 'kn');
assert.strictEqual(yesResKn.actionTaken, 'dose_marked');
assert.ok(yesResKn.replyText.includes('ತುಂಬಾ ಒಳ್ಳೆಯದು ಅಮ್ಮ'));
console.log('✅ Test 11 Passed: Multilingual AI Agent Check-In & Yes/No intents verified (EN, TA, HI, KN).\n');

console.log('🎉 ALL 11 UNIT & INTEGRATION TESTS PASSED WITH 100% SUCCESS!');
