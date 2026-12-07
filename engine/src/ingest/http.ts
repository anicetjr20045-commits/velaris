/**
 * Point d'entrée HTTP des webhooks WAHA (§ 7.1).
 *
 *   POST /webhooks/waha  → HMAC → normalisation → inbound_events (dédup) → 200 immédiat
 *                          → traitement asynchrone dans le processus
 *   GET  /health         → 200 si la boucle tourne
 *
 * Base injoignable : l'événement va dans le journal de secours et WAHA reçoit 200
 * (sinon WAHA réessaie et sature). Signature invalide : 401, rien n'est enregistré.
 */

import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Spool } from '../db/spool.js';
import type { WahaClient } from '../send/waha-client.js';
import { verifyWahaHmac } from './hmac.js';
import { normalizeWahaEvent, type NormalizedEvent } from './normalize.js';
import { processEvent, type ProcessDeps } from './process-event.js';
import { executeEmojiAutomation, cleanEmoji } from './emoji-automations.js';
import { runCopilotBrain } from '../llm/copilot-brain.js';
import type { DeepSeekProvider } from '../llm/deepseek.js';
import { resetTestClient } from '../services/reset-client.js';
import type { RestDb } from '../db/rest.js';
import type { VoiceClonerService, DraftClonerManager } from '../services/voice-cloner.js';
import { isTestPhoneNumber, type ConciergeService } from '../services/concierge-service.js';

const MAX_BODY_BYTES = 2 * 1024 * 1024;

export interface IngestServerDeps extends ProcessDeps {
  hmacKey: string;
  /** Clé d'administration (ADMIN_API_KEY). Vide = endpoints sensibles désactivés. */
  adminApiKey: string;
  spool: Spool;
  log: (line: string, data?: Record<string, unknown>) => void;
  waha?: WahaClient;
  llmProvider?: DeepSeekProvider;
  voiceCloner?: VoiceClonerService | undefined;
  draftManager?: DraftClonerManager | undefined;
  conciergeService?: ConciergeService | undefined;
  onWake?: (() => void) | undefined;
  supabaseUrl?: string | undefined;
  supabaseSecretKey?: string | undefined;
  mediaDir?: string | undefined;
}

const jwtCache = new Map<string, { userId: string; expiresAt: number }>();

async function verifySupabaseJwt(token: string, supabaseUrl?: string, secretKey?: string): Promise<string | null> {
  if (!token || !supabaseUrl || !secretKey) return null;
  const cached = jwtCache.get(token);
  if (cached && cached.expiresAt > Date.now()) return cached.userId;
  try {
    const res = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/auth/v1/user`, {
      headers: { apikey: secretKey, Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { id?: string };
    if (!data?.id) return null;
    jwtCache.set(token, { userId: data.id, expiresAt: Date.now() + 60_000 });
    if (jwtCache.size > 500) {
      const first = jwtCache.keys().next().value;
      if (first) jwtCache.delete(first);
    }
    return data.id;
  } catch {
    return null;
  }
}

function readBody(req: IncomingMessage, maxBytes = MAX_BODY_BYTES): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (c: Buffer) => {
      size += c.length;
      if (size > maxBytes) {
        reject(new Error('body_too_large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function json(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

/**
 * Garde d'administration pour les endpoints sensibles (/api/test/*, /api/copilot, /api/qr/restart...).
 * La clé est fournie via `Authorization: Bearer <ADMIN_API_KEY>` ou `X-Admin-Key`.
 * Comparaison à temps constant. Sans ADMIN_API_KEY configurée, les endpoints sont désactivés (503).
 * Retourne true si autorisé, sinon répond 401/503 et retourne false.
 */
function requireAdmin(req: IncomingMessage, res: ServerResponse, deps: IngestServerDeps): boolean {
  const expected = deps.adminApiKey;
  if (!expected) {
    json(res, 503, { ok: false, error: 'admin_disabled' });
    return false;
  }
  let provided: string | null = null;
  const auth = req.headers['authorization'];
  if (typeof auth === 'string' && auth.toLowerCase().startsWith('bearer ')) {
    provided = auth.slice(7).trim();
  } else {
    const k = req.headers['x-admin-key'];
    if (typeof k === 'string') provided = k.trim();
  }
  const a = Buffer.from(provided ?? '');
  const b = Buffer.from(expected);
  if (provided && a.length === b.length && timingSafeEqual(a, b)) return true;
  json(res, 401, { ok: false, error: 'unauthorized' });
  return false;
}

/** Enregistre puis traite un corps de webhook déjà authentifié. Utilisé aussi par le rejeu du journal. */
export async function recordAndProcess(body: unknown, source: 'webhook' | 'spool_replay' | 'catch_up', deps: IngestServerDeps): Promise<string> {
  const norm = normalizeWahaEvent(body);
  if (!norm.ok) return `ignored:${norm.reason}`;
  const ev: NormalizedEvent = norm.event;

  // Mode ultra-léger multi-utilisateurs pour les sessions membres (`studio_*`) :
  // Aucune ingestion des discussions client (zéro écriture messages/conversations/turns, zéro Whisper/LLM) —
  // uniquement les automatisations par réactions/emojis et le statut de connexion WhatsApp.
  if (ev.session.startsWith('studio_')) {
    if (deps.protectedSessions.includes(ev.session)) return 'ignored:protected_session';
    await resolveLidIfNeeded(ev, deps).catch(() => undefined);

    if (ev.kind === 'reaction') {
      if (deps.waha) {
        void executeEmojiAutomation(
          ev.session,
          ev.chatId,
          ev.emoji,
          ev.reactedKey,
          {
            waha: deps.waha,
            db: deps.db,
            ...(deps.transcriber !== undefined ? { transcriber: deps.transcriber } : {}),
            ...(deps.llmProvider !== undefined ? { llmProvider: deps.llmProvider } : {}),
            ...(deps.log !== undefined ? { log: deps.log } : {}),
            ...(deps.signMedia !== undefined ? { signMedia: deps.signMedia } : {}),
          },
          deps.log
        ).catch((err) => {
          deps.log('[studio-reaction] error', { session: ev.session, error: String((err as Error).message) });
        });
      }
      return 'accepted:studio_reaction';
    }

    if (ev.kind === 'message') {
      if (ev.fromMe && ev.source !== 'api' && deps.waha && ev.body) {
        const cleaned = cleanEmoji(ev.body);
        if (cleaned && ev.body.trim().length <= 8) {
          void executeEmojiAutomation(
            ev.session,
            ev.chatId,
            cleaned,
            ev.waKey,
            {
              waha: deps.waha,
              db: deps.db,
              ...(deps.transcriber !== undefined ? { transcriber: deps.transcriber } : {}),
              ...(deps.llmProvider !== undefined ? { llmProvider: deps.llmProvider } : {}),
              ...(deps.log !== undefined ? { log: deps.log } : {}),
              ...(deps.signMedia !== undefined ? { signMedia: deps.signMedia } : {}),
            },
            deps.log
          ).catch((err) => {
            deps.log('[studio-emoji-msg] error', { session: ev.session, error: String((err as Error).message) });
          });
          return 'accepted:studio_emoji_message';
        }
      }
      return 'ignored:studio_automations_only';
    }

    if (ev.kind === 'session_status') {
      await deps.db.rpc('agent_ingest_session_status', {
        p_session: ev.session,
        p_waha_status: ev.status,
        p_phone: ev.phone,
      }).catch(() => undefined);
      return 'accepted:studio_status';
    }

    return 'ignored:studio_light_mode';
  }

  const eventType = ev.kind;
  const id = await deps.db.rpc<number | null>('agent_record_inbound_event', {
    p_session: ev.session,
    p_event_type: eventType,
    p_dedup_key: ev.dedupKey,
    p_payload: body,
    p_source: source,
  });
  if (id === null) return 'duplicate';
  void runProcessing(id, ev, deps);
  return 'accepted';
}

const lidToJidCache = new Map<string, string>();
const LID_CACHE_MAX = 5000;

function lidCacheSet(lid: string, jid: string): void {
  // CORRECTIF (mineur) : cache borné — sans ça, fuite mémoire lente sur longue durée de vie.
  if (lidToJidCache.size >= LID_CACHE_MAX) {
    const oldest = lidToJidCache.keys().next();
    if (!oldest.done) lidToJidCache.delete(oldest.value);
  }
  lidToJidCache.set(lid, jid);
}

async function resolveLidIfNeeded(ev: NormalizedEvent, deps: IngestServerDeps): Promise<void> {
  if ('chatId' in ev && typeof ev.chatId === 'string' && ev.chatId.endsWith('@lid') && deps.waha) {
    const cached = lidToJidCache.get(ev.chatId);
    if (cached) {
      ev.chatId = cached;
      return;
    }
    const c = await deps.waha.getContact(ev.session, ev.chatId);
    if (c?.id && c.id.endsWith('@c.us')) {
      lidCacheSet(ev.chatId, c.id);
      ev.chatId = c.id;
      if ('pushName' in ev && !ev.pushName && c.pushname) {
        ev.pushName = c.pushname;
      }
    }
  }
}

export async function runProcessing(id: number, ev: NormalizedEvent, deps: IngestServerDeps): Promise<void> {
  try {
    await resolveLidIfNeeded(ev, deps);

    // 1. Ignorer l'écho de confirmation de reset (fromMe) pour éviter toute prise de main humaine accidentelle
    if (ev.kind === 'message' && ev.fromMe && typeof ev.body === 'string' && ev.body.includes('Discussion et mémoire réinitialisées')) {
      await deps.db.rpc('agent_mark_inbound_event', { p_id: id, p_status: 'processed', p_reason: 'reset_echo_ignored' });
      deps.log('reset confirmation echo ignored', { chatId: ev.chatId });
      return;
    }

    // 2. Commande magique de réinitialisation instantanée via WhatsApp (#reset, !reset, /reset, reset)
    // Permet au testeur (depuis son téléphone WhatsApp, fromMe = false) ou au gérant (fromMe = true)
    // de purger instantanément la discussion et recommencer un test à blanc.
    if (ev.kind === 'message' && typeof ev.body === 'string' && (!ev.fromMe || ev.source !== 'api')) {
      const trimmed = ev.body.trim().toLowerCase();
      if (
        trimmed === '#reset' ||
        trimmed === '!reset' ||
        trimmed === '/reset' ||
        (isTestPhoneNumber(ev.chatId) && trimmed === 'reset')
      ) {
        const resetRes = await resetTestClient(deps.db as RestDb, ev.chatId);
        if (deps.conciergeService && isTestPhoneNumber(ev.chatId)) {
          deps.conciergeService.cancelPendingTurn(ev.chatId);
          deps.conciergeService.enableTestMode(ev.chatId, '237', 'Cameroun');
        }
        if (deps.waha) {
          await deps.waha.send(
            ev.session,
            ev.chatId,
            { kind: 'text', text: '🔄 Discussion et mémoire réinitialisées avec succès. Tout l\'historique a été purgé. Vous pouvez relancer un test à blanc.' }
          );
        }
        await deps.db.rpc('agent_mark_inbound_event', { p_id: id, p_status: 'processed', p_reason: 'magic_reset' });
        deps.log('magic reset executed via whatsapp', { chatId: ev.chatId, result: resetRes });
        return;
      }
    }

    // 3. Mode Brouillon Studio & Clonage Vocal (Voix Féminine Sœur)
    // Permet au gérant (dans son chat brouillon / note à soi-même) de transformer
    // instantanément tout texte ou vocal en note vocale WhatsApp avec la voix de la sœur.
    if (deps.draftManager && ev.kind === 'message' && (!ev.fromMe || ev.source !== 'api')) {
      const draftRes = await deps.draftManager.handleDraftMessage(ev, deps.waha, deps.transcriber);
      if (draftRes.handled) {
        await deps.db.rpc('agent_mark_inbound_event', { p_id: id, p_status: 'processed', p_reason: draftRes.outcome ?? 'draft_handled' });
        deps.log('draft cloner handled event', { chatId: ev.chatId, outcome: draftRes.outcome });
        return;
      }
    }

    const r = await processEvent(ev, deps);
    await deps.db.rpc('agent_mark_inbound_event', { p_id: id, p_status: 'processed', p_reason: r.outcome });
    deps.log('event processed', { id, kind: ev.kind, outcome: r.outcome });

    // 4. Concierge Djélia 24/7 (Onboarding Web-First & Support Différé)
    if (deps.conciergeService && ev.kind === 'message') {
      if (ev.fromMe) {
        deps.conciergeService.cancelPendingTurn(ev.chatId);
      } else {
        void deps.conciergeService.handleEvent(ev).catch((err) => {
          deps.log('concierge service error', { chatId: ev.chatId, error: err?.message || err });
        });
      }
    }
  } catch (err) {
    deps.log('event processing failed', { id, kind: ev.kind, error: String((err as Error).message) });
    // Reste 'received' : le balayeur le reprendra (le traitement est idempotent).
  }
}

export function createIngestServer(deps: IngestServerDeps): Server {
  return createServer((req, res) => {
    void (async () => {
      // CORS permissif pour les appels dashboard et pages publiques
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, X-File-Name, X-Admin-Key');
      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      if (req.method === 'GET' && req.url === '/health') return json(res, 200, { ok: true, at: new Date().toISOString() });

      const parsedUrl = new URL(req.url || '/', 'http://localhost');

      // Upload média direct vers le VPS (évite l'egress Supabase Storage)
      if (parsedUrl.pathname === '/api/media/upload' && req.method === 'POST') {
        const authHeader = req.headers['authorization'];
        const token = typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')
          ? authHeader.slice(7).trim()
          : '';
        const userId = await verifySupabaseJwt(token, deps.supabaseUrl, deps.supabaseSecretKey);
        if (!userId) return json(res, 401, { ok: false, error: 'unauthorized' });

        let raw: Buffer;
        try {
          raw = await readBody(req, 20 * 1024 * 1024);
        } catch {
          return json(res, 413, { ok: false, error: 'file_too_large_max_20mb' });
        }
        if (raw.length === 0) return json(res, 400, { ok: false, error: 'empty_body' });

        const rawName = String(req.headers['x-file-name'] || parsedUrl.searchParams.get('filename') || 'media.bin');
        const rawExt = (path.extname(rawName).replace('.', '') || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
        const allowedExt = new Set(['mp3', 'm4a', 'ogg', 'opus', 'wav', 'webm', 'mp4', 'pdf', 'jpg', 'jpeg', 'png', 'webp']);
        const ext = allowedExt.has(rawExt) ? rawExt : 'bin';
        const safeFilename = `${userId.slice(0, 8)}_${Date.now()}_${randomUUID().slice(0, 6)}.${ext}`;
        const mediaDir = deps.mediaDir || '/app/data/media';
        await mkdir(mediaDir, { recursive: true });
        await writeFile(path.join(mediaDir, safeFilename), raw);

        const publicUrl = `https://waha.velarisagent.life/qr/media/${safeFilename}`;
        deps.log('media uploaded to vps', { userId, filename: safeFilename, bytes: raw.length });
        return json(res, 200, { ok: true, url: publicUrl, path: publicUrl });
      }

      // Endpoints publics d'appairage QR Code WhatsApp
      if (parsedUrl.pathname === '/api/qr/status' && req.method === 'GET') {
        const session = parsedUrl.searchParams.get('session') || 'Test';
        if (!deps.waha) return json(res, 503, { ok: false, error: 'waha_not_configured' });
        const r = await deps.waha.getSession(session);
        return json(res, 200, {
          ok: r.ok,
          session,
          status: r.status,
          isScanning: r.status === 'SCAN_QR_CODE',
          isOnline: r.status === 'WORKING',
          phone: r.session?.me?.id ? `+${r.session.me.id.split('@')[0]}` : null,
          pushName: r.session?.me?.pushName || null,
          updatedAt: new Date().toISOString(),
        });
      }

      if (parsedUrl.pathname === '/api/qr/restart' && (req.method === 'POST' || req.method === 'GET')) {
        // SÉCURITÉ (M15) : redémarrage de session = action d'administration.
        if (!requireAdmin(req, res, deps)) return;
        const session = parsedUrl.searchParams.get('session') || 'Test';
        if (deps.protectedSessions?.includes(session)) {
          return json(res, 403, { ok: false, error: `session_${session}_is_protected` });
        }
        if (!deps.waha) return json(res, 503, { ok: false, error: 'waha_not_configured' });
        const r = await deps.waha.restartSession(session);
        return json(res, r.ok ? 200 : 500, {
          ok: r.ok,
          session,
          status: r.status || 'STARTING',
          message: r.ok ? 'Passerelle WhatsApp relancée' : r.error,
        });
      }

      if (parsedUrl.pathname === '/api/qr/image' && (req.method === 'GET' || req.method === 'HEAD')) {
        const session = parsedUrl.searchParams.get('session') || 'Test';
        if (!deps.waha) return json(res, 503, { ok: false, error: 'waha_not_configured' });
        const s = await deps.waha.getSession(session);
        if (s.status !== 'SCAN_QR_CODE') {
          return json(res, 404, { ok: false, error: 'not_scanning', status: s.status });
        }
        const img = await deps.waha.getQrImage(session);
        if (!img.ok || !img.buffer) {
          return json(res, 502, { ok: false, error: 'qr_fetch_failed' });
        }
        res.writeHead(200, {
          'Content-Type': img.contentType || 'image/png',
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
          'Content-Length': img.buffer.length,
        });
        if (req.method === 'HEAD') {
          res.end();
          return;
        }
        res.end(img.buffer);
        return;
      }

      if (parsedUrl.pathname === '/api/qr/pairing-code' && req.method === 'POST') {
        // SÉCURITÉ (M16) : demande de code d'appairage = action d'administration.
        if (!requireAdmin(req, res, deps)) return;
        const session = parsedUrl.searchParams.get('session') || 'Test';
        if (!deps.waha) return json(res, 503, { ok: false, error: 'waha_not_configured' });
        let body: any;
        try {
          const raw = await readBody(req);
          body = JSON.parse(raw.toString('utf8'));
        } catch {
          return json(res, 400, { ok: false, error: 'invalid_json_body' });
        }
        const phoneNumber = String(body.phoneNumber || '');
        if (!phoneNumber) return json(res, 400, { ok: false, error: 'missing_phone_number' });
        const r = await deps.waha.requestPairingCode(session, phoneNumber);
        return json(res, r.ok ? 200 : 500, r);
      }

      // Endpoint d'archivage / désarchivage synchronisé WhatsApp & Supabase
      if (parsedUrl.pathname === '/api/chat-archive' && req.method === 'POST') {
        let body: any;
        try {
          const raw = await readBody(req);
          body = JSON.parse(raw.toString('utf8'));
        } catch {
          return json(res, 400, { ok: false, error: 'invalid_json_body' });
        }

        const session = String(body.session || 'Test');
        const chatId = String(body.chatId || '');
        const archived = Boolean(body.archived);

        if (!chatId) {
          return json(res, 400, { ok: false, error: 'missing_chat_id' });
        }

        // 1. Commande d'archivage vers WAHA
        let wahaOk = false;
        if (deps.waha) {
          const wahaRes = await deps.waha.archiveChat(session, chatId, archived);
          wahaOk = wahaRes.ok;
          deps.log('waha archive executed', { session, chatId, archived, ok: wahaRes.ok, error: wahaRes.error });
        }

        // 2. Persistance dans Supabase (conversations.ack_log)
        // CORRECTIF (M3) : la RPC agent_set_chat_archived existe désormais (migration 20261009).
        // L'endpoint rapporte honnêtement le résultat au lieu de répondre ok:true en cas d'échec.
        const cleanPhone = chatId.replace(/\D/g, '');
        let dbResult: string | null = null;
        let dbError: string | null = null;
        try {
          dbResult = await deps.db.rpc<string>('agent_set_chat_archived', {
            p_phone: cleanPhone,
            p_archived: archived,
          });
        } catch (dbErr: any) {
          dbError = dbErr.message;
          deps.log('db update error on chat-archive', { error: dbErr.message });
        }

        return json(res, dbError ? 500 : 200, { ok: !dbError, session, chatId, archived, wahaSuccess: wahaOk, dbResult, dbError });
      }

      // Endpoint intelligent Copilot IA (DeepSeek V3)
      // SÉCURITÉ (C4) : exposait la base clients et permettait d'injecter de fausses commandes.
      if (parsedUrl.pathname === '/api/copilot' && req.method === 'POST') {
        if (!requireAdmin(req, res, deps)) return;
        if (!deps.llmProvider) return json(res, 503, { ok: false, error: 'llm_not_configured' });
        let body: any;
        try {
          const raw = await readBody(req);
          body = JSON.parse(raw.toString('utf8'));
        } catch {
          return json(res, 400, { ok: false, error: 'invalid_json_body' });
        }

        try {
          const brainRes = await runCopilotBrain({
            prompt: body.prompt || '',
            history: body.history || [],
            sessionName: body.sessionName || 'Test',
            user: body.user || null,
            clientContext: body.context || null,
          }, {
            db: deps.db as any,
            llm: deps.llmProvider,
            waha: deps.waha,
            log: deps.log,
          });

          return json(res, 200, { ok: true, data: brainRes });
        } catch (err: any) {
          deps.log('api/copilot execution error', { error: err.message });
          return json(res, 500, { ok: false, error: err.message || 'copilot_brain_error' });
        }
      }

      // Endpoint de réinitialisation et purge d'un contact de test WhatsApp
      // SÉCURITÉ (C3) : purge de données clients = action d'administration.
      if (parsedUrl.pathname === '/api/test/reset' && (req.method === 'POST' || req.method === 'GET')) {
        if (!requireAdmin(req, res, deps)) return;
        let target = parsedUrl.searchParams.get('identifier') || parsedUrl.searchParams.get('phone') || parsedUrl.searchParams.get('chatId') || '';
        if (!target && req.method === 'POST') {
          try {
            const raw = await readBody(req);
            const body = JSON.parse(raw.toString('utf8'));
            target = String(body.identifier || body.phone || body.chatId || '');
          } catch {
            return json(res, 400, { ok: false, error: 'invalid_json_body' });
          }
        }

        if (!target) {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Velaris — Purge Client de Test</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #08090C; color: #E5E7EB; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; box-sizing: border-box; }
    .card { background: #0E1015; border: 1px solid rgba(255,255,255,0.08); border-radius: 14px; padding: 32px; width: 100%; max-width: 440px; box-shadow: 0 12px 40px rgba(0,0,0,0.5); }
    h1 { font-size: 1.25rem; font-weight: 600; margin: 0 0 8px; color: #FFF; }
    p { font-size: 0.875rem; color: #9CA3AF; margin: 0 0 20px; line-height: 1.5; }
    input { width: 100%; padding: 12px 14px; background: #14171F; border: 1px solid rgba(255,255,255,0.12); border-radius: 8px; color: #FFF; font-size: 0.95rem; box-sizing: border-box; margin-bottom: 16px; outline: none; }
    input:focus { border-color: #6366F1; }
    button { width: 100%; padding: 12px; background: #FFF; color: #000; border: none; border-radius: 8px; font-weight: 600; font-size: 0.95rem; cursor: pointer; transition: opacity 0.2s; }
    button:hover { opacity: 0.9; }
    #result { margin-top: 16px; font-size: 0.875rem; display: none; padding: 12px; border-radius: 8px; line-height: 1.4; }
    .success { background: rgba(16,185,129,0.1); border: 1px solid #10B981; color: #34D399; }
    .error { background: rgba(239,68,68,0.1); border: 1px solid #EF4444; color: #F87171; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Réinitialiser un client de test</h1>
    <p>Efface instantanément l'historique WhatsApp, les commandes, les messages et la mémoire de l'IA pour ce numéro.</p>
    <form id="form">
      <input type="text" id="target" placeholder="Numéro (+226... ou +225...)" required autofocus />
      <button type="submit" id="btn">Purger la conversation</button>
    </form>
    <div id="result"></div>
  </div>
  <script>
    document.getElementById('form').onsubmit = async (e) => {
      e.preventDefault();
      const val = document.getElementById('target').value.trim();
      const btn = document.getElementById('btn');
      const resDiv = document.getElementById('result');
      btn.disabled = true;
      btn.innerText = 'Purge en cours...';
      try {
        const res = await fetch('/api/test/reset', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier: val })
        });
        const data = await res.json();
        resDiv.style.display = 'block';
        if (data.ok) {
          resDiv.className = 'success';
          resDiv.innerText = 'Purge réussie. ' + (data.purgedConversations || 0) + ' conversation(s) effacée(s). Vous pouvez relancer un test.';
        } else {
          resDiv.className = 'error';
          resDiv.innerText = 'Erreur : ' + (data.error || 'Échec');
        }
      } catch (err) {
        resDiv.style.display = 'block';
        resDiv.className = 'error';
        resDiv.innerText = 'Erreur : ' + err.message;
      } finally {
        btn.disabled = false;
        btn.innerText = 'Purger la conversation';
      }
    };
  </script>
</body>
</html>`);
          return;
        }

        const resetRes = await resetTestClient(deps.db as RestDb, target);
        deps.log('test client reset executed', { target, result: resetRes });
        return json(res, resetRes.ok ? 200 : 500, resetRes);
      }

      // Endpoint pour reprendre la main IA manuellement sur une discussion
      if (parsedUrl.pathname === '/api/test/unpause' && req.method === 'POST') {
        if (!requireAdmin(req, res, deps)) return;
        let body: any;
        try {
          const raw = await readBody(req);
          body = JSON.parse(raw.toString('utf8'));
        } catch {
          return json(res, 400, { ok: false, error: 'invalid_json_body' });
        }

        const target = String(body.chatId || body.phone || body.identifier || '');
        if (!target) return json(res, 400, { ok: false, error: 'missing_chat_id' });
        const cleanPhone = target.replace(/\D/g, '');

        let convs: Array<{ id: string }> = [];
        if (deps.db.queryTable) {
          convs = (await deps.db.queryTable<Array<{ id: string }>>('conversations', `chat_id.eq.${target}&select=id`).catch(() => [])) || [];
          if (convs.length === 0 && cleanPhone) {
            convs = (await deps.db.queryTable<Array<{ id: string }>>('conversations', `chat_id.like.*${cleanPhone}*&select=id`).catch(() => [])) || [];
          }
        }

        if (convs.length > 0) {
          for (const c of convs) {
            // CORRECTIF (M2) : la signature SQL est p_conversation (pas p_conv).
            await deps.db.rpc('agent_set_control', { p_conversation: c.id, p_mode: 'ai', p_reason: 'manual_unpause', p_actor: 'merchant' });
          }
          deps.log('test client unpaused', { target, count: convs.length });
          return json(res, 200, { ok: true, unpaused: convs.length });
        }
        return json(res, 404, { ok: false, error: 'conversation_not_found' });
      }

      const isWebhook = parsedUrl.pathname === '/webhooks/waha' || parsedUrl.pathname === '/webhook' || parsedUrl.pathname === '/api/public/waha-webhook';
      if (req.method !== 'POST' || !isWebhook) return json(res, 404, { error: 'not_found' });

      let raw: Buffer;
      try {
        raw = await readBody(req);
      } catch {
        return json(res, 413, { error: 'body_too_large' });
      }
      const sig = req.headers['x-webhook-hmac'];
      const algo = req.headers['x-webhook-hmac-algorithm'];
      if (!verifyWahaHmac(raw, Array.isArray(sig) ? sig[0] : sig, Array.isArray(algo) ? algo[0] : algo, deps.hmacKey)) {
        return json(res, 401, { error: 'invalid_signature' });
      }
      let body: unknown;
      try {
        body = JSON.parse(raw.toString('utf8'));
      } catch {
        return json(res, 400, { error: 'invalid_json' });
      }
      try {
        const outcome = await recordAndProcess(body, 'webhook', deps);
        deps.onWake?.();
        return json(res, 200, { ok: true, outcome });
      } catch (err) {
        await deps.spool.append({ receivedAt: new Date().toISOString(), body });
        deps.log('db unreachable → spooled', { error: String((err as Error).message) });
        return json(res, 200, { ok: true, outcome: 'spooled' });
      }
    })().catch(() => {
      if (!res.headersSent) json(res, 500, { error: 'internal' });
    });
  });
}
