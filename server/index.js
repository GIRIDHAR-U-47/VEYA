require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const apiRoutes = require('./routes');

const app = express();
const PORT = process.env.PORT || 3000;
const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_key_here');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve built frontend assets from /dist if present, otherwise /public
const fs = require('fs');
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

// Start Express Server
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log('================================================================');
  console.log('  👵 VEYA - Voice-First Medicine Companion for Elders in India  ');
  console.log('================================================================');
  console.log(`  🌐 Server running at: http://localhost:${PORT}`);
  console.log(`  📱 Elder Voice Screen: http://localhost:${PORT}/`);
  console.log(`  👨‍👩‍👧 Family Dashboard:  http://localhost:${PORT}/family`);
  console.log('----------------------------------------------------------------');
  if (hasGeminiKey) {
    console.log('  ✨ AI Engine: Google Gemini API (Live Key Active)');
  } else {
    console.log('  🛡️ AI Engine: Offline Multilingual Rule Engine (Zero-Key Active)');
    console.log('     [NOTE] GEMINI_API_KEY not set -> Running in 100% offline mode.');
    console.log('     Tamil, Hindi, Telugu, and Indian English are fully supported!');
  }
  console.log('================================================================\n');
});

process.on('uncaughtException', (err) => {
  console.error('[Uncaught Exception]', err);
});

process.on('unhandledRejection', (reason) => {
  console.error('[Unhandled Rejection]', reason);
});

module.exports = { app, server };
