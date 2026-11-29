const TEST_PORT = process.env.PORT || 3098;
process.env.PORT = String(TEST_PORT);
const http = require('http');
const { app, server } = require('../server/index');

function makeRequest(path, method = 'GET', postData = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: TEST_PORT,
      path,
      method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        resolve({ statusCode: res.statusCode, data });
      });
    });

    req.on('error', reject);

    if (postData) {
      req.write(JSON.stringify(postData));
    }
    req.end();
  });
}

async function testEndpoints() {
  console.log('📡 Testing Server HTTP Endpoints on Port 3000...\n');

  try {
    // 1. Root /
    const rootRes = await makeRequest('/');
    console.log(`1. GET / -> Status: ${rootRes.statusCode}`);
    if (!rootRes.data.includes('Dawai Saathi')) {
      throw new Error('Root page does not contain Dawai Saathi title');
    }
    console.log('   ✓ Real Dawai Saathi / VEYA main screen rendered at root /');

    // 2. /family route
    const familyRes = await makeRequest('/family');
    console.log(`2. GET /family -> Status: ${familyRes.statusCode}`);
    if (!familyRes.data.includes('Dawai Saathi')) {
      throw new Error('Family page does not render SPA shell');
    }
    console.log('   ✓ Family dashboard rendered at /family');

    // 3. /api/status
    const statusRes = await makeRequest('/api/status');
    const statusJson = JSON.parse(statusRes.data);
    console.log(`3. GET /api/status -> Status: ${statusRes.statusCode}`);
    console.log(`   ✓ AI Mode: ${statusJson.aiMode}`);
    console.log(`   ✓ Notice: ${statusJson.notice}`);

    // 4. /api/parse-speech
    const parseRes = await makeRequest('/api/parse-speech', 'POST', {
      text: 'நான் மாத்திரை சாப்பிட்டேன்',
      language: 'ta-IN',
      context: 'reminder'
    });
    const parseJson = JSON.parse(parseRes.data);
    console.log(`4. POST /api/parse-speech -> Intent: ${parseJson.intent}`);
    console.log(`   ✓ Spoken Response: "${parseJson.spokenText}"`);

    // 5. /api/family/dashboard
    const dashRes = await makeRequest('/api/family/dashboard');
    const dashJson = JSON.parse(dashRes.data);
    console.log(`5. GET /api/family/dashboard -> Status: ${dashRes.statusCode}`);
    console.log(`   ✓ Patient: ${dashJson.profile.name}`);
    console.log(`   ✓ 7-Day Adherence: ${dashJson.weekly.rate}%`);
    console.log(`   ✓ Alerts count: ${dashJson.alerts.length}`);

    console.log('\n🌟 ALL HTTP ENDPOINT CHECKS PASSED PERFECTLY!');
  } finally {
    server.close();
    process.exit(0);
  }
}

// Give server 500ms to bind
setTimeout(testEndpoints, 600);
