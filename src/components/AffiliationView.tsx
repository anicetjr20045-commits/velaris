import { useState, useEffect, useRef, type FC, type FormEvent, type ChangeEvent } from 'react';
import {
  Copy,
  Check,
  ExternalLink,
  X,
  Loader2,
  Smartphone,
  Tablet,
  Monitor,
  Wallet,
  Sparkles,
  TrendingUp,
  Palette,
  Globe,
  Share2,
  Upload,
  Trash2,
  Sliders,
  MessageCircle,
  Music2,
  ShieldCheck,
  Layers,
  RefreshCw,
  ArrowLeft,
  MessageSquare,
  HelpCircle,
  Clock,
  Wand2,
  Send,
  Undo2,
  ImagePlus,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../services/supabase';
import {
  formatChariowFullPhone,
  getSavedChariowPaymentInfo,
  saveChariowPaymentInfo,
  type CountryInfo,
} from '../services/chariow';
import { ChariowCountryPhonePicker } from './ChariowCountryPhonePicker';

const V_TRICOLOR: Record<string, [string, string, string]> = {
  CI: ['#F77F00', '#FFFFFF', '#009E60'],
  ML: ['#14B53A', '#FCD116', '#CE1126'],
  GN: ['#CE1126', '#FCD116', '#009460'],
  FR: ['#0055A4', '#FFFFFF', '#EF4135'],
  BE: ['#111111', '#FAE042', '#ED2939'],
};

const H_TRICOLOR: Record<string, [string, string, string]> = {
  GA: ['#009E60', '#FCD116', '#3A75C4'],
};

/** Crisp vector flag badge (20x14) avoiding OS emoji inconsistencies. */
const CountryFlag: FC<{ code: string }> = ({ code }) => {
  const c = (code || '').toUpperCase();
  const base = 'w-5 h-3.5 rounded-[3px] overflow-hidden ring-1 ring-white/15 shrink-0 inline-block';

  if (V_TRICOLOR[c]) {
    const [l, m, r] = V_TRICOLOR[c];
    return (
      <svg viewBox="0 0 20 14" className={base} aria-hidden="true">
        <rect width="6.67" height="14" x="0" fill={l} />
        <rect width="6.67" height="14" x="6.66" fill={m} />
        <rect width="6.67" height="14" x="13.33" fill={r} />
      </svg>
    );
  }
  if (H_TRICOLOR[c]) {
    const [t, m, b] = H_TRICOLOR[c];
    return (
      <svg viewBox="0 0 20 14" className={base} aria-hidden="true">
        <rect width="20" height="4.67" y="0" fill={t} />
        <rect width="20" height="4.67" y="4.66" fill={m} />
        <rect width="20" height="4.67" y="9.33" fill={b} />
      </svg>
    );
  }
  if (c === 'BF') {
    return (
      <svg viewBox="0 0 20 14" className={base} aria-hidden="true">
        <rect width="20" height="7" y="0" fill="#EF2B2D" />
        <rect width="20" height="7" y="7" fill="#009E49" />
        <polygon points="10,4.2 10.7,6.1 12.7,6.1 11.1,7.3 11.7,9.2 10,8 8.3,9.2 8.9,7.3 7.3,6.1 9.3,6.1" fill="#FCD116" />
      </svg>
    );
  }
  if (c === 'SN' || c === 'CM') {
    const [l, m, r] = c === 'SN' ? ['#00853F', '#FDEF42', '#E31B23'] : ['#007A5E', '#CE1126', '#FCD116'];
    const star = c === 'SN' ? '#00853F' : '#FCD116';
    return (
      <svg viewBox="0 0 20 14" className={base} aria-hidden="true">
        <rect width="6.67" height="14" x="0" fill={l} />
        <rect width="6.67" height="14" x="6.66" fill={m} />
        <rect width="6.67" height="14" x="13.33" fill={r} />
        <polygon points="10,4.8 10.6,6.3 12.2,6.3 10.9,7.2 11.4,8.7 10,7.8 8.6,8.7 9.1,7.2 7.8,6.3 9.4,6.3" fill={star} />
      </svg>
    );
  }
  if (c === 'NE') {
    return (
      <svg viewBox="0 0 20 14" className={base} aria-hidden="true">
        <rect width="20" height="4.67" y="0" fill="#E05206" />
        <rect width="20" height="4.67" y="4.66" fill="#FFFFFF" />
        <rect width="20" height="4.67" y="9.33" fill="#0DB02B" />
        <circle cx="10" cy="7" r="1.6" fill="#E05206" />
      </svg>
    );
  }
  if (c === 'BJ') {
    return (
      <svg viewBox="0 0 20 14" className={base} aria-hidden="true">
        <rect width="8" height="14" x="0" fill="#008751" />
        <rect width="12" height="7" x="8" y="0" fill="#FCD116" />
        <rect width="12" height="7" x="8" y="7" fill="#E8112D" />
      </svg>
    );
  }
  if (c === 'TG') {
    return (
      <svg viewBox="0 0 20 14" className={base} aria-hidden="true">
        <rect width="20" height="14" fill="#006A4E" />
        <rect width="20" height="2.8" y="2.8" fill="#FFCE00" />
        <rect width="20" height="2.8" y="8.4" fill="#FFCE00" />
        <rect width="8.4" height="8.4" fill="#D21034" />
        <polygon points="4.2,2.2 4.7,3.6 6.2,3.6 5,4.5 5.4,5.9 4.2,5 3,5.9 3.4,4.5 2.2,3.6 3.7,3.6" fill="#FFFFFF" />
      </svg>
    );
  }
  if (c === 'CD') {
    return (
      <svg viewBox="0 0 20 14" className={base} aria-hidden="true">
        <rect width="20" height="14" fill="#007FFF" />
        <polygon points="0,11.5 16.5,0 20,0 20,2.5 3.5,14 0,14" fill="#F7D618" />
        <polygon points="0,12.4 17.8,0 20,0 20,1.6 2.2,14 0,14" fill="#CE1021" />
        <polygon points="3.6,2.1 4.1,3.4 5.4,3.4 4.3,4.2 4.7,5.5 3.6,4.7 2.5,5.5 2.9,4.2 1.8,3.4 3.1,3.4" fill="#F7D618" />
      </svg>
    );
  }
  if (c === 'CG') {
    return (
      <svg viewBox="0 0 20 14" className={base} aria-hidden="true">
        <polygon points="0,0 14,0 0,14" fill="#009543" />
        <polygon points="14,0 20,0 6,14 0,14" fill="#FBDE4A" />
        <polygon points="20,0 20,14 6,14" fill="#DC241F" />
      </svg>
    );
  }
  return (
    <span className="inline-flex items-center justify-center w-5 h-3.5 rounded-[3px] bg-white/10 ring-1 ring-white/15 text-[8px] font-mono font-bold text-white/80 shrink-0">
      {c.slice(0, 2) || '??'}
    </span>
  );
};

const COLOR_PRESETS = [
  { id: '#E2BD6B', name: 'Or Champagne', class: 'bg-[#E2BD6B]' },
  { id: '#B8431D', name: 'Terracotta Signature', class: 'bg-[#B8431D]' },
  { id: '#10D98E', name: 'Émeraude Royale', class: 'bg-[#10D98E]' },
  { id: '#00E5FF', name: 'Cyan Électrique', class: 'bg-[#00E5FF]' },
  { id: '#F43F5E', name: 'Rose Passion', class: 'bg-[#F43F5E]' },
  { id: '#A855F7', name: 'Violet Studio', class: 'bg-[#A855F7]' },
  { id: '#EF4444', name: 'Rubis Impérial', class: 'bg-[#EF4444]' },
  { id: '#F59E0B', name: 'Ambre Solaire', class: 'bg-[#F59E0B]' },
];

const THEME_OPTIONS = [
  {
    id: 'obsidian',
    name: 'Obsidienne Pure',
    desc: 'Luxe sombre graphite profond',
    bg: '#07080B',
    border: 'rgba(255,255,255,0.1)'
  },
  {
    id: 'paper',
    name: 'Atelier Vinyle & Papier Chaud',
    desc: 'Signature d’origine Djelia (fond crème chaud)',
    bg: '#FAF7F2',
    border: 'rgba(20,17,12,0.15)'
  },
  {
    id: 'midnight',
    name: 'Nuit Bleue Midnight',
    desc: 'Bleu nuit discret et élégant',
    bg: '#070A14',
    border: 'rgba(59,130,246,0.2)'
  },
  {
    id: 'emerald',
    name: 'Émeraude Sombre',
    desc: 'Vert impérial haute joaillerie',
    bg: '#050F0B',
    border: 'rgba(16,217,142,0.2)'
  },
];

export const AffiliationView: FC = () => {
  const { user } = useAuth();
  
  // Onglet par défaut : 'affiliate' pour afficher d'abord les statistiques et gains
  const [activeSubTab, setActiveSubTab] = useState<'affiliate' | 'site'>('affiliate');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  // Données de configuration du studio (user_metadata ou valeurs par défaut)
  const meta = user?.user_metadata || {};
  const initialName = (meta.studio_name as string) || 'Mon Studio';
  const initialSlug = (meta.studio_slug as string) || initialName.toLowerCase().replace(/[^a-z0-9]/g, '-') || 'mon-studio';

  const [studioName, setStudioName] = useState(initialName);
  const [studioSlug, setStudioSlug] = useState(initialSlug);
  
  // Mode de texte : 'signature' pour garder le texte d'origine Djelia, ou 'custom' pour texte libre
  const initialHeadline = (meta.studio_headline as string) || '';
  const initialBio = (meta.studio_bio as string) || '';
  const isCustomTextInitial = Boolean(
    initialHeadline &&
    initialHeadline !== 'Offre une chanson qui fera pleurer de joie.' &&
    initialHeadline !== 'Vos plus beaux souvenirs transformés en chansons d’exception'
  );

  const [textMode, setTextMode] = useState<'signature' | 'custom'>(isCustomTextInitial ? 'custom' : 'signature');
  const [headline, setHeadline] = useState(initialHeadline || 'Offre une chanson qui fera pleurer de joie.');
  const [bio, setBio] = useState(initialBio || 'En 30 secondes, crée la surprise dont on parlera pendant des années.');
  const [ctaText, setCtaText] = useState((meta.studio_cta_text as string) || 'Commencer ma chanson →');
  const [deliveryPromise, setDeliveryPromise] = useState(
    (meta.studio_delivery_promise as string) || 'Commande aujourd\'hui, reçois ta chanson en moins de 5 minutes.'
  );

  const [photoUrl, setPhotoUrl] = useState<string>((meta.studio_photo_url as string) || '');
  const [accentColor, setAccentColor] = useState<string>((meta.studio_color as string) || '#E2BD6B');
  const [themeMode, setThemeMode] = useState<'obsidian' | 'paper' | 'midnight' | 'emerald'>(
    (meta.studio_theme as any) || 'obsidian'
  );

  // Toggles de personnalisation modulaire
  const [showBadge, setShowBadge] = useState<boolean>(meta.studio_show_badge ?? true);
  const [badgeText, setBadgeText] = useState<string>((meta.studio_badge_text as string) || 'Studio de Création Musicale');
  const [showDemos, setShowDemos] = useState<boolean>(meta.studio_show_demos ?? true);
  const [showGuarantees, setShowGuarantees] = useState<boolean>(meta.studio_show_guarantees ?? true);
  const [showProofs, setShowProofs] = useState<boolean>(meta.studio_show_proofs ?? true);
  const [showProcess, setShowProcess] = useState<boolean>(meta.studio_show_process ?? true);
  const [showFaq, setShowFaq] = useState<boolean>(meta.studio_show_faq ?? true);

  // Studio Builder v3 : Couleurs libres, Layouts, Avis/FAQ personnalisés & Footer
  const [layoutMode, setLayoutMode] = useState<'classic' | 'direct' | 'creator'>('classic');
  const [customBgColor, setCustomBgColor] = useState<string>('');
  const [customSurfaceColor, setCustomSurfaceColor] = useState<string>('');
  const [customTextColor, setCustomTextColor] = useState<string>('');
  const [heroImageUrl, setHeroImageUrl] = useState<string>('');
  const [hideSocialProof, setHideSocialProof] = useState<boolean>(false);
  const [reviewsMode, setReviewsMode] = useState<'djelia' | 'custom' | 'none'>('djelia');
  const [customReviews, setCustomReviews] = useState<Array<{ author: string; occasion: string; quote: string }>>([
    { author: 'Awa K.', occasion: 'Anniversaire', quote: 'Un souvenir inoubliable, toute la famille a adoré.' },
  ]);
  const [faqMode, setFaqMode] = useState<'djelia' | 'custom' | 'none'>('djelia');
  const [customFaq, setCustomFaq] = useState<Array<{ q: string; a: string }>>([
    { q: 'Comment recevoir ma chanson ?', a: 'Vous la recevez directement sur WhatsApp et dans votre bibliothèque en moins de 5 minutes.' },
  ]);
  const [footerText, setFooterText] = useState<string>('');
  const [socialTikTok, setSocialTikTok] = useState<string>('');
  const [socialInstagram, setSocialInstagram] = useState<string>('');
  const [hiddenStyles, setHiddenStyles] = useState<string[]>([]);
  const [fontPair, setFontPair] = useState<'classic' | 'editorial' | 'luxury' | 'minimal' | 'warm' | 'bold' | 'brutalist'>('classic');
  const [radiusStyle, setRadiusStyle] = useState<'sharp' | 'soft' | 'pill'>('soft');
  const [cardStyle, setCardStyle] = useState<'bordered' | 'glass' | 'elevated' | 'flat'>('bordered');
  const [heroStyle, setHeroStyle] = useState<'centered' | 'editorial' | 'compact'>('centered');
  const [heroPattern, setHeroPattern] = useState<'none' | 'glow' | 'grid' | 'dots' | 'mesh'>('glow');
  const [buttonStyle, setButtonStyle] = useState<'solid' | 'gradient' | 'outline' | 'pill-glow'>('solid');
  const [heroVariant, setHeroVariant] = useState<'classic' | 'split' | 'apple-minimal' | 'bento' | 'editorial-magazine'>('classic');
  const [metaPixelId, setMetaPixelId] = useState<string>('');
  const [socialFacebook, setSocialFacebook] = useState<string>('');

  // Assistant Architecte IA (fal.ai DeepSeek + Vision Qwen2.5-VL)
  type AiMsg = { role: 'user' | 'assistant'; content: string; imagePreview?: string; quickReplies?: string[]; changedKeys?: string[] };
  const [aiMessages, setAiMessages] = useState<AiMsg[]>([
    {
      role: 'assistant',
      content: 'Je suis ton Architecte Studio. Quel style veux-tu pour ton site ? Choisis une piste ou dis-moi ce que tu imagines (couleurs, cible, avis, FAQ).',
      quickReplies: [
        'Clair Ivoire & Terracotta',
        'Sombre Luxe (Noir & Or)',
        'Spécial Mariages (Blanc & Rose)',
        'Mode Direct sans bannière',
      ],
    },
  ]);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiUndoSnapshot, setAiUndoSnapshot] = useState<Record<string, any> | null>(null);
  const [aiPendingImage, setAiPendingImage] = useState<string | null>(null);
  const [aiSampledPalette, setAiSampledPalette] = useState<{ bgHex: string; cardHex: string; accentHex: string } | null>(null);
  const [editorMode, setEditorMode] = useState<'ai' | 'manual'>('ai');
  const [openManualSection, setOpenManualSection] = useState<'brand' | 'colors' | 'texts' | 'features' | 'blocks' | null>('brand');
  const aiThreadRef = useRef<HTMLDivElement>(null);
  const aiImageInputRef = useRef<HTMLInputElement>(null);
  
  // WhatsApp
  const [showWhatsApp, setShowWhatsApp] = useState<boolean>(meta.studio_show_whatsapp ?? false);
  const [whatsAppPhone, setWhatsAppPhone] = useState<string>((meta.studio_whatsapp_phone as string) || '');
  const [whatsAppPrompt, setWhatsAppPrompt] = useState<string>(
    (meta.studio_whatsapp_prompt as string) || 'Bonjour ! J’ai une question concernant ma commande de chanson.'
  );

  // Bandeau d'Annonce Supérieur
  const [showBanner, setShowBanner] = useState<boolean>(Boolean(meta.studio_banner_text));
  const [bannerText, setBannerText] = useState<string>((meta.studio_banner_text as string) || 'Livraison garantie en moins de 5 minutes avec 2 versions offertes');

  // État de sauvegarde & affichage (3 vues : mobile, tablet, desktop)
  const [previewDevice, setPreviewDevice] = useState<'mobile' | 'tablet' | 'desktop'>('mobile');
  const [savingSite, setSavingSite] = useState(false);
  const [siteSavedNotice, setSiteSavedNotice] = useState<string | null>(null);
  const [iframeKey, setIframeKey] = useState(0);

  // État Affiliation 50% & Retrait WhatsApp
  const [copiedKey, setCopiedKey] = useState<'mini' | 'short' | null>(null);
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const initialWithdrawPayment = getSavedChariowPaymentInfo((meta.phone as string) || '');
  const [withdrawCountry, setWithdrawCountry] = useState<CountryInfo>(initialWithdrawPayment.country);
  const [withdrawPhone, setWithdrawPhone] = useState(initialWithdrawPayment.localPhone);
  const [withdrawAmount, setWithdrawAmount] = useState<string>('');
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [withdrawName, setWithdrawName] = useState((meta.full_name as string) || '');
  const [withdrawOperator, setWithdrawOperator] = useState('Wave');
  const [withdrawSuccess, setWithdrawSuccess] = useState(false);

  const isOwnerAccount = (user?.email || '').toLowerCase() === 'wa_22605777308@djelia.store';
  const cleanSlug = studioSlug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '') || 'mon-studio';
  const shortSlugUrl = `https://djelia.store/s/${cleanSlug}`;
  const statsSlug = isOwnerAccount ? 'DJELIA_DIRECT' : cleanSlug;
  const publicShareUrl = isOwnerAccount ? 'https://djelia.store' : shortSlugUrl;
  const publicShareDisplay = isOwnerAccount ? 'djelia.store' : `djelia.store/s/${cleanSlug}`;

  // Métriques d'Affiliation 50% en Temps Réel depuis le serveur
  const [stats, setStats] = useState<{
    clicks_count: number;
    sales_count: number;
    conversion_rate: number;
    total_earned: number;
    balance: number;
    commissions: Array<{
      order_id: string;
      created_at: string;
      order_price: number;
      commission: number;
      formula: string;
      status: string;
    }>;
    analytics?: {
      clicks_periods: { today: number; yesterday: number; d7: number; d30: number };
      clicks_daily: Array<{ day: string; clicks: number; sales: number }>;
      devices: { android: number; iphone: number; desktop: number; other: number };
      sources: { tiktok: number; facebook: number; instagram: number; whatsapp: number; browser: number };
      countries: Array<{ code: string; name: string; count: number; pct: number }>;
      customers: { unique_buyers: number; returning_buyers: number; avg_basket: number };
      epc: number;
      funnel?: Array<{ key: string; label: string; count: number; pct_from_top: number; drop_pct: number }>;
    };
  }>({
    clicks_count: 0,
    sales_count: 0,
    conversion_rate: 0,
    total_earned: 0,
    balance: 0,
    commissions: []
  });
  const [loadingStats, setLoadingStats] = useState(false);

  // Configuration courante synchronisée
  const currentConfig = {
    name: studioName.trim() || 'Mon Studio',
    accent_color: accentColor,
    accentColor: accentColor,
    theme_mode: themeMode,
    themeMode: themeMode,
    photo_url: photoUrl || null,
    photoUrl: photoUrl || null,
    headline: textMode === 'custom' ? headline.trim() : '',
    bio: textMode === 'custom' ? bio.trim() : '',
    cta_text: ctaText.trim(),
    ctaText: ctaText.trim(),
    delivery_promise: deliveryPromise.trim(),
    deliveryPromise: deliveryPromise.trim(),
    badge_text: showBadge ? badgeText.trim() : '',
    badgeText: showBadge ? badgeText.trim() : '',
    show_whatsapp: showWhatsApp,
    showWhatsApp: showWhatsApp,
    whatsapp_phone: whatsAppPhone.trim() || null,
    whatsAppPhone: whatsAppPhone.trim() || null,
    whatsapp_prompt: whatsAppPrompt.trim() || null,
    whatsAppPrompt: whatsAppPrompt.trim() || null,
    banner_text: showBanner ? bannerText.trim() : null,
    bannerText: showBanner ? bannerText.trim() : null,
    show_demos: showDemos,
    showDemos: showDemos,
    show_guarantees: showGuarantees,
    showGuarantees: showGuarantees,
    show_proofs: showProofs,
    showProofs: showProofs,
    show_process: showProcess,
    showProcess: showProcess,
    show_faq: showFaq,
    showFaq: showFaq,
    layout_mode: layoutMode,
    layoutMode: layoutMode,
    custom_bg_color: customBgColor.trim(),
    customBgColor: customBgColor.trim(),
    custom_surface_color: customSurfaceColor.trim(),
    customSurfaceColor: customSurfaceColor.trim(),
    custom_text_color: customTextColor.trim(),
    customTextColor: customTextColor.trim(),
    hero_image_url: heroImageUrl.trim(),
    heroImageUrl: heroImageUrl.trim(),
    hide_social_proof: hideSocialProof,
    hideSocialProof: hideSocialProof,
    reviews_mode: reviewsMode,
    reviewsMode: reviewsMode,
    custom_reviews: customReviews,
    customReviews: customReviews,
    faq_mode: faqMode,
    faqMode: faqMode,
    custom_faq: customFaq,
    customFaq: customFaq,
    footer_text: footerText.trim(),
    footerText: footerText.trim(),
    social_links: { tiktok: socialTikTok.trim(), instagram: socialInstagram.trim(), facebook: socialFacebook.trim() },
    socialLinks: { tiktok: socialTikTok.trim(), instagram: socialInstagram.trim(), facebook: socialFacebook.trim() },
    hidden_styles: hiddenStyles,
    hiddenStyles: hiddenStyles,
    font_pair: fontPair,
    fontPair: fontPair,
    radius_style: radiusStyle,
    radiusStyle: radiusStyle,
    card_style: cardStyle,
    cardStyle: cardStyle,
    hero_style: heroStyle,
    heroStyle: heroStyle,
    hero_pattern: heroPattern,
    heroPattern: heroPattern,
    button_style: buttonStyle,
    buttonStyle: buttonStyle,
    hero_variant: heroVariant,
    heroVariant: heroVariant,
    meta_pixel_id: metaPixelId.replace(/\D/g, ''),
    metaPixelId: metaPixelId.replace(/\D/g, ''),
  };

  // Synchronisation en direct avec l'iframe de prévisualisation (postMessage 0ms)
  const sendConfigToIframe = () => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage({
        type: 'DJELIA_STUDIO_PREVIEW_UPDATE',
        config: currentConfig
      }, '*');
    }
  };

  useEffect(() => {
    sendConfigToIframe();
  }, [
    studioName,
    accentColor,
    themeMode,
    photoUrl,
    textMode,
    headline,
    bio,
    ctaText,
    deliveryPromise,
    showBadge,
    badgeText,
    showWhatsApp,
    whatsAppPhone,
    whatsAppPrompt,
    showBanner,
    bannerText,
    showDemos,
    showGuarantees,
    showProofs,
    showProcess,
    showFaq,
    layoutMode,
    customBgColor,
    customSurfaceColor,
    customTextColor,
    heroImageUrl,
    hideSocialProof,
    reviewsMode,
    customReviews,
    faqMode,
    customFaq,
    footerText,
    socialTikTok,
    socialInstagram,
    socialFacebook,
    hiddenStyles,
    fontPair,
    radiusStyle,
    cardStyle,
    heroStyle,
    heroPattern,
    buttonStyle,
    heroVariant,
    metaPixelId
  ]);

  // Réception de l'événement d'initialisation de l'iframe
  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.data && e.data.type === 'DJELIA_STUDIO_IFRAME_READY') {
        sendConfigToIframe();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [currentConfig]);

  // Récupération des statistiques d'affiliation
  useEffect(() => {
    let cancelled = false;
    const fetchAffiliateStats = async () => {
      setLoadingStats(true);
      try {
        const res = await fetch(`https://waha.velarisagent.life/api/stt/pay/affiliate/stats?slug=${encodeURIComponent(statsSlug)}`);
        const json = await res.json();
        if (!cancelled && json.code === 200 && json.data) {
          setStats(json.data);
        }
      } catch {
        // En cas de coupure réseau, conserve les valeurs par défaut
      } finally {
        if (!cancelled) setLoadingStats(false);
      }
    };
    fetchAffiliateStats();
    return () => { cancelled = true; };
  }, [statsSlug]);

  // Chargement initial de la configuration Studio Builder v3 depuis le VPS
  useEffect(() => {
    let cancelled = false;
    fetch(`https://waha.velarisagent.life/api/stt/pay/affiliate/config?slug=${encodeURIComponent(cleanSlug)}`)
      .then((r) => r.json())
      .then((json) => {
        if (cancelled || json?.code !== 200 || !json?.data) return;
        const c = json.data;
        if (c.layout_mode || c.layoutMode) setLayoutMode((c.layout_mode || c.layoutMode) as any);
        if (c.custom_bg_color || c.customBgColor) setCustomBgColor(c.custom_bg_color || c.customBgColor);
        if (c.custom_surface_color || c.customSurfaceColor) setCustomSurfaceColor(c.custom_surface_color || c.customSurfaceColor);
        if (c.custom_text_color || c.customTextColor) setCustomTextColor(c.custom_text_color || c.customTextColor);
        if (c.hero_image_url || c.heroImageUrl) setHeroImageUrl(c.hero_image_url || c.heroImageUrl);
        if (typeof (c.hide_social_proof ?? c.hideSocialProof) === 'boolean') setHideSocialProof(Boolean(c.hide_social_proof ?? c.hideSocialProof));
        if (c.reviews_mode || c.reviewsMode) setReviewsMode((c.reviews_mode || c.reviewsMode) as any);
        if (Array.isArray(c.custom_reviews || c.customReviews) && (c.custom_reviews || c.customReviews).length > 0) setCustomReviews(c.custom_reviews || c.customReviews);
        if (c.faq_mode || c.faqMode) setFaqMode((c.faq_mode || c.faqMode) as any);
        if (Array.isArray(c.custom_faq || c.customFaq) && (c.custom_faq || c.customFaq).length > 0) setCustomFaq(c.custom_faq || c.customFaq);
        if (Array.isArray(c.hidden_styles || c.hiddenStyles)) setHiddenStyles(c.hidden_styles || c.hiddenStyles);
        if (c.font_pair || c.fontPair) setFontPair((c.font_pair || c.fontPair) as any);
        if (c.radius_style || c.radiusStyle) setRadiusStyle((c.radius_style || c.radiusStyle) as any);
        if (c.card_style || c.cardStyle) setCardStyle((c.card_style || c.cardStyle) as any);
        if (c.hero_style || c.heroStyle) setHeroStyle((c.hero_style || c.heroStyle) as any);
        if (c.hero_pattern || c.heroPattern) setHeroPattern((c.hero_pattern || c.heroPattern) as any);
        if (c.button_style || c.buttonStyle) setButtonStyle((c.button_style || c.buttonStyle) as any);
        if (c.hero_variant || c.heroVariant) setHeroVariant((c.hero_variant || c.heroVariant) as any);
        if (typeof (c.meta_pixel_id ?? c.metaPixelId) === 'string') setMetaPixelId(String(c.meta_pixel_id ?? c.metaPixelId).replace(/\D/g, ''));
        if (typeof (c.show_demos ?? c.showDemos) === 'boolean') setShowDemos(Boolean(c.show_demos ?? c.showDemos));
        if (typeof (c.show_proofs ?? c.showProofs) === 'boolean') setShowProofs(Boolean(c.show_proofs ?? c.showProofs));
        if (typeof (c.show_faq ?? c.showFaq) === 'boolean') setShowFaq(Boolean(c.show_faq ?? c.showFaq));
        if (c.footer_text || c.footerText) setFooterText(c.footer_text || c.footerText);
        const sl = c.social_links || c.socialLinks;
        if (sl) {
          if (sl.tiktok) setSocialTikTok(sl.tiktok);
          if (sl.instagram) setSocialInstagram(sl.instagram);
          if (sl.facebook) setSocialFacebook(sl.facebook);
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [cleanSlug]);

  const totalClicks = stats.clicks_count;
  const totalSales = stats.sales_count;
  const commissionPerSale = 600;
  const balanceCfa = isOwnerAccount ? (stats.total_earned || stats.balance || 0) : (stats.balance || (totalSales * commissionPerSale));
  const minWithdrawThreshold = 1500;

  const handleCopy = (text: string, type: 'mini' | 'short') => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedKey(type);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Upload d'image local / converti en DataURL
  const applyAiPatch = (patch: Record<string, any>, attachedImg?: string | null, allowImagePlacement = true): string[] => {
    if (!patch || typeof patch !== 'object') return [];
    setAiUndoSnapshot({
      studioName, accentColor, themeMode, customBgColor, customSurfaceColor, customTextColor,
      layoutMode, heroImageUrl, photoUrl, textMode, headline, bio, ctaText, deliveryPromise,
      showBadge, badgeText, showBanner, bannerText, hideSocialProof, showProcess, showGuarantees,
      showWhatsApp, whatsAppPrompt, reviewsMode, customReviews, faqMode, customFaq, footerText,
      socialTikTok, socialInstagram, socialFacebook,
      showDemos, showProofs, showFaq, hiddenStyles, fontPair, radiusStyle, cardStyle, heroStyle, heroPattern, buttonStyle,
      heroVariant, metaPixelId,
    });
    const changed: string[] = [];
    if (typeof patch.name === 'string' && patch.name) { setStudioName(patch.name); changed.push('Nom'); }
    if (typeof patch.accentColor === 'string') { setAccentColor(patch.accentColor); changed.push('Accent'); }
    if (typeof patch.themeMode === 'string') { setThemeMode(patch.themeMode as any); changed.push('Thème'); }
    if (typeof patch.customBgColor === 'string') { setCustomBgColor(patch.customBgColor); changed.push('Fond'); }
    if (typeof patch.customSurfaceColor === 'string') { setCustomSurfaceColor(patch.customSurfaceColor); changed.push('Cartes'); }
    if (typeof patch.customTextColor === 'string') { setCustomTextColor(patch.customTextColor); changed.push('Texte'); }
    if (typeof patch.layoutMode === 'string') { setLayoutMode(patch.layoutMode as any); changed.push('Layout'); }
    if (typeof patch.heroImageUrl === 'string') { setHeroImageUrl(patch.heroImageUrl); changed.push('Bannière'); }
    if (typeof patch.photoUrl === 'string') { setPhotoUrl(patch.photoUrl); changed.push('Logo'); }
    const imgSource = allowImagePlacement ? (attachedImg || aiPendingImage) : null;
    if (patch.applyImageAs === 'logo' && imgSource) {
      setPhotoUrl(imgSource);
      setAiPendingImage(null);
      changed.push('Logo');
    } else if (patch.applyImageAs === 'hero' && imgSource) {
      setHeroImageUrl(imgSource);
      setLayoutMode('creator');
      setAiPendingImage(null);
      changed.push('Bannière Hero');
    } else if (patch.applyImageAs === 'none' || !allowImagePlacement) {
      if (heroImageUrl.startsWith('data:image/')) {
        setHeroImageUrl('');
        if (layoutMode === 'creator') setLayoutMode('classic');
      }
    }
    if (typeof patch.headline === 'string' && patch.headline) { setTextMode('custom'); setHeadline(patch.headline); changed.push('Titre'); }
    if (typeof patch.bio === 'string' && patch.bio) { setTextMode('custom'); setBio(patch.bio); changed.push('Sous-titre'); }
    if (typeof patch.ctaText === 'string' && patch.ctaText) { setCtaText(patch.ctaText); changed.push('Bouton'); }
    if (typeof patch.deliveryPromise === 'string' && patch.deliveryPromise) { setDeliveryPromise(patch.deliveryPromise); }
    if (typeof patch.badgeText === 'string') { setBadgeText(patch.badgeText); }
    if (typeof patch.showBadge === 'boolean') setShowBadge(patch.showBadge);
    if (typeof patch.showBanner === 'boolean') setShowBanner(patch.showBanner);
    if (typeof patch.bannerText === 'string') setBannerText(patch.bannerText);
    if (typeof patch.hideSocialProof === 'boolean') { setHideSocialProof(patch.hideSocialProof); changed.push('Preuves Hero'); }
    if (typeof patch.showProcess === 'boolean') { setShowProcess(patch.showProcess); changed.push('Processus'); }
    if (typeof patch.showGuarantees === 'boolean') setShowGuarantees(patch.showGuarantees);
    if (typeof patch.showDemos === 'boolean') { setShowDemos(patch.showDemos); changed.push(patch.showDemos ? 'Bibliothèque' : 'Bibliothèque masquée'); }
    if (typeof patch.showProofs === 'boolean') { setShowProofs(patch.showProofs); changed.push('Avis'); }
    if (typeof patch.showFaq === 'boolean') { setShowFaq(patch.showFaq); changed.push('FAQ'); }
    if (Array.isArray(patch.hiddenStyles)) { setHiddenStyles(patch.hiddenStyles); changed.push('Styles filtrés'); }
    if (typeof patch.fontPair === 'string') { setFontPair(patch.fontPair as any); changed.push('Typo'); }
    if (typeof patch.radiusStyle === 'string') { setRadiusStyle(patch.radiusStyle as any); changed.push('Arrondis'); }
    if (typeof patch.cardStyle === 'string') { setCardStyle(patch.cardStyle as any); changed.push('Cartes'); }
    if (typeof patch.heroStyle === 'string') { setHeroStyle(patch.heroStyle as any); changed.push('Hero'); }
    if (typeof patch.heroPattern === 'string') { setHeroPattern(patch.heroPattern as any); changed.push('Motif'); }
    if (typeof patch.buttonStyle === 'string') { setButtonStyle(patch.buttonStyle as any); changed.push('Boutons'); }
    if (typeof patch.heroVariant === 'string') { setHeroVariant(patch.heroVariant as any); changed.push('Architecture'); }
    if (typeof patch.metaPixelId === 'string') { setMetaPixelId(patch.metaPixelId.replace(/\D/g, '')); changed.push('Pixel Meta'); }
    if (typeof patch.showWhatsApp === 'boolean') setShowWhatsApp(patch.showWhatsApp);
    if (typeof patch.whatsAppPrompt === 'string') setWhatsAppPrompt(patch.whatsAppPrompt);
    if (typeof patch.reviewsMode === 'string') { setReviewsMode(patch.reviewsMode as any); changed.push('Avis'); }
    if (Array.isArray(patch.customReviews)) { setCustomReviews(patch.customReviews); changed.push('Avis'); }
    if (typeof patch.faqMode === 'string') { setFaqMode(patch.faqMode as any); changed.push('FAQ'); }
    if (Array.isArray(patch.customFaq)) { setCustomFaq(patch.customFaq); changed.push('FAQ'); }
    if (typeof patch.footerText === 'string') { setFooterText(patch.footerText); changed.push('Footer'); }
    if (patch.socialLinks && typeof patch.socialLinks === 'object') {
      if (typeof patch.socialLinks.tiktok === 'string') setSocialTikTok(patch.socialLinks.tiktok);
      if (typeof patch.socialLinks.instagram === 'string') setSocialInstagram(patch.socialLinks.instagram);
      if (typeof patch.socialLinks.facebook === 'string') setSocialFacebook(patch.socialLinks.facebook);
      changed.push('Réseaux');
    }
    return Array.from(new Set(changed));
  };

  const handleAiUndo = () => {
    if (!aiUndoSnapshot) return;
    const s = aiUndoSnapshot;
    setStudioName(s.studioName); setAccentColor(s.accentColor); setThemeMode(s.themeMode);
    setCustomBgColor(s.customBgColor); setCustomSurfaceColor(s.customSurfaceColor); setCustomTextColor(s.customTextColor);
    setLayoutMode(s.layoutMode); setHeroImageUrl(s.heroImageUrl); setPhotoUrl(s.photoUrl);
    setTextMode(s.textMode); setHeadline(s.headline); setBio(s.bio); setCtaText(s.ctaText);
    setDeliveryPromise(s.deliveryPromise); setShowBadge(s.showBadge); setBadgeText(s.badgeText);
    setShowBanner(s.showBanner); setBannerText(s.bannerText); setHideSocialProof(s.hideSocialProof);
    setShowProcess(s.showProcess); setShowGuarantees(s.showGuarantees); setShowWhatsApp(s.showWhatsApp);
    setWhatsAppPrompt(s.whatsAppPrompt); setReviewsMode(s.reviewsMode); setCustomReviews(s.customReviews);
    setFaqMode(s.faqMode); setCustomFaq(s.customFaq); setFooterText(s.footerText);
    setSocialTikTok(s.socialTikTok); setSocialInstagram(s.socialInstagram); setSocialFacebook(s.socialFacebook);
    setShowDemos(s.showDemos); setShowProofs(s.showProofs); setShowFaq(s.showFaq);
    setHiddenStyles(s.hiddenStyles); setFontPair(s.fontPair); setRadiusStyle(s.radiusStyle);
    setCardStyle(s.cardStyle); setHeroStyle(s.heroStyle); setHeroPattern(s.heroPattern); setButtonStyle(s.buttonStyle);
    setHeroVariant(s.heroVariant);
    setMetaPixelId(s.metaPixelId);
    setAiUndoSnapshot(null);
    setAiMessages((prev) => [...prev, { role: 'assistant', content: 'Modification annulée. Je suis revenu à la version précédente.' }]);
  };

  const sendAiPrompt = async (promptText: string, explicitIntent?: 'reproduce' | 'logo' | 'hero' | 'auto') => {
    const attachedImg = aiPendingImage;
    const sampledPal = aiSampledPalette;
    const clean = promptText.trim() || (attachedImg ? 'Analyse cette image et adapte le design de mon site en conséquence.' : '');
    if (!clean || aiLoading) return;
    setAiInput('');
    if (attachedImg) { setAiPendingImage(null); setAiSampledPalette(null); }
    const nextHistory: AiMsg[] = [...aiMessages, { role: 'user', content: clean, imagePreview: attachedImg || undefined }];
    setAiMessages(nextHistory);
    setAiLoading(true);
    setTimeout(() => aiThreadRef.current?.scrollTo({ top: aiThreadRef.current.scrollHeight, behavior: 'smooth' }), 60);

    try {
      const { data: sess } = await supabase.auth.getSession();
      const jwt = sess?.session?.access_token || '';
      const res = await fetch('/api/fish-voice?mode=ai-builder', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}),
        },
        body: JSON.stringify({
          message: clean,
          hasAttachedImage: Boolean(attachedImg),
          imageDataUrl: attachedImg || undefined,
          sampledPalette: sampledPal || undefined,
          imageIntent: explicitIntent || 'auto',
          currentConfig,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || `Erreur ${res.status}`);
      const changedKeys = applyAiPatch(json.patch || {}, attachedImg, explicitIntent !== 'reproduce');
      setAiMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: json.reply || 'Aperçu mis à jour.',
          quickReplies: Array.isArray(json.quickReplies) ? json.quickReplies : undefined,
          changedKeys,
        },
      ]);
    } catch (err: any) {
      setAiMessages((prev) => [
        ...prev,
        { role: 'assistant', content: err?.message || 'Impossible de joindre l’assistant IA pour le moment.' },
      ]);
    } finally {
      setAiLoading(false);
      setTimeout(() => aiThreadRef.current?.scrollTo({ top: aiThreadRef.current.scrollHeight, behavior: 'smooth' }), 80);
    }
  };

  const handleAiImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      alert('Choisis une image de moins de 3 Mo.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 720;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        const ctx = c.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, c.width, c.height);
        const dataUrl = c.toDataURL('image/jpeg', 0.8);
        setAiPendingImage(dataUrl);

        // Extraction pixel-exacte de la palette (fond, surface, accent vif)
        try {
          const sw = 32;
          const sh = 32;
          const sc = document.createElement('canvas');
          sc.width = sw;
          sc.height = sh;
          const sctx = sc.getContext('2d');
          if (sctx) {
            sctx.drawImage(img, 0, 0, sw, sh);
            const data = sctx.getImageData(0, 0, sw, sh).data;
            const toHex = (r: number, g: number, b: number) =>
              '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
            const bgCounts = new Map<string, number>();
            const innerCounts = new Map<string, number>();
            let bestAccent = '';
            let bestSatScore = -1;
            for (let y = 0; y < sh; y++) {
              for (let x = 0; x < sw; x++) {
                const i = (y * sw + x) * 4;
                const r = data[i], g = data[i + 1], b = data[i + 2];
                const qr = Math.round(r / 4) * 4, qg = Math.round(g / 4) * 4, qb = Math.round(b / 4) * 4;
                const qHex = toHex(qr, qg, qb);
                const isEdge = x < 3 || x >= sw - 3 || y < 3 || y >= sh - 3;
                if (isEdge) bgCounts.set(qHex, (bgCounts.get(qHex) || 0) + 1);
                else innerCounts.set(qHex, (innerCounts.get(qHex) || 0) + 1);
                const maxc = Math.max(r, g, b), minc = Math.min(r, g, b);
                const sat = maxc === 0 ? 0 : (maxc - minc) / maxc;
                const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
                const score = sat * (lum > 0.15 && lum < 0.88 ? 1.5 : 0.4);
                if (score > bestSatScore && sat > 0.28) {
                  bestSatScore = score;
                  bestAccent = toHex(r, g, b);
                }
              }
            }
            const topBg = [...bgCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '#07080B';
            const topCard = [...innerCounts.entries()].sort((a, b) => b[1] - a[1]).find(([h]) => h !== topBg)?.[0] || topBg;
            setAiSampledPalette({ bgHex: topBg, cardHex: topCard, accentHex: bestAccent || '#E2BD6B' });
          }
        } catch {}
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const applyPendingImageDirectly = (target: 'logo' | 'hero') => {
    if (!aiPendingImage) return;
    if (target === 'logo') {
      setPhotoUrl(aiPendingImage);
      setAiMessages((prev) => [
        ...prev,
        { role: 'user', content: 'Appliquer cette image en Logo.' },
        { role: 'assistant', content: 'Parfait, ton logo est affiché dans l’en-tête.', changedKeys: ['Logo'] },
      ]);
    } else {
      setHeroImageUrl(aiPendingImage);
      setLayoutMode('creator');
      setAiMessages((prev) => [
        ...prev,
        { role: 'user', content: 'Appliquer cette image en Bannière Hero.' },
        { role: 'assistant', content: 'C’est fait : ton image habille maintenant le fond du Hero en mode Créateur.', changedKeys: ['Bannière Hero', 'Layout'] },
      ]);
    }
    setAiPendingImage(null);
  };

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      alert('Veuillez choisir une image de moins de 3 Mo.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (typeof event.target?.result === 'string') {
        setPhotoUrl(event.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Enregistrement et publication instantanée
  const publishSiteConfig = async (
    fullConfig: Record<string, any>,
    successMsg = `Votre site est publié en direct sur https://djelia.store/s/${cleanSlug}`
  ) => {
    setSavingSite(true);
    setSiteSavedNotice(null);

    try {
      // 0. Publication directe et authentifiée sur le serveur VPS (orders.db / affiliate_configs)
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const cfgHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
        if (session?.access_token) cfgHeaders['Authorization'] = `Bearer ${session.access_token}`;
        await fetch('https://waha.velarisagent.life/api/stt/pay/affiliate/config', {
          method: 'POST',
          headers: cfgHeaders,
          body: JSON.stringify({ slug: cleanSlug, config: fullConfig }),
        });
      } catch {
        // En cas de coupure, continue vers le stockage local/Supabase
      }

      // 1. Sauvegarde instantanée en localStorage pour affichage direct à zéro latence
      try {
        localStorage.setItem(`djelia_custom_studio_${cleanSlug}`, JSON.stringify(fullConfig));
        localStorage.setItem('djelia_current_studio_config', JSON.stringify(fullConfig));
      } catch {}

      const cfgName = String(fullConfig.name || studioName).trim();
      const cfgHeadline = typeof fullConfig.headline === 'string' ? fullConfig.headline.trim() : '';
      const cfgBio = typeof fullConfig.bio === 'string' ? fullConfig.bio.trim() : '';
      const cfgCta = String(fullConfig.ctaText || ctaText).trim();
      const cfgPromise = String(fullConfig.deliveryPromise || deliveryPromise).trim();
      const cfgPhoto = String(fullConfig.photoUrl || '');
      const cfgAccent = String(fullConfig.accentColor || '#E2BD6B');
      const cfgTheme = String(fullConfig.themeMode || 'obsidian');
      const cfgBadge = String(fullConfig.badgeText || 'Studio de Création Musicale').trim();
      const cfgBanner = typeof fullConfig.bannerText === 'string' ? fullConfig.bannerText.trim() : '';
      const safePhotoUrl = cfgPhoto && !cfgPhoto.startsWith('data:') && cfgPhoto.length <= 500 ? cfgPhoto : '';

      // 2. Sauvegarde dans user_metadata Supabase Auth (strictement sans base64 pour ne pas gonfler le JWT)
      const { error: authError } = await supabase.auth.updateUser({
        data: {
          studio_name: cfgName,
          studio_slug: cleanSlug,
          studio_headline: cfgHeadline,
          studio_bio: cfgBio,
          studio_cta_text: cfgCta,
          studio_delivery_promise: cfgPromise,
          studio_photo_url: safePhotoUrl,
          studio_color: cfgAccent,
          studio_theme: cfgTheme,
          studio_show_badge: Boolean(fullConfig.showBadge ?? true),
          studio_badge_text: cfgBadge,
          studio_show_demos: Boolean(fullConfig.showDemos ?? true),
          studio_show_guarantees: Boolean(fullConfig.showGuarantees ?? true),
          studio_show_proofs: Boolean(fullConfig.showProofs ?? true),
          studio_show_process: Boolean(fullConfig.showProcess ?? true),
          studio_show_faq: Boolean(fullConfig.showFaq ?? true),
          studio_show_whatsapp: Boolean(fullConfig.showWhatsApp),
          studio_whatsapp_phone: String(fullConfig.whatsAppPhone || '').trim(),
          studio_whatsapp_prompt: String(fullConfig.whatsAppPrompt || '').trim(),
          studio_banner_text: cfgBanner,
          studio_price: 1200,
        },
      });
      if (authError) throw authError;

      // 3. Persistance dans la table studios
      if (user?.id) {
        try {
          await (supabase.from('studios') as any).upsert({
            user_id: user.id,
            name: cfgName,
            slug: cleanSlug,
            bio: cfgBio,
            photo_url: cfgPhoto || null,
            accent_color: cfgAccent,
            social_links: {
              headline: cfgHeadline,
              theme_mode: cfgTheme,
              show_badge: Boolean(fullConfig.showBadge ?? true),
              badge_text: cfgBadge,
              show_demos: Boolean(fullConfig.showDemos ?? true),
              show_guarantees: Boolean(fullConfig.showGuarantees ?? true),
              show_proofs: Boolean(fullConfig.showProofs ?? true),
              show_process: Boolean(fullConfig.showProcess ?? true),
              show_faq: Boolean(fullConfig.showFaq ?? true),
              show_whatsapp: Boolean(fullConfig.showWhatsApp),
              whatsapp_phone: String(fullConfig.whatsAppPhone || '').trim(),
              whatsapp_prompt: String(fullConfig.whatsAppPrompt || '').trim(),
              banner_text: cfgBanner,
            },
            price_quoted_standard: 1200,
            updated_at: new Date().toISOString(),
          });
        } catch {}

        // 4. Publication publique dans automation_rules
        try {
          const { data: existing } = await supabase
            .from('automation_rules')
            .select('id')
            .eq('trigger_type', 'studio_config')
            .eq('trigger_value', cleanSlug)
            .maybeSingle();

          if (existing?.id) {
            await supabase
              .from('automation_rules')
              .update({
                name: cfgName,
                text_body: JSON.stringify(fullConfig),
                updated_at: new Date().toISOString(),
              })
              .eq('id', existing.id);
          } else {
            await supabase.from('automation_rules').insert({
              user_id: user.id,
              name: cfgName,
              trigger_type: 'studio_config',
              trigger_value: cleanSlug,
              text_body: JSON.stringify(fullConfig),
              enabled: true,
            });
          }
        } catch {}
      }

      setSiteSavedNotice(successMsg);
      setTimeout(() => setSiteSavedNotice(null), 6000);
      sendConfigToIframe();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erreur lors de la mise à jour.';
      setSiteSavedNotice(msg);
    } finally {
      setSavingSite(false);
    }
  };

  const handleSaveSite = async (e: FormEvent) => {
    e.preventDefault();
    await publishSiteConfig({
      ...currentConfig,
      slug: cleanSlug,
      price_quoted_standard: 1200,
    });
  };

  const handleResetToDjeliaStandard = async () => {
    if (!window.confirm('Remettre ton site exactement au design standard de Djelia ?')) return;
    const defHeadline = 'Offre une chanson qui fera pleurer de joie.';
    const defBio = 'En 30 secondes, crée la surprise dont on parlera pendant des années.';
    const defCta = 'Commencer ma chanson →';
    const defPromise = "Commande aujourd'hui, reçois ta chanson en moins de 5 minutes.";
    const defBadge = 'Studio de Création Musicale';

    setTextMode('signature');
    setHeadline(defHeadline);
    setBio(defBio);
    setCtaText(defCta);
    setDeliveryPromise(defPromise);
    setPhotoUrl('');
    setAccentColor('#E2BD6B');
    setThemeMode('obsidian');
    setShowBadge(true);
    setBadgeText(defBadge);
    setShowDemos(true);
    setShowGuarantees(true);
    setShowProofs(true);
    setShowProcess(true);
    setShowFaq(true);
    setLayoutMode('classic');
    setCustomBgColor('');
    setCustomSurfaceColor('');
    setCustomTextColor('');
    setHeroImageUrl('');
    setHideSocialProof(false);
    setReviewsMode('djelia');
    setFaqMode('djelia');
    setShowBanner(false);
    setBannerText('');
    setFooterText('');
    setHiddenStyles([]);
    setFontPair('classic');
    setRadiusStyle('soft');
    setCardStyle('bordered');
    setHeroStyle('centered');
    setHeroPattern('glow');
    setButtonStyle('solid');
    setHeroVariant('classic');
    setMetaPixelId('');

    await publishSiteConfig({
      slug: cleanSlug,
      name: studioName.trim() || 'Mon Studio',
      accent_color: '#E2BD6B',
      accentColor: '#E2BD6B',
      theme_mode: 'obsidian',
      themeMode: 'obsidian',
      photo_url: null,
      photoUrl: null,
      headline: null,
      bio: null,
      cta_text: defCta,
      ctaText: defCta,
      delivery_promise: defPromise,
      deliveryPromise: defPromise,
      show_badge: true,
      showBadge: true,
      badge_text: defBadge,
      badgeText: defBadge,
      show_whatsapp: showWhatsApp,
      showWhatsApp,
      whatsapp_phone: whatsAppPhone.trim() || null,
      whatsAppPhone: whatsAppPhone.trim() || null,
      whatsapp_prompt: whatsAppPrompt.trim() || null,
      whatsAppPrompt: whatsAppPrompt.trim() || null,
      banner_text: null,
      bannerText: null,
      show_demos: true,
      showDemos: true,
      show_guarantees: true,
      showGuarantees: true,
      show_proofs: true,
      showProofs: true,
      show_process: true,
      showProcess: true,
      show_faq: true,
      showFaq: true,
      layout_mode: 'classic',
      layoutMode: 'classic',
      custom_bg_color: '',
      customBgColor: '',
      custom_surface_color: '',
      customSurfaceColor: '',
      custom_text_color: '',
      customTextColor: '',
      hero_image_url: '',
      heroImageUrl: '',
      hide_social_proof: false,
      hideSocialProof: false,
      reviews_mode: 'djelia',
      reviewsMode: 'djelia',
      custom_reviews: customReviews,
      customReviews,
      faq_mode: 'djelia',
      faqMode: 'djelia',
      custom_faq: customFaq,
      customFaq,
      footer_text: '',
      footerText: '',
      social_links: { tiktok: socialTikTok.trim(), instagram: socialInstagram.trim(), facebook: socialFacebook.trim() },
      socialLinks: { tiktok: socialTikTok.trim(), instagram: socialInstagram.trim(), facebook: socialFacebook.trim() },
      hidden_styles: [],
      hiddenStyles: [],
      font_pair: 'classic',
      fontPair: 'classic',
      radius_style: 'soft',
      radiusStyle: 'soft',
      card_style: 'bordered',
      cardStyle: 'bordered',
      hero_style: 'centered',
      heroStyle: 'centered',
      hero_pattern: 'glow',
      heroPattern: 'glow',
      button_style: 'solid',
      buttonStyle: 'solid',
      hero_variant: 'classic',
      heroVariant: 'classic',
      meta_pixel_id: '',
      metaPixelId: '',
      price_quoted_standard: 1200,
    }, `Votre site est réinitialisé au design standard Djelia sur https://djelia.store/s/${cleanSlug}`);
  };

  const handleRequestWithdraw = async (e: FormEvent) => {
    e.preventDefault();
    setWithdrawError(null);
    const fullPhone = formatChariowFullPhone(withdrawCountry, withdrawPhone);
    if (!fullPhone) {
      setWithdrawError('Veuillez saisir un numéro Mobile Money valide.');
      return;
    }

    const parsedAmount = Math.round(Number(withdrawAmount || balanceCfa));
    if (!Number.isFinite(parsedAmount) || parsedAmount < minWithdrawThreshold) {
      setWithdrawError(`Le montant minimum de retrait est de ${minWithdrawThreshold.toLocaleString('fr-FR')} F CFA.`);
      return;
    }
    if (parsedAmount > balanceCfa) {
      setWithdrawError(`Le montant demandé dépasse votre solde disponible (${balanceCfa.toLocaleString('fr-FR')} F CFA).`);
      return;
    }

    saveChariowPaymentInfo(withdrawCountry.code, withdrawPhone);

    if (user?.id) {
      try {
        await (supabase.from('affiliate_payouts') as any).insert({
          user_id: user.id,
          amount: parsedAmount,
          operator: withdrawOperator,
          phone_number: `+${fullPhone}`,
          status: 'pending',
        });
      } catch {}
    }

    setWithdrawSuccess(true);

    const textMsg =
      `Bonjour l’équipe ! Je souhaite effectuer un retrait de mes commissions d'affiliation.\n\n` +
      `Montant demandé : ${parsedAmount.toLocaleString('fr-FR')} F CFA\n` +
      `Pays : ${withdrawCountry.flag} ${withdrawCountry.name} (${withdrawCountry.dialCode})\n` +
      `Studio : ${studioName} (Slug: ${cleanSlug})\n` +
      `Opérateur : ${withdrawOperator}\n` +
      `Numéro de réception : +${fullPhone}\n` +
      `Nom du titulaire : ${withdrawName.trim() || studioName}\n\n` +
      `Merci de procéder au virement !`;

    const waUrl = `https://wa.me/22656240533?text=${encodeURIComponent(textMsg)}`;
    window.open(waUrl, '_blank');

    setTimeout(() => {
      setWithdrawSuccess(false);
      setIsWithdrawModalOpen(false);
    }, 2000);
  };

  const initials = (studioName || 'Studio').slice(0, 2).toUpperCase();

  return (
    <div className="space-y-8 pb-12">
      {/* En-tête de la page avec navigation épurée */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {activeSubTab === 'affiliate' ? 'Affiliation 50% & Gains' : 'Personnalisation du Site'}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-mono text-[11px] font-bold">
              {isOwnerAccount ? '100% DIRECT' : '50% NET'}
            </span>
          </div>
          <p className="text-sm text-[#8A90A0]">
            {activeSubTab === 'affiliate'
              ? (isOwnerAccount
                ? 'Suivez les clics directs et ventes de votre site principal djelia.store (0 % commission).'
                : 'Suivez vos clics, vos ventes et encaissez 600 F CFA sur chaque commande générée.')
              : 'Habillez le site à vos couleurs avec un rendu 100% conforme sur Mobile, Tablette et Ordinateur.'}
          </p>
        </div>

        {/* Bouton de bascule / Accès direct */}
        <div className="flex items-center gap-2">
          {activeSubTab === 'affiliate' ? (
            <button
              type="button"
              onClick={() => setActiveSubTab('site')}
              className="px-4 py-2.5 rounded-2xl bg-white text-black text-xs font-bold hover:bg-neutral-200 transition-all inline-flex items-center gap-2 cursor-pointer shadow-lg hover:scale-[1.02]"
            >
              <Sliders className="w-4 h-4 text-black" />
              <span>Personnaliser mon site vitrine</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActiveSubTab('affiliate')}
              className="px-4 py-2.5 rounded-2xl bg-white/[0.08] hover:bg-white/[0.14] text-white text-xs font-semibold transition-all inline-flex items-center gap-2 cursor-pointer border border-white/[0.08]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Retour à mes gains & stats</span>
            </button>
          )}

          {/* Lien court rapide */}
          <div className="hidden md:inline-flex items-center gap-2 px-3 py-2 rounded-full bg-white/[0.04] border border-white/[0.08] text-xs text-white/90">
            <Globe className="w-3.5 h-3.5 text-[#E2BD6B]" />
            <span className="font-mono text-[11px] truncate max-w-[150px]">
              {publicShareDisplay}
            </span>
            <button
              type="button"
              onClick={() => handleCopy(publicShareUrl, 'short')}
              className="text-[#E2BD6B] font-semibold text-[11px] hover:underline cursor-pointer"
            >
              {copiedKey === 'short' ? 'Copié' : 'Copier'}
            </button>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* VUE 1 (PAR DÉFAUT) : TABLEAU DE BORD AFFILIATION 50% & GAINS */}
      {/* ============================================================ */}
      {activeSubTab === 'affiliate' ? (
        <div className="space-y-6">
          {/* CARTE SOLDE 50% GÉANTE (Stripe Glow) */}
          <section className="stripe-glow-card rounded-[28px] p-6 sm:p-8 space-y-6 border border-white/[0.12]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-white/75">
                  {isOwnerAccount ? 'Revenus Directs (djelia.store)' : 'Solde des Commissions Disponibles'}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold">
                  {isOwnerAccount ? '100% PROPRIÉTAIRE' : '50% DIRECT'}
                </span>
              </div>
              <span className="text-xs font-semibold text-[#E2BD6B] font-mono">
                {isOwnerAccount ? '0 % commission affiliée' : '600 F CFA / vente'}
              </span>
            </div>

            <div className="text-4xl sm:text-6xl font-extrabold text-white tabular-nums leading-none tracking-tight">
              {balanceCfa.toLocaleString('fr-FR')} <span className="text-2xl font-sans text-white/60">F CFA</span>
            </div>

            {/* Grille des Métriques Clés */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 border-y border-white/[0.08] text-center">
              <div>
                <p className="text-xs text-[#8A90A0]">Visites (Clics)</p>
                <p className="text-xl sm:text-2xl font-bold text-white font-mono mt-1">{totalClicks}</p>
              </div>
              <div>
                <p className="text-xs text-[#8A90A0]">Ventes Confirmées</p>
                <p className="text-xl sm:text-2xl font-bold text-[#10D98E] font-mono mt-1">{totalSales}</p>
              </div>
              <div>
                <p className="text-xs text-[#8A90A0]">Conversion</p>
                <p className="text-xl sm:text-2xl font-bold text-[#E2BD6B] font-mono mt-1">
                  {totalClicks > 0 ? ((totalSales / totalClicks) * 100).toFixed(1) : 0}%
                </p>
              </div>
              <div>
                <p className="text-xs text-[#8A90A0]">Revenu / clic (EPC)</p>
                <p className="text-xl sm:text-2xl font-bold text-white font-mono mt-1">
                  {(stats.analytics?.epc ?? (totalClicks > 0 ? Math.round(balanceCfa / totalClicks) : 0)).toLocaleString('fr-FR')} F
                </p>
              </div>
            </div>

            {/* Action de Retrait */}
            {isOwnerAccount ? (
              <div className="pt-1 text-xs text-white/65">
                Site principal propriétaire : 100 % des ventes directes sont encaissées sans commission affiliée.
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-1">
                <span className="text-xs text-white/60">
                  Seuil de retrait : <strong className="text-white">1 500 F CFA</strong> (via Wave ou Orange Money)
                </span>

                <button
                  type="button"
                  onClick={() => setIsWithdrawModalOpen(true)}
                  disabled={balanceCfa < minWithdrawThreshold}
                  className={`w-full sm:w-auto px-6 py-3.5 rounded-2xl text-xs font-bold transition-all inline-flex items-center justify-center gap-2 ${
                    balanceCfa >= minWithdrawThreshold
                      ? 'bg-white text-black hover:bg-white/90 shadow-lg cursor-pointer hover:scale-[1.02]'
                      : 'bg-white/10 text-white/40 cursor-not-allowed'
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                  <span>
                    {balanceCfa >= minWithdrawThreshold
                      ? 'Demander mon virement WhatsApp'
                      : `Encore ${(minWithdrawThreshold - balanceCfa).toLocaleString('fr-FR')} F CFA pour retirer`}
                  </span>
                </button>
              </div>
            )}
          </section>

          {/* STATISTIQUES DÉTAILLÉES : PÉRIODES, 14 JOURS, APPAREILS, SOURCES, PAYS & FIDÉLITÉ */}
          {stats.analytics && (() => {
            const a = stats.analytics!;
            const maxDayClicks = Math.max(1, ...a.clicks_daily.map((d) => d.clicks));
            const totalDev = Math.max(1, a.devices.android + a.devices.iphone + a.devices.desktop + a.devices.other);
            const totalSrc = Math.max(1, a.sources.tiktok + a.sources.facebook + a.sources.instagram + a.sources.whatsapp + a.sources.browser);
            return (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Clics par période + courbe 14 jours */}
                <section className="rounded-3xl bg-[#0D0F14] border border-white/[0.08] p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-[#E2BD6B]" />
                      <h3 className="text-sm font-semibold text-white">Clics par période &amp; 14 derniers jours</h3>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-center">
                    {[
                      { label: "Aujourd'hui", val: a.clicks_periods.today },
                      { label: 'Hier', val: a.clicks_periods.yesterday },
                      { label: '7 jours', val: a.clicks_periods.d7 },
                      { label: '30 jours', val: a.clicks_periods.d30 },
                    ].map((p) => (
                      <div key={p.label} className="rounded-2xl bg-[#06070A] border border-white/[0.06] py-2.5 px-2">
                        <p className="text-[10px] text-[#8A90A0]">{p.label}</p>
                        <p className="text-base font-bold font-mono text-white mt-0.5 tabular-nums">{p.val}</p>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2">
                    <div className="flex items-end gap-1.5 h-24">
                      {a.clicks_daily.map((d) => {
                        const hasClicks = d.clicks > 0;
                        const hPct = hasClicks ? Math.max(14, Math.round((d.clicks / maxDayClicks) * 100)) : 4;
                        return (
                          <div key={d.day} className="flex-1 flex flex-col items-center gap-1 group" title={`${d.day} : ${d.clicks} clics, ${d.sales} ventes`}>
                            <div className="w-full flex items-end justify-center h-20">
                              <div
                                className={`w-full rounded-t-md transition-all ${
                                  d.sales > 0
                                    ? 'bg-[#10D98E]'
                                    : hasClicks
                                      ? 'bg-[#E2BD6B]/80 group-hover:bg-[#E2BD6B]'
                                      : 'bg-white/[0.08]'
                                }`}
                                style={{ height: `${hPct}%` }}
                              />
                            </div>
                            <span className="text-[9px] font-mono text-[#6B7280]">{d.day.slice(8)}</span>
                          </div>
                        );
                      })}
                    </div>
                    <p className="text-[10px] text-[#6B7280] mt-1.5">
                      Vert : jours avec ventes confirmées · Or : trafic clics
                    </p>
                  </div>
                </section>

                {/* Appareils & Provenance navigateur */}
                <section className="rounded-3xl bg-[#0D0F14] border border-white/[0.08] p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-[#E2BD6B]" />
                    <h3 className="text-sm font-semibold text-white">Appareils &amp; Provenance navigateur</h3>
                  </div>
                  <div className="space-y-2.5">
                    {[
                      { label: 'Android', count: a.devices.android, color: 'bg-emerald-400' },
                      { label: 'iPhone / iOS', count: a.devices.iphone, color: 'bg-white' },
                      { label: 'Ordinateur (PC/Mac)', count: a.devices.desktop, color: 'bg-[#E2BD6B]' },
                    ].map((row) => {
                      const pct = Math.round((row.count / totalDev) * 100);
                      return (
                        <div key={row.label} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-white/85">{row.label}</span>
                            <span className="font-mono text-[#8A90A0] tabular-nums">{row.count} ({pct}%)</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                            <div className={`h-full rounded-full ${row.color}`} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="pt-2 border-t border-white/[0.06]">
                    <p className="text-[11px] font-medium text-[#8A90A0] mb-2">Provenance des clics</p>
                    <div className="grid grid-cols-5 gap-1.5 text-center">
                      {[
                        { label: 'TikTok', val: a.sources.tiktok },
                        { label: 'Facebook', val: a.sources.facebook },
                        { label: 'Instagram', val: a.sources.instagram },
                        { label: 'WhatsApp', val: a.sources.whatsapp },
                        { label: 'Web', val: a.sources.browser },
                      ].map((s) => (
                        <div key={s.label} className="rounded-xl bg-[#06070A] border border-white/[0.06] py-2 px-1">
                          <p className="text-[10px] text-[#8A90A0] truncate">{s.label}</p>
                          <p className="text-xs font-bold font-mono text-white mt-0.5 tabular-nums">
                            {Math.round((s.val / totalSrc) * 100)}%
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                {/* Répartition par pays */}
                <section className="rounded-3xl bg-[#0D0F14] border border-white/[0.08] p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-[#E2BD6B]" />
                    <h3 className="text-sm font-semibold text-white">Pays des acheteurs</h3>
                  </div>
                  {a.countries.length === 0 ? (
                    <p className="text-xs text-[#8A90A0]">Les pays apparaîtront dès les premières commandes confirmées.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {a.countries.map((c) => (
                        <div key={c.code} className="space-y-1">
                          <div className="flex justify-between items-center text-xs">
                            <span className="inline-flex items-center gap-2 text-white/90">
                              <CountryFlag code={c.code} />
                              <span>{c.name}</span>
                            </span>
                            <span className="font-mono text-[#8A90A0] tabular-nums">{c.count} ventes ({c.pct}%)</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                            <div className="h-full rounded-full bg-[#E2BD6B]" style={{ width: `${c.pct}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Clients récurrents & Panier moyen */}
                <section className="rounded-3xl bg-[#0D0F14] border border-white/[0.08] p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-[#10D98E]" />
                    <h3 className="text-sm font-semibold text-white">Clients récurrents &amp; Panier moyen</h3>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5 text-center">
                    <div className="rounded-2xl bg-[#06070A] border border-white/[0.06] p-3">
                      <p className="text-[10px] text-[#8A90A0]">Clients uniques</p>
                      <p className="text-lg font-bold font-mono text-white mt-1 tabular-nums">{a.customers.unique_buyers}</p>
                    </div>
                    <div className="rounded-2xl bg-[#06070A] border border-white/[0.06] p-3">
                      <p className="text-[10px] text-[#8A90A0]">Récurrents (2+)</p>
                      <p className="text-lg font-bold font-mono text-[#10D98E] mt-1 tabular-nums">{a.customers.returning_buyers}</p>
                    </div>
                    <div className="rounded-2xl bg-[#06070A] border border-white/[0.06] p-3">
                      <p className="text-[10px] text-[#8A90A0]">Panier moyen</p>
                      <p className="text-lg font-bold font-mono text-[#E2BD6B] mt-1 tabular-nums">
                        {a.customers.avg_basket.toLocaleString('fr-FR')} F
                      </p>
                    </div>
                  </div>
                </section>

                {/* Entonnoir de conversion (décrochage par étape) */}
                {a.funnel && a.funnel.length > 0 && (
                  <section className="md:col-span-2 rounded-3xl bg-[#0D0F14] border border-white/[0.08] p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-[#E2BD6B]" />
                        <h3 className="text-sm font-semibold text-white">Entonnoir de conversion</h3>
                      </div>
                      <span className="text-[11px] text-[#8A90A0]">Où les visiteurs s’arrêtent sur le parcours</span>
                    </div>
                    <div className="space-y-2.5">
                      {a.funnel.map((step, idx) => {
                        const isPaid = step.key === 'paid';
                        const barColor = isPaid ? 'bg-[#10D98E]' : 'bg-[#E2BD6B]';
                        const widthPct = step.count > 0 ? Math.max(4, step.pct_from_top) : 0;
                        return (
                          <div key={step.key} className="rounded-2xl bg-[#06070A] border border-white/[0.06] px-3.5 py-2.5 space-y-1.5">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="inline-flex items-center gap-2 text-white/90 font-medium">
                                <span className="font-mono text-[10px] text-[#8A90A0] w-4">0{idx + 1}</span>
                                <span>{step.label}</span>
                              </span>
                              <div className="flex items-center gap-2 font-mono tabular-nums">
                                {idx > 0 && step.drop_pct > 0 && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-rose-500/10 text-rose-300 border border-rose-500/20">
                                    -{step.drop_pct}%
                                  </span>
                                )}
                                <span className="text-white font-semibold">{step.count}</span>
                                <span className="text-[#8A90A0] text-[11px] w-10 text-right">{step.pct_from_top}%</span>
                              </div>
                            </div>
                            <div className="h-1.5 rounded-full bg-white/[0.05] overflow-hidden">
                              <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${widthPct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}
              </div>
            );
          })()}

          {/* BANNIÈRE D'ACCÈS RAPIDE À LA PERSONNALISATION DU SITE */}
          <div className="rounded-3xl bg-gradient-to-r from-[#0D0F14] via-[#141720] to-[#0D0F14] border border-white/[0.1] p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-[#E2BD6B]" />
                <h3 className="text-sm font-bold text-white">Votre Vitrine Web & Tunnel Dédié</h3>
              </div>
              <p className="text-xs text-[#8A90A0] max-w-xl leading-relaxed">
                Votre site vitrine utilise le moteur haute conversion de Djélia, habillé à votre nom (<strong className="text-white">{studioName}</strong>) et vos couleurs.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setActiveSubTab('site')}
              className="px-4 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer shrink-0 border border-white/[0.08]"
            >
              <Sliders className="w-3.5 h-3.5 text-[#E2BD6B]" />
              <span>Modifier les couleurs & textes</span>
            </button>
          </div>

          {/* LIEN DE DIFFUSION UNIQUE */}
          <section className="rounded-3xl bg-[#0D0F14] border border-white/[0.06] p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Share2 className="w-4 h-4 text-[#E2BD6B]" />
              <h3 className="text-sm font-semibold text-white">
                {isOwnerAccount ? 'Votre Site Principal (100 % Revenu Direct)' : "Votre Lien d'Affiliation Unique (50% net garanti)"}
              </h3>
            </div>
            <p className="text-xs text-[#8A90A0] leading-relaxed">
              {isOwnerAccount
                ? 'Toutes les visites et commandes directes sur ce lien sont suivies en temps réel dans ce tableau sans aucun prélèvement de commission.'
                : "Partagez ce lien sur vos statuts WhatsApp, TikTok ou Instagram. Tout client qui clique arrive directement sur votre site personnalisé et vous rapporte automatiquement 600 F CFA dès qu'il commande."}
            </p>

            <div className="pt-1">
              <div className="flex items-center gap-2">
                <div className="flex-1 px-4 py-3 rounded-2xl bg-[#06070A] border border-white/[0.08] text-xs sm:text-sm text-white/90 font-mono truncate">
                  {publicShareUrl}
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(publicShareUrl, 'short')}
                  className="px-4 py-3 rounded-2xl bg-white text-black text-xs font-bold shrink-0 inline-flex items-center gap-1.5 cursor-pointer hover:bg-neutral-200 transition-colors"
                >
                  {copiedKey === 'short' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'short' ? 'Copié' : 'Copier'}</span>
                </button>
                <a
                  href={publicShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] text-white/80 hover:text-white transition-colors"
                  title="Ouvrir mon site en plein écran"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
          </section>

          {/* HISTORIQUE DES COMMANDES & COMMISSIONS */}
          <section className="rounded-3xl bg-[#0D0F14] border border-white/[0.06] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#10D98E]" />
                <h3 className="text-sm font-semibold text-white">Journal des Ventes & Commissions</h3>
              </div>
              {loadingStats && (
                <div className="flex items-center gap-1.5 text-[10px] text-white/50 font-mono">
                  <Loader2 className="w-3 h-3 animate-spin text-[#E2BD6B]" />
                  <span>Actualisation...</span>
                </div>
              )}
            </div>

            {stats.commissions && stats.commissions.length > 0 ? (
              <div className="space-y-2">
                {stats.commissions.map((c, i) => (
                  <div
                    key={c.order_id || i}
                    className="p-3.5 rounded-2xl bg-[#06070A] border border-white/[0.06] flex items-center justify-between"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white font-mono">Réf: {c.order_id?.substring(0, 8) || 'CMD'}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-mono font-semibold">
                          Confirmée
                        </span>
                      </div>
                      <p className="text-[10px] text-[#8A90A0]">
                        {c.created_at ? new Date(c.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Récemment'} · Formule 1 200 F
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-sm font-extrabold text-[#10D98E] font-mono">
                        +{c.commission || 600} F CFA
                      </span>
                      <p className="text-[9px] text-white/40">50% net</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 rounded-2xl bg-[#06070A] border border-white/[0.04] text-center space-y-2">
                <p className="text-xs font-semibold text-white/80">Aucune commande enregistrée pour l'instant</p>
                <p className="text-[11px] text-[#8A90A0] max-w-sm mx-auto leading-relaxed">
                  Dès qu'un client passe commande via votre lien sur djelia.store, votre commission nette de 600 F CFA s'affichera ici en temps réel.
                </p>
              </div>
            )}
          </section>
        </div>
      ) : (
        /* ============================================================ */
        /* VUE 2 : PERSONNALISATION POUSSÉE & PRÉVISUALISATION 3 ÉCRANS */
        /* ============================================================ */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* ============================================================ */}
          {/* COLONNE GAUCHE (7/12) : FORMULAIRE DE PERSONNALISATION ÉTENDU */}
          {/* ============================================================ */}
          <div className="lg:col-span-7 space-y-5">
            {/* SÉLECTEUR DE MODE : 2 CARTES ÉPURÉES (IA vs MANUEL) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setEditorMode('ai')}
                className={`group text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                  editorMode === 'ai'
                    ? 'bg-gradient-to-br from-[#16130B] to-[#0D0F14] border-[#E2BD6B]/60 shadow-[0_12px_32px_-12px_rgba(226,189,107,0.25)]'
                    : 'bg-[#0D0F14] border-white/[0.08] hover:border-white/20 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className={`w-7 h-7 rounded-xl flex items-center justify-center ${editorMode === 'ai' ? 'bg-[#E2BD6B] text-black' : 'bg-white/[0.06] text-white/70'}`}>
                      <Wand2 className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-sm font-bold text-white">Architecte IA</span>
                  </div>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${editorMode === 'ai' ? 'bg-[#E2BD6B]/20 text-[#E2BD6B]' : 'bg-white/[0.06] text-[#8A90A0]'}`}>
                    Recommandé
                  </span>
                </div>
                <p className="text-[11px] text-[#9CA3AF] leading-relaxed">
                  Décris ton style ou importe une image, l’IA configure tout en direct.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setEditorMode('manual')}
                className={`group text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                  editorMode === 'manual'
                    ? 'bg-[#12151E] border-white/40 shadow-[0_12px_32px_-12px_rgba(255,255,255,0.12)]'
                    : 'bg-[#0D0F14] border-white/[0.08] hover:border-white/20 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className={`w-7 h-7 rounded-xl flex items-center justify-center ${editorMode === 'manual' ? 'bg-white text-black' : 'bg-white/[0.06] text-white/70'}`}>
                      <Sliders className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-sm font-bold text-white">Réglages manuels</span>
                  </div>
                  <span className="text-[10px] font-mono text-[#8A90A0]">5 blocs</span>
                </div>
                <p className="text-[11px] text-[#9CA3AF] leading-relaxed">
                  Ouvre uniquement la section que tu veux ajuster à la main.
                </p>
              </button>
            </div>

            {editorMode === 'ai' && (
              <section className="rounded-3xl bg-[#0A0C10] border border-white/[0.09] overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
                <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06] bg-gradient-to-r from-[#13110C] via-[#0D0F14] to-[#0A0C10]">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-2xl bg-[#E2BD6B]/15 border border-[#E2BD6B]/30 flex items-center justify-center text-[#E2BD6B]">
                      <Wand2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white tracking-tight">Architecte Studio IA</h3>
                      <p className="text-[11px] text-[#9CA3AF]">Couleurs, mise en page, textes, avis, FAQ et images</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {aiUndoSnapshot && (
                      <button
                        type="button"
                        onClick={handleAiUndo}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/10 bg-white/[0.05] hover:bg-white/[0.1] text-[11px] font-semibold text-white/85 cursor-pointer"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                        <span>Annuler</span>
                      </button>
                    )}
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#10D98E]/10 border border-[#10D98E]/25 text-[10px] font-mono text-[#10D98E]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#10D98E] animate-pulse" />
                      Sync 1:1
                    </span>
                  </div>
                </div>

                {/* Fil de discussion spacieux */}
                <div ref={aiThreadRef} className="p-5 space-y-4 min-h-[300px] max-h-[390px] overflow-y-auto bg-[#06070A]">
                  {aiMessages.map((msg, idx) => (
                    <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} gap-2.5`}>
                      <div
                        className={`max-w-[88%] rounded-2xl px-4 py-3 text-[13px] leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-white text-black font-medium rounded-br-sm shadow-sm'
                            : 'bg-[#10131C] border border-white/[0.08] text-[#E5E7EB] rounded-bl-sm'
                        }`}
                      >
                        {msg.imagePreview && (
                          <img src={msg.imagePreview} alt="Image jointe" className="mb-2 max-h-36 rounded-xl object-cover border border-black/10" />
                        )}
                        <p>{msg.content}</p>
                        {msg.changedKeys && msg.changedKeys.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-2.5 pt-2.5 border-t border-white/[0.07]">
                            {msg.changedKeys.map((k) => (
                              <span key={k} className="px-2 py-0.5 rounded-full bg-[#10D98E]/15 text-[#10D98E] font-mono text-[10px] uppercase tracking-wider">
                                {k}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {msg.role === 'assistant' && msg.quickReplies && msg.quickReplies.length > 0 && idx === aiMessages.length - 1 && !aiLoading && (
                        <div className="flex flex-wrap gap-2 pt-0.5">
                          {msg.quickReplies.map((qr) => (
                            <button
                              key={qr}
                              type="button"
                              onClick={() => sendAiPrompt(qr)}
                              className="px-3.5 py-2 rounded-xl border border-white/[0.1] bg-[#0E1118] hover:bg-[#171B26] hover:border-[#E2BD6B]/50 text-xs font-medium text-white/90 transition-all cursor-pointer"
                            >
                              {qr}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  {aiLoading && (
                    <div className="flex items-center gap-2.5 text-xs text-[#9CA3AF] px-1 py-1">
                      <Loader2 className="w-4 h-4 animate-spin text-[#E2BD6B]" />
                      <span>L’Architecte ajuste ton site…</span>
                    </div>
                  )}
                </div>

                {/* Aperçu d'image jointe en attente d'instruction */}
                {aiPendingImage && (
                  <div className="px-4 py-2.5 bg-[#0D1017] border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <img src={aiPendingImage} alt="Aperçu" className="w-10 h-10 rounded-lg object-cover border border-[#E2BD6B]/40" />
                      <div className="text-[11px]">
                        <p className="font-semibold text-white">Image jointe</p>
                        <p className="text-[#9CA3AF]">Choisis où la placer ou explique à l’IA ci-dessous</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => applyPendingImageDirectly('logo')}
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white cursor-pointer"
                      >
                        En Logo
                      </button>
                      <button
                        type="button"
                        onClick={() => applyPendingImageDirectly('hero')}
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white cursor-pointer"
                      >
                        En Bannière Hero
                      </button>
                      <button
                        type="button"
                        onClick={() => sendAiPrompt('Analyse cette image de référence et reproduis fidèlement son design, sa palette exacte, sa typographie et son ambiance sur mon site.', 'reproduce')}
                        className="px-2.5 py-1 rounded-lg bg-[#E2BD6B] hover:bg-[#F3D488] text-[11px] font-bold text-black cursor-pointer"
                      >
                        Reproduire ce design
                      </button>
                      <button
                        type="button"
                        onClick={() => setAiPendingImage(null)}
                        className="p-1 rounded-lg text-[#9CA3AF] hover:text-white cursor-pointer"
                        title="Retirer l'image"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Barre d'envoi + Upload image */}
                <div className="p-3.5 bg-[#090B0F] border-t border-white/[0.06] flex items-center gap-2.5">
                  <input ref={aiImageInputRef} type="file" accept="image/*" onChange={handleAiImageUpload} className="hidden" />
                  <button
                    type="button"
                    onClick={() => aiImageInputRef.current?.click()}
                    className="p-3 rounded-2xl bg-white/[0.04] border border-white/[0.08] hover:border-[#E2BD6B]/40 text-[#9CA3AF] hover:text-white transition-colors cursor-pointer shrink-0"
                    title="Importer une image (Logo ou Bannière Hero)"
                  >
                    <ImagePlus className="w-4 h-4" />
                  </button>
                  <input
                    type="text"
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        sendAiPrompt(aiInput);
                      }
                    }}
                    placeholder={aiPendingImage ? 'Dis à l’IA quoi faire de cette image…' : 'Ex : Passe en blanc et vert, ajoute 3 avis de mariage…'}
                    className="flex-1 bg-[#06070A] border border-white/[0.09] focus:border-[#E2BD6B]/60 rounded-2xl px-4 py-2.5 text-xs text-white placeholder-[#6B7280] outline-none"
                  />
                  <button
                    type="button"
                    disabled={aiLoading || (!aiInput.trim() && !aiPendingImage)}
                    onClick={() => sendAiPrompt(aiInput)}
                    className="p-3 rounded-2xl bg-white text-black hover:bg-neutral-200 disabled:opacity-40 transition-all cursor-pointer shrink-0"
                    aria-label="Envoyer à l'IA"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </section>
            )}

            <form onSubmit={handleSaveSite} className="space-y-4">
              {siteSavedNotice && (
                <div className="p-4 rounded-2xl bg-[#10D98E]/15 border border-[#10D98E]/30 text-[#10D98E] text-xs font-medium flex items-center gap-2 animate-in fade-in">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{siteSavedNotice}</span>
                </div>
              )}

              {editorMode === 'manual' && (
                <div className="space-y-3">
              {/* 1. IDENTITÉ DE MARQUE & LOGO */}
              <section className="rounded-3xl bg-[#0D0F14] border border-white/[0.08] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenManualSection(openManualSection === 'brand' ? null : 'brand')}
                  className="w-full flex items-center justify-between p-5 text-left cursor-pointer hover:bg-white/[0.02]"
                >
                  <span className="flex items-center gap-2.5">
                    <Layers className="w-4 h-4 text-[#E2BD6B]" />
                    <span className="text-sm font-semibold text-white">1. Identité de Marque &amp; Logo</span>
                  </span>
                  <ChevronDown className={`w-4 h-4 text-[#8A90A0] transition-transform ${openManualSection === 'brand' ? 'rotate-180' : ''}`} />
                </button>
                {openManualSection === 'brand' && (
                <div className="px-5 pb-5 pt-2 border-t border-white/[0.06] space-y-5">

                {/* Upload Logo ou Photo */}
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-[#8A90A0]">
                    Logo ou Photo de profil du studio (intégré dans l'en-tête du site)
                  </label>

                  <div className="flex items-center gap-4">
                    {photoUrl ? (
                      <div className="relative group">
                        <img
                          src={photoUrl}
                          alt="Logo Studio"
                          className="w-16 h-16 rounded-2xl object-cover border-2 shadow-md"
                          style={{ borderColor: accentColor }}
                        />
                        <button
                          type="button"
                          onClick={() => setPhotoUrl('')}
                          className="absolute -top-1.5 -right-1.5 p-1 rounded-full bg-red-600 text-white shadow-md hover:bg-red-700 transition-colors"
                          title="Supprimer la photo"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <div
                        className="w-16 h-16 rounded-2xl flex items-center justify-center text-black font-black text-lg shadow-md shrink-0 tracking-wider"
                        style={{ backgroundColor: accentColor }}
                      >
                        {initials}
                      </div>
                    )}

                    <div className="flex-1 space-y-2">
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-3.5 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-medium text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Téléverser mon image</span>
                        </button>

                        {photoUrl && (
                          <button
                            type="button"
                            onClick={() => setPhotoUrl('')}
                            className="px-3.5 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-xs font-medium text-red-400 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Retirer</span>
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-[#8A90A0]">
                        JPG, PNG ou WEBP. Si aucune image n'est choisie, votre nom élégant sera affiché.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Nom du Studio */}
                <div className="space-y-1.5">
                  <label htmlFor="st-name" className="block text-xs font-medium text-[#8A90A0]">
                    Nom de votre studio de musique
                  </label>
                  <input
                    id="st-name"
                    type="text"
                    value={studioName}
                    onChange={(e) => setStudioName(e.target.value)}
                    placeholder="Ex : Studio Royal, Fatou Music, Mélodies d’Afrique..."
                    required
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-[#06070A] border border-white/[0.08] text-sm text-white focus:outline-none focus:border-[#E2BD6B]"
                  />
                  <p className="text-[11px] text-[#8A90A0]">
                    Ce nom remplace "Djelia" dans la barre supérieure, l'onglet et le pied de page du site.
                  </p>
                </div>

                {/* Slug d'URL */}
                <div className="space-y-1.5">
                  <label htmlFor="st-slug" className="block text-xs font-medium text-[#8A90A0]">
                    Identifiant de votre lien personnalisé
                  </label>
                  <div className="flex items-center rounded-2xl bg-[#06070A] border border-white/[0.08] overflow-hidden focus-within:border-[#E2BD6B]">
                    <span className="px-3.5 py-2.5 text-xs text-[#8A90A0] bg-white/[0.02] border-r border-white/[0.06] select-none font-mono">
                      djelia.store/s/
                    </span>
                    <input
                      id="st-slug"
                      type="text"
                      value={studioSlug}
                      onChange={(e) => setStudioSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                      placeholder="mon-studio"
                      required
                      className="flex-1 px-3.5 py-2.5 bg-transparent text-sm text-white focus:outline-none font-mono"
                    />
                  </div>
                </div>

                {/* Badge d'Expertise */}
                <div className="pt-2 border-t border-white/[0.06] space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-white">Badge d'expertise en haut de page</p>
                      <p className="text-[11px] text-[#8A90A0]">Affiche un sous-titre de réassurance stylisé</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showBadge}
                        onChange={(e) => setShowBadge(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-10 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#10D98E]" />
                    </label>
                  </div>

                  {showBadge && (
                    <input
                      type="text"
                      value={badgeText}
                      onChange={(e) => setBadgeText(e.target.value)}
                      placeholder="Ex : Studio de Création Musicale, Chansons Sur-Mesure..."
                      className="w-full px-3.5 py-2 rounded-xl bg-[#06070A] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-[#E2BD6B]"
                    />
                  )}
                </div>
                </div>
                )}
              </section>

              {/* 2. COULEURS & AMBIANCE À LA BASE (:root) */}
              <section className="rounded-3xl bg-[#0D0F14] border border-white/[0.08] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenManualSection(openManualSection === 'colors' ? null : 'colors')}
                  className="w-full flex items-center justify-between p-5 text-left cursor-pointer hover:bg-white/[0.02]"
                >
                  <span className="flex items-center gap-2.5">
                    <Palette className="w-4 h-4 text-[#E2BD6B]" />
                    <span className="text-sm font-semibold text-white">2. Couleurs, Thèmes &amp; Mise en page</span>
                  </span>
                  <ChevronDown className={`w-4 h-4 text-[#8A90A0] transition-transform ${openManualSection === 'colors' ? 'rotate-180' : ''}`} />
                </button>
                {openManualSection === 'colors' && (
                <div className="px-5 pb-5 pt-2 border-t border-white/[0.06] space-y-5">

                {/* Couleur d'accentuation */}
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-[#8A90A0]">
                    Couleur signature (boutons, vinyle, étapes et barres de progression)
                  </label>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {COLOR_PRESETS.map((c) => {
                      const isSelected = accentColor.toLowerCase() === c.id.toLowerCase();
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setAccentColor(c.id)}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-2 transition-all cursor-pointer ${
                            isSelected
                              ? 'border-white bg-white/10 text-white shadow-sm'
                              : 'border-white/[0.08] bg-[#06070A] text-[#8A90A0] hover:text-white'
                          }`}
                        >
                          <span className={`w-3.5 h-3.5 rounded-full ${c.class} shadow-sm`} />
                          <span>{c.name}</span>
                        </button>
                      );
                    })}

                    {/* Color picker libre */}
                    <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#06070A] border border-white/[0.08]">
                      <input
                        type="color"
                        value={accentColor}
                        onChange={(e) => setAccentColor(e.target.value)}
                        className="w-5 h-5 rounded cursor-pointer bg-transparent border-0"
                        title="Choisir une couleur sur-mesure"
                      />
                      <span className="font-mono text-xs text-white/90 uppercase">{accentColor}</span>
                    </div>
                  </div>
                </div>

                {/* Ambiance de fond */}
                <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                  <label className="block text-xs font-medium text-[#8A90A0]">
                    Atmosphère & Fond de base du site
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {THEME_OPTIONS.map((th) => {
                      const isSelected = themeMode === th.id;
                      return (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => setThemeMode(th.id as any)}
                          className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'border-white text-white shadow-md'
                              : 'border-white/[0.08] text-[#8A90A0] hover:text-white'
                          }`}
                          style={{
                            backgroundColor: th.bg === '#FAF7F2' ? '#1F1C18' : th.bg,
                            borderColor: isSelected ? accentColor : undefined,
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-white">{th.name}</span>
                            {isSelected && <Check className="w-3.5 h-3.5" style={{ color: accentColor }} />}
                          </div>
                          <p className="text-[11px] text-[#8A90A0] mt-0.5">{th.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Couleurs libres Fond / Cartes / Texte + Layout */}
                <div className="space-y-3 pt-3 border-t border-white/[0.06]">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-medium text-[#8A90A0]">
                      Couleurs 100 % libres (optionnel — remplace le thème ci-dessus)
                    </label>
                    {(customBgColor || customSurfaceColor || customTextColor) && (
                      <button
                        type="button"
                        onClick={() => { setCustomBgColor(''); setCustomSurfaceColor(''); setCustomTextColor(''); }}
                        className="text-[11px] text-[#E2BD6B] hover:underline cursor-pointer"
                      >
                        Réinitialiser
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <label className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[#06070A] border border-white/[0.08] cursor-pointer">
                      <input type="color" value={customBgColor || '#07080B'} onChange={(e) => setCustomBgColor(e.target.value)} className="w-5 h-5 rounded bg-transparent border-0 cursor-pointer" />
                      <span className="text-[11px] text-white/80">Fond</span>
                    </label>
                    <label className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[#06070A] border border-white/[0.08] cursor-pointer">
                      <input type="color" value={customSurfaceColor || '#0E1015'} onChange={(e) => setCustomSurfaceColor(e.target.value)} className="w-5 h-5 rounded bg-transparent border-0 cursor-pointer" />
                      <span className="text-[11px] text-white/80">Cartes</span>
                    </label>
                    <label className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[#06070A] border border-white/[0.08] cursor-pointer">
                      <input type="color" value={customTextColor || '#F7EFE2'} onChange={(e) => setCustomTextColor(e.target.value)} className="w-5 h-5 rounded bg-transparent border-0 cursor-pointer" />
                      <span className="text-[11px] text-white/80">Texte</span>
                    </label>
                  </div>

                  <label className="block text-xs font-medium text-[#8A90A0] pt-1">
                    Mise en page (Layout)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'classic', label: 'Classique', sub: 'Hero + Tunnel' },
                      { id: 'direct', label: 'Direct', sub: 'Sans Hero' },
                      { id: 'creator', label: 'Créateur', sub: 'Photo Hero' },
                    ].map((ly) => (
                      <button
                        key={ly.id}
                        type="button"
                        onClick={() => setLayoutMode(ly.id as any)}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          layoutMode === ly.id ? 'border-white bg-white/10 text-white' : 'border-white/[0.08] bg-[#06070A] text-[#8A90A0]'
                        }`}
                      >
                        <span className="block text-xs font-semibold">{ly.label}</span>
                        <span className="block text-[10px] opacity-75">{ly.sub}</span>
                      </button>
                    ))}
                  </div>

                  {layoutMode === 'creator' && (
                    <input
                      type="url"
                      value={heroImageUrl}
                      onChange={(e) => setHeroImageUrl(e.target.value)}
                      placeholder="URL de votre image de bannière Hero (https://...)"
                      className="w-full px-3 py-2 rounded-xl bg-[#06070A] border border-white/[0.1] text-xs text-white placeholder-[#525866]"
                    />
                  )}

                  <label className="flex items-center justify-between pt-1 cursor-pointer">
                    <span className="text-xs text-[#8A90A0]">Masquer les étoiles &amp; compteur Djelia (+4 800)</span>
                    <input type="checkbox" checked={hideSocialProof} onChange={(e) => setHideSocialProof(e.target.checked)} className="accent-[#E2BD6B] w-4 h-4" />
                  </label>
                </div>
                </div>
                )}
              </section>

              {/* 3. TEXTES & COPYWRITING (Garder l'originale ou personnaliser) */}
              <section className="rounded-3xl bg-[#0D0F14] border border-white/[0.08] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenManualSection(openManualSection === 'texts' ? null : 'texts')}
                  className="w-full flex items-center justify-between p-5 text-left cursor-pointer hover:bg-white/[0.02]"
                >
                  <span className="flex items-center gap-2.5">
                    <Sparkles className="w-4 h-4 text-[#E2BD6B]" />
                    <span className="text-sm font-semibold text-white">3. Textes &amp; Copywriting du Site</span>
                  </span>
                  <ChevronDown className={`w-4 h-4 text-[#8A90A0] transition-transform ${openManualSection === 'texts' ? 'rotate-180' : ''}`} />
                </button>
                {openManualSection === 'texts' && (
                <div className="px-5 pb-5 pt-2 border-t border-white/[0.06] space-y-5">

                {/* Choix entre conserver l'identité Djelia ou personnaliser */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1 rounded-2xl bg-[#06070A] border border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => setTextMode('signature')}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer text-left ${
                      textMode === 'signature'
                        ? 'bg-white text-black shadow-sm'
                        : 'text-[#8A90A0] hover:text-white'
                    }`}
                  >
                    <span className="block font-bold">Accroche Signature Djélia</span>
                    <span className="text-[10px] opacity-75 font-normal">Recommandée (taux de conversion maximal)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTextMode('custom')}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer text-left ${
                      textMode === 'custom'
                        ? 'bg-white text-black shadow-sm'
                        : 'text-[#8A90A0] hover:text-white'
                    }`}
                  >
                    <span className="block font-bold">Personnaliser mes Textes</span>
                    <span className="text-[10px] opacity-75 font-normal">Écrire mon propre titre et slogan</span>
                  </button>
                </div>

                {textMode === 'signature' ? (
                  <div className="p-4 rounded-2xl bg-[#06070A] border border-white/[0.06] space-y-2">
                    <p className="text-xs text-white/90 font-medium">
                      Accroche d'origine active :
                    </p>
                    <blockquote className="text-sm italic font-serif text-white/90 border-l-2 pl-3 py-0.5" style={{ borderColor: accentColor }}>
                      « Offre une chanson qui fera pleurer de joie. »
                    </blockquote>
                    <p className="text-[11px] text-[#8A90A0]">
                      Sous-titre : « En 30 secondes, crée la surprise dont on parlera pendant des années. »
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4 pt-1">
                    {/* Headline principale */}
                    <div className="space-y-1.5">
                      <label htmlFor="st-headline" className="block text-xs font-medium text-[#8A90A0]">
                        Grand titre du Hero (H1)
                      </label>
                      <input
                        id="st-headline"
                        type="text"
                        value={headline}
                        onChange={(e) => setHeadline(e.target.value)}
                        placeholder="Ex : Offre une chanson qui fera pleurer de joie"
                        className="w-full px-3.5 py-2.5 rounded-2xl bg-[#06070A] border border-white/[0.08] text-sm text-white focus:outline-none focus:border-[#E2BD6B]"
                      />
                    </div>

                    {/* Phrase d'accueil (Bio) */}
                    <div className="space-y-1.5">
                      <label htmlFor="st-bio" className="block text-xs font-medium text-[#8A90A0]">
                        Sous-titre / Pitch du studio
                      </label>
                      <textarea
                        id="st-bio"
                        rows={2}
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        placeholder="Ex : En 30 secondes, crée la surprise dont on parlera pendant des années..."
                        className="w-full p-3.5 rounded-2xl bg-[#06070A] border border-white/[0.08] text-sm text-white focus:outline-none focus:border-[#E2BD6B]"
                      />
                    </div>

                    {/* Libellé du Bouton CTA */}
                    <div className="space-y-1.5">
                      <label htmlFor="st-cta" className="block text-xs font-medium text-[#8A90A0]">
                        Texte du bouton d'action principal
                      </label>
                      <input
                        id="st-cta"
                        type="text"
                        value={ctaText}
                        onChange={(e) => setCtaText(e.target.value)}
                        placeholder="Ex : Commencer ma chanson →"
                        className="w-full px-3.5 py-2 rounded-xl bg-[#06070A] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-[#E2BD6B]"
                      />
                    </div>

                    {/* Promesse de livraison */}
                    <div className="space-y-1.5">
                      <label htmlFor="st-delivery" className="block text-xs font-medium text-[#8A90A0]">
                        Phrase de promesse de livraison
                      </label>
                      <input
                        id="st-delivery"
                        type="text"
                        value={deliveryPromise}
                        onChange={(e) => setDeliveryPromise(e.target.value)}
                        placeholder="Ex : Commande aujourd'hui, reçois ta chanson en moins de 5 minutes."
                        className="w-full px-3.5 py-2 rounded-xl bg-[#06070A] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-[#E2BD6B]"
                      />
                    </div>
                  </div>
                )}
                </div>
                )}
              </section>

              {/* 4. MODULES, SECTIONS & ASSISTANCE WHATSAPP */}
              <section className="rounded-3xl bg-[#0D0F14] border border-white/[0.08] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenManualSection(openManualSection === 'features' ? null : 'features')}
                  className="w-full flex items-center justify-between p-5 text-left cursor-pointer hover:bg-white/[0.02]"
                >
                  <span className="flex items-center gap-2.5">
                    <Sliders className="w-4 h-4 text-[#E2BD6B]" />
                    <span className="text-sm font-semibold text-white">4. Modules, Sections &amp; Assistance WhatsApp</span>
                  </span>
                  <ChevronDown className={`w-4 h-4 text-[#8A90A0] transition-transform ${openManualSection === 'features' ? 'rotate-180' : ''}`} />
                </button>
                {openManualSection === 'features' && (
                <div className="px-5 pb-5 pt-2 border-t border-white/[0.06] space-y-5">

                {/* Toggle Bouton WhatsApp d'Assistance Direct */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <MessageCircle className="w-4 h-4 text-[#25D366]" />
                      <div>
                        <p className="text-xs font-semibold text-white">Bouton d’assistance WhatsApp flottant</p>
                        <p className="text-[11px] text-[#8A90A0]">Permet à vos clients de vous contacter directement en 1 clic</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showWhatsApp}
                        onChange={(e) => setShowWhatsApp(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-10 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#25D366]" />
                    </label>
                  </div>

                  {showWhatsApp && (
                    <div className="p-4 rounded-2xl bg-[#06070A] border border-white/[0.08] space-y-3">
                      <div className="space-y-1">
                        <label htmlFor="wa-phone" className="block text-xs font-medium text-[#8A90A0]">
                          Votre numéro WhatsApp (avec indicatif pays)
                        </label>
                        <input
                          id="wa-phone"
                          type="tel"
                          value={whatsAppPhone}
                          onChange={(e) => setWhatsAppPhone(e.target.value)}
                          placeholder="+225 07 00 00 00 ou +226 70 00 00 00"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/[0.08] text-sm text-white focus:outline-none focus:border-[#25D366]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label htmlFor="wa-prompt" className="block text-xs font-medium text-[#8A90A0]">
                          Message d'accueil pré-rempli pour vos clients
                        </label>
                        <input
                          id="wa-prompt"
                          type="text"
                          value={whatsAppPrompt}
                          onChange={(e) => setWhatsAppPrompt(e.target.value)}
                          placeholder="Ex : Bonjour ! J’ai une question concernant ma commande de chanson."
                          className="w-full px-3.5 py-2 rounded-xl bg-black/40 border border-white/[0.08] text-xs text-white focus:outline-none focus:border-[#25D366]"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Toggle Bandeau d'Annonce Supérieur */}
                <div className="pt-2 border-t border-white/[0.06] space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Sparkles className="w-4 h-4 text-[#E2BD6B]" />
                      <div>
                        <p className="text-xs font-semibold text-white">Bandeau d'urgence ou d'offre spéciale</p>
                        <p className="text-[11px] text-[#8A90A0]">Affiche une bannière dorée discrète en tête de page</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showBanner}
                        onChange={(e) => setShowBanner(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-10 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#10D98E]" />
                    </label>
                  </div>

                  {showBanner && (
                    <input
                      type="text"
                      value={bannerText}
                      onChange={(e) => setBannerText(e.target.value)}
                      placeholder="Ex : Offre Spéciale : 2 versions Master HD livrées en 5 minutes !"
                      className="w-full px-3.5 py-2 rounded-xl bg-[#06070A] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-[#E2BD6B]"
                    />
                  )}
                </div>

                {/* Toggle Démos Audios */}
                <div className="flex items-center justify-between pt-2 border-t border-white/[0.06]">
                  <div className="flex items-center gap-2.5">
                    <Music2 className="w-4 h-4 text-[#E2BD6B]" />
                    <div>
                      <p className="text-xs font-semibold text-white">Lecteur d’extraits audio</p>
                      <p className="text-[11px] text-[#8A90A0]">Affiche les morceaux de démonstration dans le tunnel</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showDemos}
                      onChange={(e) => setShowDemos(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#10D98E]" />
                  </label>
                </div>

                {/* Toggle Avis Clients & Preuves Sociales */}
                <div className="flex items-center justify-between pt-2 border-t border-white/[0.06]">
                  <div className="flex items-center gap-2.5">
                    <MessageSquare className="w-4 h-4 text-[#10D98E]" />
                    <div>
                      <p className="text-xs font-semibold text-white">Avis clients & Preuves de satisfaction</p>
                      <p className="text-[11px] text-[#8A90A0]">Affiche les avis et captures de livraisons WhatsApp</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showProofs}
                      onChange={(e) => setShowProofs(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#10D98E]" />
                  </label>
                </div>

                {/* Toggle Processus 4 Étapes */}
                <div className="flex items-center justify-between pt-2 border-t border-white/[0.06]">
                  <div className="flex items-center gap-2.5">
                    <Clock className="w-4 h-4 text-[#E2BD6B]" />
                    <div>
                      <p className="text-xs font-semibold text-white">Section « Comment ça marche » (4 étapes)</p>
                      <p className="text-[11px] text-[#8A90A0]">Explication visuelle du parcours de création</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showProcess}
                      onChange={(e) => setShowProcess(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#10D98E]" />
                  </label>
                </div>

                {/* Toggle FAQ & Support */}
                <div className="flex items-center justify-between pt-2 border-t border-white/[0.06]">
                  <div className="flex items-center gap-2.5">
                    <HelpCircle className="w-4 h-4 text-[#8A90A0]" />
                    <div>
                      <p className="text-xs font-semibold text-white">Section Support & Questions fréquentes</p>
                      <p className="text-[11px] text-[#8A90A0]">Réponses aux questions courantes des clients</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showFaq}
                      onChange={(e) => setShowFaq(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#10D98E]" />
                  </label>
                </div>

                {/* Toggle Garanties */}
                <div className="flex items-center justify-between pt-2 border-t border-white/[0.06]">
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-[#10D98E]" />
                    <div>
                      <p className="text-xs font-semibold text-white">Puces de garanties et réassurance</p>
                      <p className="text-[11px] text-[#8A90A0]">Livraison en 5 minutes, 2 versions, 100% sur-mesure</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showGuarantees}
                      onChange={(e) => setShowGuarantees(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#10D98E]" />
                  </label>
                </div>

                {/* ID Pixel Meta (Publicités Meta isolées) */}
                <div className="pt-3 border-t border-white/[0.06] space-y-1.5">
                  <label htmlFor="meta-pixel-id" className="block text-xs font-semibold text-white">
                    ID Pixel Meta (Publicités Facebook / Instagram)
                  </label>
                  <input
                    id="meta-pixel-id"
                    type="text"
                    inputMode="numeric"
                    value={metaPixelId}
                    onChange={(e) => setMetaPixelId(e.target.value.replace(/\D/g, '').slice(0, 20))}
                    placeholder="Ex : 123456789012345 (optionnel)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#06070A] border border-white/[0.08] text-xs font-mono text-white placeholder-[#525866] focus:outline-none focus:border-[#E2BD6B]"
                  />
                  <p className="text-[11px] text-[#8A90A0]">
                    Si renseigné, seul ton Pixel reçoit les événements (PageView, InitiateCheckout, Purchase) sur ton lien.
                  </p>
                </div>
                </div>
                )}
              </section>

              {/* 5. REMPLACEMENT DES AVIS, FAQ & RÉSEAUX SOCIAUX */}
              <section className="rounded-3xl bg-[#0D0F14] border border-white/[0.08] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenManualSection(openManualSection === 'blocks' ? null : 'blocks')}
                  className="w-full flex items-center justify-between p-5 text-left cursor-pointer hover:bg-white/[0.02]"
                >
                  <span className="flex items-center gap-2.5">
                    <Sparkles className="w-4 h-4 text-[#E2BD6B]" />
                    <span className="text-sm font-semibold text-white">5. Avis Clients, FAQ &amp; Pied de Page</span>
                  </span>
                  <ChevronDown className={`w-4 h-4 text-[#8A90A0] transition-transform ${openManualSection === 'blocks' ? 'rotate-180' : ''}`} />
                </button>
                {openManualSection === 'blocks' && (
                <div className="px-5 pb-5 pt-2 border-t border-white/[0.06] space-y-5">

                {/* Avis */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-medium text-[#8A90A0]">Source des avis clients</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'djelia', label: 'Captures Djelia' },
                      { id: 'custom', label: 'Mes propres avis' },
                      { id: 'none', label: 'Masquer' },
                    ].map((rm) => (
                      <button
                        key={rm.id}
                        type="button"
                        onClick={() => setReviewsMode(rm.id as any)}
                        className={`py-2 px-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                          reviewsMode === rm.id ? 'border-white bg-white/10 text-white' : 'border-white/[0.08] bg-[#06070A] text-[#8A90A0]'
                        }`}
                      >
                        {rm.label}
                      </button>
                    ))}
                  </div>
                  {reviewsMode === 'custom' && (
                    <div className="space-y-2 pt-1">
                      {customReviews.map((rev, idx) => (
                        <div key={idx} className="p-3 rounded-xl bg-[#06070A] border border-white/[0.08] space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            <input type="text" value={rev.author} onChange={(e) => { const n = [...customReviews]; n[idx] = { ...n[idx], author: e.target.value }; setCustomReviews(n); }} placeholder="Prénom client" className="px-2.5 py-1.5 rounded-lg bg-[#0D0F14] border border-white/[0.08] text-xs text-white" />
                            <input type="text" value={rev.occasion} onChange={(e) => { const n = [...customReviews]; n[idx] = { ...n[idx], occasion: e.target.value }; setCustomReviews(n); }} placeholder="Occasion (Mariage...)" className="px-2.5 py-1.5 rounded-lg bg-[#0D0F14] border border-white/[0.08] text-xs text-white" />
                          </div>
                          <textarea rows={2} value={rev.quote} onChange={(e) => { const n = [...customReviews]; n[idx] = { ...n[idx], quote: e.target.value }; setCustomReviews(n); }} placeholder="Témoignage du client" className="w-full px-2.5 py-1.5 rounded-lg bg-[#0D0F14] border border-white/[0.08] text-xs text-white" />
                          {customReviews.length > 1 && (
                            <button type="button" onClick={() => setCustomReviews(customReviews.filter((_, i) => i !== idx))} className="text-[11px] text-red-400 hover:underline cursor-pointer">Supprimer</button>
                          )}
                        </div>
                      ))}
                      {customReviews.length < 6 && (
                        <button type="button" onClick={() => setCustomReviews([...customReviews, { author: '', occasion: '', quote: '' }])} className="text-xs font-semibold text-[#E2BD6B] hover:underline cursor-pointer">+ Ajouter un avis</button>
                      )}
                    </div>
                  )}
                </div>

                {/* FAQ */}
                <div className="space-y-2.5 pt-3 border-t border-white/[0.06]">
                  <label className="block text-xs font-medium text-[#8A90A0]">Questions fréquentes (FAQ)</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'djelia', label: 'FAQ par défaut' },
                      { id: 'custom', label: 'Ma propre FAQ' },
                      { id: 'none', label: 'Masquer' },
                    ].map((fm) => (
                      <button
                        key={fm.id}
                        type="button"
                        onClick={() => setFaqMode(fm.id as any)}
                        className={`py-2 px-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                          faqMode === fm.id ? 'border-white bg-white/10 text-white' : 'border-white/[0.08] bg-[#06070A] text-[#8A90A0]'
                        }`}
                      >
                        {fm.label}
                      </button>
                    ))}
                  </div>
                  {faqMode === 'custom' && (
                    <div className="space-y-2 pt-1">
                      {customFaq.map((item, idx) => (
                        <div key={idx} className="p-3 rounded-xl bg-[#06070A] border border-white/[0.08] space-y-2">
                          <input type="text" value={item.q} onChange={(e) => { const n = [...customFaq]; n[idx] = { ...n[idx], q: e.target.value }; setCustomFaq(n); }} placeholder="Question" className="w-full px-2.5 py-1.5 rounded-lg bg-[#0D0F14] border border-white/[0.08] text-xs text-white" />
                          <textarea rows={2} value={item.a} onChange={(e) => { const n = [...customFaq]; n[idx] = { ...n[idx], a: e.target.value }; setCustomFaq(n); }} placeholder="Réponse" className="w-full px-2.5 py-1.5 rounded-lg bg-[#0D0F14] border border-white/[0.08] text-xs text-white" />
                          {customFaq.length > 1 && (
                            <button type="button" onClick={() => setCustomFaq(customFaq.filter((_, i) => i !== idx))} className="text-[11px] text-red-400 hover:underline cursor-pointer">Supprimer</button>
                          )}
                        </div>
                      ))}
                      {customFaq.length < 8 && (
                        <button type="button" onClick={() => setCustomFaq([...customFaq, { q: '', a: '' }])} className="text-xs font-semibold text-[#E2BD6B] hover:underline cursor-pointer">+ Ajouter une question</button>
                      )}
                    </div>
                  )}
                </div>

                {/* Réseaux & Footer */}
                <div className="space-y-2.5 pt-3 border-t border-white/[0.06]">
                  <label className="block text-xs font-medium text-[#8A90A0]">Réseaux sociaux &amp; Pied de page</label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input type="url" value={socialTikTok} onChange={(e) => setSocialTikTok(e.target.value)} placeholder="Lien TikTok" className="px-3 py-2 rounded-xl bg-[#06070A] border border-white/[0.08] text-xs text-white" />
                    <input type="url" value={socialInstagram} onChange={(e) => setSocialInstagram(e.target.value)} placeholder="Lien Instagram" className="px-3 py-2 rounded-xl bg-[#06070A] border border-white/[0.08] text-xs text-white" />
                    <input type="url" value={socialFacebook} onChange={(e) => setSocialFacebook(e.target.value)} placeholder="Lien Facebook" className="px-3 py-2 rounded-xl bg-[#06070A] border border-white/[0.08] text-xs text-white" />
                  </div>
                  <input type="text" value={footerText} onChange={(e) => setFooterText(e.target.value)} placeholder="Texte de copyright personnalisé (ex: © 2026 Mon Studio)" className="w-full px-3 py-2 rounded-xl bg-[#06070A] border border-white/[0.08] text-xs text-white" />
                </div>
                </div>
                )}
              </section>
                </div>
              )}

              {/* Bouton d'enregistrement / publication */}
              <div className="space-y-3">
                <button
                  type="submit"
                  disabled={savingSite}
                  className="w-full py-4 rounded-2xl bg-white text-black text-sm font-bold hover:bg-neutral-200 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xl disabled:opacity-50"
                >
                  {savingSite ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>{savingSite ? 'Publication en cours…' : 'Enregistrer et publier mon site'}</span>
                </button>

                <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-[#8A90A0]">
                  <a
                    href={shortSlugUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-white/80 hover:text-white underline underline-offset-4"
                  >
                    <span>Tester le lien publié en plein écran</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    disabled={savingSite}
                    onClick={handleResetToDjeliaStandard}
                    className="inline-flex items-center gap-1.5 text-[#9CA3AF] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Réinitialiser au design Djelia</span>
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* ============================================================ */}
          {/* COLONNE DROITE (5/12) : PRÉVISUALISATION RÉELLE 3 ÉCRANS     */}
          {/* ============================================================ */}
          <div className="lg:col-span-5 sticky top-20 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#10D98E] animate-pulse" />
                <h3 className="text-sm font-semibold text-white">Aperçu Réel 1:1</h3>
              </div>

              {/* Sélecteur 3 Écrans : Mobile / Tablette / Ordinateur */}
              <div className="flex items-center gap-2">
                <div className="flex rounded-xl bg-[#0D0F14] border border-white/[0.08] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    className={`px-2 py-1 rounded-lg font-medium transition-colors cursor-pointer inline-flex items-center gap-1 ${
                      previewDevice === 'mobile' ? 'bg-white text-black font-semibold shadow-sm' : 'text-[#8A90A0]'
                    }`}
                    title="Vue Smartphone"
                  >
                    <Smartphone className="w-3 h-3" />
                    <span className="hidden sm:inline">Mobile</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPreviewDevice('tablet')}
                    className={`px-2 py-1 rounded-lg font-medium transition-colors cursor-pointer inline-flex items-center gap-1 ${
                      previewDevice === 'tablet' ? 'bg-white text-black font-semibold shadow-sm' : 'text-[#8A90A0]'
                    }`}
                    title="Vue Tablette"
                  >
                    <Tablet className="w-3 h-3" />
                    <span className="hidden sm:inline">Tablette</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    className={`px-2 py-1 rounded-lg font-medium transition-colors cursor-pointer inline-flex items-center gap-1 ${
                      previewDevice === 'desktop' ? 'bg-white text-black font-semibold shadow-sm' : 'text-[#8A90A0]'
                    }`}
                    title="Vue Ordinateur"
                  >
                    <Monitor className="w-3 h-3" />
                    <span className="hidden sm:inline">PC</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIframeKey((k) => k + 1);
                    setTimeout(sendConfigToIframe, 300);
                  }}
                  className="p-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white/80 hover:text-white cursor-pointer"
                  title="Recharger l'aperçu"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>

                <a
                  href={shortSlugUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white/80 hover:text-white cursor-pointer"
                  title="Ouvrir dans un nouvel onglet"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Cadre du Mockup Intégrant le Vrai Site (Largeur adaptée au Device) */}
            <div
              className={`rounded-[32px] border overflow-hidden shadow-2xl transition-all duration-300 mx-auto bg-[#07080B] ${
                previewDevice === 'mobile'
                  ? 'max-w-[380px] border-white/[0.16]'
                  : previewDevice === 'tablet'
                  ? 'max-w-[620px] border-white/[0.16]'
                  : 'w-full border-white/[0.12]'
              }`}
            >
              {/* Barre de statut ou barre de fenêtre du navigateur */}
              {previewDevice === 'mobile' ? (
                <div className="px-5 pt-3 pb-2 flex items-center justify-between text-[10px] text-white/40 font-mono select-none bg-[#07080B] border-b border-white/[0.04]">
                  <span>9:41</span>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full border border-white/40" />
                    <span className="w-3.5 h-2 rounded border border-white/40" />
                  </div>
                </div>
              ) : (
                <div className="px-4 py-2.5 flex items-center justify-between text-[11px] text-white/40 font-mono bg-[#0D0F14] border-b border-white/[0.06]">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500/60" />
                    <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/60" />
                    <span className="w-2.5 h-2.5 rounded-full bg-green-500/60" />
                  </div>
                  <span className="text-[10px] text-white/30 truncate max-w-[200px]">djelia.store/s/{cleanSlug}</span>
                  <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-white/[0.04] text-white/40">
                    {previewDevice === 'tablet' ? 'iPad' : 'Mac'}
                  </span>
                </div>
              )}

              {/* L'iframe du vrai site public djelia.store */}
              <div className="relative w-full h-[640px] bg-[#07080B]">
                <iframe
                  ref={iframeRef}
                  key={iframeKey}
                  src={`https://djelia.store/?ref=${cleanSlug}&preview=1`}
                  title="Aperçu Réel djelia.store"
                  className="w-full h-full border-0"
                  onLoad={sendConfigToIframe}
                />
              </div>

              {/* Pied du cadre */}
              <div className="p-3 bg-[#06070A] border-t border-white/[0.06] text-center text-[10px] text-[#8A90A0]">
                Ce que vous voyez ici est exactement ce que verront vos clients sur <strong className="text-white font-mono">djelia.store/s/{cleanSlug}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE RETRAIT DIRECT VIA WHATSAPP */}
      {isWithdrawModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-[#0D0F14] border border-white/[0.12] p-6 sm:p-7 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <div className="flex items-center gap-2">
                <Wallet className="w-5 h-5 text-[#E2BD6B]" />
                <h3 className="text-base font-bold text-white">Retrait de Commissions (50%)</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsWithdrawModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-white/70 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[#06070A] border border-white/[0.08] text-center space-y-1">
              <p className="text-xs text-[#8A90A0]">Montant à verser sur votre compte :</p>
              <p className="text-2xl font-black text-white font-mono">
                {balanceCfa.toLocaleString('fr-FR')} F CFA
              </p>
              <p className="text-[11px] text-[#10D98E]">Virement direct sans aucun intermédiaire</p>
            </div>

            <form onSubmit={handleRequestWithdraw} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#8A90A0]">
                  Opérateur Mobile Money
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {['Wave', 'Orange Money', 'Moov', 'MTN'].map((op) => (
                    <button
                      key={op}
                      type="button"
                      onClick={() => setWithdrawOperator(op)}
                      className={`p-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer text-center ${
                        withdrawOperator === op
                          ? 'bg-white text-black border-white font-bold'
                          : 'bg-[#06070A] border-white/[0.08] text-[#8A90A0] hover:text-white'
                      }`}
                    >
                      {op}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="payout-amount" className="block text-xs font-medium text-[#8A90A0]">
                    Montant à retirer (F CFA)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setWithdrawAmount(String(minWithdrawThreshold))}
                      className="px-2 py-0.5 rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-[10px] text-white/80 cursor-pointer"
                    >
                      1 500 F
                    </button>
                    <button
                      type="button"
                      onClick={() => setWithdrawAmount(String(balanceCfa))}
                      className="px-2 py-0.5 rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-[10px] text-white/80 cursor-pointer"
                    >
                      Tout
                    </button>
                  </div>
                </div>
                <input
                  id="payout-amount"
                  type="number"
                  min={minWithdrawThreshold}
                  max={balanceCfa}
                  step={100}
                  value={withdrawAmount || balanceCfa}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#06070A] border border-white/[0.08] text-sm font-bold text-white tabular-nums focus:outline-none focus:border-[#E2BD6B]"
                />
              </div>

              <ChariowCountryPhonePicker
                compact
                selectedCountry={withdrawCountry}
                phoneNumber={withdrawPhone}
                onCountryChange={(c) => {
                  setWithdrawCountry(c);
                  saveChariowPaymentInfo(c.code, withdrawPhone);
                }}
                onPhoneChange={(digits) => {
                  setWithdrawPhone(digits);
                  saveChariowPaymentInfo(withdrawCountry.code, digits);
                }}
              />

              <div className="space-y-1.5">
                <label htmlFor="payout-name" className="block text-xs font-medium text-[#8A90A0]">
                  Nom et prénom du titulaire du compte
                </label>
                <input
                  id="payout-name"
                  type="text"
                  value={withdrawName}
                  onChange={(e) => setWithdrawName(e.target.value)}
                  placeholder="Ex : Awa Diallo"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#06070A] border border-white/[0.08] text-sm text-white focus:outline-none focus:border-[#E2BD6B]"
                />
              </div>

              {withdrawError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                  {withdrawError}
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={withdrawSuccess}
                  className="w-full py-3.5 rounded-2xl bg-white text-black font-bold text-xs hover:bg-white/90 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg disabled:opacity-50"
                >
                  {withdrawSuccess ? (
                    <>
                      <Check className="w-4 h-4 text-[#10D98E]" />
                      <span>Redirection WhatsApp en cours…</span>
                    </>
                  ) : (
                    <>
                      <Smartphone className="w-4 h-4" />
                      <span>Envoyer la demande sur WhatsApp</span>
                    </>
                  )}
                </button>
              </div>

              <p className="text-[11px] text-[#8A90A0] text-center leading-relaxed">
                Vous serez redirigé sur le WhatsApp officiel de l'équipe avec votre message déjà rédigé.
              </p>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
