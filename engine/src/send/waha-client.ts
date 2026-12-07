/**
 * Client d'envoi WAHA.
 *
 * Règle d'or (§ 7.7) : on ne réessaie QUE si l'on est certain que le message n'est pas parti
 * (connexion refusée, 429, 502, 503). Un délai dépassé ou une réponse illisible = « unknown » :
 * le message a peut-être été envoyé, l'écho tranchera. Jamais de doublon chez le client.
 */

import { normalizeWaMessageId, waMessageIdKey } from '../ingest/wa-ids.js';

export type SendResult =
  | { status: 'sent'; waMessageId: string | null; waKey: string | null }
  | { status: 'unknown'; error: string }
  | { status: 'retry'; error: string; retryInSeconds: number }
  | { status: 'failed'; error: string };

export interface WahaClientOptions {
  baseUrl: string;
  apiKey: string;
  /** Moteur GOWS léger (Go WebSocket) pour les sessions membres `studio_*` */
  gows?: { baseUrl: string; apiKey: string };
  /** Clé HMAC de signature des webhooks (jamais en dur : fournie via la config). */
  webhookHmacKey?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export type OutgoingContent =
  | { kind: 'text'; text: string }
  | { kind: 'voice'; url?: string; data?: string; mimetype: string }
  | { kind: 'image'; url?: string; data?: string; mimetype: string; caption?: string }
  | { kind: 'file' | 'video'; url?: string; data?: string; mimetype: string; filename: string; caption?: string };

export class WahaClient {
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(private readonly opts: WahaClientOptions) {
    this.fetchImpl = opts.fetchImpl ?? fetch;
    this.timeoutMs = opts.timeoutMs ?? 20_000;
  }

  private targetFor(session?: string): { baseUrl: string; apiKey: string } {
    if (session && session.startsWith('studio_') && this.opts.gows?.baseUrl && this.opts.gows?.apiKey) {
      return { baseUrl: this.opts.gows.baseUrl.replace(/\/$/, ''), apiKey: this.opts.gows.apiKey };
    }
    return { baseUrl: this.opts.baseUrl.replace(/\/$/, ''), apiKey: this.opts.apiKey };
  }

  async send(session: string, chatId: string, content: OutgoingContent): Promise<SendResult> {
    switch (content.kind) {
      case 'text':
        return this.post('/api/sendText', { session, chatId, text: content.text });
      case 'voice': {
        const fileObj: Record<string, string> = {
          mimetype: content.mimetype || 'audio/ogg; codecs=opus',
          filename: 'voice.ogg',
        };
        if ('data' in content && content.data) {
          fileObj.data = content.data;
        } else if ('url' in content && content.url) {
          fileObj.url = content.url;
        }
        return this.post('/api/sendVoice', {
          session,
          chatId,
          file: fileObj,
          convert: !content.mimetype.includes('ogg') && !content.mimetype.includes('opus'),
        });
      }
      case 'image': {
        const fileObj: Record<string, string> = {
          mimetype: content.mimetype,
        };
        if ('data' in content && content.data) {
          fileObj.data = content.data;
        } else if ('url' in content && content.url) {
          fileObj.url = content.url;
        }
        return this.post('/api/sendImage', { session, chatId, file: fileObj, caption: content.caption });
      }
      case 'video': {
        const fileObj: Record<string, string> = {
          mimetype: content.mimetype || 'video/mp4',
        };
        if ('data' in content && content.data) {
          fileObj.data = content.data;
        } else if ('url' in content && content.url) {
          fileObj.url = content.url;
        }
        return this.post('/api/sendVideo', {
          session,
          chatId,
          file: fileObj,
          caption: content.caption,
        });
      }
      case 'file': {
        const fileObj: Record<string, string> = {
          mimetype: content.mimetype,
          filename: content.filename,
        };
        if ('data' in content && content.data) {
          fileObj.data = content.data;
        } else if ('url' in content && content.url) {
          fileObj.url = content.url;
        }
        return this.post('/api/sendFile', {
          session,
          chatId,
          file: fileObj,
          caption: content.caption,
        });
      }
    }
  }

  /** Indicateur « en train d'écrire » : au mieux, jamais bloquant. */
  async typing(session: string, chatId: string, on: boolean): Promise<void> {
    await this.post(on ? '/api/startTyping' : '/api/stopTyping', { session, chatId }).catch(() => undefined);
  }

  private async post(path: string, body: Record<string, unknown>): Promise<SendResult> {
    const t = this.targetFor(typeof body.session === 'string' ? body.session : undefined);
    let res: Response;
    try {
      res = await this.fetchImpl(`${t.baseUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Api-Key': t.apiKey },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err) {
      const e = err as Error & { cause?: { code?: string } };
      if (e.name === 'TimeoutError' || e.name === 'AbortError') return { status: 'unknown', error: 'timeout' };
      const code = e.cause?.code;
      // Connexion jamais établie : le message n'a pas pu partir
      if (code === 'ECONNREFUSED' || code === 'ENOTFOUND' || code === 'EAI_AGAIN') {
        return { status: 'retry', error: `network:${code}`, retryInSeconds: 10 };
      }
      return { status: 'unknown', error: `network:${code ?? e.name}` };
    }

    if (res.status === 429 || res.status === 502 || res.status === 503) {
      const ra = Number(res.headers.get('retry-after'));
      return { status: 'retry', error: `http_${res.status}`, retryInSeconds: Number.isFinite(ra) && ra > 0 ? Math.min(ra, 120) : 15 };
    }
    if (res.status >= 500) return { status: 'unknown', error: `http_${res.status}` };
    if (!res.ok) return { status: 'failed', error: `http_${res.status} ${(await res.text().catch(() => '')).slice(0, 200)}` };

    let payload: unknown = null;
    try {
      payload = await res.json();
    } catch {
      return { status: 'sent', waMessageId: null, waKey: null };
    }
    const obj = (payload ?? {}) as Record<string, unknown>;
    const key = obj.key as Record<string, unknown> | undefined;
    const data = obj._data as Record<string, unknown> | undefined;
    const id = normalizeWaMessageId(obj.id) ?? normalizeWaMessageId(key?.id) ?? normalizeWaMessageId(data?.id);
    return { status: 'sent', waMessageId: id, waKey: waMessageIdKey(id) };
  }

  async getSession(session: string): Promise<{ ok: boolean; status: string; session?: WahaSessionInfo; error?: string }> {
    const t = this.targetFor(session);
    try {
      const res = await this.fetchImpl(`${t.baseUrl}/api/sessions/${encodeURIComponent(session)}`, {
        method: 'GET',
        headers: { Accept: 'application/json', 'X-Api-Key': t.apiKey },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      if (!res.ok) {
        return { ok: false, status: 'UNREACHABLE', error: `http_${res.status}` };
      }
      const data = (await res.json()) as WahaSessionInfo;
      return { ok: true, status: data.status || 'UNKNOWN', session: data };
    } catch (err) {
      return { ok: false, status: 'UNREACHABLE', error: (err as Error).message };
    }
  }

  async restartSession(session: string): Promise<{ ok: boolean; status?: string; error?: string }> {
    const t = this.targetFor(session);
    try {
      const res = await this.fetchImpl(`${t.baseUrl}/api/sessions/${encodeURIComponent(session)}/restart`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Api-Key': t.apiKey },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      if (res.ok) {
        const data = (await res.json()) as { status?: string };
        return { ok: true, status: data.status || 'STARTING' };
      }
      // Repli si /restart non supporté : stop puis start
      await this.fetchImpl(`${t.baseUrl}/api/sessions/${encodeURIComponent(session)}/stop`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Api-Key': t.apiKey },
      }).catch(() => undefined);
      const startRes = await this.fetchImpl(`${t.baseUrl}/api/sessions/${encodeURIComponent(session)}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Api-Key': t.apiKey },
      }).catch(() => undefined);
      if (startRes?.ok) {
        return { ok: true, status: 'STARTING' };
      }

      // Si la session n'existe pas encore sur WAHA, auto-création avec configuration haute stabilité
      const hmacKey = this.opts.webhookHmacKey;
      if (!hmacKey) {
        return { ok: false, error: 'webhook_hmac_key_not_configured' };
      }
      const isStudio = session.startsWith('studio_');
      const createRes = await this.fetchImpl(`${t.baseUrl}/api/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Api-Key': t.apiKey },
        body: JSON.stringify({
          name: session,
          start: true,
          config: {
            ignore: { status: true, groups: isStudio, channels: true },
            ...(isStudio ? {} : { noweb: { markOnline: false, store: { enabled: true, fullSync: false } } }),
            webhooks: [
              {
                url: isStudio ? 'https://waha.velarisagent.life/webhooks/waha' : 'http://waha-bridge:3001/webhooks/waha',
                events: isStudio
                  ? ['message', 'message.any', 'message.reaction', 'session.status']
                  : ['message', 'message.any', 'session.status', 'message.reaction', 'message.ack', 'chat.archive'],
                hmac: { key: hmacKey },
              },
            ],
          },
        }),
      }).catch(() => undefined);
      if (createRes?.ok) {
        const createData = (await createRes.json().catch(() => ({}))) as { status?: string };
        return { ok: true, status: createData.status || 'STARTING' };
      }
      return { ok: false, error: 'session_restart_and_creation_failed' };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  }

  async getQrImage(session: string): Promise<{ ok: boolean; buffer?: Buffer; contentType?: string; error?: string }> {
    const t = this.targetFor(session);
    try {
      const res = await this.fetchImpl(`${t.baseUrl}/api/${encodeURIComponent(session)}/auth/qr?format=image`, {
        method: 'GET',
        headers: { 'X-Api-Key': t.apiKey },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      if (!res.ok) {
        return { ok: false, error: `http_${res.status}` };
      }
      const contentType = res.headers.get('content-type') || 'image/png';
      const arrayBuf = await res.arrayBuffer();
      return { ok: true, buffer: Buffer.from(arrayBuf), contentType };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  }

  async requestPairingCode(session: string, phoneNumber: string): Promise<{ ok: boolean; code?: string; error?: string }> {
    const t = this.targetFor(session);
    try {
      const cleanPhone = phoneNumber.replace(/\D/g, '');
      const res = await this.fetchImpl(`${t.baseUrl}/api/${encodeURIComponent(session)}/auth/request-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Api-Key': t.apiKey },
        body: JSON.stringify({ phoneNumber: cleanPhone }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      if (!res.ok) {
        const text = await res.text();
        return { ok: false, error: `http_${res.status}: ${text}` };
      }
      const data = await res.json() as { code?: string };
      return data.code ? { ok: true, code: data.code } : { ok: true };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  }

  async archiveChat(session: string, chatId: string, archived: boolean): Promise<{ ok: boolean; error?: string }> {
    const t = this.targetFor(session);
    try {
      const action = archived ? 'archive' : 'unarchive';
      const normChat = chatId.includes('@') ? chatId : `${chatId.replace(/\D/g, '')}@c.us`;
      const res = await this.fetchImpl(`${t.baseUrl}/api/${encodeURIComponent(session)}/chats/${encodeURIComponent(normChat)}/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Api-Key': t.apiKey },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      if (!res.ok) {
        return { ok: false, error: `http_${res.status}` };
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  }

  async getContact(session: string, contactId: string): Promise<{ ok: boolean; id?: string | undefined; number?: string | undefined; pushname?: string | undefined } | null> {
    const t = this.targetFor(session);
    try {
      if (contactId.endsWith('@lid')) {
        const lidRes = await this.fetchImpl(`${t.baseUrl}/api/${encodeURIComponent(session)}/lids/${encodeURIComponent(contactId)}`, {
          method: 'GET',
          headers: { Accept: 'application/json', 'X-Api-Key': t.apiKey },
          signal: AbortSignal.timeout(this.timeoutMs),
        }).catch(() => null);
        if (lidRes?.ok) {
          const lidData = (await lidRes.json()) as { lid?: string; pn?: string };
          if (lidData?.pn && lidData.pn.endsWith('@c.us')) {
            return { ok: true, id: lidData.pn, number: lidData.pn.replace(/@c\.us$/, '') };
          }
        }
      }
      const res = await this.fetchImpl(`${t.baseUrl}/api/contacts?contactId=${encodeURIComponent(contactId)}&session=${encodeURIComponent(session)}`, {
        method: 'GET',
        headers: { Accept: 'application/json', 'X-Api-Key': t.apiKey },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { id?: string; number?: string; pushname?: string };
      return { ok: true, id: data.id, number: data.number, pushname: data.pushname };
    } catch {
      return null;
    }
  }

  async getChatMessages(
    session: string,
    chatId: string,
    limit = 30,
    downloadMedia = false,
  ): Promise<Array<{ id?: string; body?: string; fromMe?: boolean; timestamp?: number; hasMedia?: boolean; media?: { url?: string; mimetype?: string } | null }>> {
    const t = this.targetFor(session);
    try {
      const dm = downloadMedia ? '&downloadMedia=true' : '';
      const res = await this.fetchImpl(
        `${t.baseUrl}/api/${encodeURIComponent(session)}/chats/${encodeURIComponent(chatId)}/messages?limit=${limit}${dm}`,
        {
          method: 'GET',
          headers: { Accept: 'application/json', 'X-Api-Key': t.apiKey },
          signal: AbortSignal.timeout(this.timeoutMs),
        },
      );
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  async downloadMediaUrl(session: string, mediaUrl: string): Promise<Buffer | null> {
    const t = this.targetFor(session);
    try {
      let targetUrl = mediaUrl;
      try {
        const parsed = new URL(mediaUrl);
        targetUrl = `${t.baseUrl}${parsed.pathname}${parsed.search}`;
      } catch {
        if (!mediaUrl.startsWith('http')) {
          targetUrl = `${t.baseUrl}${mediaUrl.startsWith('/') ? '' : '/'}${mediaUrl}`;
        }
      }
      const res = await this.fetchImpl(targetUrl, {
        method: 'GET',
        headers: { 'X-Api-Key': t.apiKey },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      if (!res.ok) return null;
      const buf = Buffer.from(await res.arrayBuffer());
      return buf.length > 0 ? buf : null;
    } catch {
      return null;
    }
  }
}

export interface WahaSessionInfo {
  name: string;
  status: string;
  me?: { id: string; pushName?: string } | null;
  timestamps?: Record<string, unknown>;
}

