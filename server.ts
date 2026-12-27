import express, { type Request, type Response } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { getDailyChant } from './src/data/dailyChants.ts';
import {
  DEFAULT_AUDIO_VOICE,
  isAudioVoiceId,
  type AudioVoiceId,
} from './src/data/audioVoices.ts';
import {
  isValidChapterVerse,
  isValidLanguageCode,
  getLanguageMeta,
  type LanguageCode,
} from './src/utils/gitaLogic.ts';
import { normalizeSpeechText } from './src/utils/speechText.ts';

dotenv.config({ path: '.env.local' });
dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '127.0.0.1';
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}
const app = express();
app.use(express.json({ limit: '64kb' }));

// Shared Gemini client for text/JSON interactions
const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
}) : null;

// Dedicated v1beta Gemini client for TTS audio generation
const audioAi = process.env.GEMINI_API_KEY ? new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    apiVersion: 'v1beta',
    headers: { 'User-Agent': 'aistudio-build' },
  },
}) : null;
interface CachedSloka {
  chapter: number;
  verse: number;
  speaker: string;
  sanskrit: string;
  transliteration: string;
  wordMeanings: Array<{ word: string; meaning: string }>;
  meaning: string;
  reflection: string;
  language: LanguageCode;
}

interface CachedAudioPayload {
  mimeType: string;
  audioBase64: string;
}

const slokaCache = new Map<string, CachedSloka>();
const SLOKA_DISK_DIR = path.resolve(process.cwd(), '.cache', 'sloka-json');
const audioCache = new Map<string, CachedAudioPayload>();
const inFlightAudio = new Map<string, Promise<CachedAudioPayload>>();
const MAX_AUDIO_CACHE = 80;
const AUDIO_DISK_DIR = path.resolve(process.cwd(), '.cache', 'tts-audio');
const RPM_LIMIT = 2; // Stay safely under Gemini Free Tier's 3 req/min limit
const RPM_WINDOW_MS = 60_000;
const recentTtsTimestamps: number[] = [];
let ttsCooldownUntil = 0;

function readDiskSloka(cacheKey: string): CachedSloka | null {
  try {
    const filePath = path.join(SLOKA_DISK_DIR, `${hashAudioKey(cacheKey)}.json`);
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as CachedSloka;
    if (!parsed?.sanskrit || !parsed?.meaning) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeDiskSloka(cacheKey: string, payload: CachedSloka): void {
  try {
    if (!fs.existsSync(SLOKA_DISK_DIR)) {
      fs.mkdirSync(SLOKA_DISK_DIR, { recursive: true });
    }
    const filePath = path.join(SLOKA_DISK_DIR, `${hashAudioKey(cacheKey)}.json`);
    fs.writeFileSync(filePath, JSON.stringify(payload), 'utf8');
  } catch {
    // Disk caching is best-effort
  }
}

const SCRIPT_INSTRUCTIONS: Record<LanguageCode, string> = {
  en: 'standard IAST Roman transliteration with diacritics',
  hi: 'clear Devanagari script (Hindi reader pronunciation)',
  te: 'authentic Telugu script (తెలుగు లిపి) phonetic rendering of the Sanskrit verse',
  ta: 'authentic Tamil script (தமிழ் எழுத்து) phonetic rendering of the Sanskrit verse',
  kn: 'authentic Kannada script (ಕನ್ನಡ ಲಿಪಿ) phonetic rendering of the Sanskrit verse',
  ml: 'authentic Malayalam script (മലയാളം ലിപി) phonetic rendering of the Sanskrit verse',
  bn: 'authentic Bengali script (বাংলা লিপি) phonetic rendering of the Sanskrit verse',
  es: 'clear phonetic Latin/Spanish transliteration readable by a Spanish speaker',
};

function ensureAudioCacheDir(): void {
  try {
    if (!fs.existsSync(AUDIO_DISK_DIR)) {
      fs.mkdirSync(AUDIO_DISK_DIR, { recursive: true });
    }
  } catch {
    // Disk caching is best-effort
  }
}

function hashAudioKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex').slice(0, 32);
}

function readDiskAudio(hash: string): CachedAudioPayload | null {
  try {
    const filePath = path.join(AUDIO_DISK_DIR, `${hash}.wav`);
    if (!fs.existsSync(filePath)) return null;
    const buf = fs.readFileSync(filePath);
    if (!buf.length) return null;
    return { mimeType: 'audio/wav', audioBase64: buf.toString('base64') };
  } catch {
    return null;
  }
}

function writeDiskAudio(hash: string, payload: CachedAudioPayload): void {
  try {
    ensureAudioCacheDir();
    const filePath = path.join(AUDIO_DISK_DIR, `${hash}.wav`);
    fs.writeFileSync(filePath, Buffer.from(payload.audioBase64, 'base64'));
  } catch {
    // Disk caching is best-effort
  }
}

function setMemoryAudioCache(hash: string, payload: CachedAudioPayload): void {
  if (audioCache.size >= MAX_AUDIO_CACHE) {
    const firstKey = audioCache.keys().next().value;
    if (firstKey) audioCache.delete(firstKey);
  }
  audioCache.set(hash, payload);
}

function parseRetryDelayMs(errText: string): number {
  const match = errText.match(/retry in\s+(?:(\d+)h)?(?:(\d+)m)?(?:(\d+(?:\.\d+)?)s)?/i);
  if (match) {
    const h = Number(match[1] || 0);
    const m = Number(match[2] || 0);
    const s = Number(match[3] || 0);
    const total = (h * 3600 + m * 60 + s) * 1000;
    if (total > 0) {
      return Math.min(Math.max(total, 15_000), 2 * 60 * 60 * 1000);
    }
  }
  if (errText.toLowerCase().includes('per day')) {
    return 15 * 60 * 1000;
  }
  return 60_000;
}

function formatRetryWait(ms: number): string {
  const secs = Math.max(1, Math.ceil(ms / 1000));
  if (secs < 60) return `${secs}s`;
  const mins = Math.ceil(secs / 60);
  return `${mins}m`;
}

function extractErrorDetails(err: unknown): { status: number; message: string; raw: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return {
      status: 503,
      message: 'API key is missing or unauthorized. Check GEMINI_API_KEY in .env.local and restart the server.',
      raw: msg,
    };
  }
  if (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('429') ||
    msg.toLowerCase().includes('rate limit') ||
    msg.toLowerCase().includes('too_many_requests')
  ) {
    return {
      status: 429,
      message: 'App audio generation is temporarily rate limited.',
      raw: msg,
    };
  }
  return {
    status: 502,
    message: 'Unable to reach scripture service right now. Please retry.',
    raw: msg,
  };
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post('/api/gita/sloka', async (req: Request, res: Response) => {
  try {
    const chapter = Number(req.body?.chapter);
    const verse = Number(req.body?.verse);
    const rawLang = String(req.body?.language ?? 'en');
    const existingSanskrit =
      typeof req.body?.existingSanskrit === 'string'
        ? req.body.existingSanskrit.slice(0, 1200)
        : '';

    if (!isValidChapterVerse(chapter, verse)) {
      res.status(400).json({ error: 'Invalid Bhagavad Gita chapter or verse number.' });
      return;
    }
    if (!isValidLanguageCode(rawLang)) {
      res.status(400).json({ error: 'Unsupported language selection.' });
      return;
    }

    const cacheKey = `v2_${chapter}_${verse}_${rawLang}`;
    const cached = slokaCache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }
    const diskCached = readDiskSloka(cacheKey);
    if (diskCached) {
      slokaCache.set(cacheKey, diskCached);
      res.json(diskCached);
      return;
    }

    if (!ai) {
      res.status(503).json({
        error: 'Translation service is not configured. Set GEMINI_API_KEY in .env.local and restart the server.',
      });
      return;
    }

    const langMeta = getLanguageMeta(rawLang);
    const scriptHint = SCRIPT_INSTRUCTIONS[rawLang];
    const translateHint = existingSanskrit
      ? `Use this exact original Sanskrit shloka (preserve it character-for-character in "sanskrit"):\n${existingSanskrit}`
      : `Provide the authentic traditional Sanskrit Devanagari text for Bhagavad Gita Chapter ${chapter}, Verse ${verse} in "sanskrit".`;

    const interaction = await ai.interactions.create({
      model: process.env.GEMINI_TEXT_MODEL || 'gemini-helium',
      system_instruction:
        'You are a reverent, scholarly Bhagavad Gita pandit and translator. Preserve the "sanskrit" field strictly in authentic Devanagari with verse danda punctuation. Write EVERY OTHER field ("speaker", "transliteration", every item in "wordMeanings", "meaning", and "reflection") accurately in the requested target language and script. Do not leave English or Roman script in any localized field when another language is requested.',
      input: `Bhagavad Gita Chapter ${chapter}, Verse ${verse}.
Target language: ${langMeta.name} (${langMeta.nativeName}).
For "transliteration", write the pronunciation of the Sanskrit shloka using ${scriptHint} with matching line breaks.
For "speaker", "wordMeanings" (both "word" in the target script and "meaning" in ${langMeta.name}), "meaning", and "reflection", write exclusively in ${langMeta.name} (${langMeta.nativeName}).
${translateHint}
Return JSON matching the requested schema.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            speaker: {
              type: 'string',
              description: `Speaker name written in ${langMeta.name} (${langMeta.nativeName}), e.g. Sri Krishna, Arjuna, Sanjaya, or Dhritarashtra.`,
            },
            sanskrit: {
              type: 'string',
              description: 'Original authentic Devanagari Sanskrit verse with line breaks. Always Devanagari.',
            },
            transliteration: {
              type: 'string',
              description: `Pronunciation guide of the Sanskrit verse written in ${scriptHint} with line breaks.`,
            },
            wordMeanings: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  word: {
                    type: 'string',
                    description: `Key Sanskrit word written phonetically in ${scriptHint}.`,
                  },
                  meaning: {
                    type: 'string',
                    description: `Concise meaning of that word written in ${langMeta.name} (${langMeta.nativeName}).`,
                  },
                },
                required: ['word', 'meaning'],
              },
              description: `4 to 6 key Sanskrit words with short meanings written in ${langMeta.name} (${langMeta.nativeName}).`,
            },
            meaning: {
              type: 'string',
              description: `Clear, faithful meaning of the verse written in ${langMeta.name} (${langMeta.nativeName}).`,
            },
            reflection: {
              type: 'string',
              description: `1-2 sentence gentle daily-life reflection written in ${langMeta.name} (${langMeta.nativeName}).`,
            },
          },
          required: ['speaker', 'sanskrit', 'transliteration', 'wordMeanings', 'meaning', 'reflection'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Received an empty response for this verse. Please retry.' });
      return;
    }

    const parsed = JSON.parse(rawText) as {
      speaker?: string;
      sanskrit?: string;
      transliteration?: string;
      wordMeanings?: Array<{ word: string; meaning: string }>;
      meaning?: string;
      reflection?: string;
    };

    const result: CachedSloka = {
      chapter,
      verse,
      language: rawLang,
      speaker: String(parsed.speaker || 'Sri Krishna').slice(0, 80),
      sanskrit: String(existingSanskrit || parsed.sanskrit || '').slice(0, 1200),
      transliteration: String(parsed.transliteration || '').slice(0, 1200),
      wordMeanings: Array.isArray(parsed.wordMeanings)
        ? parsed.wordMeanings.slice(0, 8).map((item) => ({
            word: String(item?.word ?? '').slice(0, 80),
            meaning: String(item?.meaning ?? '').slice(0, 160),
          }))
        : [],
      meaning: String(parsed.meaning || '').slice(0, 2000),
      reflection: String(parsed.reflection || '').slice(0, 1000),
    };

    slokaCache.set(cacheKey, result);
    writeDiskSloka(cacheKey, result);
    res.json(result);
  } catch (err) {
    console.error('Sloka API error:', err);
    const { status, message } = extractErrorDetails(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/gita/audio', async (req: Request, res: Response) => {
  const chapter = Number(req.body?.chapter);
  const verse = Number(req.body?.verse);
  const rawLang = String(req.body?.language ?? 'en');
  const rawAudioVoice = req.body?.audioVoice ?? DEFAULT_AUDIO_VOICE;
  const mode = req.body?.mode === 'sanskrit' ? 'sanskrit' : 'meaning';
  const rawText = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 1800) : '';
  const text = normalizeSpeechText(rawText, mode);

  if (!isValidChapterVerse(chapter, verse)) {
    res.status(400).json({ error: 'Invalid chapter or verse number.' });
    return;
  }
  if (!isValidLanguageCode(rawLang)) {
    res.status(400).json({ error: 'Unsupported language.' });
    return;
  }
  if (!isAudioVoiceId(rawAudioVoice)) {
    res.status(400).json({ error: 'Unsupported audio voice.' });
    return;
  }
  if (!text) {
    res.status(400).json({ error: 'No text provided for audio recitation.' });
    return;
  }

  // Preserve the existing canonical Gita cache keys across meaning languages.
  const cacheScope = mode === 'sanskrit' ? `sanskrit_${chapter}_${verse}` : `meaning_${chapter}_${verse}_${rawLang}`;
  await serveAudio(res, { text, mode, language: rawLang, audioVoice: rawAudioVoice, cacheScope });
});

app.post('/api/chants/audio', async (req: Request, res: Response) => {
  const chantId = typeof req.body?.chantId === 'string' ? req.body.chantId : '';
  const chant = getDailyChant(chantId);
  if (!chant) {
    res.status(400).json({ error: 'Unknown daily chanting shloka.' });
    return;
  }
  const rawLang = String(req.body?.language ?? 'en');
  const rawAudioVoice = req.body?.audioVoice ?? DEFAULT_AUDIO_VOICE;
  if (!isValidLanguageCode(rawLang)) {
    res.status(400).json({ error: 'Unsupported language.' });
    return;
  }
  if (!isAudioVoiceId(rawAudioVoice)) {
    res.status(400).json({ error: 'Unsupported audio voice.' });
    return;
  }
  if (req.body?.mode !== 'sanskrit') {
    res.status(400).json({ error: 'Daily chanting audio supports Sanskrit recitation only.' });
    return;
  }

  // The bundled catalog is the only source for this endpoint; never synthesize client text.
  await serveAudio(res, {
    text: normalizeSpeechText(chant.sanskrit, 'sanskrit'),
    mode: 'sanskrit',
    language: rawLang,
    audioVoice: rawAudioVoice,
    cacheScope: `chant_sanskrit_${chant.id}`,
  });
});

interface AudioRequest {
  text: string;
  mode: 'sanskrit' | 'meaning';
  language: LanguageCode;
  audioVoice: AudioVoiceId;
  cacheScope: string;
}

async function serveAudio(res: Response, { text, mode, language, audioVoice, cacheScope }: AudioRequest): Promise<void> {
  try {
    const cacheHash = hashAudioKey(`${cacheScope}_${text}_${audioVoice}_app-audio-v3`);

    const memHit = audioCache.get(cacheHash);
    if (memHit) {
      res.json(memHit);
      return;
    }

    const diskHit = readDiskAudio(cacheHash);
    if (diskHit) {
      setMemoryAudioCache(cacheHash, diskHit);
      res.json(diskHit);
      return;
    }

    if (!audioAi) {
      res.status(503).json({ error: 'App audio generation is not configured.' });
      return;
    }

    // Circuit breaker: skip upstream calls during cooldown so zero 429 errors fire
    const now = Date.now();
    if (now < ttsCooldownUntil) {
      const remainingMs = ttsCooldownUntil - now;
      res.status(429).json({
        error: 'App audio generation is temporarily rate limited.',
        retryAfterSeconds: Math.ceil(remainingMs / 1000),
      });
      return;
    }

    // Share any identical in-flight synthesis request
    const pending = inFlightAudio.get(cacheHash);
    if (pending) {
      const payload = await pending;
      res.json(payload);
      return;
    }

    // Proactive rolling-window spacing to stay under Free Tier 3 req/min limit
    while (recentTtsTimestamps.length && now - recentTtsTimestamps[0] > RPM_WINDOW_MS) {
      recentTtsTimestamps.shift();
    }
    if (recentTtsTimestamps.length >= RPM_LIMIT) {
      const waitMs = Math.max(5_000, RPM_WINDOW_MS - (now - recentTtsTimestamps[0]));
      res.status(429).json({
        error: 'App audio generation is temporarily rate limited.',
        retryAfterSeconds: Math.ceil(waitMs / 1000),
      });
      return;
    }

    recentTtsTimestamps.push(now);
    const langMeta = getLanguageMeta(language);
    const speechStyle =
      mode === 'sanskrit'
        ? 'Recite this Sanskrit shloka slowly and clearly in a gentle devotional chanting cadence, not as ordinary conversation. Pronounce every syllable distinctly, sustain long vowels naturally, keep an even unhurried rhythm, and pause at each line break and danda (। or ॥). Do not rush, add words, or use instrumental accompaniment.'
        : `Warm, calm, articulate spiritual narrator speaking clearly in ${langMeta.name} with peaceful pacing`;

    const synthesizePromise = (async (): Promise<CachedAudioPayload> => {
      const interaction = await audioAi.interactions.create({
        model: process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'user_input',
            content: [
              {
                type: 'text',
                text,
                annotations: [
                  {
                    type: 'speech_metadata',
                    style: speechStyle,
                  },
                ],
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: mode === 'sanskrit' ? 'hi-IN' : langMeta.speechLocale,
              voice: audioVoice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        throw new Error('EMPTY_AUDIO_RESPONSE');
      }

      const payload: CachedAudioPayload = {
        mimeType: audio.mime_type || 'audio/wav',
        audioBase64: audio.data,
      };
      setMemoryAudioCache(cacheHash, payload);
      writeDiskAudio(cacheHash, payload);
      return payload;
    })();

    inFlightAudio.set(cacheHash, synthesizePromise);
    try {
      const payload = await synthesizePromise;
      res.json(payload);
    } finally {
      inFlightAudio.delete(cacheHash);
    }
  } catch (err) {
    const { status, raw } = extractErrorDetails(err);
    if (status === 429) {
      const delayMs = parseRetryDelayMs(raw);
      ttsCooldownUntil = Date.now() + delayMs;
      console.warn(`App audio generation rate-limited for ${formatRetryWait(delayMs)}.`);
      res.status(429).json({
        error: 'App audio generation is temporarily rate limited.',
        retryAfterSeconds: Math.ceil(delayMs / 1000),
      });
      return;
    }
    console.warn('App audio generation failed.');
    res.status(502).json({ error: 'App audio generation failed.' });
  }
}

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' || process.argv.includes('--production');
  const httpServer = http.createServer(app);
  const disableHmr = process.env.DISABLE_HMR === 'true';

  if (!isProd) {
    // Intercept /@vite/client before Vite middlewares when HMR is disabled so no failing WebSocket connects to port 24678.
    if (disableHmr) {
      app.get('/@vite/client', (_req: Request, res: Response) => {
        res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  }
  style.textContent = content;
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function injectQuery(url) { return url; }
export function createHotContext() {
  return {
    data: {},
    accept() {}, acceptExports() {}, dispose() {}, prune() {},
    invalidate() {}, decline() {}, on() {}, off() {}, send() {},
  };
}
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : { server: httpServer },
        watch: disableHmr ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.use((req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.on('error', (err) => {
    console.error('HTTP server failed:', err.message);
    process.exit(1);
  });
  httpServer.listen(PORT, HOST, () => {
    console.log(`Daily Gita server running on http://localhost:${PORT}`);
    if (!ai) {
      console.log('GEMINI_API_KEY is not set. Bundled verses and guest mode are available; configure .env.local for AI translations.');
    }
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
