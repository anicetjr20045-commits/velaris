import fs from 'node:fs';
import path from 'node:path';
import { Buffer } from 'node:buffer';
import { debitUserCredits, getSupabaseAdmin } from './_credits.js';
import { applyCors } from './_security.js';
import handleStudioAiBuilder from './_studio-ai-builder.js';

const sampleRateMap = new Map<string, { count: number; windowStart: number }>();

function checkSampleRate(uid: string): boolean {
  const now = Date.now();
  if (sampleRateMap.size > 2000) sampleRateMap.clear();
  const entry = sampleRateMap.get(uid);
  if (!entry || now - entry.windowStart > 60_000) {
    sampleRateMap.set(uid, { count: 1, windowStart: now });
    return true;
  }
  entry.count += 1;
  return entry.count <= 20;
}

function getFishApiKey(): string {
  let key = process.env.FISH_API_KEY || '';
  if (!key) {
    try {
      const envPath = path.resolve(process.cwd(), '.env.local');
      if (fs.existsSync(envPath)) {
        const lines = fs.readFileSync(envPath, 'utf8').split('\n');
        for (const line of lines) {
          const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
          if (m && m[1].trim() === 'FISH_API_KEY') {
            key = m[2].trim();
            if (key) break;
          }
        }
      }
    } catch {}
  }
  return key;
}

export default async function handler(req: any, res: any) {
  applyCors(req, res, 'GET, POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.query?.mode === 'ai-builder' || req.body?.mode === 'ai-builder') {
    return handleStudioAiBuilder(req, res);
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Méthode non autorisée. Utilisez POST.' });
  }

  if (req.query?.mode === 'semantic-extract' || req.body?.mode === 'semantic-extract') {
    const authHeader = String(req.headers['authorization'] || '');
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const admin = getSupabaseAdmin();
    if (!token || !admin) {
      return res.status(401).json({ error: 'Authentification requise.' });
    }
    const { data: uData, error: uErr } = await admin.auth.getUser(token);
    if (uErr || !uData?.user) {
      return res.status(401).json({ error: 'Session expirée.' });
    }
    if (!checkSampleRate(`sem:${uData.user.id}`)) {
      return res.status(429).json({ error: 'Trop de requêtes.' });
    }
    const falKey = process.env.FAL_KEY || '';
    if (!falKey) {
      return res.status(503).json({ error: 'FAL_KEY non configurée.' });
    }
    const prompt = String(req.body?.prompt || '').slice(0, 4000);
    const systemPrompt = String(req.body?.system_prompt || '').slice(0, 1000);
    if (!prompt) return res.status(400).json({ error: 'Prompt requis.' });
    try {
      const falRes = await fetch('https://fal.run/fal-ai/any-llm', {
        method: 'POST',
        headers: { Authorization: `Key ${falKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'google/gemini-flash-1.5', prompt, system_prompt: systemPrompt }),
        signal: AbortSignal.timeout(10000),
      });
      if (!falRes.ok) return res.status(502).json({ error: `Fal HTTP ${falRes.status}` });
      const data = await falRes.json().catch(() => ({}));
      return res.status(200).json(data);
    } catch {
      return res.status(502).json({ error: 'Extracteur indisponible.' });
    }
  }

  const { text, reference_id, voiceId, format = 'mp3', isSample = false } = req.body || {};
  const cleanText = (text || '').trim();

  if (!cleanText) {
    return res.status(400).json({ error: 'Le texte est requis pour la synthèse vocale.' });
  }

  const isValidSample = isSample === true && cleanText.length <= 160;
  let debit: Awaited<ReturnType<typeof debitUserCredits>> = { ok: true };
  if (isValidSample) {
    const authHeader = String(req.headers['authorization'] || '');
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const admin = getSupabaseAdmin();
    if (!token || !admin) {
      return res.status(401).json({ error: 'Connexion requise pour écouter un extrait vocal.' });
    }
    const { data: uData, error: uErr } = await admin.auth.getUser(token);
    if (uErr || !uData?.user) {
      return res.status(401).json({ error: 'Session expirée.' });
    }
    if (!checkSampleRate(`sample:${uData.user.id}`)) {
      return res.status(429).json({ error: 'Trop d’extraits écoutés. Réessayez dans une minute.' });
    }
  } else {
    debit = await debitUserCredits(req.headers['authorization'], 0.25, `Studio Vocal IA (${cleanText.slice(0, 40)})`, 'voice_synthesis');
  }
  if (!debit.ok) {
    return res.status(debit.status || 402).json({ error: debit.error || 'Crédits insuffisants.' });
  }

  const targetVoice = reference_id || voiceId || '9bdcf5be57564499848e4ac474f365d5';
  const apiKey = getFishApiKey();

  try {
    const fishRes = await fetch('https://api.fish.audio/v1/tts', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        model: 's2.1-pro-free',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: cleanText,
        reference_id: targetVoice,
        format: format === 'opus' ? 'opus' : 'mp3',
      }),
      signal: AbortSignal.timeout(35000),
    });

    if (!fishRes.ok) {
      if (debit.refund) await debit.refund();
      const errText = await fishRes.text().catch(() => '');
      return res.status(fishRes.status).json({
        error: `Erreur Fish Audio HTTP ${fishRes.status}: ${errText.slice(0, 300)}`,
      });
    }

    const arrayBuffer = await fishRes.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    res.setHeader('Content-Type', format === 'opus' ? 'audio/ogg; codecs=opus' : 'audio/mpeg');
    res.setHeader('Content-Length', buffer.length);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.status(200).send(buffer);
  } catch (err: any) {
    if (debit.refund) await debit.refund();
    return res.status(500).json({
      error: err.message || 'Erreur interne lors de la synthèse vocale Fish Audio.',
    });
  }
}
