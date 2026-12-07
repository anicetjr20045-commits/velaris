import { createClient } from '@supabase/supabase-js';
import type { ConversationItem, AutomationRule, AutomationMediaKind, PipelineLead, StudioMetrics, Order } from '../types';

/* Bornes des listes chargées par le Studio (protège les quotas gratuits Supabase) */
const LIST_LIMIT = 500;
const ORDER_LIMIT = 2000;

export function detectCountryFromPhone(phone?: string): { name: string; code: string } {
  if (!phone) return { name: 'Afrique de l’Ouest', code: 'AFR' };
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('225')) return { name: 'Côte d’Ivoire', code: 'CI' };
  if (digits.startsWith('226')) return { name: 'Burkina Faso', code: 'BF' };
  if (digits.startsWith('221')) return { name: 'Sénégal', code: 'SN' };
  if (digits.startsWith('223')) return { name: 'Mali', code: 'ML' };
  if (digits.startsWith('228')) return { name: 'Togo', code: 'TG' };
  if (digits.startsWith('229')) return { name: 'Bénin', code: 'BJ' };
  if (digits.startsWith('227')) return { name: 'Niger', code: 'NE' };
  if (digits.startsWith('224')) return { name: 'Guinée', code: 'GN' };
  if (digits.startsWith('237')) return { name: 'Cameroun', code: 'CM' };
  if (digits.startsWith('241')) return { name: 'Gabon', code: 'GA' };
  if (digits.startsWith('242')) return { name: 'Congo', code: 'CG' };
  if (digits.startsWith('243')) return { name: 'RDC', code: 'CD' };
  if (digits.startsWith('33')) return { name: 'France', code: 'FR' };
  return { name: 'International', code: 'INT' };
}

function formatExactOrderTime(dateStr?: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const metaEnv = (import.meta as any)?.env || {};
export const SUPABASE_CONFIG = {
  projectId: metaEnv.VITE_SUPABASE_PROJECT_ID || 'zoamdwupbhegcmancaeu',
  url: metaEnv.VITE_SUPABASE_URL || 'https://zoamdwupbhegcmancaeu.supabase.co',
  publishableKey: metaEnv.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_MlmyfrUphWnT6VpPAabFDg_rsvKZku_',
};

// Instance du client Supabase
export const supabase = createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.publishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

/**
 * Vérifie la connectivité avec le projet Supabase Velaris
 */
export async function checkSupabaseHealth(): Promise<{ online: boolean; project: string; message: string }> {
  try {
    const res = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/`, {
      method: 'GET',
      headers: {
        'apikey': SUPABASE_CONFIG.publishableKey,
      }
    });

    return {
      online: res.status === 200 || res.status === 400 || res.status === 401 || res.status === 403,
      project: SUPABASE_CONFIG.projectId,
      message: 'Connecté au projet Supabase Velaris',
    };
  } catch (err: any) {
    return {
      online: false,
      project: SUPABASE_CONFIG.projectId,
      message: err.message || 'Impossible de joindre Supabase',
    };
  }
}
function mapFunnelStage(stage: string): 'en_discussion' | 'nouveau' | 'devis' | 'livre' {
  if (!stage) return 'en_discussion';
  const s = stage.toLowerCase();
  if (s === 'new' || s === 'nouveau') return 'nouveau';
  if (s === 'delivered' || s === 'livre') return 'livre';
  if (s === 'paid' || s === 'presenting' || s === 'devis') return 'devis';
  return 'en_discussion';
}

/**
 * Récupère les conversations du studio connecté (ou données démo si visiteur non connecté)
 */
export async function getLiveConversations(): Promise<ConversationItem[]> {
  try {
    const { data, error } = await supabase
      .from('conversations')
      .select('id, funnel_stage, summary, last_message_at, ack_log, contacts(name, phone)')
      .order('last_message_at', { ascending: false })
      .limit(LIST_LIMIT);

    if (error) {
      console.error('[Supabase] getLiveConversations error:', error);
      return [];
    }

    if (!data || data.length === 0) {
      return [];
    }

    // Récupération des tout derniers messages réels pour chaque conversation
    const convIds = data.map((c: any) => c.id);
    const lastMsgMap = new Map<string, any>();
    if (convIds.length > 0) {
      try {
        const { data: recentMsgs } = await supabase
          .from('messages')
          .select('conversation_id, body, media_kind, transcript, direction, created_at')
          .in('conversation_id', convIds)
          .order('created_at', { ascending: false })
          .limit(300);
        if (recentMsgs) {
          for (const m of recentMsgs) {
            if (!lastMsgMap.has(m.conversation_id)) {
              lastMsgMap.set(m.conversation_id, m);
            }
          }
        }
      } catch {
        // repli gracieux
      }
    }

    return data.map((c: any) => {
      const ack = c.ack_log || {};
      const isArchived = Boolean(ack.archived);
      const lastMsg = lastMsgMap.get(c.id);

      // Statut non-lu fiable :
      // 1. Si ack.unread est explicitement défini (ex. forcé manuellement)
      // 2. Si un message a été reçu après la dernière consultation (last_message_at > last_read_at)
      // 3. Si le dernier message est sortant (envoyé par nous), ce n'est JAMAIS non-lu
      // 4. Sinon, par défaut le statut funnel_stage === 'new'
      let unread = c.funnel_stage === 'new';
      if (typeof ack.unread === 'boolean') {
        unread = ack.unread;
      }
      if (ack.last_read_at && c.last_message_at) {
        unread = new Date(c.last_message_at).getTime() > new Date(ack.last_read_at).getTime();
      }
      if (lastMsg?.direction === 'outbound') {
        unread = false;
      }

      // Formatage fin de l'heure du dernier échange (ex: 14:25 si aujourd'hui, sinon 12 nov.)
      const lastDate = c.last_message_at ? new Date(c.last_message_at) : null;
      let lastExchange = 'Récent';
      if (lastDate && !isNaN(lastDate.getTime())) {
        const isToday = new Date().toDateString() === lastDate.toDateString();
        lastExchange = isToday
          ? lastDate.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
          : lastDate.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
      }

      // Aperçu textuel vivant du dernier message réel (ou média)
      let preview = c.summary ? c.summary.slice(0, 90) + '...' : 'En discussion WhatsApp';
      let fullMessage = c.summary || '';
      if (lastMsg) {
        const prefix = lastMsg.direction === 'outbound' ? 'Vous : ' : '';
        if (lastMsg.body) {
          preview = prefix + (lastMsg.body.length > 70 ? lastMsg.body.slice(0, 70) + '...' : lastMsg.body);
          fullMessage = lastMsg.body;
        } else if (lastMsg.transcript) {
          preview = prefix + 'Note vocale : ' + (lastMsg.transcript.length > 60 ? lastMsg.transcript.slice(0, 60) + '...' : lastMsg.transcript);
          fullMessage = lastMsg.transcript;
        } else if (lastMsg.media_kind === 'audio') {
          preview = prefix + 'Note vocale';
          fullMessage = 'Note vocale';
        } else if (lastMsg.media_kind === 'image') {
          preview = prefix + 'Photo';
          fullMessage = 'Photo';
        } else if (lastMsg.media_kind === 'video') {
          preview = prefix + 'Vidéo';
          fullMessage = 'Vidéo';
        }
      }

      return {
        id: c.id,
        name: c.contacts?.name || (c.contacts?.phone ? `+${c.contacts.phone}` : 'Client WhatsApp'),
        phone: c.contacts?.phone || '',
        lastExchange,
        status: mapFunnelStage(c.funnel_stage),
        preview,
        fullMessage,
        facts: c.summary,
        unread,
        isArchived,
        archivedAt: ack.archived_at || undefined,
      };
    });
  } catch {
    return [];
  }
}

/**
 * Récupère les automatisations du studio connecté (ou règles démo si visiteur non connecté)
 */
export async function getLiveAutomationRules(): Promise<AutomationRule[]> {
  try {
    const { data, error } = await supabase
      .from('automation_rules')
      .select('id, name, trigger_value, action_type, text_body, media_path, caption, enabled')
      .eq('trigger_type', 'reaction')
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) {
      console.error('[Supabase] getLiveConversations error:', error);
      return [];
    }

    if (!data || data.length === 0) {
      return [];
    }

    return data.map((r: any) => {
      const kind = actionTypeToKind(r.action_type, r.media_path);
      let offerName: string | undefined = undefined;
      let amount: number | undefined = undefined;
      let currency: string | undefined = undefined;
      let confirmationMessage: string | undefined = undefined;
      let delayMinutes: number | undefined = undefined;
      let targetPhone: string | undefined = undefined;

      if (kind === 'payment') {
        try {
          const parsed = JSON.parse(r.text_body || '{}');
          offerName = parsed.offerName || parsed.offer_name || r.name;
          amount = typeof parsed.amount === 'number' ? parsed.amount : (parsed.amount ? Number(parsed.amount) : undefined);
          currency = parsed.currency || 'F CFA';
          confirmationMessage = parsed.confirmationMessage || r.caption || undefined;
        } catch {
          offerName = r.name;
          const match = (r.text_body || '').match(/(\d+[\d\s]*)/);
          if (match) amount = parseInt(match[1].replace(/\s/g, ''), 10);
        }
      } else if (kind === 'lyrics_auto' || kind === 'song_auto') {
        try {
          const parsed = JSON.parse(r.text_body || '{}');
          if (typeof parsed.delayMinutes === 'number' && Number.isFinite(parsed.delayMinutes)) {
            delayMinutes = Math.max(0, Math.round(parsed.delayMinutes));
          }
        } catch {
          delayMinutes = kind === 'song_auto' ? 13 : 0;
        }
      } else if (kind === 'voice_transcribe') {
        try {
          const parsed = JSON.parse(r.text_body || '{}');
          if (parsed.targetPhone) targetPhone = String(parsed.targetPhone);
        } catch {
          if (r.text_body) targetPhone = r.text_body.trim();
        }
      }

      return {
        id: r.id,
        name: r.name,
        emoji: r.trigger_value || '\u26A1',
        action: r.text_body || r.caption || '',
        active: !!r.enabled,
        kind,
        mediaPath: r.media_path || undefined,
        mediaUrl: r.media_path && (r.media_path.startsWith('http://') || r.media_path.startsWith('https://')) ? r.media_path : undefined,
        mediaName: r.media_path ? mediaNameOf(r.media_path) : undefined,
        offerName,
        amount,
        currency,
        confirmationMessage,
        delayMinutes,
        targetPhone,
      };
    });
  } catch {
    return [];
  }
}

const STAGE_TO_FUNNEL: Record<PipelineLead['stage'], string> = {
  nouveau: 'new',
  en_discussion: 'qualifying',
  devis: 'presenting',
  studio: 'paid',
  livre: 'delivered',
};

/* Enum funnel_stage : new, qualifying, presenting, objection, payment_pending, paid, delivered, lost */
function funnelToPipelineStage(stage: string | null): PipelineLead['stage'] {
  switch ((stage || '').toLowerCase()) {
    case 'new': return 'nouveau';
    case 'presenting':
    case 'payment_pending': return 'devis';
    case 'paid': return 'studio';
    case 'delivered': return 'livre';
    default: return 'en_discussion';
  }
}

/**
 * Pipeline de closing du studio connecté, construit sur les conversations WhatsApp réelles
 */
export async function getLivePipelineLeads(): Promise<PipelineLead[]> {
  try {
    const { data, error } = await supabase
      .from('conversations')
      .select('id, funnel_stage, summary, last_message_at, contacts(name, phone, occasion)')
      .order('last_message_at', { ascending: false })
      .limit(500);
    if (error || !data) return [];
    return data.map((c: any) => {
      const ct = Array.isArray(c.contacts) ? c.contacts[0] : c.contacts;
      return {
        id: c.id,
        name: ct?.name || ct?.phone || 'Client WhatsApp',
        phone: ct?.phone || undefined,
        lastExchange: c.last_message_at
          ? new Date(c.last_message_at).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
          : 'Récent',
        lastExchangeAt: c.last_message_at || undefined,
        stage: funnelToPipelineStage(c.funnel_stage),
        tag: ct?.occasion || undefined,
        summary: c.summary || undefined,
      };
    });
  } catch {
    return [];
  }
}

export async function updateLeadStage(conversationId: string, stage: PipelineLead['stage']): Promise<boolean> {
  const { error } = await supabase
    .from('conversations')
    .update({ funnel_stage: STAGE_TO_FUNNEL[stage], updated_at: new Date().toISOString() })
    .eq('id', conversationId);
  return !error;
}

/**
 * Écritures des règles d'automatisation (RLS : uniquement les règles du studio connecté)
 */
export async function setAutomationRuleEnabled(id: string, enabled: boolean): Promise<boolean> {
  const { error } = await supabase
    .from('automation_rules')
    .update({ enabled, updated_at: new Date().toISOString() })
    .eq('id', id);
  return !error;
}

export async function setAllAutomationRulesEnabled(enabled: boolean): Promise<boolean> {
  const { error } = await supabase
    .from('automation_rules')
    .update({ enabled, updated_at: new Date().toISOString() })
    .neq('enabled', enabled);
  return !error;
}

/* Le moteur velaris-agent envoie send_media via WAHA /api/sendFile : la vidéo se distingue par son extension */
const VIDEO_EXT = /\.(mp4|mov|m4v|webm|3gp)$/i;
const AUDIO_EXT = /\.(mp3|wav|m4a|ogg|opus|flac|aac)$/i;

function actionTypeToKind(actionType: string | null, mediaPath: string | null): AutomationMediaKind {
  if (actionType === 'generate_lyrics') return 'lyrics_auto';
  if (actionType === 'produce_song') return 'song_auto';
  if (actionType === 'transcribe_voice') return 'voice_transcribe';
  if (actionType === 'record_payment') return 'payment';
  if (actionType === 'send_voice') return 'voice';
  if (actionType === 'send_media') {
    if (mediaPath && VIDEO_EXT.test(mediaPath)) return 'video';
    if (mediaPath && AUDIO_EXT.test(mediaPath)) return 'music';
    return 'document';
  }
  return 'text';
}

/* '<uid>/automations/1727000000000-grille.pdf' -> 'grille.pdf' */
export function mediaNameOf(path: string): string {
  return (path.split('/').pop() || path).replace(/^\d{10,}-/, '');
}

export const AUTOMATION_MEDIA_BUCKET = 'product-files';
export const AUTOMATION_MEDIA_MAX_BYTES = 16 * 1024 * 1024;

/**
 * Dépose un média d'automatisation sur le serveur média VPS (zéro egress Supabase Storage)
 */
export async function uploadAutomationMedia(file: Blob, filename: string): Promise<{ path: string } | { error: string }> {
  if (file.size > AUTOMATION_MEDIA_MAX_BYTES) return { error: 'Fichier trop lourd (16 Mo maximum).' };
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user || !session.access_token) return { error: 'Connectez-vous pour enregistrer un média.' };
  const safe = filename.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.-]/g, '_').slice(-80);
  try {
    const res = await fetch('https://waha.velarisagent.life/api/media/upload', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        'X-File-Name': safe || 'media.bin',
        'Content-Type': (file.type || 'application/octet-stream').split(';')[0],
      },
      body: file,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.url) return { error: data?.error || `Échec upload (${res.status})` };
    return { path: data.url };
  } catch (err: any) {
    return { error: err?.message || 'Erreur réseau lors de l\'upload' };
  }
}

export async function getAutomationMediaUrl(path: string): Promise<string | null> {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const { data, error } = await supabase.storage.from(AUTOMATION_MEDIA_BUCKET).createSignedUrl(path, 3600);
  return error || !data ? null : data.signedUrl;
}

export async function removeAutomationMedia(path: string): Promise<void> {
  if (!path || path.startsWith('http://') || path.startsWith('https://')) return;
  await supabase.storage.from(AUTOMATION_MEDIA_BUCKET).remove([path]);
}

export async function saveAutomationRule(rule: {
  id?: string;
  name: string;
  emoji: string;
  action: string;
  active: boolean;
  kind?: AutomationMediaKind;
  mediaPath?: string;
  offerName?: string;
  amount?: number;
  currency?: string;
  confirmationMessage?: string;
  delayMinutes?: number;
  targetPhone?: string;
}): Promise<string | null> {
  const kind = rule.kind ?? 'text';
  let action_type = 'send_text';
  let text_body: string | null = null;
  let caption: string | null = null;

  if (kind === 'lyrics_auto') {
    action_type = 'generate_lyrics';
    const delay = typeof rule.delayMinutes === 'number' && Number.isFinite(rule.delayMinutes)
      ? Math.max(0, Math.round(rule.delayMinutes))
      : 0;
    text_body = JSON.stringify({ delayMinutes: delay });
    caption = delay > 0
      ? `Génération des paroles et livraison programmée sous ${delay} min (0.1 crédit).`
      : 'Génération autonome des paroles avec en-tête Style/Voix et livraison immédiate (0.1 crédit).';
  } else if (kind === 'song_auto') {
    action_type = 'produce_song';
    const delay = typeof rule.delayMinutes === 'number' && Number.isFinite(rule.delayMinutes)
      ? Math.max(0, Math.round(rule.delayMinutes))
      : 13;
    text_body = JSON.stringify({ delayMinutes: delay });
    caption = delay > 0
      ? `Extraction style/voix, production musicale et livraison programmée sous ${delay} min (1 crédit).`
      : 'Extraction style/voix, production musicale et livraison immédiate (1 crédit).';
  } else if (kind === 'voice_transcribe') {
    action_type = 'transcribe_voice';
    const cleanTarget = (rule.targetPhone || '').trim();
    text_body = JSON.stringify({ targetPhone: cleanTarget });
    caption = cleanTarget
      ? `Transcrit le vocal réagi et l'envoie vers ${cleanTarget} (0.1 crédit).`
      : 'Transcrit le vocal réagi et l’envoie au numéro configuré (0.1 crédit).';
  } else if (kind === 'payment') {
    action_type = 'record_payment';
    text_body = JSON.stringify({
      offerName: rule.offerName || rule.name,
      amount: rule.amount ?? 3000,
      currency: rule.currency || 'F CFA',
      confirmationMessage: rule.confirmationMessage || rule.action || '',
    });
    caption = rule.confirmationMessage || rule.action || null;
  } else if (kind === 'text') {
    action_type = 'send_text';
    text_body = rule.action;
  } else if (kind === 'voice') {
    action_type = 'send_voice';
  } else {
    action_type = 'send_media';
    caption = rule.action || null;
  }

  const row = {
    name: rule.name,
    trigger_type: 'reaction',
    trigger_value: rule.emoji,
    action_type,
    text_body,
    media_path: kind === 'payment' || kind === 'text' || kind === 'lyrics_auto' || kind === 'song_auto' ? null : rule.mediaPath ?? null,
    caption,
    enabled: rule.active,
  };
  if (rule.id) {
    const { error } = await supabase.from('automation_rules').update({ ...row, updated_at: new Date().toISOString() }).eq('id', rule.id);
    return error ? null : rule.id;
  }
  const { data, error } = await supabase.from('automation_rules').insert(row).select('id').single();
  return error || !data ? null : data.id;
}

export async function deleteAutomationRule(id: string): Promise<boolean> {
  const { error } = await supabase.from('automation_rules').delete().eq('id', id);
  return !error;
}

/**
 * Récupère les métriques du studio connecté (ou métriques démo si visiteur non connecté)
 */
export async function getLiveStudioMetrics(): Promise<StudioMetrics> {
  const empty: StudioMetrics = { totalRevenue: 0, ordersDelivered: 0, ordersActive: 0, adLeadsCount: 0, conversionRate: 0, currency: 'FCFA' };
  try {
    const { data: { session } } = await supabase.auth.getSession();
    // Visiteur ou nouveau studio : métriques initialisées à zéro
    if (!session?.user) return empty;

    // Utilisateur connecté : métriques STRICTEMENT isolées à son studio (RLS)
    const [balanceRes, ordersRes, convRes] = await Promise.all([
      supabase.from('revenue_opening_balances').select('amount_cents').eq('user_id', session.user.id).limit(1).maybeSingle(),
      supabase.from('orders').select('amount_cents, status').order('created_at', { ascending: false }).limit(ORDER_LIMIT),
      supabase.from('conversations').select('id', { count: 'exact', head: true }),
    ]);

    if (ordersRes.error) {
      console.error('[Supabase] getLiveStudioMetrics orders error:', ordersRes.error);
    }
    if (convRes.error) {
      console.error('[Supabase] getLiveStudioMetrics convs error:', convRes.error);
    }

    const opening = balanceRes.data?.amount_cents ? Number(balanceRes.data.amount_cents) / 100 : 0;
    let ordersSum = 0;
    let deliveredCount = 0;
    let activeCount = 0;
    for (const order of ordersRes.data || []) {
      const amt = Number(order.amount_cents || 0) / 100;
      if (order.status === 'delivered') {
        ordersSum += amt;
        deliveredCount++;
      } else if (order.status === 'validated' || order.status === 'pending') {
        ordersSum += amt;
        activeCount++;
      }
    }

    // Conversion : commandes payées ou livrées rapportées aux discussions ouvertes (briefs)
    const briefs = convRes.count ?? 0;
    const paid = deliveredCount + (ordersRes.data || []).filter(o => o.status === 'validated').length;
    return {
      totalRevenue: opening + ordersSum,
      ordersDelivered: deliveredCount,
      ordersActive: activeCount,
      adLeadsCount: briefs,
      conversionRate: briefs > 0 ? Math.round((Math.min(paid, briefs) / briefs) * 1000) / 10 : 0,
      currency: 'FCFA',
    };
  } catch {
    return empty;
  }
}

/**
 * Récupère les commandes du studio de l'utilisateur connecté
 */
export async function getLiveOrders(): Promise<Order[]> {
  try {
    let rawOrders: any[] | null = null;
    const { data, error } = await supabase
      .from('orders')
      .select('id, conversation_id, amount_cents, currency, status, payment_method, notes, created_at, stage, lyrics, recipient_name, occasion, style, voice, memories, contacts(name, phone, occasion)')
      .order('created_at', { ascending: false })
      .limit(ORDER_LIMIT);

    if (error) {
      console.error('[Supabase] getLiveOrders erreur avec jointure contacts:', error);
      // Fallback sans jointure pour garantir la résilience des commandes
      const fallback = await supabase
        .from('orders')
        .select('id, conversation_id, amount_cents, currency, status, payment_method, notes, created_at, stage, lyrics, recipient_name, occasion, style, voice, memories')
        .order('created_at', { ascending: false })
        .limit(ORDER_LIMIT);
      if (fallback.error) {
        console.error('[Supabase] getLiveOrders fallback erreur:', fallback.error);
        return [];
      }
      rawOrders = fallback.data;
    } else {
      rawOrders = data;
    }

    if (!rawOrders) return [];
    return rawOrders.map((o: any) => {
      let parsedLyrics: Order['lyrics'] | undefined = undefined;
      if (o.lyrics) {
        if (typeof o.lyrics === 'object' && o.lyrics.title && o.lyrics.verse1) {
          parsedLyrics = o.lyrics;
        } else if (typeof o.lyrics === 'string') {
          try {
            const json = JSON.parse(o.lyrics);
            if (json && json.title && json.verse1) {
              parsedLyrics = json;
            }
          } catch {
            const titleMatch = o.lyrics.match(/^\*([^\*\n]+)\*/m);
            const title = titleMatch ? titleMatch[1].trim() : `Chanson pour ${o.recipient_name || o.contacts?.name || 'Destinataire'}`;
            const v1Match = o.lyrics.match(/\[Couplet 1[^\n]*\]([\s\S]*?)(?=\n\[|$)/i);
            const chMatch = o.lyrics.match(/\[Refrain[^\n]*\]([\s\S]*?)(?=\n\[|$)/i);
            const v2Match = o.lyrics.match(/\[Couplet 2[^\n]*\]([\s\S]*?)(?=\n\[|$)/i);
            const outMatch = o.lyrics.match(/\[Outro[^\n]*\]([\s\S]*?)(?=\n\[|$)/i);
            parsedLyrics = {
              title,
              verse1: v1Match ? v1Match[1].trim() : '',
              chorus: chMatch ? chMatch[1].trim() : '',
              verse2: v2Match ? v2Match[1].trim() : '',
              outro: outMatch ? outMatch[1].trim() : '',
            };
          }
        }
      }

      let orderStatus: Order['status'] = 'brief_recu';
      if (o.status === 'delivered') {
        orderStatus = 'livre';
      } else if (o.status === 'validated' || o.status === 'paid' || o.stage === 'in_production') {
        orderStatus = 'paiement_valide';
      } else if (o.status === 'paroles_pretes' || o.stage === 'lyrics_validated' || o.stage === 'lyrics_sent' || (parsedLyrics && parsedLyrics.verse1.length > 20)) {
        orderStatus = 'paroles_pretes';
      }

      let transcription = '';
      if (Array.isArray(o.memories) && o.memories.length > 0) {
        transcription = o.memories.join(' • ');
      } else if (typeof o.memories === 'string') {
        transcription = o.memories;
      } else if (o.notes) {
        transcription = o.notes;
      }

      const phone = o.contacts?.phone || '';
      const geo = detectCountryFromPhone(phone);
      const exactTime = formatExactOrderTime(o.created_at);

      return {
        id: o.id,
        conversationId: o.conversation_id || undefined,
        clientName: o.contacts?.name || 'Client WhatsApp',
        clientPhone: phone,
        country: geo.name,
        countryCode: geo.code,
        exactTime,
        rawCreatedAt: o.created_at,
        occasion: o.occasion || o.contacts?.occasion || 'Commande personnalisée',
        recipient: o.recipient_name || o.contacts?.name || 'Destinataire',
        style: o.style || 'afro_love',
        voiceGender: o.voice === 'female' ? 'femme' : o.voice === 'duo' ? 'duo' : 'homme',
        status: orderStatus,
        amount: Number(o.amount_cents || 120000) / 100,
        paymentMethod: o.payment_method || 'Wave',
        createdAt: new Date(o.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
        transcription,
        lyrics: parsedLyrics,
      };
    });
  } catch {
    return [];
  }
}

/**
 * Met à jour une commande de façon persistante dans Supabase (paroles, statut, étape)
 */
export async function updateLiveOrder(
  orderId: string,
  patch: {
    status?: Order['status'];
    stage?: string;
    lyrics?: Order['lyrics'] | string;
    notes?: string;
  }
): Promise<boolean> {
  try {
    const updateData: any = { updated_at: new Date().toISOString() };
    if (patch.status) {
      if (patch.status === 'livre') {
        updateData.status = 'delivered';
      } else if (patch.status === 'paroles_pretes') {
        updateData.status = 'validated';
        updateData.stage = patch.stage || 'lyrics_validated';
      } else if (patch.status === 'paiement_valide') {
        updateData.status = 'validated';
      } else {
        updateData.status = 'pending';
      }
    }
    if (patch.stage) {
      updateData.stage = patch.stage;
    }
    if (patch.lyrics) {
      if (typeof patch.lyrics === 'string') {
        updateData.lyrics = patch.lyrics;
      } else {
        const fullLyrics = `*${patch.lyrics.title}*\n\n[Couplet 1]\n${patch.lyrics.verse1}\n\n[Refrain]\n${patch.lyrics.chorus}\n\n[Couplet 2]\n${patch.lyrics.verse2}\n\n[Outro]\n${patch.lyrics.outro}`;
        updateData.lyrics = fullLyrics;
      }
    }
    if (patch.notes) {
      updateData.notes = patch.notes;
    }

    const { error } = await supabase
      .from('orders')
      .update(updateData)
      .eq('id', orderId);

    return !error;
  } catch (err) {
    console.error('Error in updateLiveOrder:', err);
    return false;
  }
}

/**
 * Crée une nouvelle commande rattachée automatiquement au studio connecté via RLS
 */
export async function createLiveOrder(order: {
  clientName: string;
  clientPhone: string;
  occasion: string;
  amount: number;
  paymentMethod?: string;
  status?: string;
}): Promise<{ id: string } | null> {
  try {
    // 1. Créer le contact (hérite de user_id = auth.uid())
    const { data: contact, error: contactErr } = await supabase
      .from('contacts')
      .insert({
        name: order.clientName,
        phone: order.clientPhone,
        occasion: order.occasion,
        price_quoted_cents: Math.round(order.amount * 100),
      })
      .select('id')
      .single();

    if (contactErr || !contact) {
      console.error('Error creating contact:', contactErr);
      return null;
    }

    // 2. Créer la conversation associée
    const { data: conv } = await supabase
      .from('conversations')
      .insert({
        contact_id: contact.id,
        funnel_stage: order.status === 'livre' ? 'delivered' : 'paid',
        summary: `Commande ${order.occasion} pour ${order.clientName} (${order.amount} F CFA)`,
      })
      .select('id')
      .single();

    // 3. Créer la commande
    const { data: ord, error: ordErr } = await supabase
      .from('orders')
      .insert({
        contact_id: contact.id,
        conversation_id: conv?.id,
        amount_cents: Math.round(order.amount * 100),
        currency: 'XOF',
        status: order.status === 'livre' ? 'delivered' : 'validated',
        payment_method: order.paymentMethod || 'Wave',
        notes: `Créé depuis le Studio OS - ${order.occasion}`,
      })
      .select('id')
      .single();

    if (ordErr || !ord) {
      console.error('Error creating order:', ordErr);
      return null;
    }

    return { id: ord.id };
  } catch (err) {
    console.error('Exception in createLiveOrder:', err);
    return null;
  }
}

/**
 * Enregistre un paiement direct dans Supabase et met à jour le funnel de la conversation
 */
export async function recordDirectPayment(order: {
  clientName: string;
  clientPhone: string;
  amount: number;
  paymentMethod?: string;
  recipientName?: string;
  occasion?: string;
  notes?: string;
}): Promise<{ id: string } | null> {
  try {
    const cleanPhone = (order.clientPhone || '').replace(/[^\d+]/g, '');

    // 1. Chercher si le contact existe déjà
    let contactId: string | null = null;
    if (cleanPhone) {
      const { data: existing } = await supabase
        .from('contacts')
        .select('id')
        .eq('phone', cleanPhone)
        .limit(1)
        .maybeSingle();
      if (existing) {
        contactId = existing.id;
      }
    }

    // 2. Si contact inexistant, le créer
    if (!contactId) {
      const { data: newContact, error: contactErr } = await supabase
        .from('contacts')
        .insert({
          name: order.clientName || 'Client WhatsApp',
          phone: cleanPhone || `+22600000000`,
          occasion: order.occasion || 'Commande personnalisée',
          price_quoted_cents: Math.round(order.amount * 100),
        })
        .select('id')
        .single();

      if (contactErr || !newContact) {
        console.error('Error creating contact for payment:', contactErr);
        return null;
      }
      contactId = newContact.id;
    }

    // 3. Récupérer ou créer la conversation associée
    let convId: string | null = null;
    const { data: existingConv } = await supabase
      .from('conversations')
      .select('id')
      .eq('contact_id', contactId)
      .limit(1)
      .maybeSingle();

    if (existingConv) {
      convId = existingConv.id;
      await supabase
        .from('conversations')
        .update({
          funnel_stage: 'paid',
          updated_at: new Date().toISOString(),
        })
        .eq('id', convId);
    } else {
      const { data: newConv } = await supabase
        .from('conversations')
        .insert({
          contact_id: contactId,
          funnel_stage: 'paid',
          summary: `Paiement ${order.amount} F CFA reçu par ${order.paymentMethod || 'Wave'} pour ${order.clientName}`,
        })
        .select('id')
        .single();
      if (newConv) {
        convId = newConv.id;
      }
    }

    // 4. Insérer la commande payée
    const { data: ord, error: ordErr } = await supabase
      .from('orders')
      .insert({
        contact_id: contactId,
        conversation_id: convId,
        amount_cents: Math.round(order.amount * 100),
        currency: 'XOF',
        status: 'validated',
        stage: 'in_production',
        payment_method: order.paymentMethod || 'Wave',
        recipient_name: order.recipientName || order.clientName,
        occasion: order.occasion || 'Commande personnalisée',
        notes: order.notes || `Paiement direct reçu via ${order.paymentMethod || 'Wave'}`,
      })
      .select('id')
      .single();

    if (ordErr || !ord) {
      console.error('Error creating order in recordDirectPayment:', ordErr);
      return null;
    }

    return { id: ord.id };
  } catch (err) {
    console.error('Exception in recordDirectPayment:', err);
    return null;
  }
}

export function normalizeMediaUrl(url?: string | null): string {
  if (!url) return '';
  // Convertir l'URL locale du conteneur en URL publique Caddy accessible par le navigateur
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://waha.velarisagent.life';
  return url.replace(/https?:\/\/(localhost|127\.0\.0\.1):3000\//i, `${origin}/`);
}

/**
 * Récupère les messages d'une conversation spécifique (ou de toutes les conversations récentes)
 */
export async function getLiveMessages(conversationId?: string): Promise<any[]> {
  try {
    let query = supabase
      .from('messages')
      .select('id, role, direction, body, created_at, conversation_id, media_kind, media_url, media_path, transcript, conversations(contact_id, contacts(name, phone))')
      .order('created_at', { ascending: false });

    if (conversationId) {
      query = query.eq('conversation_id', conversationId);
    }

    // Les 100 plus récents, rendus dans l'ordre chronologique
    const { data, error } = await query.limit(100);
    if (error || !data) return [];
    return data.reverse().map((m: any) => ({
      ...m,
      media_path: normalizeMediaUrl(m.media_path),
      media_url: normalizeMediaUrl(m.media_url),
    }));
  } catch {
    return [];
  }
}

/**
 * Recherche multi-tables sécurisée par RLS pour le Copilot IA (contacts, commandes, conversations)
 */
export async function searchStudioData(term: string): Promise<{
  contacts: any[];
  orders: any[];
  conversations: any[];
  messages: any[];
}> {
  // Filtrage côté Postgres (ilike) et résultats bornés : jamais de téléchargement de tables entières.
  // Les caractères réservés de la syntaxe PostgREST (virgule, parenthèses) sont neutralisés.
  const clean = term.trim().replace(/[%_,()*"\\]/g, ' ').replace(/\s+/g, ' ').slice(0, 60);
  const empty = { contacts: [], orders: [], conversations: [], messages: [] };
  if (clean.length < 2) return empty;
  const like = `%${clean}%`;
  try {
    const [contactsRes, convsRes, msgsRes] = await Promise.all([
      supabase
        .from('contacts')
        .select('id, name, phone, occasion, price_quoted_cents, notes, created_at')
        .or(`name.ilike.${like},phone.ilike.${like},occasion.ilike.${like},notes.ilike.${like}`)
        .order('created_at', { ascending: false })
        .limit(20),
      supabase
        .from('conversations')
        .select('id, funnel_stage, summary, last_message_at, contacts(id, name, phone, occasion)')
        .ilike('summary', like)
        .order('last_message_at', { ascending: false })
        .limit(20),
      supabase
        .from('messages')
        .select('id, role, direction, body, created_at, conversation_id')
        .ilike('body', like)
        .order('created_at', { ascending: false })
        .limit(20),
    ]);

    const contacts = contactsRes.data || [];
    const contactIds = contacts.map(c => c.id).slice(0, 20);

    // Conversations et commandes des contacts trouvés par nom / téléphone
    const [convByContact, ordersRes] = contactIds.length
      ? await Promise.all([
          supabase
            .from('conversations')
            .select('id, funnel_stage, summary, last_message_at, contacts(id, name, phone, occasion)')
            .in('contact_id', contactIds)
            .order('last_message_at', { ascending: false })
            .limit(20),
          supabase
            .from('orders')
            .select('id, amount_cents, currency, status, payment_method, notes, created_at, contacts(name, phone, occasion)')
            .in('contact_id', contactIds)
            .order('created_at', { ascending: false })
            .limit(20),
        ])
      : [{ data: [] as any[] }, { data: [] as any[] }];

    const convs = new Map<string, any>();
    for (const c of [...(convByContact.data || []), ...(convsRes.data || [])]) convs.set(c.id, c);

    return {
      contacts,
      orders: ordersRes.data || [],
      conversations: [...convs.values()],
      messages: msgsRes.data || [],
    };
  } catch {
    return empty;
  }
}

export type StudioLiveTable = 'messages' | 'conversations' | 'orders' | 'automation_rules' | 'contacts';

/**
 * Abonnement Realtime Supabase aux tables du studio (RLS appliquée côté serveur).
 * Retourne la fonction de désabonnement.
 */
export function subscribeStudioRealtime(
  _tables: StudioLiveTable[],
  _onChange: (table: StudioLiveTable) => void
): () => void {
  // Optimisé pour le plan gratuit : pas de WebSocket Realtime permanent (économie de connexions et logs)
  return () => {};
}

/**
 * Recherche une conversation complète par numéro de téléphone (fragment accepté : +226…, 07…, 5835…)
 * Compare sur les chiffres uniquement, avec ou sans indicatif.
 */
export async function findConversationByPhone(fragment: string): Promise<{
  contact: any | null;
  conversation: any | null;
  messages: any[];
  orders: any[];
}> {
  const digits = fragment.replace(/\D/g, '');
  const empty = { contact: null, conversation: null, messages: [], orders: [] };
  if (digits.length < 4) return empty;
  try {
    // Pré-filtre Postgres sur les 4 derniers chiffres (les numéros peuvent contenir des espaces)
    const tail = digits.slice(-4);
    const tailPattern = `%${tail.split('').join('%')}%`;
    const { data: contacts } = await supabase
      .from('contacts')
      .select('id, name, phone, occasion, price_quoted_cents, notes, created_at')
      .ilike('phone', tailPattern)
      .limit(200);
    const contact = (contacts || []).find((c: any) => phoneMatches(c.phone, digits)) || null;
    if (!contact) return empty;

    const [convRes, ordersRes] = await Promise.all([
      supabase
        .from('conversations')
        .select('id, funnel_stage, summary, last_message_at')
        .eq('contact_id', contact.id)
        .order('last_message_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('orders')
        .select('id, amount_cents, status, payment_method, created_at')
        .eq('contact_id', contact.id)
        .order('created_at', { ascending: false }),
    ]);

    const conversation = convRes.data || null;
    const messages = conversation ? await getLiveMessages(conversation.id) : [];
    return { contact, conversation, messages, orders: ordersRes.data || [] };
  } catch {
    return empty;
  }
}

/**
 * Compare deux numéros sur leurs chiffres : correspondance si l'un contient l'autre
 * (gère l'indicatif +225 / +226 et les numéros locaux 07…).
 */
export function phoneMatches(phone: string | null | undefined, digits: string): boolean {
  if (!phone || !digits) return false;
  const p = phone.replace(/\D/g, '');
  if (!p) return false;
  if (p.includes(digits)) return true;
  // Numéro local avec 0 initial (ex. 07 88 12 43) contre numéro international
  const local = digits.replace(/^0+/, '');
  return local.length >= 4 && p.includes(local);
}

/**
 * Enregistre un message sortant dans Supabase pour garder l'historique synchrone
 */
export async function recordOutboundMessage(conversationId: string, body: string): Promise<boolean> {
  try {
    const { error } = await supabase.from('messages').insert({
      conversation_id: conversationId,
      role: 'assistant',
      direction: 'outbound',
      body: body,
    });
    return !error;
  } catch {
    return false;
  }
}

/**
 * Met à jour le statut d'archivage d'une conversation dans Supabase (diffusion Realtime immédiate)
 */
export async function updateConversationArchiveStatus(conversationId: string, isArchived: boolean): Promise<boolean> {
  try {
    const { data: current } = await supabase
      .from('conversations')
      .select('ack_log')
      .eq('id', conversationId)
      .maybeSingle();

    const ackLog = (current?.ack_log as Record<string, unknown>) || {};
    const updatedAckLog = {
      ...ackLog,
      archived: isArchived,
      archived_at: isArchived ? new Date().toISOString() : null,
    };

    const { error } = await supabase
      .from('conversations')
      .update({ ack_log: updatedAckLog, updated_at: new Date().toISOString() })
      .eq('id', conversationId);

    return !error;
  } catch (err) {
    console.error('Error updating conversation archive status:', err);
    return false;
  }
}

/**
 * Met à jour le statut de lecture d'une conversation dans Supabase (diffusion Realtime immédiate)
 */
export async function updateConversationReadStatus(conversationId: string, unread: boolean): Promise<boolean> {
  try {
    const { data: current } = await supabase
      .from('conversations')
      .select('ack_log')
      .eq('id', conversationId)
      .maybeSingle();

    const ackLog = (current?.ack_log as Record<string, unknown>) || {};
    const updatedAckLog = {
      ...ackLog,
      unread: unread,
      last_read_at: unread ? null : new Date().toISOString(),
    };

    const { error } = await supabase
      .from('conversations')
      .update({ ack_log: updatedAckLog, updated_at: new Date().toISOString() })
      .eq('id', conversationId);

    return !error;
  } catch (err) {
    console.error('Error updating conversation read status:', err);
    return false;
  }
}

/**
 * Enregistre ou met à jour une commande de chanson pour un contact / conversation
 */
export async function createOrUpdateLiveOrder(params: {
  contactId?: string;
  conversationId?: string;
  amountCents: number;
  paymentMethod?: string;
  status?: 'pending' | 'validated' | 'delivered';
  notes?: string;
}): Promise<{ success: boolean; orderId?: string; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('orders')
      .insert({
        contact_id: params.contactId || null,
        conversation_id: params.conversationId || null,
        amount_cents: params.amountCents,
        currency: 'XOF',
        status: params.status || 'pending',
        payment_method: params.paymentMethod || 'Wave',
        notes: params.notes || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select('id')
      .single();

    if (error) {
      console.error('Erreur insertion commande live:', error);
      return { success: false, error: error.message };
    }

    // Mettre à jour l'étape du funnel de la conversation si présente
    if (params.conversationId) {
      const nextStage = params.status === 'delivered' ? 'livre' : params.status === 'validated' ? 'paid' : 'devis';
      await supabase
        .from('conversations')
        .update({ funnel_stage: nextStage, updated_at: new Date().toISOString() })
        .eq('id', params.conversationId);
    }

    return { success: true, orderId: data?.id };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Erreur inattendue' };
  }
}
