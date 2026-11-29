require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const apiRoutes = require('./routes');

const app = express();
const PORT = process.env.PORT || 3000;
const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_key_here');

// Middleware
app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve uploaded prescriptions & parent photos
const uploadsPath = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsPath)) fs.mkdirSync(uploadsPath, { recursive: true });
app.use('/uploads', express.static(uploadsPath));

// Mount REST API
app.use('/api', apiRoutes);

// Serve built React frontend (dist/) or fallback to public/
const distPath = path.join(__dirname, '..', 'dist');
const publicPath = path.join(__dirname, '..', 'public');
const staticDir = fs.existsSync(path.join(distPath, 'index.html')) ? distPath : publicPath;

app.use(express.static(staticDir));

// SPA fallback for React Router routes (/family, /login, /signup, /parent, etc.)
app.get('*', (req, res) => {
  res.sendFile(path.join(staticDir, 'index.html'));
});

// Start Express Server
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log('================================================================');
  console.log('  Dawai Saathi (VEYA) - Voice-First Medicine Companion');
  console.log('================================================================');
  console.log(`  Server running at:     http://localhost:${PORT}`);
  console.log(`  Parent Voice Screen:   http://localhost:${PORT}/`);
  console.log(`  Family Care Dashboard: http://localhost:${PORT}/family`);
  console.log(`  Static Bundle:         ${staticDir}`);
  console.log('----------------------------------------------------------------');
  if (hasGeminiKey) {
    console.log('  AI Engine: Google Gemini API (Live Key Active)');
  } else {
    console.log('  AI Engine: Offline Multilingual Rule Engine (Zero-Key Active)');
  }
  console.log('================================================================\n');
});

module.exports = { app, server };
