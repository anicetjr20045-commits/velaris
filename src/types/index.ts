export interface Order {
  id: string;
  clientName: string;
  clientPhone: string;
  country?: string;
  countryCode?: string;
  exactTime?: string;
  conversationId?: string;
  rawCreatedAt?: string;
  occasion: string;
  recipient: string;
  style: 'afro_love' | 'acoustique' | 'zouk' | 'rumba' | 'gospel' | 'mandingue' | string;
  voiceGender?: 'femme' | 'homme' | 'duo';
  status: 'brief_recu' | 'paroles_pretes' | 'paiement_valide' | 'production_suno' | 'livre';
  amount: number;
  paymentMethod: 'Wave' | 'Orange Money' | 'Moov' | 'Moov Money' | 'MTN' | string;
  createdAt: string;
  voiceNoteUrl?: string;
  transcription?: string;
  lyrics?: {
    title: string;
    verse1: string;
    chorus: string;
    verse2: string;
    outro: string;
  };
  audioTrackUrl?: string;
  deliveryDate?: string;
}

export interface StudioMetrics {
  totalRevenue: number;
  ordersDelivered: number;
  ordersActive: number;
  adLeadsCount: number;
  conversionRate: number;
  currency: string;
}

export interface AcademyModule {
  id: string;
  title: string;
  duration: string;
  lessonsCount: number;
  level: 'Débutant' | 'Intermédiaire' | 'Mastery';
  description: string;
  icon: string;
  completed?: boolean;
  /** Vidéo du cours si elle est hébergée ; sinon le lecteur propose le résumé guidé */
  videoUrl?: string;
}

export interface ConversationItem {
  id: string;
  name: string;
  phone: string;
  lastExchange: string;
  status: 'en_discussion' | 'nouveau' | 'devis' | 'livre';
  preview: string;
  facts?: string;
  fullMessage?: string;
  unread?: boolean;
  isArchived?: boolean;
  archivedAt?: string;
}

export interface PipelineLead {
  id: string;
  name: string;
  phone?: string;
  lastExchange: string;
  /** nouveau -> en discussion -> devis -> en studio (payé) -> livré */
  stage: 'nouveau' | 'en_discussion' | 'devis' | 'studio' | 'livre';
  tag?: string;
  summary?: string;
  /** Horodatage ISO du dernier échange (filtres temporels) */
  lastExchangeAt?: string;
}

/** Type de réponse envoyée par une règle (texte, vocal PTT, document/PDF, vidéo, encaissement de vente) */
export type AutomationMediaKind = 'text' | 'voice' | 'music' | 'document' | 'video' | 'payment' | 'lyrics_auto' | 'song_auto' | 'voice_transcribe';

export interface AutomationRule {
  id: string;
  name: string;
  emoji: string;
  /** Texte envoyé (règle texte) ou légende du média, ou confirmation */
  action: string;
  active: boolean;
  kind?: AutomationMediaKind;
  /** Chemin du média dans le bucket Supabase `product-files` */
  mediaPath?: string;
  /** URL de lecture (objet local en démo, URL signée pour un studio connecté) */
  mediaUrl?: string;
  mediaName?: string;
  /** Métadonnées spécifiques à l'encaissement de vente (kind === 'payment') */
  offerName?: string;
  amount?: number;
  currency?: string;
  confirmationMessage?: string;
  /** Délai programmé en minutes avant envoi au client (pour Paroles IA et Chanson IA) */
  delayMinutes?: number;
  /** Numéro WhatsApp cible pour l'envoi de la transcription vocale (kind === 'voice_transcribe') */
  targetPhone?: string;
}

export interface AutomationLog {
  id: string;
  ruleName: string;
  recipient: string;
  status: 'Envoyé' | 'Échoué' | 'Activée' | 'Coupée';
  date: string;
}

export interface WhatsAppLine {
  id: string;
  name: string;
  role: string;
  phone?: string;
  status: 'connected' | 'qr_pending' | 'disconnected';
  isPrimary?: boolean;
}
