import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Buffer } from 'node:buffer';

export const ALLOWED_ORIGINS = new Set([
  'https://app.djelia.store',
  'https://velaris-dun.vercel.app',
  'https://djelia.store',
  'https://www.djelia.store',
]);

export function applyCors(
  req: any,
  res: any,
  methods: string = 'GET, POST, OPTIONS',
  headers: string = 'Content-Type, Authorization',
): void {
  const origin = String(req?.headers?.origin || '').trim();
  let allowOrigin = 'https://app.djelia.store';
  if (ALLOWED_ORIGINS.has(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    allowOrigin = origin;
  }
  res.setHeader('Access-Control-Allow-Origin', allowOrigin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader('Access-Control-Allow-Headers', headers);
}

export function safeEqual(a: string, b: string): boolean {
  if (!a || !b) return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function readLocalEnvSecret(keys: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    const envPath = path.resolve(process.cwd(), '.env.local');
    if (fs.existsSync(envPath)) {
      const wanted = new Set(keys);
      for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
        const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
        if (m && wanted.has(m[1].trim())) {
          out[m[1].trim()] = m[2].trim();
        }
      }
    }
  } catch {
    // ignore
  }
  return out;
}

export function deriveHmacSecret(purpose: string, fallbackKey?: string): string {
  const explicit = (process.env.AUTH_HMAC_SECRET || process.env.WAHA_WEBHOOK_HMAC_KEY_ENGINE || '').trim();
  if (explicit && explicit !== 'auth-djelia-secret-salt-2026' && explicit !== 'djelia-stream-shield-2026') {
    return crypto.createHmac('sha256', explicit).update(purpose).digest('hex');
  }
  const base = (fallbackKey || process.env.SUPABASE_SECRET_KEY || '').trim();
  if (base) {
    return crypto.createHmac('sha256', base).update(`djelia:${purpose}`).digest('hex');
  }
  return '';
}

const OWNER_PHONES = new Set(['22605777308', '22656240533', '22658357772']);
const OWNER_EMAILS = new Set([
  'wa_22605777308@djelia.store',
  'wa_22656240533@djelia.store',
  'wa_22658357772@djelia.store',
]);

/**
 * Vérification stricte des privilèges administrateur :
 * Ne fait JAMAIS confiance à `user_metadata` (modifiable côté client par `supabase.auth.updateUser`).
 * Se base uniquement sur `app_metadata` (écriture serveur uniquement), `email`, `phone` vérifié Auth, et env.
 */
export function isOwnerAdmin(user: any): boolean {
  if (!user) return false;
  const appMeta = (user.app_metadata || {}) as Record<string, any>;
  if (appMeta.is_admin === true || appMeta.role === 'admin') return true;
  const email = String(user.email || '').trim().toLowerCase();
  const verifiedPhoneDigits = String(user.phone || '').replace(/\D/g, '');
  if (OWNER_EMAILS.has(email) || (verifiedPhoneDigits && OWNER_PHONES.has(verifiedPhoneDigits))) {
    return true;
  }
  const extraAdmins = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return Boolean(email && extraAdmins.includes(email));
}

export interface AuthoritativeBilling {
  credits: number;
  subscription_status: string;
  subscription_plan: string;
  subscription_expires_at: string | null;
  subscription_started_at: string | null;
  last_payment_ref: string | null;
  applied_payment_refs: string[];
  is_banned: boolean;
  plan: string | null;
}

/**
 * Lit l'état de facturation depuis `app_metadata` (non modifiable par l'utilisateur).
 */
export function readAuthoritativeBilling(user: any): AuthoritativeBilling {
  const appMeta = (user?.app_metadata || {}) as Record<string, any>;
  const refs = Array.isArray(appMeta.applied_payment_refs)
    ? appMeta.applied_payment_refs.map((x: any) => String(x)).filter(Boolean)
    : [];
  const lastRef = appMeta.last_payment_ref ? String(appMeta.last_payment_ref) : null;
  if (lastRef && !refs.includes(lastRef)) refs.push(lastRef);

  return {
    credits: typeof appMeta.credits === 'number' || typeof appMeta.credits === 'string'
      ? Math.max(0, Math.round((Number(appMeta.credits) || 0) * 100) / 100)
      : 0,
    subscription_status: String(appMeta.subscription_status || 'INACTIVE'),
    subscription_plan: String(appMeta.subscription_plan || 'free'),
    subscription_expires_at: appMeta.subscription_expires_at ? String(appMeta.subscription_expires_at) : null,
    subscription_started_at: appMeta.subscription_started_at ? String(appMeta.subscription_started_at) : null,
    last_payment_ref: lastRef,
    applied_payment_refs: refs.slice(-100),
    is_banned: Boolean(appMeta.is_banned),
    plan: appMeta.plan ? String(appMeta.plan) : null,
  };
}

export async function findUserByEmailPaginated(admin: any, email: string): Promise<any | null> {
  const target = email.trim().toLowerCase();
  if (!target) return null;
  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error || !data?.users?.length) break;
    const found = data.users.find((u: any) => String(u.email || '').trim().toLowerCase() === target);
    if (found) return found;
    if (data.users.length < 200) break;
  }
  return null;
}

export async function listAllUsersPaginated(admin: any, maxPages = 10): Promise<any[]> {
  const all: any[] = [];
  for (let page = 1; page <= maxPages; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error || !data?.users?.length) break;
    all.push(...data.users);
    if (data.users.length < 200) break;
  }
  return all;
}

const TRUSTED_MEDIA_SUFFIXES = [
  '.suno.ai',
  'suno.ai',
  '.suno.com',
  'suno.com',
  '.kie.ai',
  'kie.ai',
  '.aiquickdraw.com',
  '.redpandaai.co',
  '.api.box',
  '.djelia.store',
  'djelia.store',
  'd2lwuy8qc234o3.cloudfront.net',
  'waha.velarisagent.life',
];

export function isTrustedMediaUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:') return false;
    if (u.port) return false;
    const host = u.hostname.toLowerCase();
    if (!host || host === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(':')) {
      return false;
    }
    if (host.endsWith('.supabase.co')) {
      return u.pathname.startsWith('/storage/v1/object/');
    }
    if (host === 'waha.velarisagent.life') {
      return u.pathname.startsWith('/api/stt/pay/file/') || u.pathname.startsWith('/api/stt/suno/uploads/');
    }
    return TRUSTED_MEDIA_SUFFIXES.some((sfx) => (sfx.startsWith('.') ? host.endsWith(sfx) : host === sfx));
  } catch {
    return false;
  }
}

export function isAllowedRedirectUrl(rawUrl: string): string {
  const fallback = 'https://app.djelia.store/studio?payment=success&sale_id={sale_id}';
  if (!rawUrl) return fallback;
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:') return fallback;
    const host = u.hostname.toLowerCase();
    if (host === 'app.djelia.store' || host === 'velaris-dun.vercel.app' || host === 'djelia.store' || host === 'www.djelia.store') {
      return rawUrl;
    }
    return fallback;
  } catch {
    return fallback;
  }
}
