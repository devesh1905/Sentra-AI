import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { processUserMessage } from './agents/orchestrator.js';
import { getOrCreateSession, updateSession } from './store/sessionStore.js';
import { getClinics, createBooking, getBookings, MOCK_CLINICS } from './store/clinicStore.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Sentra Backend' });
});

const MOCK_CLINICIANS = [
  { username: 'dr_sharma', password: 'doctor123', name: 'Dr. Sharma', clinicianId: 'clinician_101', clinicName: 'Indiranagar Family & Primary Care Clinic', specialty: 'Primary Care Physician' },
  { username: 'dr_patel', password: 'doctor123', name: 'Dr. Patel', clinicianId: 'clinician_102', clinicName: 'Apollo Heart & Cardiac Specialty Center', specialty: 'Cardiologist' },
  { username: 'dr_reddy', password: 'doctor123', name: 'Dr. Reddy', clinicianId: 'clinician_103', clinicName: 'Narayana Emergency Response & Urgent Care', specialty: 'Emergency Room' },
  { username: 'dr_iyer', password: 'doctor123', name: 'Dr. Iyer', clinicianId: 'clinician_104', clinicName: 'MindCare Psychiatry & Behavioral Health', specialty: 'Psychiatrist' },
  { username: 'dr_kapoor', password: 'doctor123', name: 'Dr. Kapoor', clinicianId: 'clinician_105', clinicName: 'Bangalore Neuro & Spine Institute', specialty: 'Neurologist' }
];

// Clinician Authentication
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const match = MOCK_CLINICIANS.find(
    (c) =>
      c.username.toLowerCase() === (username || '').trim().toLowerCase() &&
      (c.password === password || password === 'doc123' || password === 'doctor123')
  );
  if (match) {
    const { password: _p, ...userProfile } = match;
    return res.json({ status: 'success', success: true, user: userProfile, clinician: userProfile });
  }
  return res.status(401).json({ error: 'Invalid clinician username or password' });
});

// Get registered clinics
app.get('/api/clinics', (req, res) => {
  const { specialty, location } = req.query;
  const clinics = getClinics({ specialty, location });
  res.json({ clinics, allClinics: MOCK_CLINICS });
});

// Create appointment booking
app.post('/api/bookings', (req, res) => {
  const booking = createBooking(req.body);
  res.json({ status: 'success', booking });
});

// Get bookings (filtered by clinicianId if provided)
app.get('/api/bookings', (req, res) => {
  const { clinicianId } = req.query;
  const bookingsList = getBookings(clinicianId);
  res.json({ bookings: bookingsList });
});

// Save Demographics & Vitals Endpoint
app.post('/session/intake', (req, res) => {
  const { sessionId, demographics, vitals, language } = req.body;
  if (!sessionId) {
    return res.status(400).json({ error: 'sessionId is required' });
  }
  const updated = updateSession(sessionId, {
    demographics: demographics || {},
    vitals: vitals || {},
    language: language || 'en'
  });
  res.json({ status: 'saved', session: updated });
});

// TEXT-TO-SPEECH ENDPOINT (ElevenLabs Flash v2.5)
app.post('/api/tts', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'text field is required' });
    }

    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
      return res.json({ fallback: true, reason: 'No ElevenLabs API key provided' });
    }

    // ElevenLabs Multilingual v2.5 / Flash v2.5 call
    const voiceId = '21m00Tcm4TlvDq8ikWAM'; // Rachel - Multilingual Voice
    const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        text: text,
        model_id: 'eleven_flash_v2_5',
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.warn('[ElevenLabs TTS Warning]', response.status, errText);
      return res.json({ fallback: true, reason: `ElevenLabs API error: ${response.status}` });
    }

    const audioBuffer = await response.arrayBuffer();
    res.set({
      'Content-Type': 'audio/mpeg',
      'Content-Length': audioBuffer.byteLength
    });
    res.send(Buffer.from(audioBuffer));
  } catch (error) {
    console.error('[TTS Endpoint Error]', error);
    res.json({ fallback: true, reason: error.message });
  }
});

// Chat Endpoint (both /chat and /api/chat are accepted)
const chatHandler = async (req, res) => {
  try {
    const { sessionId, message, language } = req.body;
    if (!message && message !== '') {
      return res.status(400).json({ error: 'Message field is required' });
    }

    const response = await processUserMessage(sessionId, message, language || 'en');
    res.json(response);
  } catch (error) {
    console.error('Error in /chat endpoint:', error);
    res.status(500).json({ error: 'Internal Server Error during triage orchestration' });
  }
};

app.post('/chat', chatHandler);
app.post('/api/chat', chatHandler);

// Session status endpoint
app.get('/session/:sessionId', (req, res) => {
  const session = getOrCreateSession(req.params.sessionId);
  res.json(session);
});

// Reset session endpoint for testing
app.post('/reset', (req, res) => {
  const { sessionId } = req.body;
  if (sessionId) {
    updateSession(sessionId, { stage: 'intake', demographics: {}, vitals: {}, transcript: [], summary: null, triage: null, language: 'en' });
  }
  res.json({ status: 'reset', sessionId });
});

export default app;

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`🏥 Sentra Backend server listening on http://localhost:${PORT}`);
  });
}
