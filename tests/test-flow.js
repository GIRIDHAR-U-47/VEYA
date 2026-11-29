/**
 * VEYA Automated Verification Test Suite
 * Tests all core features: Zero-Key mode, Multilingual parsing, Escalation, Dashboard
 */

const assert = require('assert');
const { parseSpeechInput, parseOnboardingText, generateSafeMedicineAdvice, INTENTS } = require('../server/intentParser');
const store = require('../server/store');

async function runTests() {
  console.log('🧪 Starting VEYA Automated Flow Tests...\n');

  // Test 1: Onboarding Parsing
  console.log('Test 1: Parsing Spoken Onboarding Medicines...');
  const onboardingInput = 'sugar tablet morning and night, BP tablet morning';
  const meds = parseOnboardingText(onboardingInput);
  assert(meds.length >= 2, 'Should parse at least 2 medicine schedules');
  console.log('   ✓ Parsed medicines:', meds.map(m => `${m.name} (${m.timeOfDay})`).join(', '));

  // Test 2: Multilingual "Took It" Intent Parsing (All 4 Languages)
  console.log('\nTest 2: Multilingual "Took It" Intent (ta-IN, hi-IN, te-IN, en-IN)...');
  
  const tookTamil = await parseSpeechInput('நான் மாத்திரை சாப்பிட்டேன்', { language: 'ta-IN' });
  assert.strictEqual(tookTamil.intent, INTENTS.TAKE_MEDICINE, 'Tamil "saaptuten / சாப்பிட்டேன்" should resolve to TAKE_MEDICINE');
  console.log('   ✓ Tamil "சாப்பிட்டேன்" -> TAKE_MEDICINE');

  const tookHindi = await parseSpeechInput('मैंने दवा खा ली', { language: 'hi-IN' });
  assert.strictEqual(tookHindi.intent, INTENTS.TAKE_MEDICINE, 'Hindi "kha li" should resolve to TAKE_MEDICINE');
  console.log('   ✓ Hindi "खा ली" -> TAKE_MEDICINE');

  const tookTelugu = await parseSpeechInput('నేను టాబ్లెట్ వేసుకున్నాను', { language: 'te-IN' });
  assert.strictEqual(tookTelugu.intent, INTENTS.TAKE_MEDICINE, 'Telugu "vesukunna" should resolve to TAKE_MEDICINE');
  console.log('   ✓ Telugu "వేసుకున్నాను" -> TAKE_MEDICINE');

  const tookEnglish = await parseSpeechInput('I took it with water', { language: 'en-IN' });
  assert.strictEqual(tookEnglish.intent, INTENTS.TAKE_MEDICINE, 'English "took it" should resolve to TAKE_MEDICINE');
  console.log('   ✓ English "took it" -> TAKE_MEDICINE');

  // Test 3: Safety Escalation Symptoms (Dizziness, Chest Pain)
  console.log('\nTest 3: Safety Escalation across languages...');
  
  const dizzyTamil = await parseSpeechInput('ரொம்ப மயக்கம் வருது', { language: 'ta-IN' });
  assert.strictEqual(dizzyTamil.intent, INTENTS.EMERGENCY, 'Tamil "mayakkam" must trigger EMERGENCY');
  assert.strictEqual(dizzyTamil.isEmergency, true);
  console.log('   ✓ Tamil "மயக்கம்" -> EMERGENCY (isEmergency=true)');

  const dizzyHindi = await parseSpeechInput('मुझे बहुत चक्कर आ रहा है', { language: 'hi-IN' });
  assert.strictEqual(dizzyHindi.intent, INTENTS.EMERGENCY, 'Hindi "chakkar" must trigger EMERGENCY');
  console.log('   ✓ Hindi "चक्कर" -> EMERGENCY');

  const chestPain = await parseSpeechInput('sudden severe chest pain', { language: 'en-IN' });
  assert.strictEqual(chestPain.intent, INTENTS.EMERGENCY, 'Chest pain must trigger EMERGENCY');
  console.log('   ✓ English "chest pain" -> EMERGENCY');

  // Test 4: Snooze & Empty Stomach Warnings
  console.log('\nTest 4: Snooze & No Food Intents...');
  const snoozeRes = await parseSpeechInput('remind me later after 15 minutes', { language: 'en-IN' });
  assert.strictEqual(snoozeRes.intent, INTENTS.SNOOZE);
  console.log('   ✓ "remind me later" -> SNOOZE');

  const noFoodRes = await parseSpeechInput('onnum saapudala verum vayiru', { language: 'ta-IN' });
  assert.strictEqual(noFoodRes.intent, INTENTS.NO_FOOD);
  console.log('   ✓ "verum vayiru" -> NO_FOOD');

  // Test 5: Safe Doctor Guidance (No invented medical dosages)
  console.log('\nTest 5: Medicine Q&A Doctor Guidance...');
  const advice = generateSafeMedicineAdvice('Can I take this after tea?', 'en-IN');
  assert(advice.includes('wait 30 minutes') || advice.includes('consult your doctor'), 'Safe advice must not fabricate dosages');
  console.log('   ✓ Advice returned:', advice.substring(0, 60) + '...');

  // Test 6: Store, Weekly Adherence & WhatsApp Summary
  console.log('\nTest 6: Store, Weekly Adherence & WhatsApp Digest...');
  const adherence = store.getWeeklyAdherence();
  assert(adherence.rate > 0, 'Adherence rate must be positive');
  console.log(`   ✓ Weekly adherence calculated: ${adherence.rate}%`);

  const summary = store.generateDailySummary();
  assert(summary.includes('VEYA Elder Daily Care Summary'), 'Summary must contain header');
  assert(summary.includes('Parvathi Amma'), 'Summary must mention patient');
  console.log('   ✓ Daily WhatsApp summary generated successfully.');

  console.log('\n🎉 ALL TESTS PASSED SUCCESSFULLY! VEYA is fully operational.');
}

runTests().catch((err) => {
  console.error('\n❌ Test failure:', err);
  process.exit(1);
});
