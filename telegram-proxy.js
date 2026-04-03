// Telegram Proxy Server with CORS support
require('dotenv').config();
const express = require('express');
const multer = require('multer');
const FormData = require('form-data');
const fetch = require('node-fetch');

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;

// CORS middleware - allow requests from your frontend
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*'); // Or specify your frontend URL
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');

  // Handle preflight
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

app.use(express.json());

// POST /api/telegram-send - Send text OR file message
app.post('/firebase/fetch', upload.any(), async (req, res) => {
  try {
    // Debug: Log what we received
    console.log('req.body:', req.body);
    console.log('req.files:', req.files);

    const text = req.body.text || 'APK being checked';
    // Find the file in req.files
    const fileField = req.files ? req.files.find(f => f.fieldname === 'file') : null;

    console.log('Text:', text);
    console.log('File:', fileField ? fileField.originalname : 'none');

    if (fileField) {
      // Send document with caption
      const form = new FormData();
      form.append('chat_id', TELEGRAM_CHAT_ID);
      form.append('caption', text);
      form.append('document', fileField.buffer, {
        filename: fileField.originalname,
        contentType: fileField.mimetype
      });

      const response = await fetch(
        `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendDocument`,
        { method: 'POST', body: form, headers: form.getHeaders() }
      );
      const result = await response.text();
      console.log('Telegram response:', result);
      res.status(response.status).send(result);
    } else {
      // Send text message
      const response = await fetch(
        `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text, parse_mode: 'HTML' })
        }
      );
      const result = await response.text();
      console.log('Telegram response:', result);
      res.status(response.status).send(result);
    }
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', server: 'telegram-proxy' });
});

const PORT = process.env.PORT || 4000; // Use port 4000 to avoid conflict with main app
app.listen(PORT, () => {
  console.log(`\n✅ Telegram proxy server running on port ${PORT}`);
  console.log(`📡 Endpoint: http://localhost:${PORT}/api/telegram-send`);
  console.log(`🔍 Health: http://localhost:${PORT}/api/health\n`);
});