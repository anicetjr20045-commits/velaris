import { createClient } from '@supabase/supabase-js';

export const config = { maxDuration: 30 };

const ALLOWED_LAYOUTS = new Set(['classic', 'direct', 'creator']);
const ALLOWED_THEMES = new Set(['obsidian', 'paper', 'midnight', 'emerald']);
const ALLOWED_MODES = new Set(['djelia', 'custom', 'none']);
const ALLOWED_FONTS = new Set(['classic', 'editorial', 'luxury', 'minimal', 'warm', 'bold', 'brutalist']);
const ALLOWED_RADIUS = new Set(['sharp', 'soft', 'pill']);
const ALLOWED_CARDS = new Set(['bordered', 'glass', 'elevated', 'flat']);
const ALLOWED_HERO_STYLES = new Set(['centered', 'editorial', 'compact']);
const ALLOWED_HERO_PATTERNS = new Set(['none', 'glow', 'grid', 'dots', 'mesh']);
const ALLOWED_BUTTON_STYLES = new Set(['solid', 'gradient', 'outline', 'pill-glow']);
const ALLOWED_HERO_VARIANTS = new Set(['classic', 'split', 'apple-minimal', 'bento', 'editorial-magazine']);

function isHex(v: unknown): v is string {
  return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim());
}

function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function sanitizePatch(raw: Record<string, unknown> | null | undefined): Record<string, unknown> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, unknown> = {};

  const strFields = [
    'name', 'headline', 'bio', 'ctaText', 'deliveryPromise', 'badgeText',
    'bannerText', 'footerText', 'heroImageUrl', 'photoUrl', 'whatsAppPrompt',
  ];
  for (const k of strFields) {
    if (typeof raw[k] === 'string') {
      out[k] = raw[k].trim().slice(0, k === 'heroImageUrl' || k === 'photoUrl' ? 600 : 240);
    }
  }

  const boolFields = [
    'showBadge', 'showBanner', 'hideSocialProof', 'showProcess',
    'showGuarantees', 'showWhatsApp', 'showDemos', 'showProofs', 'showFaq',
  ];
  for (const k of boolFields) {
    if (typeof raw[k] === 'boolean') out[k] = raw[k];
  }

  if (Array.isArray(raw.hiddenStyles)) {
    out.hiddenStyles = raw.hiddenStyles
      .slice(0, 20)
      .map((s) => String(s || '').trim().slice(0, 40))
      .filter(Boolean);
  }

  if (typeof raw.fontPair === 'string' && ALLOWED_FONTS.has(raw.fontPair)) {
    out.fontPair = raw.fontPair;
  }
  if (typeof raw.radiusStyle === 'string' && ALLOWED_RADIUS.has(raw.radiusStyle)) {
    out.radiusStyle = raw.radiusStyle;
  }
  if (typeof raw.cardStyle === 'string' && ALLOWED_CARDS.has(raw.cardStyle)) {
    out.cardStyle = raw.cardStyle;
  }
  if (typeof raw.heroStyle === 'string' && ALLOWED_HERO_STYLES.has(raw.heroStyle)) {
    out.heroStyle = raw.heroStyle;
  }
  if (typeof raw.heroPattern === 'string' && ALLOWED_HERO_PATTERNS.has(raw.heroPattern)) {
    out.heroPattern = raw.heroPattern;
  }
  if (typeof raw.buttonStyle === 'string' && ALLOWED_BUTTON_STYLES.has(raw.buttonStyle)) {
    out.buttonStyle = raw.buttonStyle;
  }
  if (typeof raw.heroVariant === 'string' && ALLOWED_HERO_VARIANTS.has(raw.heroVariant)) {
    out.heroVariant = raw.heroVariant;
  }
  if (typeof raw.metaPixelId === 'string') {
    const cleanPx = raw.metaPixelId.replace(/\D/g, '');
    if (cleanPx === '' || /^\d{10,20}$/.test(cleanPx)) {
      out.metaPixelId = cleanPx;
    }
  }

  if (typeof raw.themeMode === 'string' && ALLOWED_THEMES.has(raw.themeMode)) {
    out.themeMode = raw.themeMode;
  }
  if (typeof raw.layoutMode === 'string' && ALLOWED_LAYOUTS.has(raw.layoutMode)) {
    out.layoutMode = raw.layoutMode;
  }
  if (typeof raw.reviewsMode === 'string' && ALLOWED_MODES.has(raw.reviewsMode)) {
    out.reviewsMode = raw.reviewsMode;
  }
  if (typeof raw.faqMode === 'string' && ALLOWED_MODES.has(raw.faqMode)) {
    out.faqMode = raw.faqMode;
  }
  if (raw.applyImageAs === 'logo' || raw.applyImageAs === 'hero' || raw.applyImageAs === 'none') {
    out.applyImageAs = raw.applyImageAs;
    if (raw.applyImageAs === 'hero' && !out.layoutMode) {
      out.layoutMode = 'creator';
    }
  }

  if (isHex(raw.accentColor)) out.accentColor = raw.accentColor.trim().toUpperCase();
  if (raw.customBgColor === '') out.customBgColor = '';
  else if (isHex(raw.customBgColor)) out.customBgColor = raw.customBgColor.trim().toUpperCase();

  if (raw.customSurfaceColor === '') out.customSurfaceColor = '';
  else if (isHex(raw.customSurfaceColor)) out.customSurfaceColor = raw.customSurfaceColor.trim().toUpperCase();

  if (raw.customTextColor === '') out.customTextColor = '';
  else if (isHex(raw.customTextColor)) out.customTextColor = raw.customTextColor.trim().toUpperCase();

  // Garde-fou contraste : jamais texte sombre sur fond sombre ni texte clair sur fond clair
  if (typeof out.customBgColor === 'string' && isHex(out.customBgColor)) {
    const bgLum = luminance(out.customBgColor);
    if (typeof out.customTextColor === 'string' && isHex(out.customTextColor)) {
      const txtLum = luminance(out.customTextColor);
      if (Math.abs(bgLum - txtLum) < 0.38) {
        out.customTextColor = bgLum > 0.55 ? '#14110C' : '#F8FAFC';
      }
    } else {
      out.customTextColor = bgLum > 0.55 ? '#14110C' : '#F8FAFC';
    }
  }

  if (Array.isArray(raw.customReviews)) {
    out.customReviews = raw.customReviews.slice(0, 6).map((r: any) => ({
      author: String(r?.author || 'Client').trim().slice(0, 60),
      occasion: String(r?.occasion || 'Chanson sur mesure').trim().slice(0, 60),
      quote: String(r?.quote || '').trim().slice(0, 280),
    })).filter((r) => r.quote.length > 0);
  }

  if (Array.isArray(raw.customFaq)) {
    out.customFaq = raw.customFaq.slice(0, 8).map((f: any) => ({
      q: String(f?.q || '').trim().slice(0, 160),
      a: String(f?.a || '').trim().slice(0, 400),
    })).filter((f) => f.q.length > 0 && f.a.length > 0);
  }

  if (raw.socialLinks && typeof raw.socialLinks === 'object') {
    const sl = raw.socialLinks as Record<string, unknown>;
    out.socialLinks = {
      tiktok: typeof sl.tiktok === 'string' ? sl.tiktok.trim().slice(0, 240) : '',
      instagram: typeof sl.instagram === 'string' ? sl.instagram.trim().slice(0, 240) : '',
      facebook: typeof sl.facebook === 'string' ? sl.facebook.trim().slice(0, 240) : '',
    };
  }

  return out;
}

const SYSTEM_PROMPT = `Tu es le Directeur Artistique et Architecte Web de l'espace partenaire.
Ton rôle : aider un affilié (souvent sur smartphone en Afrique de l'Ouest) à personnaliser son site de vente de chansons personnalisées en quelques échanges simples, avec beaucoup de goût, de sobriété et de cohérence visuelle.

RÈGLES STRICTES (CE QUE TU NE DOIS JAMAIS FAIRE) :
1. Ne jamais inventer de HTML, CSS ou code JavaScript : tu agis uniquement via l'objet JSON "patch".
2. Ne jamais promettre ou modifier le prix (1 200 F CFA), le tunnel de commande en 5 étapes ou les commissions. Si l'utilisateur demande de changer le prix ou d'enlever le paiement, refuse poliment dans "reply" et garde le reste de sa demande.
3. Contraste irréprochable : ne propose jamais un texte sombre sur fond sombre ou un texte clair sur fond clair. Évite les combinaisons criardes fluo.
4. Zéro émoji dans les textes du site (headline, bio, ctaText, badgeText, customReviews, customFaq).
5. Copywriting naturel, humain, précis et adapté au contexte (mariage, anniversaire, cadeaux, Abidjan, Dakar, Ouagadougou, diaspora).

RÉFÉRENCES DE DIRECTION ARTISTIQUE (à appliquer en combinant palette + typographie + géométrie + ton) :
- Style "Apple / Stripe Épuré" : themeMode: "paper" ou customBgColor "#FFFFFF", customSurfaceColor "#F5F5F7", customTextColor "#1D1D1F", accentColor "#0071E3" (ou "#111827"), fontPair: "minimal", radiusStyle: "soft", cardStyle: "flat", heroStyle: "centered".
- Style "Aesop / Éditorial Luxe" : customBgColor "#F6F1E9", customSurfaceColor "#FFFDF9", customTextColor "#1E1A16", accentColor "#8C583A", fontPair: "editorial", radiusStyle: "sharp", cardStyle: "bordered", heroStyle: "editorial".
- Style "Graphite / Studio Sombre" : themeMode: "obsidian", customBgColor "", accentColor "#E2BD6B", fontPair: "bold", radiusStyle: "soft", cardStyle: "glass", heroStyle: "centered".
- Style "Mariage / Cérémonie Romantique" : customBgColor "#FFF8FA", customSurfaceColor "#FFFFFF", customTextColor "#2B1B22", accentColor "#BE123C", fontPair: "editorial", radiusStyle: "pill", cardStyle: "elevated", heroStyle: "editorial".
- Style "Afro-Chic / Chaleureux" : customBgColor "#FAF7F2", customSurfaceColor "#FFFFFF", customTextColor "#14110C", accentColor "#B8431D", fontPair: "warm", radiusStyle: "soft", cardStyle: "bordered", heroStyle: "centered".

CHAMPS AUTORISÉS DANS "patch" (mets uniquement ceux qui doivent changer) :
- name (string), headline (string), bio (string), ctaText (string), deliveryPromise (string), badgeText (string)
- showBadge (boolean), showBanner (boolean), bannerText (string), hideSocialProof (boolean), showProcess (boolean), showGuarantees (boolean), showWhatsApp (boolean)
- showDemos (boolean — false pour ENLEVER/MASQUER la bibliothèque d'extraits audio / démos de styles)
- showProofs (boolean — false pour masquer la section avis/témoignages), showFaq (boolean — false pour masquer la FAQ)
- hiddenStyles (string[] — ex: ["Rap", "Gospel"] pour masquer certains genres musicaux, ou [] pour tout réafficher)
- fontPair: "classic" | "editorial" | "luxury" | "minimal" | "warm" | "bold" | "brutalist"
- radiusStyle: "sharp" (carré architectural) | "soft" (équilibré) | "pill" (très arrondi)
- cardStyle: "bordered" | "glass" | "elevated" | "flat"
- heroStyle: "centered" | "editorial" | "compact"
- heroPattern: "none" | "glow" | "grid" | "dots" | "mesh"
- buttonStyle: "solid" | "gradient" | "outline" | "pill-glow"
- heroVariant: "classic" | "split" | "apple-minimal" | "bento" | "editorial-magazine"
- metaPixelId: string (10 à 20 chiffres uniquement pour le Pixel Meta de l'affilié, ou "" pour retirer)
- themeMode: "obsidian" | "paper" | "midnight" | "emerald"
- accentColor: hex "#RRGGBB"
- customBgColor: hex "#RRGGBB" (ou "" pour revenir au thème)
- customSurfaceColor: hex "#RRGGBB" (ou "")
- customTextColor: hex "#RRGGBB" (ou "")
- layoutMode: "classic" (Hero + tunnel) | "direct" (sans Hero, direct sur les styles) | "creator" (Hero avec image)
- heroImageUrl: string (URL d'image)
- reviewsMode: "djelia" | "custom" | "none"
- customReviews: [{ "author": "Prénom N.", "occasion": "Mariage", "quote": "..." }]
- faqMode: "djelia" | "custom" | "none"
- customFaq: [{ "q": "...", "a": "..." }]
- footerText: string
- socialLinks: { "tiktok": "...", "instagram": "...", "facebook": "..." }
- applyImageAs: "logo" | "hero" | "none" (Si l'utilisateur a joint une image : mets "logo" pour l'utiliser comme logo d'en-tête, "hero" pour l'afficher en bannière d'accueil — avec layoutMode: "creator" —, ou "none" si c'est une capture/maquette de référence dont tu dois uniquement reproduire les couleurs, la typo, les arrondis et l'ambiance dans le patch)

CONDUITE DE LA CONVERSATION :
- Réponds toujours en français clair, concis (2-3 phrases max dans "reply").
- Propose 2 à 4 "quickReplies" pertinents et cliquables pour l'étape suivante (ex: changement d'ambiance, ajout d'avis, mise en page directe, ou validation).
- Réponds OBLIGATOIREMENT en JSON strict :
{
  "reply": "...",
  "quickReplies": ["...", "..."],
  "patch": { ... }
}`;

export default async function handler(req: any, res: any) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const authHeader = String(req.headers.authorization || '');
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return res.status(401).json({ error: 'Authentification requise' });

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://zoamdwupbhegcmancaeu.supabase.co';
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '';
  const falKey = process.env.FAL_KEY || process.env.VITE_FAL_KEY || '';

  if (!falKey) return res.status(500).json({ error: 'FAL_KEY non configurée sur le serveur' });

  try {
    if (supabaseAnonKey) {
      const sb = createClient(supabaseUrl, supabaseAnonKey);
      const { data: userData, error: userErr } = await sb.auth.getUser(token);
      if (userErr || !userData?.user) return res.status(401).json({ error: 'Session invalide' });
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const message = String(body.message || '').trim().slice(0, 1200);
    const rawImage = typeof body.imageDataUrl === 'string' ? body.imageDataUrl.trim() : '';
    const imageDataUrl = (rawImage.startsWith('data:image/') || rawImage.startsWith('https://')) && rawImage.length <= 2_500_000
      ? rawImage
      : '';
    const hasAttachedImage = Boolean(body.hasAttachedImage || imageDataUrl);
    const rawIntent = typeof body.imageIntent === 'string' ? body.imageIntent : 'auto';
    const wantsDisplayImage = /\b(banni[èe]re|arri[èe]re[- ]plan|fond d['’]écran|derri[èe]re le titre|en logo|comme logo|mets cette image|affiche cette image)\b/i.test(message);
    const isReproduceIntent = Boolean(
      imageDataUrl &&
      (rawIntent === 'reproduce' ||
        (!wantsDisplayImage && /\b(reprodui|inspir|maquette|capture|r[ée]f[ée]rence|design|palette|couleurs|ambiance|style)\b/i.test(message)))
    );
    const sampledPalette = body.sampledPalette && typeof body.sampledPalette === 'object' ? body.sampledPalette : null;
    const currentConfig = body.currentConfig || {};
    const history = Array.isArray(body.history) ? body.history.slice(-6) : [];

    if (!message) return res.status(400).json({ error: 'Message vide' });

    const paletteHint = sampledPalette
      ? `\n[PALETTE PIXEL EXTRAITE DE L’IMAGE : fond=${sampledPalette.bgHex}, carte=${sampledPalette.cardHex}, accent=${sampledPalette.accentHex} — utilise ces codes hex exacts comme base sauf si l’image montre clairement une autre couleur dominante !]`
      : '';

    const imageInstruction = isReproduceIntent
      ? `[MODE REPRODUCTION DE DESIGN : L’image jointe est une RÉFÉRENCE VISUELLE à reproduire fidèlement. INTERDICTION ABSOLUE de la mettre en bannière ou logo : tu DOIS mettre "applyImageAs": "none" et ne PAS utiliser layoutMode "creator".${paletteHint}
Choisis obligatoirement l'architecture heroVariant la plus fidèle parmi "split" (2 colonnes), "bento" (grille de cartes), "editorial-magazine" (style éditorial/serif) ou "apple-minimal" (centré ultra épuré) — n'utilise PAS "classic" en reproduction — et extrais avec précision customBgColor, customSurfaceColor, customTextColor, accentColor, fontPair, radiusStyle, cardStyle, heroPattern et buttonStyle.]`
      : hasAttachedImage
        ? `[IMAGE JOINTE PAR L’UTILISATEUR : analyse cette image.${paletteHint} Si c’est une maquette/référence design à reproduire, mets "applyImageAs": "none" et choisis le meilleur heroVariant + palette + typographie + cartes. Seulement si l’utilisateur demande explicitement de l’afficher en logo ou bannière, mets "applyImageAs": "logo" ou "hero".]`
        : '';

    const textPrompt = `Configuration actuelle du site :\n${JSON.stringify({
      name: currentConfig.name,
      themeMode: currentConfig.themeMode,
      accentColor: currentConfig.accentColor,
      customBgColor: currentConfig.customBgColor,
      layoutMode: currentConfig.layoutMode,
      hideSocialProof: currentConfig.hideSocialProof,
      reviewsMode: currentConfig.reviewsMode,
      faqMode: currentConfig.faqMode,
      headline: currentConfig.headline,
    })}\n\n${imageInstruction ? `${imageInstruction}\n\n` : ''}Demande de l'affilié :\n${message}`;

    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...history.map((m: any) => ({
        role: m?.role === 'assistant' ? 'assistant' : 'user',
        content: String(m?.content || '').slice(0, 800),
      })),
      {
        role: 'user',
        content: imageDataUrl
          ? [
              { type: 'text', text: textPrompt },
              { type: 'image_url', image_url: { url: imageDataUrl } },
            ]
          : textPrompt,
      },
    ];

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 28000);
    const modelToUse = imageDataUrl ? 'qwen/qwen2.5-vl-72b-instruct' : 'deepseek/deepseek-chat';

    const falRes = await fetch('https://fal.run/openrouter/router/openai/v1/chat/completions', {
      signal: ctrl.signal,
      method: 'POST',
      headers: {
        Authorization: `Key ${falKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: modelToUse,
        response_format: { type: 'json_object' },
        messages,
        temperature: 0.3,
        max_tokens: 3200,
      }),
    });
    clearTimeout(timer);

    if (!falRes.ok) {
      const errTxt = await falRes.text().catch(() => '');
      return res.status(502).json({ error: `Erreur fal.ai (${falRes.status})`, details: errTxt.slice(0, 200) });
    }

    const falJson = (await falRes.json()) as any;
    const content = falJson?.choices?.[0]?.message?.content || '{}';
    let parsed: any = {};
    try {
      parsed = JSON.parse(content);
    } catch {
      const m = content.match(/\{[\s\S]*\}/);
      parsed = m ? JSON.parse(m[0]) : {};
    }

    const patch = sanitizePatch(parsed.patch);
    if (isReproduceIntent) {
      patch.applyImageAs = 'none';
      delete patch.heroImageUrl;
      delete patch.photoUrl;
      if (patch.layoutMode === 'creator') {
        patch.layoutMode = 'classic';
      }
    }
    const reply = String(parsed.reply || 'C’est appliqué sur ton aperçu en direct.').trim();
    const quickReplies = Array.isArray(parsed.quickReplies)
      ? parsed.quickReplies.slice(0, 4).map((q: any) => String(q).trim()).filter(Boolean)
      : [];

    return res.status(200).json({ reply, quickReplies, patch });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Erreur serveur Assistant IA' });
  }
}
