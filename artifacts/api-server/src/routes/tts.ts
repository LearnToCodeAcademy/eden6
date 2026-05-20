import express from 'express';

const router = express.Router();

// ─── Python TTS microservice URL ──────────────────────────────────────────────
// The Python service (tts-microservice/main.py) runs on port 8000 and handles
// all edge-tts generation. Node is a thin bridge only.
const TTS_SERVICE_URL = process.env['TTS_SERVICE_URL'] || 'http://localhost:8000';

const NARRATOR_VOICES = [
  'en-US-AriaNeural',
  'en-US-GuyNeural',
  'en-US-JennyNeural',
  'en-US-DavisNeural',
  'en-GB-RyanNeural',
  'en-GB-SoniaNeural',
] as const;
type NarratorVoiceId = (typeof NARRATOR_VOICES)[number];

function isValidVoice(v: string): v is NarratorVoiceId {
  return (NARRATOR_VOICES as readonly string[]).includes(v);
}

async function callTtsService(path: string, body: Record<string, string>): Promise<{ audioBase64: string }> {
  const url = `${TTS_SERVICE_URL}${path}`;
  console.log(`[TTS BRIDGE] → ${url}`, body);

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '(no body)');
    throw new Error(`TTS service returned ${res.status}: ${errText}`);
  }

  const data = await res.json() as { audioBase64?: string; error?: string };
  if (data.error) throw new Error(`TTS service error: ${data.error}`);
  if (!data.audioBase64) throw new Error('TTS service returned no audioBase64');

  console.log(`[TTS BRIDGE] ← success, b64 length=${data.audioBase64.length}`);
  return { audioBase64: data.audioBase64 };
}

// ─── POST /api/tts/speak ──────────────────────────────────────────────────────
// Body: { text: string, voice?: string }
// Response: { audioBase64: string }
router.post('/speak', async (req, res) => {
  try {
    const { text, voice = 'en-US-AriaNeural' } = req.body as {
      text: string;
      voice?: string;
    };

    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'text is required' });
    }

    const safeVoice = isValidVoice(voice) ? voice : 'en-US-AriaNeural';
    const cleanText = text
      .replace(/\/\*\*[^*]+\*\*\//g, '')
      .replace(/\/[a-z_]+:[^/]*/g, '')
      .replace(/<[^>]+>/g, '')
      .replace(/[*_`#]/g, '')
      .trim()
      .slice(0, 2000);

    if (cleanText.length < 5) {
      return res.status(400).json({ error: 'text too short after cleaning' });
    }

    const result = await callTtsService('/speak', { text: cleanText, voice: safeVoice });
    return res.json(result);
  } catch (err) {
    console.error('[TTS BRIDGE] speak error:', (err as Error).message);
    return res.status(500).json({ error: 'TTS generation failed', detail: (err as Error).message });
  }
});

// ─── POST /api/tts/preview ────────────────────────────────────────────────────
// Body: { voice?: string }
// Response: { audioBase64: string }
// Caching is handled inside the Python service.
router.post('/preview', async (req, res) => {
  try {
    const { voice = 'en-US-AriaNeural' } = req.body as { voice?: string };
    const safeVoice = isValidVoice(voice) ? voice : 'en-US-AriaNeural';

    const result = await callTtsService('/preview', { voice: safeVoice });
    return res.json(result);
  } catch (err) {
    console.error('[TTS BRIDGE] preview error:', (err as Error).message);
    return res.status(500).json({ error: 'Preview generation failed', detail: (err as Error).message });
  }
});

export default router;
