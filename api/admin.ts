import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { resolveChariowProduct } from './_chariow-catalog.js';
import { applyCors, isOwnerAdmin, readAuthoritativeBilling, listAllUsersPaginated } from './_security.js';

function getEnvConfig() {
  let supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://zoamdwupbhegcmancaeu.supabase.co';
  let supabaseSecretKey = process.env.SUPABASE_SECRET_KEY || '';
  let wahaChromeUrl = (process.env.WAHA_BASE_URL || 'https://waha.velarisagent.life').replace(/\/+$/, '');
  let wahaChromeKey = process.env.WAHA_API_KEY;
  let wahaGowsUrl = (process.env.WAHA_GOWS_URL || 'https://waha2.162.35.113.220.sslip.io').replace(/\/+$/, '');
  let wahaGowsKey = process.env.WAHA_GOWS_API_KEY || '';
  let chariowApiKey = process.env.CHARIOW_API_KEY || '';

  if (!supabaseSecretKey || !chariowApiKey) {
    try {
      const envPath = path.resolve(process.cwd(), '.env.local');
      if (fs.existsSync(envPath)) {
        for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
          const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
          if (m) {
            const k = m[1].trim();
            const v = m[2].trim();
            if (k === 'SUPABASE_SECRET_KEY' && !supabaseSecretKey) supabaseSecretKey = v;
            if (k === 'SUPABASE_URL' && v) supabaseUrl = v;
            if (k === 'CHARIOW_API_KEY' && !chariowApiKey) chariowApiKey = v;
          }
        }
      }
    } catch {}
  }

  return { supabaseUrl, supabaseSecretKey, wahaChromeUrl, wahaChromeKey, wahaGowsUrl, wahaGowsKey, chariowApiKey };
}

export default async function handler(req: any, res: any) {
  applyCors(req, res, 'GET, POST, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const authHeader = String(req.headers['authorization'] || '');
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return res.status(401).json({ error: 'Authentification requise.' });

  const cfg = getEnvConfig();
  if (!cfg.supabaseSecretKey) {
    return res.status(500).json({ error: 'SUPABASE_SECRET_KEY manquante côté serveur.' });
  }

  const admin = createClient(cfg.supabaseUrl, cfg.supabaseSecretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: userData, error: authErr } = await admin.auth.getUser(token);
  if (authErr || !userData?.user) {
    return res.status(401).json({ error: 'Session invalide ou expirée.' });
  }
  if (!isOwnerAdmin(userData.user)) {
    return res.status(403).json({ error: 'Accès réservé à l’administrateur.' });
  }

  // POST : Actions d'administration
  if (req.method === 'POST') {
    const body = req.body || {};
    const action = String(body.action || '');

    if (action === 'adjust-credits') {
      const targetUserId = String(body.targetUserId || '').trim();
      const delta = Number(body.delta);
      const reason = String(body.reason || 'Ajustement administrateur').slice(0, 120);
      if (!targetUserId || !Number.isFinite(delta) || delta === 0) {
        return res.status(400).json({ error: 'Paramètres invalides.' });
      }
      const { data: targetRes, error: targetErr } = await admin.auth.admin.getUserById(targetUserId);
      if (targetErr || !targetRes?.user) {
        return res.status(404).json({ error: 'Utilisateur introuvable.' });
      }
      const meta = (targetRes.user.user_metadata || {}) as Record<string, any>;
      const appMeta = (targetRes.user.app_metadata || {}) as Record<string, any>;
      const prev = readAuthoritativeBilling(targetRes.user).credits;
      const next = Math.max(0, Math.round((prev + delta) * 100) / 100);
      const nowIso = new Date().toISOString();
      await admin.auth.admin.updateUserById(targetUserId, {
        app_metadata: {
          ...appMeta,
          billing_v2: true,
          credits: next,
          updated_at: nowIso,
        },
        user_metadata: {
          ...meta,
          credits: next,
          updated_at: nowIso,
        },
      });
      try {
        await admin.from('credit_transactions').insert({
          user_id: targetUserId,
          amount_cfa: 0,
          credits_added: delta,
          balance_after: next,
          payment_provider: 'ADMIN',
          status: 'SUCCESS',
          kind: delta > 0 ? 'bonus' : 'debit',
          reason,
        });
      } catch {}
      return res.status(200).json({ ok: true, credits: next });
    }

    if (action === 'extend-subscription') {
      const targetUserId = String(body.targetUserId || '').trim();
      const days = Math.max(1, Math.min(365, Math.round(Number(body.days) || 30)));
      const { data: targetRes, error: targetErr } = await admin.auth.admin.getUserById(targetUserId);
      if (targetErr || !targetRes?.user) {
        return res.status(404).json({ error: 'Utilisateur introuvable.' });
      }
      const meta = (targetRes.user.user_metadata || {}) as Record<string, any>;
      const appMeta = (targetRes.user.app_metadata || {}) as Record<string, any>;
      const billing = readAuthoritativeBilling(targetRes.user);
      const currentExp = billing.subscription_expires_at ? new Date(billing.subscription_expires_at).getTime() : 0;
      const base = currentExp > Date.now() ? currentExp : Date.now();
      const newExpiresAt = new Date(base + days * 24 * 3600 * 1000).toISOString();
      const nowIso = new Date().toISOString();
      const startedAt = billing.subscription_started_at || nowIso;
      await admin.auth.admin.updateUserById(targetUserId, {
        app_metadata: {
          ...appMeta,
          billing_v2: true,
          subscription_status: 'ACTIVE',
          subscription_plan: 'monthly',
          subscription_expires_at: newExpiresAt,
          subscription_started_at: startedAt,
          updated_at: nowIso,
        },
        user_metadata: {
          ...meta,
          subscription_status: 'ACTIVE',
          subscription_plan: 'monthly',
          subscription_expires_at: newExpiresAt,
          subscription_started_at: startedAt,
          updated_at: nowIso,
        },
      });
      try {
        await admin.from('credit_transactions').insert({
          user_id: targetUserId,
          amount_cfa: 0,
          credits_added: 0,
          balance_after: billing.credits,
          payment_provider: 'ADMIN',
          status: 'SUCCESS',
          kind: 'subscription_grant',
          reason: `Pass prolongé de ${days} jours par admin`,
        });
      } catch {}
      return res.status(200).json({ ok: true, expires_at: newExpiresAt });
    }

    if (action === 'toggle-ban') {
      const targetUserId = String(body.targetUserId || '').trim();
      const banned = Boolean(body.banned);
      const { data: targetRes, error: targetErr } = await admin.auth.admin.getUserById(targetUserId);
      if (targetErr || !targetRes?.user) {
        return res.status(404).json({ error: 'Utilisateur introuvable.' });
      }
      const meta = (targetRes.user.user_metadata || {}) as Record<string, any>;
      const appMeta = (targetRes.user.app_metadata || {}) as Record<string, any>;
      const billing = readAuthoritativeBilling(targetRes.user);
      const nowIso = new Date().toISOString();
      await admin.auth.admin.updateUserById(targetUserId, {
        ban_duration: banned ? '876000h' : 'none',
        app_metadata: {
          ...appMeta,
          billing_v2: true,
          is_banned: banned,
          updated_at: nowIso,
        },
        user_metadata: {
          ...meta,
          is_banned: banned,
          updated_at: nowIso,
        },
      });
      try {
        await admin.from('credit_transactions').insert({
          user_id: targetUserId,
          amount_cfa: 0,
          credits_added: 0,
          balance_after: billing.credits,
          payment_provider: 'ADMIN',
          status: 'SUCCESS',
          kind: banned ? 'ban' : 'unban',
          reason: banned ? 'Compte suspendu par administrateur' : 'Compte réactivé par administrateur',
        });
      } catch {}
      return res.status(200).json({ ok: true, banned });
    }

    if (action === 'mark-payout-paid') {
      const payoutId = String(body.payoutId || '').trim();
      const status = body.status === 'rejected' ? 'rejected' : 'paid';
      if (!payoutId) return res.status(400).json({ error: 'ID retrait manquant.' });
      const { error } = await admin.from('affiliate_payouts').update({ status }).eq('id', payoutId);
      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ ok: true, status });
    }

    if (action === 'waha-session-action') {
      const sessionName = String(body.sessionName || '').trim();
      const engine = body.engine === 'WEBJS' ? 'WEBJS' : 'GOWS';
      const op = String(body.op || 'restart');
      if (!sessionName || !['restart', 'stop', 'logout'].includes(op)) {
        return res.status(400).json({ error: 'Action WAHA invalide.' });
      }
      const baseUrl = engine === 'WEBJS' ? cfg.wahaChromeUrl : cfg.wahaGowsUrl;
      const apiKey = engine === 'WEBJS' ? cfg.wahaChromeKey : cfg.wahaGowsKey;
      const wRes = await fetch(`${baseUrl}/api/sessions/${encodeURIComponent(sessionName)}/${op}`, {
        method: 'POST',
        headers: { 'X-Api-Key': apiKey },
        signal: AbortSignal.timeout(8000),
      });
      if (!wRes.ok) {
        return res.status(502).json({ error: `WAHA ${op} HTTP ${wRes.status}` });
      }
      return res.status(200).json({ ok: true });
    }

    if (action === 'verify-chariow-sale') {
      const saleId = String(body.saleId || '').trim();
      if (!saleId) return res.status(400).json({ error: 'sale_id manquant.' });
      if (!cfg.chariowApiKey) return res.status(500).json({ error: 'CHARIOW_API_KEY manquante.' });
      const cRes = await fetch(`https://api.chariow.com/v1/sales/${encodeURIComponent(saleId)}`, {
        headers: { Authorization: `Bearer ${cfg.chariowApiKey}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      });
      const cJson = (await cRes.json().catch(() => ({}))) as any;
      const sale = cJson.data || cJson;
      if (!cRes.ok || !sale?.id) {
        return res.status(404).json({ error: cJson.message || 'Vente Chariow introuvable.' });
      }
      const catalogItem = resolveChariowProduct(sale.product?.id);
      return res.status(200).json({
        ok: true,
        sale: {
          id: sale.id,
          status: sale.status,
          productId: sale.product?.id,
          productLabel: catalogItem.label,
          credits: catalogItem.credits,
          priceCfa: catalogItem.priceCfa,
          customerEmail: sale.customer?.email || '',
          customerPhone: sale.customer?.phone?.number || '',
        },
      });
    }

    if (action === 'toggle-minisite') {
      const slug = String(body.slug || '').trim().toLowerCase();
      const active = Boolean(body.active);
      if (!slug) return res.status(400).json({ error: 'Slug manquant.' });
      const { error } = await admin.from('studios').update({ is_active: active }).eq('slug', slug);
      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ ok: true, active });
    }

    return res.status(400).json({ error: 'Action non reconnue.' });
  }

  // GET : Tableau de bord Admin complet
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  }

  try {
    const gowsStart = Date.now();
    const [users, txRes, payoutsRes, studiosRes, gowsSessRes, chromeSessRes] = await Promise.all([
      listAllUsersPaginated(admin, 10),
      admin
        .from('credit_transactions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500),
      admin
        .from('affiliate_payouts')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100),
      Promise.resolve(
        admin
          .from('studios')
          .select('slug, studio_name, user_id, is_active, created_at')
          .order('created_at', { ascending: false })
          .limit(200)
      )
        .then((r) => r.data || [])
        .catch(() => []),
      fetch(`${cfg.wahaGowsUrl}/api/sessions?all=true`, {
        headers: { 'X-Api-Key': cfg.wahaGowsKey },
        signal: AbortSignal.timeout(4000),
      })
        .then(async (r) => ({ ok: r.ok, ms: Date.now() - gowsStart, data: r.ok ? await r.json() : [] }))
        .catch(() => ({ ok: false, ms: null, data: [] })),
      fetch(`${cfg.wahaChromeUrl}/api/sessions?all=true`, {
        headers: { 'X-Api-Key': cfg.wahaChromeKey },
        signal: AbortSignal.timeout(4000),
      })
        .then(async (r) => ({ ok: r.ok, data: r.ok ? await r.json() : [] }))
        .catch(() => ({ ok: false, data: [] })),
    ]);

    const transactions = (txRes.data || []) as any[];
    const payouts = (payoutsRes.data || []) as any[];
    const studios = (studiosRes || []) as any[];

    const now = Date.now();
    const dayMs = 24 * 3600 * 1000;

    const userSpendMap = new Map<string, { spentCfa: number; creditsBought: number; creditsUsed: number; actionsCount: number }>();
    let revenueTotalCfa = 0;
    let revenue30dCfa = 0;
    let revenue7dCfa = 0;
    let revenueTodayCfa = 0;
    let revenueSubsCfa = 0;
    let revenuePacksCfa = 0;
    let creditsSold = 0;
    let creditsConsumed = 0;
    let songsGenerated = 0;
    let videosGenerated = 0;
    let voicesGenerated = 0;
    let analysesRun = 0;
    let refundsCount = 0;

    const dailyMap = new Map<string, { date: string; label: string; revenueCfa: number; txCount: number }>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now - i * dayMs);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
      dailyMap.set(iso, { date: iso, label, revenueCfa: 0, txCount: 0 });
    }

    for (const tx of transactions) {
      const uid = String(tx.user_id || '');
      const amtCfa = Number(tx.amount_cfa || 0);
      const crAdded = Number(tx.credits_added || 0);
      const kind = String(tx.kind || '');
      const createdAtMs = tx.created_at ? new Date(tx.created_at).getTime() : 0;
      const isoDay = tx.created_at ? String(tx.created_at).slice(0, 10) : '';

      const cur = userSpendMap.get(uid) || { spentCfa: 0, creditsBought: 0, creditsUsed: 0, actionsCount: 0 };

      if (amtCfa > 0 && tx.status === 'SUCCESS') {
        revenueTotalCfa += amtCfa;
        if (now - createdAtMs <= 30 * dayMs) revenue30dCfa += amtCfa;
        if (now - createdAtMs <= 7 * dayMs) revenue7dCfa += amtCfa;
        if (isoDay === new Date(now).toISOString().slice(0, 10)) revenueTodayCfa += amtCfa;
        if (kind === 'subscription') revenueSubsCfa += amtCfa;
        else revenuePacksCfa += amtCfa;

        cur.spentCfa += amtCfa;
        if (crAdded > 0) {
          creditsSold += crAdded;
          cur.creditsBought += crAdded;
        }
        const dayEntry = dailyMap.get(isoDay);
        if (dayEntry) {
          dayEntry.revenueCfa += amtCfa;
          dayEntry.txCount += 1;
        }
      } else if (crAdded < 0) {
        const used = Math.abs(crAdded);
        creditsConsumed += used;
        cur.creditsUsed += used;
        cur.actionsCount += 1;
        if (kind === 'song_generation') songsGenerated += 1;
        else if (kind === 'music_video') videosGenerated += 1;
        else if (kind === 'voice_tts') voicesGenerated += 1;
        else if (kind === 'ai_analysis') analysesRun += 1;
      } else if (kind === 'refund') {
        refundsCount += 1;
      }

      if (uid) userSpendMap.set(uid, cur);
    }

    // Coût API estimé (~28 F par crédit consommé en moyenne)
    const estimatedApiCostCfa = Math.round(creditsConsumed * 28);
    const estimatedNetMarginCfa = Math.max(0, revenueTotalCfa - estimatedApiCostCfa);

    let subsActive = 0;
    let subsExpiringSoon = 0;
    let subsExpired = 0;
    let creditsOutstanding = 0;
    let newUsers7d = 0;
    let bannedCount = 0;

    const members = users.map((u: any) => {
      const meta = (u.user_metadata || {}) as Record<string, any>;
      const billing = readAuthoritativeBilling(u);
      const expMs = billing.subscription_expires_at ? new Date(billing.subscription_expires_at).getTime() : 0;
      const hasActiveDate = Boolean(billing.subscription_expires_at) && expMs > now;
      const isSubActive = billing.subscription_expires_at
        ? hasActiveDate
        : billing.subscription_status === 'ACTIVE' || billing.plan === 'pro';
      const daysLeft = hasActiveDate ? Math.ceil((expMs - now) / dayMs) : 0;
      const isBanned = Boolean(billing.is_banned || (u.banned_until && new Date(u.banned_until).getTime() > now));

      if (isBanned) bannedCount += 1;
      if (isSubActive) {
        subsActive += 1;
        if (hasActiveDate && daysLeft <= 5) subsExpiringSoon += 1;
      } else if (billing.subscription_expires_at || billing.subscription_status === 'EXPIRED') {
        subsExpired += 1;
      }

      const cr = billing.credits;
      creditsOutstanding += cr;
      if (u.created_at && now - new Date(u.created_at).getTime() <= 7 * dayMs) {
        newUsers7d += 1;
      }

      const stats = userSpendMap.get(u.id) || { spentCfa: 0, creditsBought: 0, creditsUsed: 0, actionsCount: 0 };

      return {
        id: u.id,
        studioName: String(meta.studio_name || meta.full_name || u.email?.split('@')[0] || 'Créateur'),
        email: u.email || '',
        phone: String(meta.phone || u.phone || ''),
        slug: String(meta.studio_slug || ''),
        credits: Math.round(cr * 100) / 100,
        subStatus: isSubActive ? 'active' : billing.subscription_expires_at ? 'expired' : 'free',
        isBanned,
        expiresAt: billing.subscription_expires_at || null,
        daysLeft,
        spentCfa: stats.spentCfa,
        creditsBought: Math.round(stats.creditsBought * 100) / 100,
        creditsUsed: Math.round(stats.creditsUsed * 100) / 100,
        actionsCount: stats.actionsCount,
        createdAt: u.created_at,
        lastSignInAt: u.last_sign_in_at || null,
      };
    });

    const topUsers = [...members]
      .sort((a, b) => b.spentCfa - a.spentCfa || b.creditsUsed - a.creditsUsed || b.credits - a.credits)
      .slice(0, 10);

    const gowsSessions = Array.isArray(gowsSessRes.data) ? gowsSessRes.data : [];
    const chromeSessions = Array.isArray(chromeSessRes.data) ? chromeSessRes.data : [];
    const wahaSessions = [
      ...gowsSessions.map((s: any) => ({ name: s.name, status: s.status, engine: 'GOWS' })),
      ...chromeSessions.map((s: any) => ({ name: s.name, status: s.status, engine: 'WEBJS' })),
    ];

    const pendingPayouts = payouts.filter((p) => p.status === 'pending');
    const adminAuditLogs = transactions.filter((t) => t.payment_provider === 'ADMIN' || t.kind === 'refund').slice(0, 30);

    return res.status(200).json({
      ok: true,
      kpis: {
        revenueTotalCfa,
        revenue30dCfa,
        revenue7dCfa,
        revenueTodayCfa,
        revenueSubsCfa,
        revenuePacksCfa,
        estimatedApiCostCfa,
        estimatedNetMarginCfa,
        usersTotal: users.length,
        newUsers7d,
        subsActive,
        subsExpiringSoon,
        subsExpired,
        bannedCount,
        creditsSold: Math.round(creditsSold * 100) / 100,
        creditsConsumed: Math.round(creditsConsumed * 100) / 100,
        creditsOutstanding: Math.round(creditsOutstanding * 100) / 100,
        songsGenerated,
        videosGenerated,
        voicesGenerated,
        analysesRun,
        refundsCount,
        wahaWorkingCount: wahaSessions.filter((s) => s.status === 'WORKING').length,
        gowsOnline: gowsSessRes.ok,
        gowsLatencyMs: gowsSessRes.ms,
        pendingPayoutsCount: pendingPayouts.length,
        pendingPayoutsCfa: pendingPayouts.reduce((s, p) => s + Number(p.amount || 0), 0),
      },
      dailyRevenue: Array.from(dailyMap.values()),
      topUsers,
      members,
      recentTransactions: transactions.slice(0, 40),
      adminAuditLogs,
      payouts: payouts.slice(0, 40),
      studios,
      wahaSessions,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Erreur serveur admin.' });
  }
}
