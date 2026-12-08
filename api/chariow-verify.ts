import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { resolveChariowProduct } from './_chariow-catalog.js';
import { applyCors, isOwnerAdmin, readAuthoritativeBilling, findUserByEmailPaginated } from './_security.js';

function getEnvConfig() {
  let supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://zoamdwupbhegcmancaeu.supabase.co';
  let supabaseSecretKey = process.env.SUPABASE_SECRET_KEY || '';
  let apiKey = process.env.CHARIOW_API_KEY || '';
  let productId = process.env.CHARIOW_PRODUCT_ID || 'prd_bh3vpcup';
  let wahaBaseUrl = (process.env.WAHA_BASE_URL || 'https://waha.velarisagent.life').replace(/\/+$/, '');
  let wahaApiKey = process.env.WAHA_API_KEY || '';
  let wahaSession = process.env.WAHA_SESSION || 'Test';

  if (!supabaseSecretKey || !apiKey) {
    try {
      const envPath = path.resolve(process.cwd(), '.env.local');
      if (fs.existsSync(envPath)) {
        const lines = fs.readFileSync(envPath, 'utf8').split('\n');
        for (const line of lines) {
          const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
          if (m) {
            const k = m[1].trim();
            const v = m[2].trim();
            if (k === 'SUPABASE_SECRET_KEY' && !supabaseSecretKey) supabaseSecretKey = v;
            if (k === 'CHARIOW_API_KEY' && !apiKey) apiKey = v;
            if (k === 'CHARIOW_PRODUCT_ID' && !productId) productId = v;
            if (k === 'WAHA_API_KEY' && !wahaApiKey) wahaApiKey = v;
          }
        }
      }
    } catch {}
  }

  return { supabaseUrl, supabaseSecretKey, apiKey, productId, wahaBaseUrl, wahaApiKey, wahaSession };
}

export default async function handler(req: any, res: any) {
  applyCors(req, res, 'GET, POST, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const saleId = String(req.query?.sale_id || req.body?.sale_id || '').trim();
  if (!saleId) {
    return res.status(400).json({ error: 'sale_id manquant' });
  }

  const config = getEnvConfig();
  if (!config.apiKey || !config.supabaseSecretKey) {
    return res.status(503).json({ error: 'Passerelle Chariow ou configuration serveur incomplète.' });
  }

  const authHeader = String(req.headers['authorization'] || '');
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ error: 'Authentification requise pour vérifier ce paiement.' });
  }

  const admin = createClient(config.supabaseUrl, config.supabaseSecretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: callerData, error: callerErr } = await admin.auth.getUser(token);
  if (callerErr || !callerData?.user) {
    return res.status(401).json({ error: 'Session expirée. Veuillez vous reconnecter.' });
  }
  const caller = callerData.user;
  const callerIsAdmin = isOwnerAdmin(caller);

  try {
    const chariowRes = await fetch(`https://api.chariow.com/v1/sales/${encodeURIComponent(saleId)}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (!chariowRes.ok) {
      const errData: any = await chariowRes.json().catch(() => ({}));
      return res.status(chariowRes.status).json({
        success: false,
        error: errData?.message || 'Transaction Chariow introuvable.',
      });
    }

    const payload: any = await chariowRes.json().catch(() => ({}));
    const sale = payload?.data || {};
    const saleStatus = sale.status;
    const payStatus = sale.payment?.status;
    const isCompleted = saleStatus === 'completed' || payStatus === 'completed' || payStatus === 'paid';

    if (!isCompleted) {
      return res.status(200).json({
        success: true,
        activated: false,
        status: saleStatus || 'awaiting_payment',
        payment_status: payStatus,
      });
    }

    // Si le paiement est complété, s'assurer que l'abonnement est activé (idempotent)
    const metadata = sale.custom_metadata || {};
    const metadataUserId = metadata.user_id && metadata.user_id !== 'anonymous' ? metadata.user_id : null;
    const customerEmail = String(sale.customer?.email || '').trim().toLowerCase();
    const rawCustomerPhone = String(sale.customer?.phone?.number || metadata.phone || '');

    let targetUserId: string | null = metadataUserId ? String(metadataUserId) : null;
    if (!targetUserId && customerEmail) {
      const found = await findUserByEmailPaginated(admin, customerEmail);
      if (found) targetUserId = found.id;
    }

    if (!targetUserId) {
      return res.status(200).json({
        success: true,
        activated: false,
        status: 'completed',
        reason: 'Utilisateur non identifié pour ce paiement',
      });
    }

    if (targetUserId !== caller.id && !callerIsAdmin) {
      return res.status(403).json({ error: 'Ce paiement appartient à un autre compte utilisateur.' });
    }

    const transactionRef = `CHARIOW-${saleId}`;
    try {
      const { data: existingTx } = await admin
        .from('credit_transactions')
        .select('id')
        .eq('transaction_ref', transactionRef)
        .maybeSingle();

      if (existingTx) {
        return res.status(200).json({
          success: true,
          activated: true,
          status: 'completed',
          already_applied: true,
        });
      }
    } catch {}

    const catalogItem = resolveChariowProduct(
      sale.product_id || sale.product?.id || metadata.product_id,
      sale.amount?.value || sale.amount || metadata.amount_cfa,
    );

    // Récupérer le profil et métadonnées autoritaires (app_metadata)
    const { data: userResp, error: uLookupErr } = await admin.auth.admin.getUserById(targetUserId);
    if (uLookupErr || !userResp?.user) {
      return res.status(404).json({ error: 'Utilisateur cible introuvable.' });
    }
    const currentMeta = (userResp.user.user_metadata || {}) as Record<string, any>;
    const currentAppMeta = (userResp.user.app_metadata || {}) as Record<string, any>;
    const billing = readAuthoritativeBilling(userResp.user);

    if (billing.applied_payment_refs.includes(transactionRef)) {
      return res.status(200).json({
        success: true,
        activated: true,
        status: 'completed',
        already_applied: true,
        creditsAdded: catalogItem.credits,
        kind: catalogItem.kind,
        label: catalogItem.label,
        priceCfa: catalogItem.priceCfa,
      });
    }

    const currentExpires = billing.subscription_expires_at ? new Date(billing.subscription_expires_at).getTime() : 0;
    const baseTime = currentExpires > Date.now() ? currentExpires : Date.now();
    const newExpiresAt =
      catalogItem.kind === 'subscription'
        ? new Date(baseTime + catalogItem.durationDays * 24 * 3600 * 1000).toISOString()
        : billing.subscription_expires_at;
    const CREDITS_TO_ADD = catalogItem.credits;
    const newCredits = Math.round((billing.credits + CREDITS_TO_ADD) * 100) / 100;
    const nowIso = new Date().toISOString();
    const nextRefs = [...billing.applied_payment_refs, transactionRef].slice(-100);
    const subStartedAt = billing.subscription_started_at || nowIso;

    // Mise à jour autoritaire dans app_metadata (+ miroir user_metadata pour affichage UI)
    await admin.auth.admin.updateUserById(targetUserId, {
      app_metadata: {
        ...currentAppMeta,
        billing_v2: true,
        ...(catalogItem.kind === 'subscription'
          ? {
              subscription_status: 'ACTIVE',
              subscription_plan: 'monthly',
              subscription_expires_at: newExpiresAt,
              subscription_started_at: subStartedAt,
            }
          : {}),
        credits: newCredits,
        last_payment_ref: transactionRef,
        applied_payment_refs: nextRefs,
        updated_at: nowIso,
      },
      user_metadata: {
        ...currentMeta,
        ...(catalogItem.kind === 'subscription'
          ? {
              subscription_status: 'ACTIVE',
              subscription_plan: 'monthly',
              subscription_expires_at: newExpiresAt,
              subscription_started_at: subStartedAt,
            }
          : {}),
        credits: newCredits,
        last_payment_ref: transactionRef,
        updated_at: nowIso,
      },
    });

    try {
      await admin.from('credit_transactions').insert({
        user_id: targetUserId,
        amount_cfa: catalogItem.priceCfa,
        credits_added: CREDITS_TO_ADD,
        balance_after: newCredits,
        transaction_ref: transactionRef,
        payment_provider: 'CHARIOW',
        status: 'SUCCESS',
        kind: catalogItem.kind === 'subscription' ? 'subscription' : 'purchase',
        reason: catalogItem.label,
        metadata: {
          chariow_sale_id: saleId,
          chariow_product_id: sale.product?.id || config.productId,
          customer_email: customerEmail,
          customer_phone: rawCustomerPhone,
        },
      });
    } catch {}

    return res.status(200).json({
      success: true,
      activated: true,
      status: 'completed',
      expires_at: newExpiresAt,
      credits_added: CREDITS_TO_ADD,
      creditsAdded: CREDITS_TO_ADD,
      kind: catalogItem.kind,
      label: catalogItem.label,
      priceCfa: catalogItem.priceCfa,
      newCredits,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
}
