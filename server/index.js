require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');
const apiRoutes = require('./routes');
const syncEngine = require('./syncEngine');

const app = express();
const PORT = process.env.PORT || 3000;
const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_key_here');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve built frontend assets from /dist if present, otherwise /public
const distPath = path.join(__dirname, '..', 'dist');
const publicPath = path.join(__dirname, '..', 'public');
const staticPath = fs.existsSync(distPath) ? distPath : publicPath;
app.use(express.static(staticPath));

// Mount REST API
app.use('/api', apiRoutes);

// Explicit routes for single-page navigations
app.get(['/family', '/caregiver'], (req, res) => {
  if (fs.existsSync(path.join(distPath, 'index.html'))) {
    res.redirect('/#caregiver');
  } else {
    res.sendFile(path.join(publicPath, 'family.html'));
  }
});

app.get('/', (req, res) => {
  res.sendFile(path.join(staticPath, 'index.html'));
});

// Fallback for any other route to main screen
app.get('*', (req, res) => {
  res.sendFile(path.join(staticPath, 'index.html'));
});

// Start Express + WebSocket Server (skip binding port in serverless environments like Vercel)
let server = null;
let wss = null;
if (!process.env.VERCEL) {
  server = http.createServer(app);
  wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      const roomCode = url.searchParams.get('room') || 'VEYA-101';
      const role = url.searchParams.get('role') || 'unknown';
      syncEngine.registerWsClient(roomCode, ws, role);

      ws.on('message', (raw) => {
        try {
          const msg = JSON.parse(String(raw));
          if (msg.type === 'PING') {
            ws.send(JSON.stringify({ type: 'PONG', timestamp: Date.now() }));
          } else if (msg.type === 'ACTION' && msg.actionType) {
            syncEngine.applyAction(roomCode, msg.actionType, msg.payload || {});
          }
        } catch {
          // ignore malformed messages
        }
      });
    } catch (err) {
      console.warn('[VEYA WS] Connection setup error:', err.message);
    }
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log('================================================================');
    console.log('  👵 VEYA - Voice-First Medicine Companion & Dual-App Sync API   ');
    console.log('================================================================');
    console.log(`  🌐 Server running at: http://localhost:${PORT}`);
    console.log(`  🔌 Real-time WS at:   ws://localhost:${PORT}/ws`);
    console.log(`  📱 Elder Voice Screen: http://localhost:${PORT}/`);
    console.log(`  👨‍👩‍👧 Family Dashboard:  http://localhost:${PORT}/family`);
    console.log('----------------------------------------------------------------');
    if (hasGeminiKey) {
      console.log('  ✨ AI Engine: Google Gemini API (Live Key Active)');
    } else {
      console.log('  🛡️ AI Engine: Offline Multilingual Rule Engine (Zero-Key Active)');
      console.log('     [NOTE] GEMINI_API_KEY not set -> Running in 100% offline mode.');
      console.log('     English, Tamil, Hindi, and Kannada are fully supported!');
    }
    console.log('================================================================\n');
  });
}

module.exports = { app, server, wss };
