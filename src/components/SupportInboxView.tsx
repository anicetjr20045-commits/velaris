import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FC, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  LifeBuoy,
  Loader2,
  Lock,
  MessageSquare,
  Paperclip,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { supabase, uploadAutomationMedia } from '../services/supabase';
import { useAuth } from '../hooks/useAuth';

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

export interface SupportTicket {
  id: string;
  userId: string;
  subject: string;
  category: string;
  status: SupportTicketStatus;
  studioName: string;
  userEmail: string;
  userPhone: string;
  unreadByAdmin: boolean;
  unreadByUser: boolean;
  lastMessageAt: string;
  createdAt: string;
  messages: SupportMessage[];
}

interface SupportInboxViewProps {
  mode?: 'user' | 'admin';
}

const CATEGORIES = [
  'Paiement & Crédits',
  'Production Audio',
  'WhatsApp & Automatisations',
  'Bug technique',
  'Autre demande',
];

const STATUS_META: Record<SupportTicketStatus, { label: string; badge: string }> = {
  open: {
    label: 'Ouvert',
    badge: 'bg-[#E2BD6B]/15 text-[#E2BD6B] border border-[#E2BD6B]/30',
  },
  answered: {
    label: 'Répondu',
    badge: 'bg-[#10D98E]/15 text-[#10D98E] border border-[#10D98E]/30',
  },
  closed: {
    label: 'Fermé',
    badge: 'bg-white/[0.06] text-[#8A90A0] border border-white/[0.08]',
  },
};

const IMAGE_EXT = /\.(png|jpe?g|webp|gif)$/i;
const AUDIO_EXT = /\.(mp3|wav|ogg|opus|m4a)$/i;

function formatTime(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  return sameDay
    ? d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function formatSize(bytes?: number) {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

/** Transforme automatiquement les URLs en liens cliquables sécurisés */
function renderRichText(text: string) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return parts.map((part, idx) => {
    if (/^https?:\/\/[^\s]+$/i.test(part)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-[#E2BD6B]/60 text-[#E2BD6B] hover:text-white inline-flex items-center gap-1 break-all"
        >
          <span>{part}</span>
          <ExternalLink className="w-3 h-3 inline shrink-0" />
        </a>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export const SupportInboxView: FC<SupportInboxViewProps> = ({ mode = 'user' }) => {
  const { user, openAuthModal } = useAuth();
  const isAdminMode = mode === 'admin';

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileShowThread, setMobileShowThread] = useState(false);

  const [filter, setFilter] = useState<'all' | 'open' | 'answered' | 'closed'>('all');
  const [search, setSearch] = useState('');

  // Création nouveau ticket
  const [createOpen, setCreateOpen] = useState(false);
  const [newSubject, setNewSubject] = useState('');
  const [newCategory, setNewCategory] = useState(CATEGORIES[0]);
  const [newMessage, setNewMessage] = useState('');
  const [newAttachments, setNewAttachments] = useState<SupportAttachment[]>([]);
  const [uploadingNew, setUploadingNew] = useState(false);
  const [creating, setCreating] = useState(false);

  // Réponse dans un ticket
  const [replyText, setReplyText] = useState('');
  const [replyAttachments, setReplyAttachments] = useState<SupportAttachment[]>([]);
  const [uploadingReply, setUploadingReply] = useState(false);
  const [sendingReply, setSendingReply] = useState(false);
  const [togglingStatus, setTogglingStatus] = useState(false);

  const newFileRef = useRef<HTMLInputElement>(null);
  const replyFileRef = useRef<HTMLInputElement>(null);
  const threadEndRef = useRef<HTMLDivElement>(null);

  const getToken = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || null;
  };

  const fetchTickets = useCallback(async (silent = false) => {
    if (!user) {
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) {
        setError('Veuillez vous reconnecter pour accéder à vos tickets.');
        setLoading(false);
        return;
      }
      const res = await fetch(`/api/support${isAdminMode ? '?scope=admin' : ''}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        setError(json.error || 'Impossible de charger les tickets.');
      } else {
        const list = (json.tickets || []) as SupportTicket[];
        setTickets(list);
        setSelectedId((prev) => {
          if (prev && list.some((t) => t.id === prev)) return prev;
          return list[0]?.id || null;
        });
      }
    } catch {
      setError('Erreur réseau lors du chargement des tickets.');
    } finally {
      setLoading(false);
    }
  }, [user, isAdminMode]);

  useEffect(() => {
    void fetchTickets();
  }, [fetchTickets]);

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === selectedId) || null,
    [tickets, selectedId],
  );

  // Marquer comme lu à l'ouverture d'un ticket
  useEffect(() => {
    if (!selectedTicket) return;
    const isUnread = isAdminMode ? selectedTicket.unreadByAdmin : selectedTicket.unreadByUser;
    if (!isUnread) return;
    void (async () => {
      const token = await getToken();
      if (!token) return;
      await fetch('/api/support', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'mark_read', ticketId: selectedTicket.id, asAdmin: isAdminMode }),
      }).catch(() => undefined);
      setTickets((prev) =>
        prev.map((t) =>
          t.id === selectedTicket.id
            ? {
                ...t,
                unreadByAdmin: isAdminMode ? false : t.unreadByAdmin,
                unreadByUser: isAdminMode ? t.unreadByUser : false,
              }
            : t,
        ),
      );
    })();
  }, [selectedTicket?.id, selectedTicket?.unreadByAdmin, selectedTicket?.unreadByUser, isAdminMode]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedTicket?.messages.length]);

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (filter !== 'all' && t.status !== filter) return false;
      if (!q) return true;
      return (
        t.subject.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.studioName.toLowerCase().includes(q) ||
        t.userEmail.toLowerCase().includes(q) ||
        t.userPhone.toLowerCase().includes(q)
      );
    });
  }, [tickets, filter, search]);

  const unreadCount = useMemo(
    () => tickets.filter((t) => (isAdminMode ? t.unreadByAdmin : t.unreadByUser)).length,
    [tickets, isAdminMode],
  );

  const handleUploadFiles = async (
    files: FileList | null,
    target: 'new' | 'reply',
  ) => {
    if (!files || files.length === 0) return;
    const setBusy = target === 'new' ? setUploadingNew : setUploadingReply;
    const setList = target === 'new' ? setNewAttachments : setReplyAttachments;
    setBusy(true);
    setError(null);
    try {
      for (const file of Array.from(files).slice(0, 4)) {
        const res = await uploadAutomationMedia(file, file.name);
        if ('error' in res) {
          setError(res.error);
          continue;
        }
        setList((prev) => [
          ...prev,
          { url: res.path, name: file.name, type: file.type, size: file.size },
        ]);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCreateTicket = async (e: FormEvent) => {
    e.preventDefault();
    if (!newSubject.trim() || (!newMessage.trim() && newAttachments.length === 0)) return;
    setCreating(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          subject: newSubject.trim(),
          category: newCategory,
          message: newMessage.trim(),
          attachments: newAttachments,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        setError(json.error || 'Impossible de créer le ticket.');
        return;
      }
      const created = json.ticket as SupportTicket;
      setTickets((prev) => [created, ...prev]);
      setSelectedId(created.id);
      setMobileShowThread(true);
      setCreateOpen(false);
      setNewSubject('');
      setNewMessage('');
      setNewAttachments([]);
    } finally {
      setCreating(false);
    }
  };

  const handleSendReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || (!replyText.trim() && replyAttachments.length === 0)) return;
    setSendingReply(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reply',
          ticketId: selectedTicket.id,
          message: replyText.trim(),
          attachments: replyAttachments,
          asAdmin: isAdminMode,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        setError(json.error || "Impossible d'envoyer la réponse.");
        return;
      }
      const updated = json.ticket as SupportTicket;
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setReplyText('');
      setReplyAttachments([]);
    } finally {
      setSendingReply(false);
    }
  };

  const handleToggleClose = async () => {
    if (!selectedTicket) return;
    setTogglingStatus(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const action = selectedTicket.status === 'closed' ? 'reopen' : 'close';
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ticketId: selectedTicket.id }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        setError(json.error || 'Action impossible.');
        return;
      }
      const updated = json.ticket as SupportTicket;
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } finally {
      setTogglingStatus(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto my-12 rounded-3xl border border-white/[0.08] bg-[#0D0F14] p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[#E2BD6B]/10 border border-[#E2BD6B]/20 text-[#E2BD6B] flex items-center justify-center mx-auto">
          <LifeBuoy className="w-5 h-5" />
        </div>
        <h2 className="text-lg font-semibold text-white">Service Client & Tickets</h2>
        <p className="text-xs text-[#8A90A0] leading-relaxed">
          Connectez-vous pour ouvrir un ticket, joindre des fichiers ou suivre vos échanges avec l’administrateur.
        </p>
        <button
          type="button"
          onClick={() => openAuthModal('login')}
          className="px-5 py-2.5 rounded-full bg-white text-black text-xs font-semibold hover:bg-white/90 transition-colors cursor-pointer"
        >
          Se connecter
        </button>
      </div>
    );
  }

  return (
    <div className={isAdminMode ? 'space-y-4' : 'max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5'}>
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              {isAdminMode ? 'Boîte de réception Support' : 'Service Client & Tickets'}
            </h1>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#E2BD6B]/15 text-[#E2BD6B] border border-[#E2BD6B]/30 text-[11px] font-mono font-semibold">
                {unreadCount} non lu{unreadCount > 1 ? 's' : ''}
              </span>
            )}
          </div>
          <p className="text-xs text-[#8A90A0]">
            {isAdminMode
              ? 'Répondez aux demandes des créateurs, consultez leurs pièces jointes et clôturez les tickets résolus.'
              : 'Ouvrez un ticket, envoyez des captures, fichiers audio/PDF ou liens, et échangez en direct avec l’administrateur.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchTickets(true)}
            className="p-2.5 rounded-full border border-white/[0.08] bg-[#0D0F14] text-[#8A90A0] hover:text-white transition-colors cursor-pointer"
            title="Actualiser"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {!isAdminMode && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="px-4 py-2.5 rounded-full bg-white text-black text-xs font-semibold hover:bg-white/90 transition-colors inline-flex items-center gap-2 cursor-pointer shadow-[0_4px_16px_rgba(255,255,255,0.12)]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nouveau ticket</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="text-rose-200 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Boîte de réception deux colonnes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[560px]">
        {/* Colonne gauche : liste des tickets */}
        <div
          className={`lg:col-span-4 rounded-3xl border border-white/[0.08] bg-[#0D0F14] flex flex-col overflow-hidden ${
            mobileShowThread ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="p-3.5 border-b border-white/[0.06] space-y-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isAdminMode ? 'Rechercher un utilisateur ou sujet…' : 'Rechercher un ticket…'}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#050608] border border-white/[0.08] text-xs text-white placeholder:text-[#737373] focus:outline-none focus:border-[#E2BD6B]/60"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              {(
                [
                  { id: 'all', label: 'Tous' },
                  { id: 'open', label: 'Ouverts' },
                  { id: 'answered', label: 'Répondus' },
                  { id: 'closed', label: 'Fermés' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors shrink-0 cursor-pointer ${
                    filter === f.id
                      ? 'bg-white text-black font-semibold'
                      : 'bg-white/[0.04] text-[#8A90A0] hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-white/[0.05] max-h-[540px]">
            {loading ? (
              <div className="p-8 flex items-center justify-center gap-2 text-xs text-[#8A90A0]">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Chargement…</span>
              </div>
            ) : filteredTickets.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <MessageSquare className="w-6 h-6 text-[#737373] mx-auto" />
                <p className="text-xs font-medium text-white">Aucun ticket</p>
                <p className="text-[11px] text-[#8A90A0]">
                  {isAdminMode
                    ? 'Aucune demande client dans cette catégorie.'
                    : 'Cliquez sur « Nouveau ticket » pour contacter l’administrateur.'}
                </p>
              </div>
            ) : (
              filteredTickets.map((ticket) => {
                const isSelected = ticket.id === selectedId;
                const isUnread = isAdminMode ? ticket.unreadByAdmin : ticket.unreadByUser;
                const lastMsg = ticket.messages[ticket.messages.length - 1];
                const meta = STATUS_META[ticket.status];
                return (
                  <button
                    key={ticket.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(ticket.id);
                      setMobileShowThread(true);
                    }}
                    className={`w-full text-left p-4 transition-colors cursor-pointer space-y-1.5 ${
                      isSelected ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${meta.badge}`}>
                        {meta.label}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {isUnread && <span className="w-2 h-2 rounded-full bg-[#E2BD6B]" />}
                        <span className="text-[10px] font-mono text-[#737373]">
                          {formatTime(ticket.lastMessageAt)}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs font-semibold text-white truncate">{ticket.subject}</p>

                    {isAdminMode && (
                      <p className="text-[11px] text-[#E2BD6B]/90 truncate">
                        {ticket.studioName}
                        {ticket.userPhone ? ` · ${ticket.userPhone}` : ticket.userEmail ? ` · ${ticket.userEmail}` : ''}
                      </p>
                    )}

                    <p className="text-[11px] text-[#8A90A0] truncate">
                      {lastMsg?.text || (lastMsg?.attachments.length ? 'Pièce jointe envoyée' : ticket.category)}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Colonne droite : fil de discussion */}
        <div
          className={`lg:col-span-8 rounded-3xl border border-white/[0.08] bg-[#0D0F14] flex flex-col overflow-hidden ${
            mobileShowThread ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {!selectedTicket ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-[#8A90A0]">
                <LifeBuoy className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-white">Sélectionnez un ticket</p>
              <p className="text-xs text-[#8A90A0] max-w-sm">
                Choisissez une conversation à gauche pour lire l’historique, télécharger les fichiers joints ou répondre.
              </p>
            </div>
          ) : (
            <>
              {/* En-tête du ticket */}
              <div className="p-4 sm:p-5 border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-3 bg-[#08090C]/70">
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    className="lg:hidden p-1.5 rounded-xl bg-white/[0.05] text-white cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm sm:text-base font-semibold text-white truncate">
                        {selectedTicket.subject}
                      </h2>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium ${STATUS_META[selectedTicket.status].badge}`}>
                        {STATUS_META[selectedTicket.status].label}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-[#8A90A0]">
                      <span>{selectedTicket.category}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatTime(selectedTicket.createdAt)}
                      </span>
                      {isAdminMode && (
                        <>
                          <span>•</span>
                          <span className="text-white/80">
                            {selectedTicket.studioName}
                            {selectedTicket.userPhone ? ` (${selectedTicket.userPhone})` : selectedTicket.userEmail ? ` (${selectedTicket.userEmail})` : ''}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={togglingStatus}
                  onClick={handleToggleClose}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                    selectedTicket.status === 'closed'
                      ? 'border-[#10D98E]/30 bg-[#10D98E]/10 text-[#10D98E] hover:bg-[#10D98E]/20'
                      : 'border-white/[0.12] bg-white/[0.04] text-[#D1D5DB] hover:text-white hover:bg-white/[0.08]'
                  }`}
                >
                  {selectedTicket.status === 'closed' ? (
                    <>
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Rouvrir le ticket</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Fermer le ticket</span>
                    </>
                  )}
                </button>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 max-h-[400px] bg-[#050608]/50">
                {selectedTicket.messages.map((msg) => {
                  const isMine = isAdminMode ? msg.senderRole === 'admin' : msg.senderRole === 'user';
                  return (
                    <div key={msg.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                      <div className="flex items-center gap-2 mb-1 px-1">
                        {msg.senderRole === 'admin' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#E2BD6B]">
                            <ShieldCheck className="w-3 h-3" />
                            <span>Support Djélia</span>
                          </span>
                        )}
                        {msg.senderRole === 'user' && (
                          <span className="text-[10px] font-medium text-[#8A90A0]">{msg.senderName}</span>
                        )}
                        <span className="text-[10px] font-mono text-[#737373]">{formatTime(msg.createdAt)}</span>
                      </div>

                      <div
                        className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-xs leading-relaxed space-y-2.5 ${
                          isMine
                            ? 'bg-white/[0.1] border border-white/[0.12] text-white'
                            : 'bg-[#0D0F14] border border-[#E2BD6B]/25 text-white/95'
                        }`}
                      >
                        {msg.text && <p className="whitespace-pre-wrap break-words">{renderRichText(msg.text)}</p>}

                        {msg.attachments.length > 0 && (
                          <div className="space-y-2 pt-1">
                            {msg.attachments.map((att, idx) => {
                              const isImg = IMAGE_EXT.test(att.name) || att.type?.startsWith('image/');
                              const isAudio = AUDIO_EXT.test(att.name) || att.type?.startsWith('audio/');
                              if (isImg) {
                                return (
                                  <a
                                    key={idx}
                                    href={att.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block rounded-xl overflow-hidden border border-white/[0.1] max-w-xs"
                                  >
                                    <img src={att.url} alt={att.name} className="max-h-56 w-auto object-cover" />
                                  </a>
                                );
                              }
                              if (isAudio) {
                                return (
                                  <div key={idx} className="rounded-xl bg-[#050608] border border-white/[0.08] p-2.5 space-y-1.5">
                                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#8A90A0]">
                                      <span className="truncate">{att.name}</span>
                                      <a href={att.url} target="_blank" rel="noopener noreferrer" className="text-[#E2BD6B] hover:underline shrink-0">
                                        Ouvrir
                                      </a>
                                    </div>
                                    <audio controls src={att.url} className="w-full h-8" />
                                  </div>
                                );
                              }
                              return (
                                <a
                                  key={idx}
                                  href={att.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center justify-between gap-3 rounded-xl bg-[#050608] border border-white/[0.08] px-3 py-2 text-[11px] text-white hover:border-[#E2BD6B]/40 transition-colors"
                                >
                                  <span className="inline-flex items-center gap-2 min-w-0">
                                    <FileText className="w-3.5 h-3.5 text-[#E2BD6B] shrink-0" />
                                    <span className="truncate">{att.name}</span>
                                  </span>
                                  <span className="text-[10px] font-mono text-[#737373] shrink-0">
                                    {formatSize(att.size) || 'Télécharger'}
                                  </span>
                                </a>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={threadEndRef} />
              </div>

              {/* Zone de réponse */}
              {selectedTicket.status === 'closed' ? (
                <div className="p-4 border-t border-white/[0.06] bg-[#08090C] flex items-center justify-between gap-3">
                  <span className="text-xs text-[#8A90A0] inline-flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#10D98E]" />
                    Ce ticket est fermé. Rouvrez-le si vous souhaitez ajouter un message.
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleClose}
                    className="px-3.5 py-1.5 rounded-full bg-white text-black text-xs font-semibold hover:bg-white/90 cursor-pointer shrink-0"
                  >
                    Rouvrir
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSendReply} className="p-3.5 sm:p-4 border-t border-white/[0.06] bg-[#08090C] space-y-2.5">
                  {replyAttachments.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {replyAttachments.map((att, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/[0.1] text-[11px] text-white"
                        >
                          <Paperclip className="w-3 h-3 text-[#E2BD6B]" />
                          <span className="max-w-[160px] truncate">{att.name}</span>
                          <button
                            type="button"
                            onClick={() => setReplyAttachments((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-[#8A90A0] hover:text-white cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-end gap-2">
                    <input
                      ref={replyFileRef}
                      type="file"
                      multiple
                      accept="image/*,audio/*,video/mp4,application/pdf,.doc,.docx,.txt"
                      className="hidden"
                      onChange={(e: ChangeEvent<HTMLInputElement>) => {
                        void handleUploadFiles(e.target.files, 'reply');
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      disabled={uploadingReply}
                      onClick={() => replyFileRef.current?.click()}
                      title="Joindre un fichier (image, audio, PDF, vidéo)"
                      className="p-2.5 rounded-2xl border border-white/[0.08] bg-[#0D0F14] text-[#8A90A0] hover:text-white transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                    >
                      {uploadingReply ? <Loader2 className="w-4 h-4 animate-spin" /> : <Paperclip className="w-4 h-4" />}
                    </button>

                    <textarea
                      rows={2}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Écrivez votre message ou collez un lien…"
                      className="flex-1 px-3.5 py-2.5 rounded-2xl bg-[#050608] border border-white/[0.08] text-xs text-white placeholder:text-[#737373] focus:outline-none focus:border-[#E2BD6B]/60 resize-none"
                    />

                    <button
                      type="submit"
                      disabled={sendingReply || (!replyText.trim() && replyAttachments.length === 0)}
                      className="px-4 py-2.5 rounded-2xl bg-white text-black text-xs font-semibold hover:bg-white/90 transition-colors inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-40"
                    >
                      {sendingReply ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      <span className="hidden sm:inline">Envoyer</span>
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>

      {/* Modale de création de ticket */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl border border-white/[0.1] bg-[#0D0F14] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-white">Ouvrir un ticket support</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-xl text-[#8A90A0] hover:text-white hover:bg-white/[0.06] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTicket} className="space-y-3.5">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#8A90A0]">Catégorie</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#050608] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-[#E2BD6B]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#8A90A0]">Sujet *</label>
                <input
                  type="text"
                  required
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  placeholder="Ex : Problème de recharge, question sur mon audio…"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#050608] border border-white/[0.1] text-xs text-white placeholder:text-[#737373] focus:outline-none focus:border-[#E2BD6B]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#8A90A0]">Message & Liens</label>
                <textarea
                  rows={4}
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Décrivez votre besoin en détail. Vous pouvez coller des liens (https://...) et joindre des fichiers ci-dessous."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#050608] border border-white/[0.1] text-xs text-white placeholder:text-[#737373] focus:outline-none focus:border-[#E2BD6B] resize-none"
                />
              </div>

              <div className="space-y-2">
                <input
                  ref={newFileRef}
                  type="file"
                  multiple
                  accept="image/*,audio/*,video/mp4,application/pdf,.doc,.docx,.txt"
                  className="hidden"
                  onChange={(e: ChangeEvent<HTMLInputElement>) => {
                    void handleUploadFiles(e.target.files, 'new');
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={uploadingNew}
                  onClick={() => newFileRef.current?.click()}
                  className="px-3.5 py-2 rounded-xl border border-white/[0.1] bg-[#050608] text-xs text-white hover:border-[#E2BD6B]/50 transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {uploadingNew ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Paperclip className="w-3.5 h-3.5 text-[#E2BD6B]" />}
                  <span>{uploadingNew ? 'Téléversement…' : 'Joindre des fichiers (16 Mo max)'}</span>
                </button>

                {newAttachments.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {newAttachments.map((att, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/[0.1] text-[11px] text-white"
                      >
                        <span className="max-w-[180px] truncate">{att.name}</span>
                        <button
                          type="button"
                          onClick={() => setNewAttachments((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-[#8A90A0] hover:text-white cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-full border border-white/[0.1] text-xs text-[#8A90A0] hover:text-white cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={creating || !newSubject.trim() || (!newMessage.trim() && newAttachments.length === 0)}
                  className="px-5 py-2 rounded-full bg-white text-black text-xs font-semibold hover:bg-white/90 transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                >
                  {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>Envoyer le ticket</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
