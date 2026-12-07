import { createHash } from 'node:crypto';
import type { WahaClient } from '../send/waha-client.js';
import type { Db } from '../db/rest.js';
import type { DeepSeekProvider } from '../llm/deepseek.js';
import {
  extractLyricsBriefFromChat,
  composeLyrics,
  type ChatMessageForBrief,
} from '../llm/lyrics-composer.js';
import { startBackgroundProduction, parseLyricsHeader, extractVoiceAndStyleWithLlm } from '../services/music.js';

import type { AudioTranscriber } from '../services/transcribe.js';

export interface EmojiAutomationContext {
  waha?: WahaClient | undefined;
  db?: Db | undefined;
  transcriber?: AudioTranscriber | undefined;
  llmProvider?: DeepSeekProvider | undefined;
  log?: ((msg: string, meta?: Record<string, unknown>) => void) | undefined;
  signMedia?: ((path: string) => Promise<{ url: string; mimetype: string; filename: string }>) | undefined;
}

export interface EmojiAction {
  type: 'text' | 'voice' | 'video' | 'custom';
  label: string;
  content?: string;
  url?: string;
  execute?: (
    ctx: EmojiAutomationContext,
    session: string,
    chatId: string,
    reactedKey: string,
  ) => Promise<{ executed: boolean; action?: string; error?: string }>;
}

export const cleanEmoji = (s: string): string => (s || '').replace(/\uFE0F/g, '').trim();

export const EMOJI_AUTOMATIONS: Record<string, EmojiAction> = {
  // 1. 😊 — Message texte (accueil)
  [cleanEmoji('😊')]: {
    type: 'text',
    label: 'Accueil Djelia',
    content: `Bonjour et bienvenue chez Djelia . Nous faisons des chansons personnalisées pour tout type d'occasion.(Déclaration, anniversaire etc..) . C'est pour quelle occasion ?`,
  },
  // 2. ✨ — Message texte (présentation des offres)
  [cleanEmoji('✨')]: {
    type: 'text',
    label: 'Présentation des offres',
    content: `Nous avons deux formules pour vous :

- Chanson personnalisée : 1 200 F
- Chanson + vidéo montage avec vos photos : 3 000 F

Laquelle vous convient ?`,
  },
  // 3. 🙏 — Message texte (paiement Orange Money)
  [cleanEmoji('🙏')]: {
    type: 'text',
    label: 'Paiement Orange Money',
    content: `Vous pouvez donc passer au paiement +226 56240533 Wendyam Anicet junior Sekongo svp une capture pour vérifier le paiement 🙏`,
  },
  // 4. 💢 — Message texte (paiement Wave)
  [cleanEmoji('💢')]: {
    type: 'text',
    label: 'Paiement Wave',
    content: `Vous pouvez donc passer au paiement WAVE +225 0759600590
 Digital Starter svp une capture pour vérifier le paiement 🙏`,
  },
  // 5. 🥰 — Message texte (demande d'avis Facebook)
  [cleanEmoji('🥰')]: {
    type: 'text',
    label: 'Demande avis Facebook',
    content: `N'hésitez pas dès que vous pourrez de nous laisser un commentaire sur Facebook. Beaucoup souvent doutent 🙏😊
https://www.facebook.com/share/v/1DWErPGbXx/`,
  },
  // 6. ✍️ — Génération autonome et livraison directe des paroles au client (Option B)
  [cleanEmoji('✍️')]: {
    type: 'custom',
    label: 'Génération et livraison des paroles',
    content: `Merci de me donner votre retour sur le texte. Une fois la validation faite, la chanson sera finalisée et aucune modification ne pourra être apportée.`,
    execute: async (ctx, session, chatId, reactedKey) =>
      handleAutonomousLyricsGenerationAndDelivery(ctx, session, chatId, reactedKey),
  },
  // 7. ☺️ — Message vocal WhatsApp prise de commande (Voix féminine clonée)
  [cleanEmoji('☺️')]: {
    type: 'voice',
    label: 'Vocal prise de commande',
    url: 'https://waha.velarisagent.life/qr/assets/vocal_commande_soeur.opus',
  },
  // 8. 🎥 — Vidéo démo
  [cleanEmoji('🎥')]: {
    type: 'video',
    label: 'Vidéo démo',
    url: 'https://waha.velarisagent.life/qr/assets/324048.mp4',
  },
  // 9. 🎵 — Message vocal WhatsApp procédure (Voix féminine clonée)
  [cleanEmoji('🎵')]: {
    type: 'voice',
    label: 'Vocal procédure',
    url: 'https://waha.velarisagent.life/qr/assets/vocal_procedure_soeur.opus',
  },
  // 10. 🎉 — Clôture officielle de commande & confirmation de livraison
  [cleanEmoji('🎉')]: {
    type: 'custom',
    label: 'Confirmation livraison & clôture commande',
    execute: async (ctx, session, chatId, reactedKey) =>
      handleMarkDelivered(ctx, session, chatId, reactedKey),
  },
  // 11. ⭐ — Lancer la production musicale Suno V6 (avec délai de livraison différé 12-15 min)
  [cleanEmoji('⭐')]: {
    type: 'custom',
    label: 'Production musicale Suno V6',
    execute: async (ctx, session, chatId, reactedKey) =>
      handleConfirmAndProduceSong(ctx, session, chatId, reactedKey),
  },
  // 12. 💰 — Encaissement de vente · Formule Standard (1 200 F)
  [cleanEmoji('💰')]: {
    type: 'custom',
    label: 'Encaissement Formule Standard (1 200 F)',
    execute: async (ctx, session, chatId, reactedKey) =>
      handleRecordPayment(ctx, session, chatId, reactedKey, '💰', {
        offerName: 'Formule Standard 1 200 F',
        amount: 1200,
        confirmationMessage: 'Paiement de 1 200 F CFA bien reçu ! Votre chanson entre immédiatement en création dans notre studio.',
      }),
  },
  // 13. 💳 — Encaissement de vente · Formule Vidéo (3 000 F)
  [cleanEmoji('💳')]: {
    type: 'custom',
    label: 'Encaissement Formule Vidéo (3 000 F)',
    execute: async (ctx, session, chatId, reactedKey) =>
      handleRecordPayment(ctx, session, chatId, reactedKey, '💳', {
        offerName: 'Formule Chanson + Vidéo 3 000 F',
        amount: 3000,
        confirmationMessage: 'Paiement de 3 000 F CFA bien reçu ! Votre chanson et votre montage vidéo entrent en création dans notre studio.',
      }),
  },
};

const handledReactions = new Set<string>();
const sessionOwnerCache = new Map<string, { userId: string | null; expiresAt: number }>();
const SESSION_OWNER_TTL_MS = 5 * 60 * 1000;

export async function resolveSessionOwnerUserId(db: Db | undefined, session: string): Promise<string | null> {
  if (!db?.queryTable || !session) return null;
  const now = Date.now();
  const cached = sessionOwnerCache.get(session);
  if (cached && cached.expiresAt > now) return cached.userId;

  try {
    const rows = await db.queryTable<Array<{ user_id: string }>>(
      'wa_sessions',
      `session_name=eq.${encodeURIComponent(session)}&select=user_id&limit=1`,
    ).catch(() => []);
    const userId = rows?.[0]?.user_id || null;
    if (sessionOwnerCache.size >= 1000) {
      const oldest = sessionOwnerCache.keys().next();
      if (!oldest.done) sessionOwnerCache.delete(oldest.value);
    }
    if (userId) {
      sessionOwnerCache.set(session, { userId, expiresAt: now + SESSION_OWNER_TTL_MS });
    }
    return userId;
  } catch {
    return null;
  }
}

export function shouldProcessReaction(msgId: string, emoji: string): boolean {
  const key = `${msgId}_${emoji}_${Math.floor(Date.now() / 4000)}`;
  if (handledReactions.has(key)) return false;
  handledReactions.add(key);
  setTimeout(() => handledReactions.delete(key), 10000);
  return true;
}

export interface ResolvedAutomationContext {
  realChatId: string;
  contactId?: string;
  userId?: string;
  conversationId?: string;
  focusOrderId?: string | null;
}

/**
 * Résolution haute fidélité du destinataire et du contexte conversationnel.
 * Permet d'immuniser les automatisations contre les identifiants LID WhatsApp (@lid)
 * envoyés lors des réactions en résolvant le vrai numéro de téléphone (@c.us)
 * à partir du message ciblé (reactedKey) ou de la conversation en base.
 */
export async function resolveAutomationContext(
  ctx: EmojiAutomationContext,
  chatId: string,
  reactedKey?: string | null,
): Promise<ResolvedAutomationContext> {
  const result: ResolvedAutomationContext = { realChatId: chatId };
  if (!ctx.db) return result;

  try {
    // 1. Résolution prioritaire par le message réagi (wa_message_key)
    if (reactedKey) {
      const msgs = await ctx.db.queryTable?.<Array<{ id: string; conversation_id: string; user_id: string }>>(
        'messages',
        `wa_message_key=eq.${encodeURIComponent(reactedKey)}&select=id,conversation_id,user_id&limit=1`,
      ).catch(() => []);

      const msg = msgs?.[0];
      if (msg?.conversation_id) {
        result.conversationId = msg.conversation_id;
        if (msg.user_id) result.userId = msg.user_id;

        const convs = await ctx.db.queryTable?.<
          Array<{ id: string; user_id: string; contact_id: string; chat_id: string; focus_order_id: string | null }>
        >(
          'conversations',
          `id=eq.${encodeURIComponent(msg.conversation_id)}&select=id,user_id,contact_id,chat_id,focus_order_id&limit=1`,
        ).catch(() => []);

        const conv = convs?.[0];
        if (conv) {
          result.contactId = conv.contact_id;
          result.focusOrderId = conv.focus_order_id;
          if (conv.user_id) result.userId = conv.user_id;
          if (conv.chat_id && conv.chat_id.endsWith('@c.us')) {
            result.realChatId = conv.chat_id;
            return result;
          }
        }
      }
    }

    // 2. Si le chatId est déjà un numéro standard @c.us, chercher directement le contact
    if (chatId.includes('@c.us')) {
      const contacts = await ctx.db.queryTable?.<Array<{ id: string; user_id: string }>>(
        'contacts',
        `wa_jid=eq.${encodeURIComponent(chatId)}&select=id,user_id&limit=1`,
      ).catch(() => []);

      if (contacts?.[0]) {
        result.contactId = contacts[0].id;
        result.userId = contacts[0].user_id;

        const convs = await ctx.db.queryTable?.<Array<{ id: string; focus_order_id: string | null; chat_id: string }>>(
          'conversations',
          `contact_id=eq.${encodeURIComponent(contacts[0].id)}&order=created_at.desc&limit=1`,
        ).catch(() => []);
        if (convs?.[0]) {
          result.conversationId = convs[0].id;
          result.focusOrderId = convs[0].focus_order_id;
          if (convs[0].chat_id && convs[0].chat_id.endsWith('@c.us')) {
            result.realChatId = convs[0].chat_id;
          }
        }
        return result;
      }
    }

    // 3. Si chatId est un @lid ou si le contact direct n'a pas été trouvé, chercher dans conversations
    const convsByChat = await ctx.db.queryTable?.<
      Array<{ id: string; user_id: string; contact_id: string; chat_id: string; focus_order_id: string | null }>
    >(
      'conversations',
      `chat_id=eq.${encodeURIComponent(chatId)}&order=created_at.desc&limit=1`,
    ).catch(() => []);

    if (convsByChat?.[0]) {
      const conv = convsByChat[0];
      result.conversationId = conv.id;
      result.contactId = conv.contact_id;
      result.userId = conv.user_id;
      result.focusOrderId = conv.focus_order_id;
      if (conv.chat_id && conv.chat_id.endsWith('@c.us')) {
        result.realChatId = conv.chat_id;
      }
      return result;
    }

    // 4. Si contactId est résolu mais realChatId reste en @lid, interroger le contact pour obtenir son wa_jid
    if (result.contactId && result.realChatId.includes('@lid')) {
      const contactRows = await ctx.db.queryTable?.<Array<{ wa_jid: string }>>(
        'contacts',
        `id=eq.${encodeURIComponent(result.contactId)}&select=wa_jid&limit=1`,
      ).catch(() => []);
      if (contactRows?.[0]?.wa_jid && contactRows[0].wa_jid.endsWith('@c.us')) {
        result.realChatId = contactRows[0].wa_jid;
      }
    }
  } catch (err: any) {
    ctx.log?.(`⚠️ [resolveAutomationContext] Erreur de résolution pour ${chatId}: ${err?.message || err}`);
  }

  return result;
}

async function fetchWahaFallbackMessages(
  ctx: EmojiAutomationContext,
  session: string,
  targetChatId: string,
  rawChatId?: string,
  limit = 30,
): Promise<Array<{ id?: string; body?: string; fromMe?: boolean; timestamp?: number }>> {
  if (!ctx.waha?.getChatMessages) return [];
  let rows = await ctx.waha.getChatMessages(session, targetChatId, limit).catch(() => []);
  if (rows.length === 0 && rawChatId && rawChatId !== targetChatId) {
    rows = await ctx.waha.getChatMessages(session, rawChatId, limit).catch(() => []);
  }
  return rows;
}

function findWahaMessageByKey<T extends { id?: string }>(rows: T[], reactedKey: string): T | undefined {
  if (!reactedKey) return undefined;
  return rows.find((m) => m.id === reactedKey || (typeof m.id === 'string' && m.id.endsWith(`_${reactedKey}`)));
}

/**
 * Traite la réaction ✍️ : analyse les messages et vocaux transcrits, résout les rôles,
 * compose les paroles avec le style d'élite du studio et livre directement au client en 2 bulles.
 */
async function handleAutonomousLyricsGenerationAndDelivery(
  ctx: EmojiAutomationContext,
  session: string,
  chatId: string,
  reactedKey: string,
  options?: { delayMinutes?: number | undefined },
): Promise<{ executed: boolean; action?: string; error?: string }> {
  const log = ctx.log ?? console.log;

  if (!ctx.waha) {
    return { executed: false, error: 'missing_waha_client' };
  }

  // Si db ou llmProvider n'est pas fourni (ex: tests unitaires légers), repli propre sur le texte statique
  if (!ctx.db || !ctx.llmProvider) {
    const fallbackText = EMOJI_AUTOMATIONS[cleanEmoji('✍️')]?.content;
    if (fallbackText) {
      await ctx.waha.send(session, chatId, { kind: 'text', text: fallbackText });
      return { executed: true, action: 'Validation des paroles (fallback)' };
    }
    return { executed: false, error: 'missing_dependencies' };
  }

  log(`✍️ [RÉACTION PAROLES] Début de l'analyse autonome pour ${chatId}`);

  try {
    const resolved = await resolveAutomationContext(ctx, chatId, reactedKey);
    const targetChatId = resolved.realChatId || chatId;

    // 1. Trouver le contact et le propriétaire
    let contactId = resolved.contactId;
    let userId: string | undefined = resolved.userId || (await resolveSessionOwnerUserId(ctx.db, session)) || undefined;
    if (!contactId) {
      const contacts = await ctx.db.queryTable?.<Array<{ id: string; user_id: string }>>(
        'contacts',
        `wa_jid=eq.${encodeURIComponent(targetChatId)}&select=id,user_id&limit=1`,
      ).catch(() => []);
      const contact = contacts?.[0];
      if (contact) {
        contactId = contact.id;
        if (!userId) userId = contact.user_id;
      }
    }

    // 2. Trouver la conversation (si existante en base)
    let convId = resolved.conversationId;
    let focusOrderId = resolved.focusOrderId;
    if (!convId && contactId) {
      const convs = await ctx.db.queryTable?.<Array<{ id: string; user_id: string; focus_order_id: string | null }>>(
        'conversations',
        `contact_id=eq.${encodeURIComponent(contactId)}&order=created_at.desc&limit=1`,
      ).catch(() => []);
      const conv = convs?.[0];
      if (conv) {
        convId = conv.id;
        if (!userId) userId = conv.user_id;
        focusOrderId = conv.focus_order_id;
      }
    }

    // 3. Récupération des messages récents (Supabase prioritaire, repli WAHA direct pour sessions membres studio_*)
    let reactedText: string | null = null;
    let chatForBrief: ChatMessageForBrief[] = [];

    if (convId) {
      const rawMessages = await ctx.db.queryTable?.<
        Array<{
          id: string;
          direction?: string | null;
          role?: string | null;
          body: string | null;
          transcript: string | null;
          media_kind: string | null;
          wa_message_key: string | null;
          created_at: string;
        }>
      >('messages', `conversation_id=eq.${encodeURIComponent(convId)}&order=created_at.desc&limit=50`).catch(() => []);

      const messages = (rawMessages || []).reverse();
      if (reactedKey) {
        const targetMsg = messages.find((m) => m.wa_message_key === reactedKey);
        if (targetMsg) {
          reactedText = targetMsg.transcript || targetMsg.body || null;
        }
      }

      chatForBrief = messages
        .map((m) => {
          const isMerchant = m.direction === 'outbound' || m.role === 'merchant' || m.role === 'agent';
          return {
            role: isMerchant ? ('merchant' as const) : ('client' as const),
            text: (m.transcript || m.body || '').trim(),
            createdAt: m.created_at,
            isVoice: m.media_kind === 'audio' || Boolean(m.transcript),
          };
        })
        .filter((m) => m.text.length > 0);
    }

    if (chatForBrief.length === 0) {
      const wahaMsgs = await fetchWahaFallbackMessages(ctx, session, targetChatId, chatId, 30);
      const sortedWaha = [...wahaMsgs].reverse();
      if (reactedKey && !reactedText) {
        const wTarget = findWahaMessageByKey(sortedWaha, reactedKey);
        if (wTarget?.body) reactedText = wTarget.body;
      }
      chatForBrief = sortedWaha
        .map((m) => ({
          role: m.fromMe ? ('merchant' as const) : ('client' as const),
          text: String(m.body || '').trim(),
          createdAt: m.timestamp ? new Date(m.timestamp * 1000).toISOString() : new Date().toISOString(),
          isVoice: false,
        }))
        .filter((m) => m.text.length > 0);
    }

    if (chatForBrief.length === 0 && !contactId) {
      log(`✍️ Contact et historique introuvables pour ${targetChatId}, envoi du texte de secours`);
      await ctx.waha.send(session, targetChatId, {
        kind: 'text',
        text: EMOJI_AUTOMATIONS[cleanEmoji('✍️')]?.content || 'Merci de me donner votre retour sur le texte.',
      });
      return { executed: true, action: 'Validation des paroles (fallback sans historique)' };
    }

    log(`✍️ Analyse de ${chatForBrief.length} messages (textes et vocaux transcrits)...`);

    // 6. Vérification et débit de 0.1 crédit (si userId connu et débit serveur actif)
    let lyricsCreditRefund: (() => Promise<void>) | undefined;
    if (userId && ctx.db.debitUserCredits) {
      const debit = await ctx.db.debitUserCredits(
        userId,
        0.1,
        `Génération paroles WhatsApp (${targetChatId})`,
        'lyrics_generation',
      );
      if (!debit.ok) {
        log(`✍️ Crédit insuffisant pour ${userId} : ${debit.error}`);
        return { executed: false, error: debit.error || 'insufficient_credits' };
      }
      lyricsCreditRefund = debit.refund;
    }

    // 7. Extraction intelligente des rôles et des données de brief
    let extracted: Awaited<ReturnType<typeof extractLyricsBriefFromChat>>;
    try {
      extracted = await extractLyricsBriefFromChat(ctx.llmProvider, {
        messages: chatForBrief,
        reactedText,
        studioName: 'Velaris Studio',
      });
    } catch (extractErr) {
      if (lyricsCreditRefund) await lyricsCreditRefund();
      throw extractErr;
    }

    log(`✍️ Briefs extraits : ${extracted.briefs.length} chanson(s) détectée(s)`, {
      isMultiSong: extracted.isMultiSong,
      briefs: extracted.briefs.map((b) => ({
        recipient: b.recipientName,
        sender: b.senderName,
        occasion: b.occasion,
      })),
    });

    // 8. Composition et livraison pour chaque chanson
    for (let i = 0; i < extracted.briefs.length; i++) {
      const brief = extracted.briefs[i]!;

      log(`✍️ Rédaction de la chanson ${i + 1}/${extracted.briefs.length} pour ${brief.recipientName}...`);
      let composed: Awaited<ReturnType<typeof composeLyrics>>;
      try {
        composed = await composeLyrics(ctx.llmProvider, {
          recipientName: brief.recipientName,
          recipientRelation: brief.recipientRelation,
          senderName: brief.senderName,
          occasion: brief.occasion,
          style: brief.style,
          voice: brief.voice,
          language: brief.language,
          memories: brief.memories,
          studioName: 'Velaris Studio',
        });
      } catch (compErr) {
        if (i === 0 && lyricsCreditRefund) await lyricsCreditRefund();
        throw compErr;
      }

      // Bulle 1 : Le texte intégral de la chanson avec en-tête structuré juste en bas du titre
      const multiLabel = extracted.briefs.length > 1 ? ` (Option ${i + 1}/${extracted.briefs.length})` : '';
      const voiceLabel = brief.voice === 'male' ? 'voix masculine' : brief.voice === 'duo' ? 'voix duo' : 'voix féminine';
      const metaHeader = `Style : ${brief.style || 'Afro-pop acoustique douce'} | Voix : ${voiceLabel}`;
      const hasHeaderAlready = /\[\s*style\b/i.test(composed.lyrics) || /style\s*[:=\s]/i.test(composed.lyrics);
      const lyricsWithHeader = hasHeaderAlready ? composed.lyrics : `${metaHeader}\n\n${composed.lyrics}`;
      const lyricsMessage = `*« ${composed.title.toUpperCase()} »*${multiLabel}\n${lyricsWithHeader}`;
      const validationMessage = `Merci de me donner votre retour sur le texte. Une fois la validation faite, la chanson sera finalisée et aucune modification ne pourra être apportée. 🙏`;

      const delayMin = typeof options?.delayMinutes === 'number' && Number.isFinite(options.delayMinutes)
        ? Math.max(0, options.delayMinutes)
        : 0;

      // 8. Persistance dans la commande en base de données
      let orderId = focusOrderId || null;
      if (convId && (!orderId || i > 0)) {
        try {
          orderId = await ctx.db.rpc<string>('agent_open_order', { p_conversation: convId });
        } catch {
          // ignore
        }
      }

      if (delayMin > 0 && userId) {
        const baseMs = Date.now() + Math.round(delayMin * 60_000) + i * 4_000;
        const t1Iso = new Date(baseMs).toISOString();
        const t2Iso = new Date(baseMs + 2_000).toISOString();
        const h1 = createHash('sha256').update(lyricsMessage).digest('hex').slice(0, 16);
        const h2 = createHash('sha256').update(validationMessage).digest('hex').slice(0, 16);
        const idempBase = convId || targetChatId;

        await ctx.db.rpc('agent_enqueue_outbox', {
          p_user: userId,
          p_conversation: convId || null,
          p_order: orderId || null,
          p_turn: null,
          p_origin: 'delivery',
          p_kind: 'text',
          p_purpose: 'lyrics',
          p_is_relay: false,
          p_session: session,
          p_chat_id: targetChatId,
          p_body: lyricsMessage,
          p_media_path: null,
          p_caption: null,
          p_body_hash: h1,
          p_idempotency_key: `lyrics_auto_1_${idempBase}_${reactedKey || baseMs}_${i}`,
          p_lock_token: 0,
          p_status: 'pending',
          p_not_before: t1Iso,
        });

        await ctx.db.rpc('agent_enqueue_outbox', {
          p_user: userId,
          p_conversation: convId || null,
          p_order: orderId || null,
          p_turn: null,
          p_origin: 'delivery',
          p_kind: 'text',
          p_purpose: 'lyrics',
          p_is_relay: false,
          p_session: session,
          p_chat_id: targetChatId,
          p_body: validationMessage,
          p_media_path: null,
          p_caption: null,
          p_body_hash: h2,
          p_idempotency_key: `lyrics_auto_2_${idempBase}_${reactedKey || baseMs}_${i}`,
          p_lock_token: 0,
          p_status: 'pending',
          p_not_before: t2Iso,
        });
        log(`✍️ [PAROLES PROGRAMMÉES] Envoi prévu dans ${delayMin} min (${t1Iso}) vers ${targetChatId}`);
      } else {
        await ctx.waha.send(session, targetChatId, {
          kind: 'text',
          text: lyricsMessage,
        });

        // Petite respiration humaine de 1.5s entre les deux bulles
        await new Promise((resolve) => setTimeout(resolve, 1500));

        await ctx.waha.send(session, targetChatId, {
          kind: 'text',
          text: validationMessage,
        });
      }

      if (orderId) {
        await ctx.db.updateRows?.(
          'orders',
          `id=eq.${orderId}`,
          {
            lyrics: composed.lyrics,
            style: brief.style || null,
            voice: brief.voice || null,
            lyrics_source: 'ai_autonomous_composer',
          },
        ).catch(() => undefined);

        await ctx.db.rpc('agent_transition_order', {
          p_order: orderId,
          p_track: 'creative',
          p_event: 'lyrics_sent',
          p_actor: 'merchant',
          p_data: { via: 'emoji_automation_writing_hand', title: composed.title },
          p_inferred: false,
        }).catch(() => undefined);
      }
    }

    log(`✅ [RÉACTION PAROLES ✍️ TERMINÉE AVEC SUCCÈS] : Paroles livrées à ${targetChatId}`);
    return { executed: true, action: 'Génération et livraison des paroles réussie' };
  } catch (err: any) {
    const errorMsg = err?.message || String(err);
    log(`❌ Erreur dans handleAutonomousLyricsGenerationAndDelivery: ${errorMsg}`);
    return { executed: false, error: errorMsg };
  }
}

/**
 * Traite la réaction 🎉 : confirme la livraison, clôture la commande ouverte et marque
 * la frontière nette pour que les futures discussions soient rattachées au cycle suivant.
 */
async function handleMarkDelivered(
  ctx: EmojiAutomationContext,
  _session: string,
  chatId: string,
  _reactedKey: string,
): Promise<{ executed: boolean; action?: string; error?: string }> {
  const log = ctx.log ?? console.log;

  log(`🎉 [RÉACTION LIVRAISON CONFIRMÉE] Traitement pour ${chatId}`);

  if (!ctx.db) {
    return { executed: true, action: 'Confirmation livraison (simulation)' };
  }

  try {
    const resolved = await resolveAutomationContext(ctx, chatId, _reactedKey);
    const targetChatId = resolved.realChatId || chatId;

    // 1. Trouver le contact
    let contactId = resolved.contactId;
    if (!contactId) {
      const contacts = await ctx.db.queryTable?.<Array<{ id: string; user_id: string }>>(
        'contacts',
        `wa_jid=eq.${encodeURIComponent(targetChatId)}&select=id,user_id&limit=1`,
      ).catch(() => []);
      contactId = contacts?.[0]?.id;
    }

    if (!contactId) {
      log(`🎉 Contact introuvable pour ${targetChatId}`);
      return { executed: false, error: 'contact_not_found' };
    }

    // 2. Trouver la conversation
    let convId = resolved.conversationId;
    if (!convId) {
      const convs = await ctx.db.queryTable?.<Array<{ id: string }>>(
        'conversations',
        `contact_id=eq.${encodeURIComponent(contactId)}&order=created_at.desc&limit=1`,
      ).catch(() => []);
      convId = convs?.[0]?.id;
    }

    if (!convId) {
      log(`🎉 Conversation introuvable pour ${targetChatId}`);
      return { executed: false, error: 'conversation_not_found' };
    }

    // 3. Trouver la commande ouverte non livrée
    const openOrders = await ctx.db.queryTable?.<Array<{ id: string; version: number; stage: string }>>(
      'orders',
      `conversation_id=eq.${encodeURIComponent(convId)}&stage=not.in.(delivered,closed,cancelled)&order=created_at.desc&limit=1`,
    ).catch(() => []);
    const orderToClose = openOrders?.[0];

    // Calcul de la frontière temporelle exacte : si réagi sur un message précis,
    // on utilise la date exacte de ce message comme frontière absolue
    let boundaryTimestamp = new Date().toISOString();
    if (_reactedKey) {
      const reactedRows = await ctx.db.queryTable?.<Array<{ created_at: string }>>(
        'messages',
        `wa_message_key=eq.${encodeURIComponent(_reactedKey)}&select=created_at&limit=1`,
      ).catch(() => []);
      if (reactedRows?.[0]?.created_at) {
        boundaryTimestamp = reactedRows[0].created_at;
      }
    }

    if (orderToClose) {
      // Tenter la transition officielle
      await ctx.db.rpc<string>('agent_transition_order', {
        p_order: orderToClose.id,
        p_expected_version: orderToClose.version,
        p_track: 'creative',
        p_event: 'delivery_sent',
        p_actor: 'merchant',
        p_data: { via: 'emoji_automation_tada', emoji: '🎉', reacted_key: _reactedKey },
        p_inferred: false,
      }).catch(() => null);

      // Sceller la frontière exacte sur la commande
      await ctx.db.updateRows?.(
        'orders',
        `id=eq.${orderToClose.id}`,
        { stage: 'delivered', updated_at: boundaryTimestamp },
      ).catch(() => undefined);

      log(`🎉 Commande ${orderToClose.id} passée au statut livré/terminé (date frontière : ${boundaryTimestamp})`);
    } else {
      // Si la commande était déjà passée en livraison (ex: via le délai Suno),
      // ancrer la frontière exacte sur la commande la plus récente
      const recentOrders = await ctx.db.queryTable?.<Array<{ id: string }>>(
        'orders',
        `conversation_id=eq.${encodeURIComponent(convId)}&order=created_at.desc&limit=1`,
      ).catch(() => []);
      if (recentOrders?.[0]?.id) {
        await ctx.db.updateRows?.(
          'orders',
          `id=eq.${recentOrders[0].id}`,
          { stage: 'delivered', updated_at: boundaryTimestamp },
        ).catch(() => undefined);
        log(`🎉 Commande récente ${recentOrders[0].id} scellée avec la date frontière ${boundaryTimestamp}`);
      }
    }

    // 4. Inscrire le contact comme client fidèle (is_returning = true)
    await ctx.db.updateRows?.(
      'contacts',
      `id=eq.${encodeURIComponent(contactId)}`,
      { is_returning: true },
    ).catch(() => undefined);

    log(`✅ [COMMANDE CLÔTURÉE AVEC SUCCÈS 🎉] : Commande marquée terminée pour ${targetChatId}`);
    return { executed: true, action: 'Confirmation livraison & clôture commande' };
  } catch (err: any) {
    const errorMsg = err?.message || String(err);
    log(`❌ Erreur dans handleMarkDelivered: ${errorMsg}`);
    return { executed: false, error: errorMsg };
  }
}

/**
 * Traite la réaction ⭐ : extrait les paroles, le style et la voix,
 * et lance la production musicale Suno V6 en arrière-plan avec livraison différée 12-15 min.
 */
async function handleConfirmAndProduceSong(
  ctx: EmojiAutomationContext,
  session: string,
  chatId: string,
  reactedKey: string,
  options?: { delayMinutes?: number | undefined },
): Promise<{ executed: boolean; action?: string; error?: string }> {
  const log = ctx.log ?? console.log;
  const apiKey = process.env.KIE_API_KEY || '';

  if (!apiKey) {
    log('❌ KIE_API_KEY manquante pour la production musicale ⭐');
    return { executed: false, error: 'missing_kie_api_key' };
  }

  if (!ctx.db) {
    log('❌ Base de données manquante pour la production musicale ⭐');
    return { executed: false, error: 'missing_db' };
  }

  log(`⭐ [RÉACTION PRODUCTION MUSICALE] Traitement pour ${chatId} (clé réagie : ${reactedKey || 'aucune'})`);

  try {
    const resolved = await resolveAutomationContext(ctx, chatId, reactedKey);
    const targetChatId = resolved.realChatId || chatId;

    // 1. Trouver le contact et le propriétaire
    let contactId = resolved.contactId;
    let userId: string | undefined = resolved.userId || (await resolveSessionOwnerUserId(ctx.db, session)) || undefined;
    if (!contactId) {
      const contacts = await ctx.db.queryTable?.<Array<{ id: string; user_id: string }>>(
        'contacts',
        `wa_jid=eq.${encodeURIComponent(targetChatId)}&select=id,user_id&limit=1`,
      ).catch(() => []);
      const contact = contacts?.[0];
      if (contact) {
        contactId = contact.id;
        if (!userId) userId = contact.user_id;
      }
    }

    // 2. Trouver la conversation (si existante en base)
    let convId = resolved.conversationId;
    let focusOrderId = resolved.focusOrderId;
    if (!convId && contactId) {
      const convs = await ctx.db.queryTable?.<Array<{ id: string; user_id: string; focus_order_id: string | null }>>(
        'conversations',
        `contact_id=eq.${encodeURIComponent(contactId)}&order=created_at.desc&limit=1`,
      ).catch(() => []);
      const conv = convs?.[0];
      if (conv) {
        convId = conv.id;
        if (!userId) userId = conv.user_id;
        focusOrderId = conv.focus_order_id;
      }
    }

    // 3. Récupérer le message réagi (Supabase prioritaire, puis repli WAHA direct pour sessions studio_*)
    let lyrics: string | null = null;
    let reactedId: string | null = null;
    let wahaMsgsCache: Array<{ id?: string; body?: string; fromMe?: boolean; timestamp?: number }> | null = null;

    if (convId && reactedKey) {
      const msgRows = await ctx.db.queryTable?.<Array<{ id: string; body: string | null; transcript: string | null }>>(
        'messages',
        `wa_message_key=eq.${encodeURIComponent(reactedKey)}&select=id,body,transcript&limit=1`,
      ).catch(() => []);
      if (msgRows?.[0]) {
        lyrics = msgRows[0].transcript || msgRows[0].body || null;
        reactedId = msgRows[0].id;
      }
    }

    if (convId && (!lyrics || lyrics.length < 50)) {
      const recentMsgs = await ctx.db.queryTable?.<Array<{ id: string; body: string | null; transcript: string | null }>>(
        'messages',
        `conversation_id=eq.${encodeURIComponent(convId)}&order=created_at.desc&limit=15&select=id,body,transcript`,
      ).catch(() => []);
      const candidate = (recentMsgs || []).find((m) => {
        const text = m.transcript || m.body || '';
        return (
          text.length > 50 &&
          (/couplet|refrain|verse|chorus|\[intro\]/i.test(text) || text.split('\n').length >= 4)
        );
      });
      if (candidate) {
        lyrics = candidate.transcript || candidate.body || null;
        reactedId = candidate.id;
      }
    }

    if (!lyrics || lyrics.length < 50) {
      wahaMsgsCache = await fetchWahaFallbackMessages(ctx, session, targetChatId, chatId, 30);
      const wTarget = findWahaMessageByKey(wahaMsgsCache, reactedKey);
      if (wTarget?.body && wTarget.body.trim().length > 0) {
        lyrics = wTarget.body.trim();
      } else {
        const wCandidate = wahaMsgsCache.find((m) => {
          const text = String(m.body || '').trim();
          return (
            text.length > 50 &&
            (/couplet|refrain|verse|chorus|\[intro\]/i.test(text) || text.split('\n').length >= 4)
          );
        });
        if (wCandidate?.body) {
          lyrics = wCandidate.body.trim();
        }
      }
    }

    if (!lyrics) {
      log(`⭐ Aucune parole trouvée pour lancer la production musicale vers ${targetChatId}`);
      return { executed: false, error: 'lyrics_not_found' };
    }

    // 4. Analyse de l'en-tête (style, voix, titre) + filet de sécurité LLM isolé
    const header = parseLyricsHeader(lyrics);
    const cleanedLyrics = header.lyrics || lyrics;
    let style = header.style;
    let voice = header.voice;

    if ((!style || !voice) && ctx.llmProvider) {
      const llmExtracted = await extractVoiceAndStyleWithLlm(ctx.llmProvider, lyrics);
      if (!voice && llmExtracted.voice) voice = llmExtracted.voice;
      if (!style && llmExtracted.style) style = llmExtracted.style;
    }

    // Si le style ou la voix ne sont pas indiqués dans le message de paroles,
    // interroger la commande existante et les derniers messages de la discussion
    if (!style || !voice) {
      if (focusOrderId) {
        const orderRows = await ctx.db.queryTable?.<Array<{ style: string | null; voice: string | null }>>(
          'orders',
          `id=eq.${encodeURIComponent(focusOrderId)}&select=style,voice&limit=1`,
        ).catch(() => []);
        if (orderRows?.[0]) {
          if (!style && orderRows[0].style) style = orderRows[0].style;
          if (!voice && orderRows[0].voice) {
            const v = orderRows[0].voice.toLowerCase();
            if (v.includes('fem')) voice = 'female';
            else if (v.includes('masc') || v.includes('homme')) voice = 'male';
            else if (v.includes('duo')) voice = 'duo';
          }
        }
      }

      const recentTexts: string[] = [];
      if (convId) {
        const recentMsgs = await ctx.db.queryTable?.<Array<{ body: string | null; transcript: string | null; direction: string }>>(
          'messages',
          `conversation_id=eq.${encodeURIComponent(convId)}&order=created_at.desc&limit=25&select=body,transcript,direction`,
        ).catch(() => []);
        for (const m of (recentMsgs || [])) {
          const t = (m.transcript || m.body || '').trim();
          if (t) recentTexts.push(t);
        }
      } else {
        const wMsgs = wahaMsgsCache ?? (await fetchWahaFallbackMessages(ctx, session, targetChatId, chatId, 25));
        for (const m of wMsgs) {
          const t = String(m.body || '').trim();
          if (t) recentTexts.push(t);
        }
      }

      for (const text of recentTexts) {
        if (!text) continue;

        if (!voice) {
          if (/\b(?:voix\s*(?:d'homme|homme|masculin(?:e)?)|chanteur|voix\s*male)\b/i.test(text)) {
            voice = 'male';
          } else if (/\b(?:voix\s*(?:de\s*femme|femme|féminin(?:e)?)|chanteuse|voix\s*female)\b/i.test(text)) {
            voice = 'female';
          } else if (/\b(?:duo|duet|mixte)\b/i.test(text)) {
            voice = 'duo';
          }
        }

        if (!style) {
          const styleMatch = text.match(/(?:style|rythme|genre)\s*[:=\s-]\s*([a-zA-ZÀ-ÿ0-9\s\-]+)/i);
          if (styleMatch && styleMatch[1]) {
            const cs = styleMatch[1].trim();
            if (cs.length >= 3 && !/^(?:oui|non|ok|merci|svp|doux|dansant)\b/i.test(cs)) {
              style = cs;
            }
          }
          if (!style) {
            const genreMatch = text.match(/\b(afrobeat(?:\s+nigerian)?|afro-love|amapiano|rumba(?:\s+congolaise)?|zouk|gospel|reggae|coupé-décalé|highlife)\b/i);
            if (genreMatch && genreMatch[1]) {
              style = genreMatch[1];
            }
          }
        }
      }
    }

    const finalStyle = style || 'Afro-pop acoustique douce';
    const finalVoice = voice || 'female';

    // Trouver le titre
    let title = header.title;
    if (!title) {
      const firstLine = cleanedLyrics.split('\n').map((l) => l.trim()).filter(Boolean)[0];
      if (firstLine && !firstLine.startsWith('[') && firstLine.length <= 80) {
        title = firstLine.replace(/^[#*«»_"\s]+|[#*«»_"\s]+$/g, '');
      } else {
        title = 'Chanson personnalisée';
      }
    }

    // 5. Trouver ou créer la commande cible (si conversation en base)
    let orderId = focusOrderId || null;
    if (convId && !orderId) {
      const openOrders = await ctx.db.queryTable?.<Array<{ id: string }>>(
        'orders',
        `conversation_id=eq.${encodeURIComponent(convId)}&stage=not.in.(delivered,closed,cancelled)&order=created_at.desc&limit=1`,
      ).catch(() => []);
      orderId = openOrders?.[0]?.id || null;
    }
    if (convId && !orderId) {
      try {
        orderId = await ctx.db.rpc<string>('agent_open_order', { p_conversation: convId });
      } catch {
        // ignore
      }
    }

    if (orderId) {
      await ctx.db.updateRows?.(
        'orders',
        `id=eq.${orderId}`,
        {
          lyrics: cleanedLyrics,
          lyrics_message_id: reactedId,
          lyrics_source: 'merchant_reaction_star',
          style: finalStyle,
          voice: finalVoice,
          stage: 'lyrics_validated',
        },
      ).catch(() => undefined);
    }

    log(`🎵 [LANCEMENT PRODUCTION SUNO V6] Titre : "${title}" | Voix : ${finalVoice} | Style : ${finalStyle} | Commande : ${orderId || 'sans_id'}`);

    // 5b. Vérification et débit de 1 crédit pour la production chanson
    let songCreditRefund: (() => Promise<void>) | undefined;
    if (userId && ctx.db.debitUserCredits) {
      const debit = await ctx.db.debitUserCredits(
        userId,
        1,
        `Production chanson WhatsApp « ${title.slice(0, 40)} »`,
        'song_generation',
      );
      if (!debit.ok) {
        log(`⭐ Crédit insuffisant pour ${userId} : ${debit.error}`);
        return { executed: false, error: debit.error || 'insufficient_credits' };
      }
      songCreditRefund = debit.refund;
    }

    // 6. Lancer la production en arrière-plan (génération Kie + polling + enfilage différé)
    void startBackgroundProduction({
      apiKey,
      db: ctx.db,
      orderId: orderId || null,
      userId: userId || '',
      conversationId: convId || null,
      sessionName: session,
      chatId: targetChatId,
      title,
      style: finalStyle,
      voice: finalVoice,
      lyrics: cleanedLyrics,
      protectedSessions: ['anicet2'],
      log,
      onFailure: songCreditRefund,
      ...(typeof options?.delayMinutes === 'number' && Number.isFinite(options.delayMinutes)
        ? { targetDeliveryDelayMinutes: Math.max(0, options.delayMinutes) }
        : {}),
    }).catch(async (prodErr) => {
      log(`❌ Échec startBackgroundProduction: ${String(prodErr)}`);
      if (songCreditRefund) await songCreditRefund();
    });

    return { executed: true, action: `Production musicale lancée : "${title}" (⭐)` };
  } catch (err: any) {
    const errorMsg = err?.message || String(err);
    log(`❌ Erreur dans handleConfirmAndProduceSong: ${errorMsg}`);
    return { executed: false, error: errorMsg };
  }
}

export interface CountryInfo {
  code: string;
  name: string;
  currency: string;
}

/**
 * Détecte de manière déterministe le pays et la devise à partir de l'indicatif téléphonique.
 */
export function detectCountryFromPhone(digits: string): CountryInfo {
  const d = digits.replace(/\D/g, '');
  if (d.startsWith('225')) return { code: 'CI', name: "Côte d'Ivoire", currency: 'XOF' };
  if (d.startsWith('226')) return { code: 'BF', name: 'Burkina Faso', currency: 'XOF' };
  if (d.startsWith('221')) return { code: 'SN', name: 'Sénégal', currency: 'XOF' };
  if (d.startsWith('223')) return { code: 'ML', name: 'Mali', currency: 'XOF' };
  if (d.startsWith('228')) return { code: 'TG', name: 'Togo', currency: 'XOF' };
  if (d.startsWith('229')) return { code: 'BJ', name: 'Bénin', currency: 'XOF' };
  if (d.startsWith('227')) return { code: 'NE', name: 'Niger', currency: 'XOF' };
  if (d.startsWith('224')) return { code: 'GN', name: 'Guinée', currency: 'GNF' };
  if (d.startsWith('237')) return { code: 'CM', name: 'Cameroun', currency: 'XAF' };
  if (d.startsWith('241')) return { code: 'GA', name: 'Gabon', currency: 'XAF' };
  if (d.startsWith('242')) return { code: 'CG', name: 'Congo-Brazzaville', currency: 'XAF' };
  if (d.startsWith('243')) return { code: 'CD', name: 'RDC', currency: 'CDF' };
  if (d.startsWith('235')) return { code: 'TD', name: 'Tchad', currency: 'XAF' };
  if (d.startsWith('236')) return { code: 'CF', name: 'Centrafrique', currency: 'XAF' };
  if (d.startsWith('212')) return { code: 'MA', name: 'Maroc', currency: 'MAD' };
  if (d.startsWith('216')) return { code: 'TN', name: 'Tunisie', currency: 'TND' };
  if (d.startsWith('33')) return { code: 'FR', name: 'France', currency: 'EUR' };
  if (d.startsWith('32')) return { code: 'BE', name: 'Belgique', currency: 'EUR' };
  if (d.startsWith('1')) return { code: 'US', name: 'États-Unis / Canada', currency: 'USD' };
  return { code: 'INT', name: 'International', currency: 'XOF' };
}

const recentPaymentsCache = new Map<string, number>();
const PAYMENT_DEDUP_TTL_MS = 5 * 60 * 1000;

/**
 * Enregistre une vente / encaissement déclenché par une réaction emoji.
 * Extrait automatiquement le pays, le numéro, le nom et persiste l'événement dans le CRM / orders.
 */
export async function handleRecordPayment(
  ctx: EmojiAutomationContext,
  session: string,
  chatId: string,
  reactedKey: string,
  rawEmoji: string,
  params: {
    ruleId?: string;
    offerName?: string;
    amount?: number;
    currency?: string;
    confirmationMessage?: string;
  } = {},
): Promise<{ executed: boolean; action?: string; error?: string }> {
  const log = ctx.log;

  // 1. Résolution haute fidélité du destinataire (@c.us si @lid)
  const resolved = await resolveAutomationContext(ctx, chatId, reactedKey);
  const targetChatId = resolved.realChatId || chatId;

  // 2. Garde-fou d'unicité anti-doublon (5 min par destinataire et règle)
  const dedupKey = `${session}:${targetChatId}:${params.ruleId || rawEmoji}`;
  const lastTime = recentPaymentsCache.get(dedupKey);
  if (lastTime && Date.now() - lastTime < PAYMENT_DEDUP_TTL_MS) {
    log?.(`⚠️ [reaction-payment] Paiement déjà validé récemment pour ${targetChatId}`);
    return { executed: true, action: `Paiement déjà validé pour ${targetChatId}` };
  }

  // 3. Extraction des métadonnées téléphoniques et géographiques
  const cleanDigits = targetChatId.replace(/@.*$/, '').replace(/\D/g, '');
  const formattedPhone = cleanDigits ? `+${cleanDigits}` : targetChatId;
  const country = detectCountryFromPhone(cleanDigits);

  // 4. Extraction du nom client via WAHA ou conversation
  let clientName = 'Client WhatsApp';
  if (ctx.waha) {
    try {
      const wContact = await ctx.waha.getContact(session, targetChatId);
      if (wContact?.pushname) {
        clientName = wContact.pushname.trim();
      }
    } catch {}
  }

  // 5. Normalisation de l'offre et du montant
  const offerName = params.offerName || 'Formule Chanson Personnalisée';
  const amount = params.amount && params.amount > 0 ? params.amount : 3000;
  const currency = params.currency || country.currency || 'XOF';
  const confirmationText = params.confirmationMessage || '';

  // 6. Résolution de l'identifiant propriétaire
  const isMemberSession = session.startsWith('studio_');
  let ownerUserId: string | null = resolved.userId || null;
  if (!ownerUserId && ctx.db) {
    ownerUserId = await resolveSessionOwnerUserId(ctx.db, session);
  }
  if (!ownerUserId && ctx.db?.queryTable && !isMemberSession) {
    const adminSessions = await ctx.db.queryTable<Array<{ user_id: string }>>(
      'wa_sessions',
      'select=user_id&order=created_at.asc&limit=1',
    ).catch(() => []);
    ownerUserId = adminSessions?.[0]?.user_id || null;
  }

  log?.(`💰 [RÉACTION PAIEMENT DÉCLENCHÉE ${rawEmoji}] : "${offerName}" (${amount} ${currency}) pour ${clientName} (${formattedPhone}, ${country.name})`);

  // 7. Persistance en base PostgreSQL
  if (ctx.db?.insertRow) {
    try {
      const now = new Date().toISOString();
      let contactId = resolved.contactId || null;

      // Contact CRM
      if (!contactId && ctx.db.queryTable) {
        const ownerQuery = ownerUserId ? `user_id=eq.${encodeURIComponent(ownerUserId)}&` : '';
        const existingContacts = await ctx.db.queryTable<Array<{ id: string; name: string }>>(
          'contacts',
          `${ownerQuery}wa_jid=eq.${encodeURIComponent(targetChatId)}&select=id,name&limit=1`,
        ).catch(() => []);

        const firstContact = existingContacts?.[0];
        if (firstContact) {
          contactId = firstContact.id;
          if (clientName !== 'Client WhatsApp' && (!firstContact.name || firstContact.name.startsWith('Client '))) {
            await ctx.db.updateRows?.('contacts', `id=eq.${encodeURIComponent(contactId)}`, { name: clientName }).catch(() => null);
          }
        } else {
          const newContact = await ctx.db.insertRow<{ id: string }>(
            'contacts',
            {
              ...(ownerUserId ? { user_id: ownerUserId } : {}),
              name: clientName,
              phone: formattedPhone,
              wa_jid: targetChatId,
              source: 'whatsapp_reaction',
              occasion: offerName,
              notes: `Pays: ${country.name} (${country.code}) | Détection automatique par réaction emoji ${rawEmoji}`,
              price_quoted_cents: amount * 100,
            },
          ).catch((err) => {
            log?.(`⚠️ Erreur création contact paiement: ${err?.message || err}`);
            return null;
          });
          contactId = newContact?.id || null;
        }
      }

      // Conversation
      let conversationId = resolved.conversationId || null;
      if (!conversationId && contactId && ctx.db.queryTable) {
        const ownerQuery = ownerUserId ? `user_id=eq.${encodeURIComponent(ownerUserId)}&` : '';
        const existingConvs = await ctx.db.queryTable<Array<{ id: string }>>(
          'conversations',
          `${ownerQuery}contact_id=eq.${encodeURIComponent(contactId)}&select=id&limit=1`,
        ).catch(() => []);

        const firstConv = existingConvs?.[0];
        if (firstConv) {
          conversationId = firstConv.id;
          await ctx.db.updateRows?.(
            'conversations',
            `id=eq.${encodeURIComponent(conversationId)}`,
            { funnel_stage: 'paid', updated_at: now },
          ).catch(() => null);
        } else {
          const newConv = await ctx.db.insertRow<{ id: string }>(
            'conversations',
            {
              ...(ownerUserId ? { user_id: ownerUserId } : {}),
              contact_id: contactId,
              funnel_stage: 'paid',
              summary: `Vente validée par réaction ${rawEmoji} — ${offerName} (${amount} ${currency})`,
              last_message_at: now,
            },
          ).catch(() => null);
          conversationId = newConv?.id || null;
        }
      }

      // Commande
      const orderPayload: Record<string, unknown> = {
        amount_cents: Math.round(amount * 100),
        price_xof: amount,
        currency,
        status: 'validated',
        payment_status: 'paid',
        stage: 'paid',
        payment_method: 'WhatsApp Reaction',
        payment_confirmed_at: now,
        payment_confirmed_by: `reaction_${rawEmoji}`,
        occasion: offerName,
        recipient_name: clientName,
        notes: `Vente enregistrée par réaction WhatsApp ${rawEmoji} · Offre : ${offerName} (${amount} ${currency}) · Client : ${clientName} (${formattedPhone}, ${country.name})`,
      };
      if (ownerUserId) orderPayload.user_id = ownerUserId;
      if (contactId) orderPayload.contact_id = contactId;
      if (conversationId) orderPayload.conversation_id = conversationId;

      await ctx.db.insertRow('orders', orderPayload).catch((err) => {
        log?.(`⚠️ Erreur insertion commande paiement: ${err?.message || err}`);
      });

      recentPaymentsCache.set(dedupKey, Date.now());
    } catch (dbErr: any) {
      log?.(`❌ Erreur persistance DB paiement: ${dbErr?.message || dbErr}`);
    }
  }

  // 8. Envoi optionnel du message de confirmation sur WhatsApp
  if (confirmationText.trim() && ctx.waha) {
    try {
      await ctx.waha.send(session, targetChatId, {
        kind: 'text',
        text: confirmationText.trim(),
      });
    } catch (wahaErr: any) {
      log?.(`⚠️ Erreur envoi confirmation WhatsApp: ${wahaErr?.message || wahaErr}`);
    }
  }

  return {
    executed: true,
    action: `Vente enregistrée : ${offerName} (${amount} ${currency}) - ${clientName} (${country.name})`,
  };
}

/**
 * Traite la réaction de transcription vocale (transcribe_voice) :
 * Télécharge le message vocal réagi via WAHA (ou Supabase), débite 0.1 crédit,
 * transcrit fidèlement via AudioTranscriber, puis envoie le texte au numéro configuré.
 */
async function handleTranscribeVoiceAndForward(
  ctx: EmojiAutomationContext,
  session: string,
  chatId: string,
  reactedKey: string,
  targetPhone: string,
): Promise<{ executed: boolean; action?: string; error?: string }> {
  const log = ctx.log ?? console.log;
  if (!ctx.waha) return { executed: false, error: 'missing_waha_client' };
  if (!ctx.transcriber) return { executed: false, error: 'missing_transcriber' };

  const digits = String(targetPhone || '').replace(/\D/g, '');
  if (digits.length < 8) {
    log(`🎙️ [TRANSCRIPTION] Numéro de destination invalide ou manquant (${targetPhone})`);
    return { executed: false, error: 'invalid_target_phone' };
  }
  const targetJid = `${digits}@c.us`;

  try {
    const resolved = await resolveAutomationContext(ctx, chatId, reactedKey);
    const sourceChatId = resolved.realChatId || chatId;
    const userId: string | undefined = resolved.userId || (await resolveSessionOwnerUserId(ctx.db, session)) || undefined;

    log(`🎙️ [TRANSCRIPTION VOCALE] Recherche audio pour ${sourceChatId} (clé : ${reactedKey || 'aucune'}) -> envoi vers ${targetJid}`);

    let audioBuf: Buffer | null = null;
    let mimeType = 'audio/ogg; codecs=opus';
    let existingTranscript: string | null = null;

    // 1. Recherche directe dans WAHA avec downloadMedia=true (compatible sessions studio_* et standard)
    if (ctx.waha.getChatMessages && ctx.waha.downloadMediaUrl) {
      let wMsgs = await ctx.waha.getChatMessages(session, sourceChatId, 30, true).catch(() => []);
      if (wMsgs.length === 0 && chatId !== sourceChatId) {
        wMsgs = await ctx.waha.getChatMessages(session, chatId, 30, true).catch(() => []);
      }
      const targetMsg = reactedKey
        ? findWahaMessageByKey(wMsgs, reactedKey)
        : wMsgs.find((m) => m.hasMedia && m.media?.url && (m.media.mimetype || '').toLowerCase().includes('audio'));
      if (targetMsg?.media?.url) {
        mimeType = targetMsg.media.mimetype || mimeType;
        audioBuf = await ctx.waha.downloadMediaUrl(session, targetMsg.media.url);
      }
    }

    // 2. Repli Supabase si l'audio ou sa transcription existe déjà en base
    if (!audioBuf && ctx.db?.queryTable && reactedKey) {
      const dbMsgs = await ctx.db.queryTable<Array<{ media_path: string | null; media_mime: string | null; transcript: string | null }>>(
        'messages',
        `wa_message_key=eq.${encodeURIComponent(reactedKey)}&select=media_path,media_mime,transcript&limit=1`,
      ).catch(() => []);
      const row = dbMsgs?.[0];
      if (row?.transcript && row.transcript.trim().length > 0) {
        existingTranscript = row.transcript.trim();
      } else if (row?.media_path && ctx.waha.downloadMediaUrl) {
        mimeType = row.media_mime || mimeType;
        audioBuf = await ctx.waha.downloadMediaUrl(session, row.media_path);
      }
    }

    if (!audioBuf && !existingTranscript) {
      log(`🎙️ [TRANSCRIPTION] Aucun média audio trouvé pour la clé ${reactedKey}`);
      return { executed: false, error: 'audio_not_found' };
    }

    // 3. Débit de 0.1 crédit (remboursé si échec de transcription)
    let creditRefund: (() => Promise<void>) | undefined;
    if (userId && ctx.db?.debitUserCredits) {
      const debit = await ctx.db.debitUserCredits(
        userId,
        0.1,
        `Transcription vocale WhatsApp (${sourceChatId})`,
        'voice_transcription',
      );
      if (!debit.ok) {
        log(`🎙️ Crédit insuffisant pour ${userId} : ${debit.error}`);
        return { executed: false, error: debit.error || 'insufficient_credits' };
      }
      creditRefund = debit.refund;
    }

    let transcript = existingTranscript;
    if (!transcript && audioBuf) {
      try {
        transcript = await ctx.transcriber.transcribeBuffer(audioBuf, mimeType);
      } catch (err) {
        if (creditRefund) await creditRefund();
        throw err;
      }
    }

    if (!transcript || !transcript.trim()) {
      if (creditRefund) await creditRefund();
      log(`🎙️ [TRANSCRIPTION] Résultat vide pour ${reactedKey}`);
      return { executed: false, error: 'empty_transcript' };
    }

    const senderDigits = sourceChatId.replace(/@(?:c\.us|lid)$/i, '');
    const senderLabel = /^\d+$/.test(senderDigits) ? `+${senderDigits}` : sourceChatId;
    const text = `Transcription vocale (${senderLabel}) :\n\n${transcript.trim()}`;

    await ctx.waha.send(session, targetJid, { kind: 'text', text });
    log(`✅ [TRANSCRIPTION ENVOYÉE] Vers ${targetJid} (${transcript.trim().length} car.)`);
    return { executed: true, action: `Transcription envoyée à +${digits}` };
  } catch (err: any) {
    const errorMsg = err?.message || String(err);
    log(`❌ [TRANSCRIPTION] Erreur : ${errorMsg}`);
    return { executed: false, error: errorMsg };
  }
}

export async function executeEmojiAutomation(
  session: string,
  chatId: string,
  rawEmoji: string,
  reactedKey: string,
  wahaOrCtx: WahaClient | EmojiAutomationContext | undefined,
  logFn?: (msg: string, meta?: Record<string, unknown>) => void,
): Promise<{ executed: boolean; action?: string; error?: string }> {
  const emoji = cleanEmoji(rawEmoji);

  // Normaliser le contexte
  const ctx: EmojiAutomationContext =
    wahaOrCtx && typeof (wahaOrCtx as any).send === 'function'
      ? { waha: wahaOrCtx as WahaClient, ...(logFn !== undefined ? { log: logFn } : {}) }
      : (wahaOrCtx as EmojiAutomationContext) || (logFn !== undefined ? { log: logFn } : {});

  const log = ctx.log ?? logFn;

  if (!shouldProcessReaction(reactedKey || chatId, emoji)) {
    log?.('[reaction-automation] Doublon ignoré', { reactedKey, emoji });
    return { executed: false, action: 'deduplicated' };
  }

  const isMemberSession = session.startsWith('studio_');
  const defaultAction = isMemberSession ? undefined : EMOJI_AUTOMATIONS[emoji];

  // OPTIMISATION ULTRA-RÉACTIVE (0ms de latence DB) — uniquement pour la session studio principale (`Test`),
  // jamais pour les sessions membres `studio_*` qui utilisent exclusivement leurs propres règles.
  if (defaultAction && defaultAction.type !== 'custom' && !chatId.includes('@lid')) {
    log?.(`⚡ [ACTION DIRECTE STUDIO ${rawEmoji}] : "${defaultAction.label}" vers ${chatId}`);

    if (!ctx.waha) {
      log?.('[reaction-automation] WahaClient manquant');
      return { executed: false, error: 'missing_waha_client' };
    }

    try {
      if (defaultAction.type === 'text' && defaultAction.content) {
        await ctx.waha.send(session, chatId, { kind: 'text', text: defaultAction.content });
      } else if (defaultAction.type === 'voice' && defaultAction.url) {
        await ctx.waha.send(session, chatId, {
          kind: 'voice',
          url: defaultAction.url,
          mimetype: 'audio/ogg; codecs=opus',
        });
      } else if (defaultAction.type === 'video' && defaultAction.url) {
        await ctx.waha.send(session, chatId, {
          kind: 'video',
          url: defaultAction.url,
          mimetype: 'video/mp4',
          filename: 'video-demo.mp4',
          caption: 'Vidéo Démo',
        });
      }
      return { executed: true, action: defaultAction.label };
    } catch (err: any) {
      const errorMsg = err?.message || String(err);
      log?.(`❌ Erreur exécution action ${rawEmoji} :`, { error: errorMsg });
      return { executed: false, error: errorMsg };
    }
  }

  // RECHERCHE DYNAMIQUE DANS LA TABLE automation_rules (strictement isolée par user_id sur les sessions membres)
  let customRule: {
    id: string;
    name: string;
    trigger_value: string;
    action_type: string;
    text_body: string | null;
    media_path: string | null;
    caption: string | null;
  } | null = null;

  if (ctx.db?.queryTable) {
    try {
      let ownerFilter = '';
      if (isMemberSession) {
        const ownerUserId = await resolveSessionOwnerUserId(ctx.db, session);
        if (!ownerUserId) {
          log?.(`⚠️ [reaction-automation] Propriétaire introuvable pour session ${session}`);
          return { executed: false, error: 'session_owner_not_found' };
        }
        ownerFilter = `user_id=eq.${encodeURIComponent(ownerUserId)}&`;
      } else {
        const ownerUserId = await resolveSessionOwnerUserId(ctx.db, session);
        if (ownerUserId) {
          ownerFilter = `user_id=eq.${encodeURIComponent(ownerUserId)}&`;
        }
      }

      const dbRules = await ctx.db.queryTable<Array<{
        id: string;
        name: string;
        trigger_value: string;
        action_type: string;
        text_body: string | null;
        media_path: string | null;
        caption: string | null;
      }>>(
        'automation_rules',
        `${ownerFilter}trigger_type=eq.reaction&enabled=eq.true&select=id,name,trigger_value,action_type,text_body,media_path,caption&order=updated_at.desc&limit=100`,
      ).catch(() => []);
      customRule = dbRules?.find((r) => cleanEmoji(r.trigger_value) === emoji) || null;
    } catch (err: any) {
      log?.(`⚠️ [reaction-automation] Erreur consultation automation_rules: ${err?.message || err}`);
    }
  }

  if (!customRule && !defaultAction) {
    return { executed: false };
  }

  // Résolution du destinataire standard (@c.us) en cas d'identifiant LID WhatsApp
  let targetChatId = chatId;
  if (!isMemberSession && (chatId.includes('@lid') || defaultAction?.type === 'custom')) {
    const resolved = await resolveAutomationContext(ctx, chatId, reactedKey);
    targetChatId = resolved.realChatId || chatId;
  } else if (isMemberSession && targetChatId.endsWith('@lid') && ctx.waha) {
    const c = await ctx.waha.getContact(session, targetChatId).catch(() => null);
    if (c?.id && c.id.endsWith('@c.us')) {
      targetChatId = c.id;
    }
  }

  // EXÉCUTION D'UNE RÈGLE DYNAMIQUE CRÉÉE PAR L'UTILISATEUR
  if (customRule) {
    log?.(`⚡ [AUTOMATISATION DYNAMIQUE DÉCLENCHÉE ${rawEmoji}] : "${customRule.name}" (${customRule.action_type}) vers ${targetChatId} (source: ${chatId})`);

    // Cas spécifiques : Génération autonome de paroles (0.1 cr.) et Production musicale Suno (1 cr.)
    if (customRule.action_type === 'generate_lyrics' || customRule.action_type === 'produce_song') {
      let delayMinutes: number | undefined;
      if (customRule.text_body) {
        try {
          const parsed = JSON.parse(customRule.text_body);
          if (typeof parsed.delayMinutes === 'number' && Number.isFinite(parsed.delayMinutes)) {
            delayMinutes = Math.max(0, Math.round(parsed.delayMinutes));
          }
        } catch {
          // ignore
        }
      }
      if (customRule.action_type === 'generate_lyrics') {
        return await handleAutonomousLyricsGenerationAndDelivery(ctx, session, targetChatId, reactedKey, { delayMinutes });
      }
      return await handleConfirmAndProduceSong(ctx, session, targetChatId, reactedKey, { delayMinutes });
    }

    // Cas spécifique : Transcription fidèle d'un message vocal (0.1 cr.) et envoi vers un numéro configuré
    if (customRule.action_type === 'transcribe_voice') {
      let targetPhone = '';
      if (customRule.text_body) {
        try {
          const parsed = JSON.parse(customRule.text_body);
          if (parsed.targetPhone) targetPhone = String(parsed.targetPhone);
        } catch {
          targetPhone = customRule.text_body.trim();
        }
      }
      return await handleTranscribeVoiceAndForward(ctx, session, targetChatId, reactedKey, targetPhone);
    }

    // Cas spécifique : Enregistrement de vente / encaissement dans le CRM
    if (customRule.action_type === 'record_payment') {
      let offerName = customRule.name;
      let amount = 3000;
      let currency = 'XOF';
      let confirmationMessage = customRule.caption || '';
      if (customRule.text_body) {
        try {
          const parsed = JSON.parse(customRule.text_body);
          if (parsed.offerName) offerName = parsed.offerName;
          if (parsed.offer_name) offerName = parsed.offer_name;
          if (parsed.amount !== undefined && parsed.amount !== null) {
            const parsedNum = Number(String(parsed.amount).replace(/\s/g, ''));
            if (Number.isFinite(parsedNum) && parsedNum > 0) amount = parsedNum;
          }
          if (parsed.currency) currency = parsed.currency;
          if (parsed.confirmationMessage) confirmationMessage = parsed.confirmationMessage;
        } catch {
          const match = customRule.text_body.match(/(\d+[\d\s]*)/);
          if (match?.[1]) amount = parseInt(match[1].replace(/\s/g, ''), 10);
        }
      }
      return await handleRecordPayment(ctx, session, targetChatId, reactedKey, rawEmoji, {
        ruleId: customRule.id,
        offerName,
        amount,
        currency,
        confirmationMessage,
      });
    }

    if (!ctx.waha) {
      log?.('[reaction-automation] WahaClient manquant pour règle personnalisée');
      return { executed: false, error: 'missing_waha_client' };
    }

    try {
      if (customRule.action_type === 'send_text') {
        const text = customRule.text_body || customRule.caption || '';
        if (text) {
          await ctx.waha.send(session, targetChatId, { kind: 'text', text });
        }
        return { executed: true, action: customRule.name };
      }

      if (customRule.action_type === 'send_voice') {
        let mediaUrl = customRule.media_path || '';
        if (mediaUrl && !mediaUrl.startsWith('http://') && !mediaUrl.startsWith('https://')) {
          if (ctx.signMedia) {
            try {
              const signed = await ctx.signMedia(mediaUrl);
              mediaUrl = signed.url;
            } catch (signErr: any) {
              log?.(`⚠️ [reaction-automation] Erreur signature vocal: ${signErr?.message || signErr}`);
            }
          }
        }
        if (mediaUrl) {
          await ctx.waha.send(session, targetChatId, {
            kind: 'voice',
            url: mediaUrl,
            mimetype: 'audio/ogg; codecs=opus',
          });
        }
        return { executed: true, action: customRule.name };
      }

      if (customRule.action_type === 'send_media') {
        let mediaUrl = customRule.media_path || '';
        let mime = 'application/octet-stream';
        let filename = mediaUrl.split('/').pop() || 'media';

        if (mediaUrl && !mediaUrl.startsWith('http://') && !mediaUrl.startsWith('https://')) {
          if (ctx.signMedia) {
            try {
              const signed = await ctx.signMedia(mediaUrl);
              mediaUrl = signed.url;
              mime = signed.mimetype;
              filename = signed.filename;
            } catch (signErr: any) {
              log?.(`⚠️ [reaction-automation] Erreur signature média: ${signErr?.message || signErr}`);
            }
          }
        }

        const ext = filename.split('.').pop()?.toLowerCase() || '';
        const isVideo = ['mp4', 'mov', 'm4v', 'webm', '3gp'].includes(ext);
        const isImage = ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext);
        const caption = customRule.caption || customRule.text_body || '';
        const captionObj = caption ? { caption } : {};

        const MIME_BY_EXT: Record<string, string> = {
          mp3: 'audio/mpeg',
          wav: 'audio/wav',
          m4a: 'audio/mp4',
          ogg: 'audio/ogg',
          opus: 'audio/ogg; codecs=opus',
          pdf: 'application/pdf',
          png: 'image/png',
          jpg: 'image/jpeg',
          jpeg: 'image/jpeg',
          mp4: 'video/mp4',
        };
        const finalMime = mime && mime !== 'application/octet-stream' ? mime : (MIME_BY_EXT[ext] || 'application/octet-stream');

        if (isVideo) {
          await ctx.waha.send(session, targetChatId, {
            kind: 'video',
            url: mediaUrl,
            mimetype: 'video/mp4',
            filename,
            ...captionObj,
          });
        } else if (isImage) {
          await ctx.waha.send(session, targetChatId, {
            kind: 'image',
            url: mediaUrl,
            mimetype: finalMime,
            ...captionObj,
          });
        } else {
          // Musique / Chanson audio ou Document PDF
          await ctx.waha.send(session, targetChatId, {
            kind: 'file',
            url: mediaUrl,
            mimetype: finalMime,
            filename,
            ...captionObj,
          });
        }
        return { executed: true, action: customRule.name };
      }

      return { executed: true, action: customRule.name };
    } catch (err: any) {
      const errorMsg = err?.message || String(err);
      log?.(`❌ Erreur exécution règle dynamique ${rawEmoji}: ${errorMsg}`);
      return { executed: false, error: errorMsg };
    }
  }

  // EXÉCUTION D'UNE RÈGLE HARDCODÉE PAR DÉFAUT (si pas de règle personnalisée)
  const action = defaultAction!;
  log?.(`⚡ [ACTION DÉCLENCHÉE PAR RÉACTION ${rawEmoji}] : "${action.label}" vers ${targetChatId} (source: ${chatId})`);

  try {
    if (action.type === 'custom' && action.execute) {
      return await action.execute(ctx, session, targetChatId, reactedKey);
    }

    if (!ctx.waha) {
      log?.('[reaction-automation] WahaClient manquant');
      return { executed: false, error: 'missing_waha_client' };
    }

    if (action.type === 'text' && action.content) {
      await ctx.waha.send(session, targetChatId, { kind: 'text', text: action.content });
    } else if (action.type === 'voice' && action.url) {
      await ctx.waha.send(session, targetChatId, {
        kind: 'voice',
        url: action.url,
        mimetype: 'audio/ogg; codecs=opus',
      });
    } else if (action.type === 'video' && action.url) {
      await ctx.waha.send(session, targetChatId, {
        kind: 'video',
        url: action.url,
        mimetype: 'video/mp4',
        filename: 'video-demo.mp4',
        caption: 'Vidéo Démo',
      });
    }
    return { executed: true, action: action.label };
  } catch (err: any) {
    const errorMsg = err?.message || String(err);
    log?.(`❌ Erreur exécution action ${rawEmoji} :`, { error: errorMsg });
    return { executed: false, error: errorMsg };
  }
}
