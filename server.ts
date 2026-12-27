import express, { type Request, type Response } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import {
  isValidChapterVerse,
  isValidLanguageCode,
  getLanguageMeta,
  type LanguageCode,
} from './src/utils/gitaLogic.ts';

dotenv.config();

const PORT = 3000;
const app = express();
app.use(express.json({ limit: '64kb' }));

// Shared Gemini client for text/JSON interactions
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Dedicated v1beta Gemini client for TTS audio generation
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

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

const slokaCache = new Map<string, CachedSloka>();
const audioCache = new Map<string, { mimeType: string; audioBase64: string }>();
const MAX_AUDIO_CACHE = 40;

function extractErrorDetails(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return {
      status: 503,
      message: 'API key is missing or unauthorized. Please check Settings > Secrets.',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      message: 'Daily usage limit reached right now. Please try again shortly.',
    };
  }
  return {
    status: 502,
    message: 'Unable to reach scripture service right now. Please retry.',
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

    const cacheKey = `${chapter}_${verse}_${rawLang}`;
    const cached = slokaCache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Translation service is not configured. Please check Settings > Secrets.',
      });
      return;
    }

    const langMeta = getLanguageMeta(rawLang);
    const translateHint = existingSanskrit
      ? `Use this exact Sanskrit shloka:\n${existingSanskrit}`
      : `Provide the authentic traditional Sanskrit Devanagari text and IAST transliteration for Bhagavad Gita Chapter ${chapter}, Verse ${verse}.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a reverent, scholarly Bhagavad Gita pandit and translator. Always return faithful, accurate canonical text in Devanagari with verse danda punctuation, accurate IAST transliteration, concise word meanings in English, and a warm, lucid translation plus a brief practical reflection in the requested language. Do not invent commentary unrelated to the verse.',
      input: `Bhagavad Gita Chapter ${chapter}, Verse ${verse}.
Target language for "meaning" and "reflection": ${langMeta.name} (${langMeta.nativeName}).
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
              description: 'Speaker name such as Sri Krishna, Arjuna, Sanjaya, or Dhritarashtra.',
            },
            sanskrit: {
              type: 'string',
              description: 'Authentic Devanagari Sanskrit verse with line breaks.',
            },
            transliteration: {
              type: 'string',
              description: 'IAST transliteration with line breaks.',
            },
            wordMeanings: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  word: { type: 'string' },
                  meaning: { type: 'string' },
                },
                required: ['word', 'meaning'],
              },
              description: '4 to 6 key Sanskrit words with short meanings in English.',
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
    res.json(result);
  } catch (err) {
    console.error('Sloka API error:', err);
    const { status, message } = extractErrorDetails(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/gita/audio', async (req: Request, res: Response) => {
  try {
    const chapter = Number(req.body?.chapter);
    const verse = Number(req.body?.verse);
    const rawLang = String(req.body?.language ?? 'en');
    const mode = req.body?.mode === 'sanskrit' ? 'sanskrit' : 'meaning';
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 1800) : '';
    // Strip trailing Devanagari/Arabic verse numerals and double dandas so TTS chants cleanly
    const text =
      mode === 'sanskrit'
        ? rawText
            .replace(/[॥।]\s*[०-९\d]+\s*[॥।]/g, '')
            .replace(/[॥।]+/g, '। ')
            .replace(/\s+/g, ' ')
            .trim()
        : rawText.replace(/\s+/g, ' ').trim();

    if (!isValidChapterVerse(chapter, verse)) {
      res.status(400).json({ error: 'Invalid chapter or verse number.' });
      return;
    }
    if (!isValidLanguageCode(rawLang)) {
      res.status(400).json({ error: 'Unsupported language.' });
      return;
    }
    if (!text) {
      res.status(400).json({ error: 'No text provided for audio recitation.' });
      return;
    }

    const cacheKey = `${chapter}_${verse}_${mode}_${rawLang}_${text.length}_${text.slice(0, 32)}_${text.slice(-24)}`;
    const cached = audioCache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Audio recitation service is not configured. Please check Settings > Secrets.',
      });
      return;
    }

    const langMeta = getLanguageMeta(rawLang);
    const speechStyle =
      mode === 'sanskrit'
        ? 'Calm, reverent, measured Sanskrit shloka recitation with gentle rhythmic pauses and serene temple warmth'
        : `Warm, calm, articulate spiritual narrator speaking clearly in ${langMeta.name} with peaceful pacing`;

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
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
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: mode === 'sanskrit' ? 'hi-IN' : langMeta.speechLocale,
            voice: mode === 'sanskrit' ? 'Charon' : langMeta.voice,
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'Audio recitation could not be synthesized. Please retry.' });
      return;
    }

    const payload = {
      mimeType: audio.mime_type || 'audio/wav',
      audioBase64: audio.data,
    };

    if (audioCache.size >= MAX_AUDIO_CACHE) {
      const firstKey = audioCache.keys().next().value;
      if (firstKey) audioCache.delete(firstKey);
    }
    audioCache.set(cacheKey, payload);
    res.json(payload);
  } catch (err) {
    console.error('Audio API error:', err);
    const { status, message } = extractErrorDetails(err);
    if (status === 429) {
      res.setHeader('Retry-After', '15');
    }
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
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

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Gita Darshan server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
