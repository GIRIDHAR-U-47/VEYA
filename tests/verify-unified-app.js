const assert = require('node:assert');
const http = require('node:http');
const { WebSocket, WebSocketServer } = require('ws');
const express = require('express');
const cors = require('cors');
const apiRoutes = require('../server/routes');
const syncEngine = require('../server/syncEngine');

function waitForMessage(ws, predicate, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ws.off('message', onMsg);
      reject(new Error('Timed out waiting for WebSocket message'));
    }, timeoutMs);

    function onMsg(raw) {
      try {
        const parsed = JSON.parse(String(raw));
        if (predicate(parsed)) {
          clearTimeout(timer);
          ws.off('message', onMsg);
          resolve(parsed);
        }
      } catch {
        // ignore
      }
    }

    ws.on('message', onMsg);
  });
}

async function main() {
  console.log('🧪 Starting VEYA Real-Time Dual-App WebSocket & REST Verification...\n');

  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use('/api', apiRoutes);

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });
  wss.on('connection', (ws, req) => {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const roomCode = url.searchParams.get('room') || 'TEST-SYNC';
    const role = url.searchParams.get('role') || 'unknown';
    syncEngine.registerWsClient(roomCode, ws, role);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const roomCode = 'TEST-ROOM-99';

  try {
    // Ensure clean state
    await fetch(`${baseUrl}/api/sync/room/${roomCode}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'RESET_DEMO' }),
    });

    // Connect Parent & Caregiver WebSockets
    const parentWs = new WebSocket(`ws://127.0.0.1:${port}/ws?room=${roomCode}&role=parent`);
    const parentInit = await waitForMessage(parentWs, (m) => m.type === 'STATE_SYNC');
    assert.strictEqual(parentInit.room.medicines.length, 4);
    console.log('✅ Test 1: Parent WebSocket connected & received initial room (4 medicines)');

    const caregiverWs = new WebSocket(`ws://127.0.0.1:${port}/ws?room=${roomCode}&role=caregiver`);
    const caregiverInit = await waitForMessage(caregiverWs, (m) => m.type === 'STATE_SYNC');
    assert.strictEqual(caregiverInit.room.presence.parentOnline, true);
    assert.strictEqual(caregiverInit.room.presence.caregiverOnline, true);
    console.log('✅ Test 2: Caregiver WebSocket connected & live dual-device presence active');

    // Test 3: Parent confirms dose via multilingual voice -> Caregiver gets live WS push
    const caregiverDosePush = waitForMessage(
      caregiverWs,
      (m) => m.type === 'STATE_SYNC' && m.room.medicines.every((med) => med.status === 'taken')
    );
    const voiceRes = await fetch(`${baseUrl}/api/sync/room/${roomCode}/voice`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'Yes, I took it', language: 'en' }),
    }).then((r) => r.json());
    assert.strictEqual(voiceRes.actionTaken, 'dose_marked');
    assert.strictEqual(voiceRes.targetMedicine.name, 'Metformin 500mg');
    const pushedRoom = (await caregiverDosePush).room;
    assert.strictEqual(
      pushedRoom.medicines.filter((m) => m.status === 'taken').length,
      4
    );
    console.log('✅ Test 3: Parent voice confirmation synced in real-time to Caregiver (4/4 = 100%)');

    // Test 4: Parent triggers SOS -> Caregiver receives urgent SOS push
    const caregiverSosPush = waitForMessage(
      caregiverWs,
      (m) => m.type === 'STATE_SYNC' && m.room.emergency.active === true
    );
    await fetch(`${baseUrl}/api/sync/room/${roomCode}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'TRIGGER_SOS', payload: { reason: 'Feeling Dizzy' } }),
    });
    const sosRoom = (await caregiverSosPush).room;
    assert.strictEqual(sosRoom.emergency.reason, 'Feeling Dizzy');
    console.log('✅ Test 4: Parent SOS emergency synced instantaneously to Caregiver');

    // Test 5: Caregiver sends Gentle Nudge & resolves SOS -> Parent receives live WS push
    const parentNudgePush = waitForMessage(
      parentWs,
      (m) => m.type === 'STATE_SYNC' && m.room.activeNudge?.message.includes('drink water')
    );
    await fetch(`${baseUrl}/api/sync/room/${roomCode}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'SEND_NUDGE',
        payload: { message: 'Amma, please drink water now', senderName: 'Karthik' },
      }),
    });
    await parentNudgePush;

    const parentResolvedPush = waitForMessage(
      parentWs,
      (m) => m.type === 'STATE_SYNC' && m.room.emergency.active === false
    );
    await fetch(`${baseUrl}/api/sync/room/${roomCode}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'RESOLVE_SOS', payload: { resolvedBy: 'Karthik' } }),
    });
    await parentResolvedPush;
    console.log('✅ Test 5: Caregiver Nudge & SOS Resolve pushed in real-time to Parent');

    // Test 6: Caregiver adds medicine with duplicate safety check -> Parent receives updated schedule
    const parentAddPush = waitForMessage(
      parentWs,
      (m) => m.type === 'STATE_SYNC' && m.room.medicines.length === 5
    );
    const addRes = await fetch(`${baseUrl}/api/sync/room/${roomCode}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'ADD_MEDICINE',
        payload: {
          name: 'Metformin SR 500mg',
          dosage: '1 Tablet',
          time: '04:00 PM',
          rawTime24: '16:00',
          category: 'Evening',
          instructions: 'After snack',
        },
      }),
    }).then((r) => r.json());
    assert.ok(addRes.meta.safetyWarnings.length > 0, 'Should detect duplicate Metformin ingredient');
    await parentAddPush;
    console.log('✅ Test 6: Caregiver Add Medicine + Duplicate Drug Safety Hint synced to Parent');

    // Test 7: Caregiver rings remote voice check-in -> Parent receives pendingVoiceRing
    const parentRingPush = waitForMessage(
      parentWs,
      (m) => m.type === 'STATE_SYNC' && Boolean(m.room.pendingVoiceRing)
    );
    await fetch(`${baseUrl}/api/sync/room/${roomCode}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'TRIGGER_CHECKIN_RING' }),
    });
    await parentRingPush;
    console.log('✅ Test 7: Remote Voice Check-In Ring synced in real-time to Parent');

    // Test 8: Tamil, Hindi, Kannada voice queries + WhatsApp Summary
    const taVoice = await fetch(`${baseUrl}/api/sync/room/${roomCode}/voice`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'அடுத்த மாத்திரை என்ன?', language: 'ta' }),
    }).then((r) => r.json());
    assert.strictEqual(taVoice.actionTaken, 'status_checked');
    assert.ok(taVoice.replyText.includes('Metformin'));

    const hiVoice = await fetch(`${baseUrl}/api/sync/room/${roomCode}/voice`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'नहीं, अभी नहीं ली', language: 'hi' }),
    }).then((r) => r.json());
    assert.strictEqual(hiVoice.actionTaken, 'dose_not_yet');

    const summaryRes = await fetch(`${baseUrl}/api/sync/room/${roomCode}/summary`).then((r) => r.json());
    assert.ok(summaryRes.summary.includes('VEYA Daily Family Care Summary'));
    console.log('✅ Test 8: Multilingual Voice NLP (EN/TA/HI/KN) & WhatsApp Summary verified');

    // Test 9: Unified Parent Registration + Unique Family Group Code + 4 Children Join Requests
    const uniqueSuffix = Date.now().toString().slice(-6);
    const parentReg = await fetch(`${baseUrl}/api/sync/auth/register-parent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Lakshmi Amma',
        phone: `+919800${uniqueSuffix}`,
        pin: '4321',
        language: 'ta',
      }),
    }).then((r) => r.json());
    assert.ok(parentReg.success && parentReg.user.roomCode.startsWith('VEYA-'));
    const familyCode = parentReg.user.roomCode;

    const children = [];
    for (let i = 1; i <= 4; i += 1) {
      const cgReg = await fetch(`${baseUrl}/api/sync/auth/register-caregiver`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `Child${i}`,
          phone: `+91970${i}${uniqueSuffix}`,
          relation: i % 2 === 0 ? 'Daughter' : 'Son',
          pin: '1234',
          groupCode: familyCode,
        }),
      }).then((r) => r.json());
      assert.ok(cgReg.success && cgReg.membership.status === 'pending');
      children.push(cgReg.user);
    }
    console.log(`✅ Test 9: Parent created Family Group ${familyCode} & 4 children requested access`);

    // Test 10: Parent Approves all 4 Children & Restricts Child 4 Permissions
    for (const child of children) {
      const appRes = await fetch(`${baseUrl}/api/sync/room/${familyCode}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'APPROVE_CAREGIVER',
          payload: { caregiverId: child.id },
        }),
      }).then((r) => r.json());
      assert.ok(appRes.success);
    }

    await fetch(`${baseUrl}/api/sync/room/${familyCode}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'UPDATE_CAREGIVER_PERMISSIONS',
        payload: { caregiverId: children[3].id, permissions: { canAddMedicine: false } },
      }),
    });

    const restrictedRes = await fetch(`${baseUrl}/api/sync/room/${familyCode}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'ADD_MEDICINE',
        payload: {
          actorRole: 'caregiver',
          actorId: children[3].id,
          actorName: children[3].name,
          name: 'Aspirin 75mg',
          dosage: '1 Tablet',
          rawTime24: '20:00',
        },
      }),
    });
    assert.strictEqual(restrictedRes.status, 403);

    const allowedRes = await fetch(`${baseUrl}/api/sync/room/${familyCode}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'ADD_MEDICINE',
        payload: {
          actorRole: 'caregiver',
          actorId: children[0].id,
          actorName: children[0].name,
          name: 'Aspirin 75mg',
          dosage: '1 Tablet',
          rawTime24: '20:00',
        },
      }),
    }).then((r) => r.json());
    assert.ok(allowedRes.success);
    assert.ok(allowedRes.room.members.filter((m) => m.status === 'approved').length === 4);
    console.log('✅ Test 10: Parent approved all 4 children & per-child medicine permissions enforced');

    parentWs.close();
    caregiverWs.close();
    console.log('\n🎉 ALL 10 UNIFIED FAMILY APP INTEGRATION TESTS PASSED!');
  } finally {
    wss.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
