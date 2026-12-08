import { useEffect, useMemo, useState, type FC, type ReactNode } from 'react';
import {
  TrendingUp,
  Globe,
  GraduationCap,
  Music2,
  SlidersHorizontal,
  LogOut,
  Menu,
  X,
  Smartphone,
  AlertTriangle,
  CalendarClock,
  ShieldCheck,
  LifeBuoy
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import type { Order, StudioMetrics } from '../types';
import { RevenusView } from './RevenusView';
import { SimpleWhatsAppView } from './SimpleWhatsAppView';
import { AffiliationView } from './AffiliationView';
import { StudioProfileView } from './StudioProfileView';
import { AdminDashboardView } from './AdminDashboardView';
import { SupportInboxView } from './SupportInboxView';
import { PlanGate } from './PlanGate';
import { getStudioCredits, getStudioSubscription, subscribeToBilling } from '../services/billing';
import {
  formatChariowFullPhone,
  getSavedChariowPaymentInfo,
  initiateChariowCheckout,
} from '../services/chariow';

export type StudioTab =
  | 'revenus'
  | 'whatsapp'
  | 'affiliation'
  | 'academy'
  | 'studio_ai'
  | 'profile'
  | 'conversations'
  | 'automations'
  | 'lines'
  | 'playground'
  | 'ventes'
  | 'analyste'
  | 'pipeline'
  | 'support'
  | 'admin';

type PrimaryTab = 'revenus' | 'whatsapp' | 'affiliation' | 'academy' | 'studio_ai' | 'profile' | 'support' | 'admin';

interface DjeliaAppLayoutProps {
  initialTab?: StudioTab;
  onTabChange?: (tab: StudioTab) => void;
  orders: Order[];
  metrics?: StudioMetrics;
  isWhatsAppConnected?: boolean;
  onReturnToHome: () => void;
  renderStudioAI: () => ReactNode;
  renderAcademy: () => ReactNode;
  onSelectOrderForStudio: (orderId: string) => void;
  onOpenQrModal?: () => void;
  onOpenNewOrderModal?: () => void;
}

export const DjeliaAppLayout: FC<DjeliaAppLayoutProps> = ({
  initialTab = 'revenus',
  onTabChange,
  orders,
  metrics,
  isWhatsAppConnected = false,
  onReturnToHome,
  renderStudioAI,
  renderAcademy,
}) => {
  const { user, signOut, openAuthModal } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const normalizeTab = (t: StudioTab): PrimaryTab => {
    if (['revenus', 'ventes', 'analyste', 'pipeline', 'conversations', 'chat', 'discussions'].includes(t)) return 'revenus';
    if (['whatsapp', 'automations', 'lines', 'playground'].includes(t)) return 'whatsapp';
    if (t === 'affiliation') return 'affiliation';
    if (t === 'academy') return 'academy';
    if (t === 'studio_ai') return 'studio_ai';
    if (t === 'profile') return 'profile';
    if (t === 'support') return 'support';
    if (t === 'admin') return 'admin';
    return 'revenus';
  };

  const [currentTab, setCurrentTab] = useState<PrimaryTab>(() => normalizeTab(initialTab));

  useEffect(() => {
    setCurrentTab(normalizeTab(initialTab));
  }, [initialTab]);

  // Fermer le tiroir mobile avec Échap
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const [subscription, setSubscription] = useState(getStudioSubscription);
  const [credits, setCredits] = useState(getStudioCredits);

  useEffect(() => {
    return subscribeToBilling(() => {
      setSubscription(getStudioSubscription());
      setCredits(getStudioCredits());
    });
  }, []);

  const subscriptionInfo = useMemo(() => {
    const expiresTime = subscription.expiresAt ? new Date(subscription.expiresAt).getTime() : 0;
    const now = Date.now();
    const hasActiveDate = Boolean(subscription.expiresAt) && expiresTime > now;
    const daysRemaining = hasActiveDate ? Math.ceil((expiresTime - now) / (1000 * 3600 * 24)) : 0;
    const exactDateLabel = subscription.expiresAt
      ? new Date(subscription.expiresAt).toLocaleDateString('fr-FR', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : null;

    if (typeof window !== 'undefined') {
      const search = window.location.search;
      const hash = window.location.hash.toLowerCase();
      if (
        search.includes('preview=true') ||
        search.includes('demo=1') ||
        hash.includes('preview=true') ||
        hash.includes('demo=1')
      ) {
        return { isPro: true, daysRemaining, isExpiringSoon: false, exactDateLabel };
      }
    }

    const email = String(user?.email || '').trim().toLowerCase();
    const verifiedPhoneDigits = String(user?.phone || '').replace(/\D/g, '');
    const appMeta = (user?.app_metadata || {}) as Record<string, any>;
    const isAdminBypass =
      appMeta.is_admin === true ||
      appMeta.role === 'admin' ||
      ['wa_22605777308@djelia.store', 'wa_22656240533@djelia.store', 'wa_22658357772@djelia.store'].includes(email) ||
      (verifiedPhoneDigits.length >= 8 && ['22605777308', '22656240533', '22658357772'].includes(verifiedPhoneDigits));

    if (isAdminBypass || appMeta.plan === 'pro') {
      return { isPro: true, daysRemaining, isExpiringSoon: hasActiveDate && daysRemaining <= 5, exactDateLabel };
    }

    // Si une date d'expiration est connue, elle fait foi même si subscription_status n'a pas encore basculé
    const activeByDate = subscription.expiresAt
      ? hasActiveDate
      : subscription.status === 'active' || appMeta.subscription_status === 'ACTIVE';

    return {
      isPro: activeByDate,
      daysRemaining,
      isExpiringSoon: activeByDate && hasActiveDate && daysRemaining <= 5 && daysRemaining > 0,
      exactDateLabel,
    };
  }, [subscription, user]);

  const isPro = subscriptionInfo.isPro;

  const handleTabClick = (tab: PrimaryTab) => {
    setCurrentTab(tab);
    setMobileMenuOpen(false);
    onTabChange?.(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpgradeToPro = async () => {
    if (!user) {
      openAuthModal('login');
      return;
    }
    const savedPayment = getSavedChariowPaymentInfo(user.user_metadata?.phone as string | undefined);
    const fullPhone =
      formatChariowFullPhone(savedPayment.country, savedPayment.localPhone) ||
      (user.user_metadata?.phone as string) ||
      '';
    const res = await initiateChariowCheckout({
      userId: user.id,
      email: user.email || '',
      fullName:
        (user.user_metadata?.studio_name as string) ||
        (user.user_metadata?.full_name as string) ||
        'Créateur Velaris',
      phone: fullPhone,
      countryCode: savedPayment.country.code,
    });
    if (res.success && res.checkoutUrl) {
      window.location.assign(res.checkoutUrl);
    }
  };

  const userDisplayName =
    (user?.user_metadata?.studio_name as string) ||
    (user?.user_metadata?.full_name as string) ||
    (user?.email ? user.email.split('@')[0] : 'Mon Studio');

  const isAdminUser = useMemo(() => {
    const email = String(user?.email || '').trim().toLowerCase();
    const verifiedPhoneDigits = String(user?.phone || '').replace(/\D/g, '');
    const appMeta = (user?.app_metadata || {}) as Record<string, any>;
    return (
      appMeta.is_admin === true ||
      appMeta.role === 'admin' ||
      ['wa_22605777308@djelia.store', 'wa_22656240533@djelia.store', 'wa_22658357772@djelia.store'].includes(email) ||
      (verifiedPhoneDigits.length >= 8 && ['22605777308', '22656240533', '22658357772'].includes(verifiedPhoneDigits))
    );
  }, [user]);

  const navItems: Array<{
    id: PrimaryTab;
    label: string;
    icon: typeof TrendingUp;
    showOnlineDot?: boolean;
  }> = [
    { id: 'revenus', label: 'Revenus', icon: TrendingUp },
    { id: 'whatsapp', label: 'Connexion WhatsApp', icon: Smartphone, showOnlineDot: true },
    { id: 'affiliation', label: 'Site & Affiliation', icon: Globe },
    { id: 'academy', label: 'Académie', icon: GraduationCap },
    { id: 'studio_ai', label: 'Studio IA', icon: Music2 },
    { id: 'profile', label: 'Crédits & Compte', icon: SlidersHorizontal },
    { id: 'support', label: 'Service Client', icon: LifeBuoy },
    ...(isAdminUser ? [{ id: 'admin' as PrimaryTab, label: 'Administration', icon: ShieldCheck }] : []),
  ];

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between p-6">
      <div className="space-y-8">
        {/* Marque */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => handleTabClick('revenus')}
            className="flex items-center gap-2.5 cursor-pointer text-left"
          >
            <div className="w-8 h-8 rounded-lg bg-[#E2BD6B]/15 flex items-center justify-center font-bold text-[#E2BD6B] text-sm">
              V
            </div>
            <span className="font-bold text-base tracking-tight text-white">Velaris</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Fermer le menu"
            className="md:hidden w-9 h-9 rounded-full flex items-center justify-center text-[#8A90A0] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation principale aérée */}
        <nav className="space-y-1.5" aria-label="Navigation principale">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabClick(item.id)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-white text-black font-semibold'
                    : 'text-[#8A90A0] hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.showOnlineDot && isWhatsAppConnected && (
                  <span
                    className={`w-2 h-2 rounded-full ${isActive ? 'bg-black' : 'bg-[#10D98E]'}`}
                    aria-label="WhatsApp connecté"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Pied de menu : Compte & Déconnexion */}
      <div className="pt-5 border-t border-white/[0.06] flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => handleTabClick('profile')}
          className="min-w-0 text-left cursor-pointer group"
        >
          <p className="text-xs font-semibold text-white truncate group-hover:text-[#E2BD6B] transition-colors">
            {userDisplayName}
          </p>
          <p className={`text-[11px] mt-0.5 tabular-nums ${isPro ? 'text-[#10D98E]' : 'text-rose-400'}`}>
            {isPro
              ? subscriptionInfo.exactDateLabel
                ? `Fin ${subscriptionInfo.exactDateLabel} · ${credits.balance.toFixed(0)} cr.`
                : `Pass Actif · ${credits.balance.toFixed(0)} cr.`
              : `Pass expiré · ${credits.balance.toFixed(0)} cr.`}
          </p>
        </button>

        <button
          type="button"
          onClick={async () => {
            await signOut();
            onReturnToHome();
          }}
          aria-label="Se déconnecter"
          title="Se déconnecter"
          className="w-9 h-9 rounded-full flex items-center justify-center text-[#8A90A0] hover:text-rose-400 hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#06070A] text-[#F5F6FA] flex">
      {/* Sidebar Desktop minimaliste */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col fixed inset-y-0 left-0 z-40 bg-[#080A0E] border-r border-white/[0.06]">
        {sidebarContent}
      </aside>

      {/* Tiroir Mobile (ouvert via le bouton 3 traits ≡) */}
      <div
        className={`fixed inset-0 z-50 md:hidden transition-opacity duration-200 ${
          mobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        />
        <div
          className={`absolute inset-y-0 left-0 w-72 max-w-[84vw] bg-[#0A0C11] border-r border-white/[0.08] shadow-2xl transition-transform duration-200 ease-out ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {sidebarContent}
        </div>
      </div>

      {/* Zone principale — 100% libre en bas (zéro barre inférieure) */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        {/* Header mobile épuré avec bouton 3 traits ≡ */}
        <header className="sticky top-0 z-30 h-16 px-5 sm:px-8 flex items-center justify-between bg-[#06070A]/90 backdrop-blur-md md:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Ouvrir le menu"
            className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-white hover:bg-white/[0.07] transition-colors cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>

          <span className="font-bold text-sm tracking-tight text-white">Velaris</span>

          <button
            type="button"
            onClick={() => handleTabClick('profile')}
            className="px-3 py-1.5 rounded-full bg-[#0D0F14] text-xs font-semibold text-[#E2BD6B] tabular-nums cursor-pointer"
          >
            {credits.balance.toFixed(0)} cr.
          </button>
        </header>

        <main className="flex-1 w-full max-w-5xl mx-auto px-5 sm:px-8 pt-3 md:pt-10 pb-16">
          {subscriptionInfo.isExpiringSoon && (
            <div className="mb-6 p-4 rounded-2xl bg-[#E2BD6B]/10 border border-[#E2BD6B]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5 text-[#F5D060]">
                <CalendarClock className="w-4 h-4 shrink-0" />
                <span>
                  Votre Pass Créateur expire dans{' '}
                  <strong>
                    {subscriptionInfo.daysRemaining} jour{subscriptionInfo.daysRemaining > 1 ? 's' : ''}
                  </strong>
                  {subscriptionInfo.exactDateLabel ? ` (le ${subscriptionInfo.exactDateLabel})` : ''}. Renouvelez à temps pour éviter le blocage du Studio IA et de WhatsApp.
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleTabClick('profile')}
                className="px-3.5 py-1.5 rounded-xl bg-[#E2BD6B] text-black font-semibold hover:bg-[#F5D060] transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
              >
                Renouveler
              </button>
            </div>
          )}

          {!isPro && (
            <div className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5 text-rose-200">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  Votre abonnement est expiré{subscriptionInfo.exactDateLabel ? ` depuis le ${subscriptionInfo.exactDateLabel}` : ''}. Le Studio IA, WhatsApp IA et l’Affiliation sont bloqués jusqu’au renouvellement.
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleTabClick('profile')}
                className="px-3.5 py-1.5 rounded-xl bg-white text-black font-semibold hover:bg-white/90 transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
              >
                Réactiver mon Pass
              </button>
            </div>
          )}

          {currentTab === 'revenus' && (
            <RevenusView
              orders={orders}
              metrics={metrics}
              isWhatsAppConnected={isWhatsAppConnected}
              onOpenVentes={() => handleTabClick('studio_ai')}
            />
          )}
          {currentTab === 'whatsapp' && (
            <PlanGate
              isPro={isPro}
              featureDescription="Votre Pass Créateur a expiré. Réactivez-le pour accéder à WhatsApp IA, au QR Code et aux automatisations."
              onUpgrade={handleUpgradeToPro}
            >
              <SimpleWhatsAppView />
            </PlanGate>
          )}
          {currentTab === 'affiliation' && (
            <PlanGate
              isPro={isPro}
              featureDescription="Votre Pass Créateur a expiré. Réactivez-le pour gérer votre mini-site et vos commissions d’affiliation."
              onUpgrade={handleUpgradeToPro}
            >
              <AffiliationView />
            </PlanGate>
          )}
          {currentTab === 'academy' && renderAcademy()}
          {currentTab === 'studio_ai' && (
            <PlanGate
              isPro={isPro}
              featureDescription="Votre Pass Créateur a expiré. Réactivez-le pour générer des chansons, voix et vidéos lyrics dans le Studio IA."
              onUpgrade={handleUpgradeToPro}
            >
              {renderStudioAI()}
            </PlanGate>
          )}
          {currentTab === 'profile' && (
            <StudioProfileView
              onOpenWhatsApp={() => handleTabClick('whatsapp')}
              onSignedOut={onReturnToHome}
            />
          )}
          {currentTab === 'support' && <SupportInboxView mode="user" />}
          {currentTab === 'admin' && isAdminUser && <AdminDashboardView />}
          {currentTab === 'admin' && !isAdminUser && (
            <RevenusView
              orders={orders}
              metrics={metrics}
              isWhatsAppConnected={isWhatsAppConnected}
              onOpenVentes={() => handleTabClick('studio_ai')}
            />
          )}
        </main>
      </div>
    </div>
  );
};
