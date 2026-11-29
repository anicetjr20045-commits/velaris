import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

function getEnvConfig() {
  let supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://zoamdwupbhegcmancaeu.supabase.co';
  let supabaseSecretKey = process.env.SUPABASE_SECRET_KEY || '';
  if (!supabaseSecretKey) {
    try {
      const envPath = path.resolve(process.cwd(), '.env.local');
      if (fs.existsSync(envPath)) {
        for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
          const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
          if (m && m[1].trim() === 'SUPABASE_SECRET_KEY') {
            supabaseSecretKey = m[2].trim();
            break;
          }
        }
      }
    } catch {}
  }
  return { supabaseUrl, supabaseSecretKey };
}

const OWNER_PHONES = new Set(['22605777308', '22656240533', '22658357772']);
const OWNER_EMAILS = new Set([
  'wa_22605777308@djelia.store',
  'wa_22656240533@djelia.store',
  'wa_22658357772@djelia.store',
]);

function isOwnerAdmin(user: any): boolean {
  if (!user) return false;
  if (user.user_metadata?.is_admin === true || user.user_metadata?.role === 'admin') return true;
  const email = String(user.email || '').trim().toLowerCase();
  const phoneDigits = String(user.user_metadata?.phone || user.phone || '').replace(/\D/g, '');
  if (OWNER_EMAILS.has(email) || OWNER_PHONES.has(phoneDigits)) return true;
  const extraAdmins = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return Boolean(email && extraAdmins.includes(email));
}

export interface SupportAttachment {
  url: string;
  name: string;
  type?: string;
  size?: number;
}

export interface SupportMessage {
  id: string;
  senderRole: 'user' | 'admin';
  senderName: string;
  text: string;
  attachments: SupportAttachment[];
  createdAt: string;
}

export type SupportTicketStatus = 'open' | 'answered' | 'closed';

interface TicketPayload {
  status: SupportTicketStatus;
  category: string;
  studioName: string;
  userEmail: string;
  userPhone: string;
  unreadByAdmin: boolean;
  unreadByUser: boolean;
  lastMessageAt: string;
  messages: SupportMessage[];
}

function parseTicketRow(row: any) {
  let body: TicketPayload = {
    status: row.enabled ? 'open' : 'closed',
    category: row.trigger_value || 'Général',
    studioName: 'Créateur Studio',
    userEmail: '',
    userPhone: '',
    unreadByAdmin: false,
    unreadByUser: false,
    lastMessageAt: row.updated_at || row.created_at,
    messages: [],
  };
  try {
    const parsed = JSON.parse(row.text_body || '{}');
    body = {
      ...body,
      ...parsed,
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    };
  } catch {}
  return {
    id: row.id as string,
    userId: row.user_id as string,
    subject: String(row.name || 'Demande de support'),
    category: body.category || row.trigger_value || 'Général',
    status: (body.status || (row.enabled ? 'open' : 'closed')) as SupportTicketStatus,
    studioName: body.studioName || 'Créateur Studio',
    userEmail: body.userEmail || '',
    userPhone: body.userPhone || '',
    unreadByAdmin: Boolean(body.unreadByAdmin),
    unreadByUser: Boolean(body.unreadByUser),
    lastMessageAt: body.lastMessageAt || row.updated_at || row.created_at,
    createdAt: row.created_at as string,
    messages: body.messages,
  };
}

function sanitizeAttachments(raw: unknown): SupportAttachment[] {
  if (!Array.isArray(raw)) return [];
  const out: SupportAttachment[] = [];
  for (const item of raw.slice(0, 5)) {
    if (!item || typeof item !== 'object') continue;
    const url = String((item as any).url || '').trim();
    if (!url.startsWith('https://') && !url.startsWith('http://')) continue;
    out.push({
      url: url.slice(0, 600),
      name: String((item as any).name || 'fichier').slice(0, 120),
      type: String((item as any).type || '').slice(0, 80) || undefined,
      size: typeof (item as any).size === 'number' ? (item as any).size : undefined,
    });
  }
  return out;
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const authHeader = String(req.headers['authorization'] || '');
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ ok: false, error: 'Authentification requise.' });
  }

  const { supabaseUrl, supabaseSecretKey } = getEnvConfig();
  if (!supabaseSecretKey) {
    return res.status(500).json({ ok: false, error: 'Configuration serveur incomplète.' });
  }

  const admin = createClient(supabaseUrl, supabaseSecretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: authData, error: authErr } = await admin.auth.getUser(token);
  if (authErr || !authData?.user) {
    return res.status(401).json({ ok: false, error: 'Session expirée.' });
  }

  const caller = authData.user;
  const callerIsAdmin = isOwnerAdmin(caller);
  const callerMeta = (caller.user_metadata || {}) as Record<string, any>;

  if (req.method === 'GET') {
    const scope = String(req.query?.scope || 'user');
    const isAdminScope = scope === 'admin';
    if (isAdminScope && !callerIsAdmin) {
      return res.status(403).json({ ok: false, error: 'Accès administrateur requis.' });
    }

    let query = admin
      .from('automation_rules')
      .select('id, user_id, name, trigger_value, text_body, enabled, created_at, updated_at')
      .eq('trigger_type', 'support_ticket')
      .order('updated_at', { ascending: false })
      .limit(isAdminScope ? 200 : 50);

    if (!isAdminScope) {
      query = query.eq('user_id', caller.id);
    }

    const { data, error } = await query;
    if (error) {
      return res.status(500).json({ ok: false, error: error.message });
    }

    const tickets = (data || []).map(parseTicketRow);
    return res.status(200).json({ ok: true, tickets, isAdmin: callerIsAdmin });
  }

  if (req.method === 'POST') {
    const body = req.body || {};
    const action = String(body.action || '');

    if (action === 'create') {
      const subject = String(body.subject || '').trim().slice(0, 140);
      const category = String(body.category || 'Général').trim().slice(0, 60);
      const text = String(body.message || '').trim().slice(0, 4000);
      const attachments = sanitizeAttachments(body.attachments);

      if (!subject) {
        return res.status(400).json({ ok: false, error: 'Veuillez saisir un sujet.' });
      }
      if (!text && attachments.length === 0) {
        return res.status(400).json({ ok: false, error: 'Veuillez écrire un message ou joindre un fichier.' });
      }

      const now = new Date().toISOString();
      const firstMsg: SupportMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        senderRole: 'user',
        senderName: String(callerMeta.studio_name || callerMeta.full_name || caller.email || 'Créateur'),
        text,
        attachments,
        createdAt: now,
      };

      const payload: TicketPayload = {
        status: 'open',
        category,
        studioName: String(callerMeta.studio_name || callerMeta.full_name || 'Créateur Studio'),
        userEmail: String(caller.email || ''),
        userPhone: String(callerMeta.phone || caller.phone || ''),
        unreadByAdmin: true,
        unreadByUser: false,
        lastMessageAt: now,
        messages: [firstMsg],
      };

      const { data: inserted, error: insErr } = await admin
        .from('automation_rules')
        .insert({
          user_id: caller.id,
          name: subject,
          trigger_type: 'support_ticket',
          trigger_value: category,
          action_type: 'support',
          text_body: JSON.stringify(payload),
          enabled: true,
          updated_at: now,
        })
        .select('id, user_id, name, trigger_value, text_body, enabled, created_at, updated_at')
        .single();

      if (insErr || !inserted) {
        return res.status(500).json({ ok: false, error: insErr?.message || 'Création impossible.' });
      }
      return res.status(200).json({ ok: true, ticket: parseTicketRow(inserted) });
    }

    const ticketId = String(body.ticketId || '').trim();
    if (!ticketId) {
      return res.status(400).json({ ok: false, error: 'ticketId manquant.' });
    }

    const { data: existingRow, error: fetchErr } = await admin
      .from('automation_rules')
      .select('id, user_id, name, trigger_value, text_body, enabled, created_at, updated_at')
      .eq('id', ticketId)
      .eq('trigger_type', 'support_ticket')
      .single();

    if (fetchErr || !existingRow) {
      return res.status(404).json({ ok: false, error: 'Ticket introuvable.' });
    }

    const isOwner = existingRow.user_id === caller.id;
    if (!isOwner && !callerIsAdmin) {
      return res.status(403).json({ ok: false, error: 'Accès refusé.' });
    }

    const parsed = parseTicketRow(existingRow);
    const now = new Date().toISOString();

    if (action === 'reply') {
      const asAdmin = Boolean(body.asAdmin) && callerIsAdmin;
      const text = String(body.message || '').trim().slice(0, 4000);
      const attachments = sanitizeAttachments(body.attachments);
      if (!text && attachments.length === 0) {
        return res.status(400).json({ ok: false, error: 'Message ou fichier requis.' });
      }

      const newMsg: SupportMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        senderRole: asAdmin ? 'admin' : 'user',
        senderName: asAdmin
          ? 'Support Djélia'
          : String(callerMeta.studio_name || callerMeta.full_name || parsed.studioName || 'Créateur'),
        text,
        attachments,
        createdAt: now,
      };

      const nextPayload: TicketPayload = {
        status: asAdmin ? 'answered' : 'open',
        category: parsed.category,
        studioName: parsed.studioName,
        userEmail: parsed.userEmail,
        userPhone: parsed.userPhone,
        unreadByAdmin: asAdmin ? false : true,
        unreadByUser: asAdmin ? true : false,
        lastMessageAt: now,
        messages: [...parsed.messages, newMsg],
      };

      const { data: updated, error: updErr } = await admin
        .from('automation_rules')
        .update({
          text_body: JSON.stringify(nextPayload),
          enabled: true,
          updated_at: now,
        })
        .eq('id', ticketId)
        .select('id, user_id, name, trigger_value, text_body, enabled, created_at, updated_at')
        .single();

      if (updErr || !updated) {
        return res.status(500).json({ ok: false, error: updErr?.message || 'Erreur mise à jour.' });
      }
      return res.status(200).json({ ok: true, ticket: parseTicketRow(updated) });
    }

    if (action === 'close' || action === 'reopen') {
      const nextStatus: SupportTicketStatus = action === 'close' ? 'closed' : 'open';
      const nextPayload: TicketPayload = {
        status: nextStatus,
        category: parsed.category,
        studioName: parsed.studioName,
        userEmail: parsed.userEmail,
        userPhone: parsed.userPhone,
        unreadByAdmin: parsed.unreadByAdmin,
        unreadByUser: parsed.unreadByUser,
        lastMessageAt: parsed.lastMessageAt,
        messages: parsed.messages,
      };

      const { data: updated, error: updErr } = await admin
        .from('automation_rules')
        .update({
          text_body: JSON.stringify(nextPayload),
          enabled: action === 'reopen',
          updated_at: now,
        })
        .eq('id', ticketId)
        .select('id, user_id, name, trigger_value, text_body, enabled, created_at, updated_at')
        .single();

      if (updErr || !updated) {
        return res.status(500).json({ ok: false, error: updErr?.message || 'Erreur mise à jour.' });
      }
      return res.status(200).json({ ok: true, ticket: parseTicketRow(updated) });
    }

    if (action === 'mark_read') {
      const asAdmin = Boolean(body.asAdmin) && callerIsAdmin;
      const nextPayload: TicketPayload = {
        status: parsed.status,
        category: parsed.category,
        studioName: parsed.studioName,
        userEmail: parsed.userEmail,
        userPhone: parsed.userPhone,
        unreadByAdmin: asAdmin ? false : parsed.unreadByAdmin,
        unreadByUser: asAdmin ? parsed.unreadByUser : false,
        lastMessageAt: parsed.lastMessageAt,
        messages: parsed.messages,
      };

      await admin
        .from('automation_rules')
        .update({ text_body: JSON.stringify(nextPayload) })
        .eq('id', ticketId);

      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ ok: false, error: 'Action inconnue.' });
  }

  return res.status(405).json({ ok: false, error: 'Méthode non autorisée.' });
}
