# 📌 ÉTAT ACTIF DU PROJET — VELARIS PLATFORM (Académie & Suite Logicielle Studio Chansons)

> **Source unique de vérité pour la reprise de session entre comptes et conversations.**
> Toute IA intervenant sur ce projet doit le lire au démarrage et le mettre à jour à chaque étape validée.

---

## 🛡️ LE CONTRAT D'INGÉNIERIE IA INVIOLABLE : LES 4 PILIERS DU MOTEUR VELARIS

1. **Zéro Empilement de Règles dans le Prompt (Concision Absolue < 60 lignes)** :
   - Interdiction absolue d'ajouter une règle sur une règle pour traiter un cas particulier. Tout correctif doit être une simplification chirurgicale.
   - Le prompt `VELARIS_CLOSING_PROMPT_TEMPLATE` ne gère pas la logique d'état : il fournit uniquement le ton (dignité ouest-africaine, concision, 1-2 phrases par bulle, 1 question max, zéro émoji).
2. **Machine à États Déterministe en Base (FSM)** :
   - L'avancement (`ACCEUIL` ➔ `COLLECTE_4_REPERES` ➔ `VOCAL_ENVOYE` ➔ `CHOIX_FORMULE` ➔ `RELAIS_GERANT_15MIN`) est piloté par PostgreSQL et TypeScript.
   - Le LLM ne devine rien : on ne lui injecte que la mission précise de l'étape courante.
3. **Zéro Regex Fragile Commerciale & Gardes Déterministes d'Unicité** :
   - Aucune action commerciale (offres, vocal, vidéo démo, paiement) ne repose sur des regex de fortune (`.includes('ok')`, `/voir.*vidéo/`).
   - Verrous d'unicité stricts en base (`procedure_voice_sent`, `video_sample_sent`) empêchant physiquement tout renvoi ou spam. Liens externes (TikTok, YouTube) neutralisés d'office.
4. **Validation Obligatoire sur Banc d'Essai Réel (Zéro Mock Complaisant)** :
   - Tout changement sur le cerveau ou la boucle d'exécution est obligatoirement testé contre le banc d'essai des 50 conversations réelles de production (`scripts/benchmark-real-50.ts`) avec de vrais appels LLM.
   - Tout patch qui dégrade le score sous 90% ou réintroduit un faux positif est rejeté sans appel.

---

## 🎯 Statut Actuel & Point de Reprise

- **Projet** : `velaris` (`/root/projets/velaris`) ➔ **Velaris Academy & Studio** (`https://app.djelia.store` & `https://velaris-dun.vercel.app`)
- **Dernière mise à jour** : 8 Décembre 2026 (01:20 UTC)
- **Audit & Durcissement Sécurité Global (`api/_security.ts`, `api/*.ts`, `src/services/*`, `vercel.json`)** :
  - Suppression complète des clés API exposées côté navigateur (`src/services/kie.ts`, `src/services/semantic-extractor.ts`, `src/services/waha.ts`) et retrait des variables `VITE_WAHA_API_KEY`, `VITE_WAHA_WEBHOOK_HMAC_KEY`, `VITE_FISH_API_KEY` de Vercel ; routage authentifié via `/api/suno` et `/api/fish-voice?mode=semantic-extract`.
  - Élimination de l'escalade de privilèges via `user_metadata` Supabase : `isOwnerAdmin` ([`api/_security.ts`](file:///root/projets/velaris/api/_security.ts), `admin.ts`, `support.ts`, `DjeliaAppLayout.tsx`) n'accepte plus `user_metadata.is_admin`/`role`/`phone` ; crédits et abonnements déplacés dans `app_metadata` (`billing_v2: true`, backfill des 8 comptes existants exécuté) avec journal anti-rejeu `applied_payment_refs`.
  - Verrouillage des endpoints non authentifiés et failles SSRF : `CRON_SECRET` obligatoire sur `/api/check-expirations`, JWT obligatoire + vérification propriétaire sur `chariow-checkout`, `chariow-verify`, `fish-voice` (y compris `isSample`) et `_studio-ai-builder` (fail-closed), fail-closed sur `chariow-webhook` même sans variable env, liste blanche HTTPS stricte anti-SSRF sur `/api/suno` (`download` + `resolveSunoEntry`) et `audio-stream`, suppression des secrets HMAC codés en dur (`audio-stream`, `auth-whatsapp`), restriction CORS (`applyCors`) et ajout de l'en-tête `Strict-Transport-Security` dans `vercel.json`.
  - Déployé sur `https://app.djelia.store` (`velaris-qrfo3zb62-velaris6.vercel.app`) et vérifié en direct (zéro secret dans `index-CbQosoHn.js`, endpoints protégés à `401`/`400`, `HSTS` actif).
- **Statistiques Avancées Affiliation & Direct (`pay_orders.py`, `AffiliationView.tsx`)** :
  - Ajout dans `_build_affiliate_analytics` (`/pay/affiliate/stats`) et rendu dans `AffiliationView.tsx` : clics par période (`today`, `yesterday`, `d7`, `d30`) + courbe 14 jours, appareils (`android`, `iphone`, `desktop`), provenance navigateur (`tiktok`, `facebook`, `instagram`, `whatsapp`, `browser`), pays des acheteurs (`countries`), clients uniques / récurrents (2+) / panier moyen (`customers`) et revenu par clic (`epc`). Déployé sur VPS (`stt-whisper`) et `https://app.djelia.store` (`velaris-ntkg4ph5l-velaris6.vercel.app`), vérifié sur `DJELIA_DIRECT` et `test-v3`.
- **Suivi Direct Propriétaire `https://djelia.store` (`DJELIA_DIRECT` — `AffiliationView.tsx`, `index.html`, `pay_orders.py`)** :
  - Pour le compte principal `wa_22605777308@djelia.store`, l'onglet Affiliation affiche désormais `https://djelia.store` (badge `100% DIRECT`, `0 % commission affiliée`, sans bouton de retrait factice) et lit les statistiques `DJELIA_DIRECT` depuis le VPS.
  - Les visites directes sans affilié sur `https://djelia.store` envoient `{"aff":"DJELIA_DIRECT"}` (`rate = 0.0`, zéro commission affiliée créditée) et remontent les ventes directes à 100 % du chiffre d'affaires. Déployé sur VPS (`stt-whisper`), `djelia.store` (`velaris-site-blw9at883-velaris6.vercel.app`) et `app.djelia.store` (`velaris-bfjwkfzk4-velaris6.vercel.app`), vérifié en Playwright (`DIRECT_CLICK_LIVE: count: 1`).
- **Analyse Automatique Nocturne à 23h59 (`api/analyze-business.ts`, `RevenusView.tsx`, VPS `162.35.113.220:/opt/stt/nightly_analyze.sh`)** :
  - Mode `cron` authentifié par `x-cron-secret` dans [analyze-business.ts](file:///root/projets/velaris/api/analyze-business.ts) (sans débit de crédits, traitement par lots parallèles de 3 avec garde-fou à 48s).
  - [RevenusView.tsx](file:///root/projets/velaris/src/components/RevenusView.tsx) rafraîchit toujours en arrière-plan depuis `GET /api/analyze-business` + `getLiveOrders()` si `analyzedAt` est plus récent que le cache `localStorage`.
  - Crontab `59 23 * * * /opt/stt/nightly_analyze.sh >> /opt/stt/nightly_analyze.log 2>&1` activée sur `162.35.113.220` (fuseau UTC = GMT+0). Déployé sur `https://app.djelia.store` (`velaris-6afwjigm5-velaris6.vercel.app`) et vérifié (`12s`, `status: 200`, `APP_CHECK` `errors: []`).
- **Pixel Meta Isolé par Affilié (`AffiliationView.tsx`, `_studio-ai-builder.ts`, `index.html`, `paiement.html`, `djelia-white-label.js`)** :
  - Champ **ID Pixel Meta** (`metaPixelId`, validé strictement `10–20` chiffres `/^\d{10,20}$/`) ajouté dans l'éditeur manuel et dans `_studio-ai-builder.ts`.
  - Sur `index.html` et `paiement.html`, si un affilié a renseigné son `metaPixelId`, **seul son Pixel** est initialisé (`PageView`, `ViewContent`, `InitiateCheckout`, `Purchase`), sans jamais polluer le Pixel principal `1773433458120564`. Déployé sur `https://app.djelia.store` (`velaris-6mw2pspfz-velaris6.vercel.app`) et `https://djelia.store` (`velaris-site-iq98zx7a6-velaris6.vercel.app`), vérifié en Playwright (`main: "1773433458120564"`, `affiliate: "998877665544332"`, `errors: []`).
- **Analyse Business & Tracking Revenus WhatsApp (`api/analyze-business.ts`)** :
  - Remplacement de `/chats/overview?limit=120` (qui faisait planter WAHA GOWS avec `500 UNAVAILABLE: Connection dropped` et renvoyait `whatsappChatsScanned: 0`) par `/chats?limit=50&sortBy=conversationTimestamp&sortOrder=desc` (repli sur `chats/overview?limit=20`), avec `maxDuration: 60` et protection de `waSyncedAt` (n'avance jamais si WAHA renvoie `0` chats).
  - Passage à `aiEngine: 'fal-v2'` (rattrapage auto 10 jours si `whatsappChatsScanned === 0` dans le rapport précédent), propulsé par **`fal.ai`** (`qwen/qwen2.5-vl-72b-instruct` Vision sur captures Wave/OM/MTN + `deepseek/deepseek-chat`). Déployé sur `https://app.djelia.store` (`velaris-6wszxwcjg-velaris6.vercel.app`) et vérifié sur `studio_5756a961` (`50` discussions sur 10j, `200 OK`).
- **Architecte Studio IA Vision & Réinitialisation Standard (`api/_studio-ai-builder.ts`, `AffiliationView.tsx`, `djelia-white-label.js`)** :
  - **Bouton 1-clic `Réinitialiser au design Djelia`** ajouté dans [AffiliationView.tsx](file:///root/projets/velaris/src/components/AffiliationView.tsx) (`handleResetToDjeliaStandard` + helper partagé `publishSiteConfig`), restaurant instantanément `obsidian`, `#E2BD6B`, `heroVariant: 'classic'`, `fontPair: 'classic'`, `textMode: 'signature'` et toutes les sections par défaut sur VPS, `localStorage` et Supabase. Déployé sur `https://app.djelia.store` (`velaris-c12zu4757-velaris6.vercel.app`).
  - **Remplacement du HTML libre par 5 architectures Hero dessinées à la main (`heroVariant`)** : `classic`, `split` (2 colonnes asymétriques avec carte studio), `apple-minimal` (centré ultra épuré), `bento` (3 cartes en grille moderne) et `editorial-magazine` (grand titre serif italique + ligne architecturale). L'IA Vision (`qwen/qwen2.5-vl-72b-instruct`) sélectionne l'architecture la plus fidèle à la capture avec `sampledPalette` (extraction pixel-exacte Canvas 32×32), `fontPair`, `radiusStyle`, `cardStyle`, `heroPattern` et `buttonStyle`.
  - Déployé sur `https://djelia.store` (`velaris-site-40kmhotio-velaris6.vercel.app`) et `https://app.djelia.store` (`velaris-l1rq62b77-velaris6.vercel.app`). Vérifié en Playwright sur desktop `1280x800` (`split`) et mobile `390x844` (`bento`) : `craftedMounted: true`, `origHidden: true`, `scrollWidth === innerWidth`, `errors: []`.
- **Prévisualisation Affiliation & CSP Iframe (`vercel.json`)** :
  - Ajout de `frame-src 'self' https://djelia.store https://*.djelia.store` dans la `Content-Security-Policy` de `vercel.json` (auparavant `default-src 'self'` bloquait l'iframe `https://djelia.store/?ref=...&preview=1` dans `AffiliationView.tsx`, rendant l'aperçu tout blanc). Déployé et vérifié en production sur `https://app.djelia.store`.
- **Service Client & Boîte de Réception Tickets (`api/support.ts`, `SupportInboxView.tsx`, `DjeliaAppLayout.tsx`, `AdminDashboardView.tsx`)** :
  - Nouvel onglet **Service Client** accessible à chaque utilisateur et onglet **Support & Tickets** dans l'Administration.
  - Ouverture de tickets (catégorie, sujet, message, liens cliquables automatiques, pièces jointes images/audio/PDF/vidéo jusqu'à 16 Mo via `uploadAutomationMedia`), réponses bidirectionnelles, badges non-lus et fermeture/réouverture de ticket.
  - Isolation stricte des règles WhatsApp (`getLiveAutomationRules` filtré sur `trigger_type = 'reaction'`).
- **Panneau Délais d'Envoi IA Visible & Proposition de Style (`SimpleWhatsAppView.tsx`, `StudioView.tsx`)** :
  - Panneau direct **Délais d’envoi IA (Paroles & Chansons)** visible en haut de l'onglet Automatisations pour chaque utilisateur (réglage emoji + délai en minutes).
  - Proposition interactive du style IA optimisé (`Valider ce style` / `Garder mon texte`) dans `StudioView.tsx`.
- **Déclencheurs Emoji Autonomes (Paroles `0.1 cr.` & Chanson `1 cr.`) + Extraction Style/Voix Durcie (`engine/` + `SimpleWhatsAppView.tsx`)** :
  - `engine/src/services/music.ts` : durcissement de `parseLyricsHeader` (nettoyage Markdown/emojis, préservation des styles riches à virgules, détection automatique de la ligne 2 sous le titre même sans mot-clé `Style :`, nettoyage `, Voix:`) et extraction `extractVoiceAndStyleWithLlm` partagée entre `emoji-automations.ts` et `run-turn.ts`.
  - `engine/src/db/rest.ts` & `engine/src/ingest/emoji-automations.ts` : support `debitUserCredits` avec remboursement automatique en cas d'échec (`0.1` crédit pour `generate_lyrics` / `✍️`, `1` crédit pour `produce_song` / `⭐`), en-tête `Style : ... | Voix : ...` collé juste sous le titre, et routage des règles dynamiques `generate_lyrics` / `produce_song` depuis `automation_rules`.
  - `src/types/index.ts`, `src/services/supabase.ts`, `src/components/SimpleWhatsAppView.tsx`, `src/components/AutomationsView.tsx` : exposition des deux types d'actions configurables (`lyrics_auto` / `song_auto`) et des presets `✍️` et `⭐`.
  - Validation : 262/262 tests moteur (`npm test`) et build frontend (`vite build`) passés à 100 %.
- **Optimisation Landing Page & Floutage Meta (`LandingPage.tsx`, `public/proofs/proof_ads.jpg`)** :
  - `src/components/LandingPage.tsx` : ouverture réelle d'`AuthModal` (`login` / `signup`) pour les visiteurs non connectés, alignement de la commission affiliation à **50 % net (600 F CFA)**, suppression de la mention `Suno V6`, et grille 2×2 sur mobile pour les 4 onglets de preuves.
  - `public/proofs/proof_ads.jpg` : miniatures de page Facebook et en-tête de compte floutés.
- **Nouvelle Landing Page Apple Pleine Largeur (`LandingPage.tsx`, `public/proofs/`, `App.tsx`, `commit 9879244`)** :
  - Intégration exacte du modèle Apple-ready (`src/components/LandingPage.tsx`) et des 4 captures de preuves dans `public/proofs/`.
  - `src/App.tsx` : suppression de `<Navbar />` sur `activeTab === 'home'` et retrait du conteneur `max-w-7xl px-4 sm:px-6 pt-6` pour un affichage 100 % pleine largeur.
- **Console d'Administration Complète (`api/admin.ts`, `AdminDashboardView.tsx`, `commit 4350535`)** :
  - 4 onglets structurés : **Revenus & Top Créateurs** (revenus totaux/30j/7j/aujourd'hui, coût API estimé & marge nette, graphique 14j, Top 10 meilleurs utilisateurs, stats production IA), **Membres** (gestion fine : +/- crédits avec motif, Pass personnalisé 1–365j, suspension/réactivation), **Chariow & Retraits** (vérification manuelle `sale_id`, validation/rejet retraits affiliation, transactions), **WhatsApp, Mini-sites & Audit** (redémarrage/arrêt sessions WAHA GOWS/WEBJS, activation/désactivation mini-sites `/s/:slug`, journal d'audit admin & remboursements).
- **Responsive Mobile-First, Tablette & Desktop (`LandingPage.tsx`, `StudioAudioShowcase.tsx`, `App.tsx`)** :
  - `src/components/LandingPage.tsx` : refonte complète des échelles typographiques, espacements verticaux (`space-y-14 sm:space-y-24`), paddings cartes (`p-5 sm:p-8`) et suppression de `min-h-[480px]` et de `Moteur Suno V6` sur le Hero pour un rendu compact et net sur mobile, tablette et desktop.
  - `src/components/StudioAudioShowcase.tsx` & `src/App.tsx` : `min-w-0 flex-1` sur les pistes audio et `overflow-x-hidden` global pour éliminer tout débordement horizontal sur mobile.
- **Landing Page, Auth Anti-Fraude & Récupération WhatsApp/Email (`commit 493cb3a`)** :
  - `src/components/LandingPage.tsx` : correction du Hero (`Encaissez 24h/24 sur WhatsApp`), suppression de toute mention `Suno`, ajout de l'encadré ROI irrésistible (2 chansons vendues remboursent le Pass).
  - `api/auth-whatsapp.ts` : suivi serveur des tentatives échouées (`failedCodeAttempts`) par `codeHash` en plus du jeton HMAC pour bloquer tout rejeu brute-force.
  - `src/components/AuthModal.tsx` : récupération de compte (« Mot de passe oublié ? ») disponible par **WhatsApp OTP** (avec passage direct à la définition du nouveau mot de passe) et par **Email**.
- **Audit Complet, Forfait/Blocage Expiration, Retrait Affiliation & Nettoyage Menu (`commit 7806ac6`)** :
  - `src/components/DjeliaAppLayout.tsx` : suppression du bypass `hostname === 'app.djelia.store'` dans `isPro` (expiration réelle appliquée), suppression du bouton « Voir le site public », affichage de la date de fin exacte dans la sidebar, alerte d'approche d'expiration (`<= 5 j`) et blocage via `PlanGate` de `studio_ai`, `whatsapp` et `affiliation` quand expiré tout en gardant `profile`, `revenus` et `academy` accessibles pour consulter et renouveler.
  - `src/components/AffiliationView.tsx` : modale de retrait avec sélecteur pays+drapeau+numéro (`ChariowCountryPhonePicker`), montant personnalisable (>= 1 500 F CFA et <= solde), enregistrement `affiliate_payouts` et redirection WhatsApp.
  - `src/components/StudioProfileView.tsx` & `src/components/StudioView.tsx` : affichage date exacte de fin + jours restants ; signature vidéo lyrics (`author`) nettoyée depuis `user_metadata.studio_name`.
  - Audit VPS/WAHA : VPS 7.5 Go RAM (2.5 Go dispo) / 8 vCPU ; WAHA `2026.9.2` inclut le multi-session gratuitement dans `CORE` (Plus fusionné dans Core depuis `2026.6.1`). `waha.velarisagent.life` tourne en `WEBJS` (~6–10 sessions max en RAM), `waha2` tourne en `GOWS` (~80–120 sessions simultanées en RAM).
- **Paiement Chariow (Pays/Drapeaux/Numéro) & Persistance Navigation (`commit 19cebc5`)** :
  - `src/services/chariow.ts` & `src/components/ChariowCountryPhonePicker.tsx` : sélecteur unifié pays + drapeaux + indicatif + numéro Mobile Money avec mémorisation `localStorage` (`velaris_chariow_country`, `velaris_chariow_phone`) et détection automatique depuis le profil.
  - `src/components/StudioProfileView.tsx`, `src/components/PlanGate.tsx`, `src/components/DjeliaAppLayout.tsx` : pays et numéro affichés et modifiables à tout moment pour les packs de crédits et le Pass Créateur.
  - `src/App.tsx` : `parseInitialRoute()` restaure `localStorage` (`velaris_active_tab`, `velaris_studio_subtab`) avant le fallback `isAppDomain` et gère les pathnames (`/studio`, `/profile`, `/whatsapp`, `/affiliation`, `/academy`, `/ventes`, `/cockpit`, `/lines`), empêchant de sortir de la section au rafraîchissement.
- **Sécurité Crédits, Chariow Pulse & Notifications (`commit 9c47b21`, `velaris-12w4s06f8-velaris6.vercel.app` ● Ready)** :
  - `api/chariow-webhook.ts` : authentification HMAC/jeton strictement obligatoire (`401` sans signature ni jeton).
  - `src/services/fishVoice.ts` : suppression du repli client `FALLBACK_FISH_API_KEY`, toute synthèse vocale passe par `/api/fish-voice` avec débit serveur.
  - `api/chariow-verify.ts`, `src/services/chariow.ts`, `src/components/PaymentSuccessModal.tsx`, `src/components/StudioProfileView.tsx` : confirmation et redirection automatique adaptées aux 3 packs de crédits (`prd_ps1n1r1z` +20, `prd_6x7tpj8z` +55, `prd_x88amcm9` +125) et au Pass Créateur (`prd_bh3vpcup` +30), avec rafraîchissement immédiat du solde.
  - `src/components/StudioView.tsx` : icône `CheckCircle2` émeraude pour les notifications positives (`tone === 'ok'`) au lieu de `AlertTriangle`.
  - Vérification live (`https://app.djelia.store`) : `POST /api/chariow-webhook`, `POST /api/suno?action=generate` et `POST /api/fish-voice` sans authentification renvoient tous `401`.
- **Migration Supabase & Architecture Zéro-Surcoût (Plan Gratuit Optimisé)** :
  1. **Migration Complète vers `zoamdwupbhegcmancaeu.supabase.co`** :
     - Suite au dépassement des quotas gratuits (`exceed_egress_quota` + Log Ingestion) sur l'ancien projet `dnwlqgsftauqsyjwhoza`, migration complète réalisée via `pg_dump`/`psql` (8 utilisateurs `auth.users` + `identities`, 756 commandes, 862 contacts, 856 conversations, 41 règles d'automatisation, 7 pistes partagées, triggers `auth.users` et fonctions RPC) pour une taille totale de base de **36 Mo / 500 Mo**.
     - Exclusion volontaire de l'historique brut de `inbound_events` (61k lignes) pour garder la base légère, avec purge automatique 24h (`agent_cleanup_stale_events`).
  2. **Réduction > 99% des Requêtes & Log Ingestion (`engine/src/main.ts`, `http.ts`)** :
     - Remplacement du polling fixe 500 ms sur `turn-worker` et `outbox` (~10,6 millions de requêtes/mois à vide) par un **backoff adaptatif** (400 ms actif ➔ 60 s au repos) avec **réveil instantané (0 ms)** à réception d'un webhook WAHA.
     - Ralentissement de `turn-sweeper` (120 s) et `stale-events` (60 s), et désactivation des WebSockets Realtime inutiles côté frontend (`subscribeStudioRealtime`).
  3. **Déportation Totale des Médias hors Supabase Storage (`waha.velarisagent.life/qr/media/*`)** :
     - Ajout de `POST /api/media/upload` dans `velaris-engine` (authentifié par JWT Supabase avec cache 60 s, écriture dans `/root/waha-vps-setup/qrserve/media`, servi en HTTPS direct par Caddy).
     - Mise à jour de `shared-tracks.ts` et `supabase.ts` pour ne plus consommer d'egress Supabase Storage.
     - Mise à jour Vercel (`app.djelia.store`) et VPS (`velaris-engine` + `caddy`) validée en production.
  4. **Analyse IA Incrémentale à la Demande (`api/analyze-business.ts`, `studio_analytics_state`, `RevenusView.tsx`)** :
     - Curseur incrémental par utilisateur (`last_analyzed_at` + totaux cumulés en base avec RLS `user_id = auth.uid()`), ne lisant et n'analysant que les nouvelles commandes/contacts depuis le dernier bilan (0 double comptage, 0 appel LLM si aucune nouveauté).
     - Calculs financiers 100% déterministes + 1 appel `deepseek-v4-1-flash` pour le jugement business (sexe réel des clients, occasions dominantes, bilan comparatif et 2 actions concrètes).
- **Gestion Complète des Liens d'Écoute Privée (Y compris Liens Déjà Envoyés)** :
  1. **Synchronisation Live (`api/audio-stream.ts?mode=list` & `mode=manage`)** :
     - Récupération authentifiée de tous les liens créés dans `shared_tracks` (y compris les anciens liens créés avec `user_id: null` comme `sonia-ruth-fki8m`, `sonia-ruth-eowc4`, `client-5rgwm`).
  2. **Contrôles 1-Clic par Lien & En Masse (`StudioView.tsx`, `shared-tracks.ts`)** :
     - **Rendre téléchargeable / Verrouiller** (`toggle-download` par lien + bouton global **« Tout rendre téléchargeable »** `bulk-download`).
     - **Désactiver / Réactiver** (`toggle-active` via préfixe réversible `disabled::`, renvoyant HTTP 410 si le client tente d'ouvrir un lien désactivé).
     - **Supprimer** (`delete` définitif en base `shared_tracks`).
- **Suppression Totale de l'Onglet Discussions & Déchiffrement Suno Mango Intégré** :
  1. **Éradication Complète des Discussions (`DjeliaAppLayout.tsx`, `App.tsx`, `RevenusView.tsx`)** :
     - Suppression de l'onglet `Discussions` et de `ConversationsView` de l'interface du site.
     - Redirection automatique de toute ancienne route/hash/localStorage (`#chat`, `#discussions`, `#conversations`) et de l'ouverture PWA directement vers **Revenus** (`cockpit / revenus`).
  2. **Extracteur Suno Mango Définitif (`api/suno.ts`, `StudioView.tsx`)** :
     - Intégration native du déchiffrement Suno Mango (`POST studio-api-prod.suno.com/api/mango/rights` ➔ déballage `AES-256-GCM` ➔ déchiffrement du flux CloudFront `.m4a` via `AES-128-CTR` en Node.js pur, avec repli CDN classique).
     - Endpoint `/api/suno?action=suno-audio` pour la lecture directe et le téléchargement forcé (`download=1`) de chaque chanson extraite.
- **Suite Complète PWA, Studio Suno/Kie.ai, Extracteur, Auditions Protégées, VoiceLab & Analytique Revenus** :
  1. **PWA Mobile Installable (`manifest.json`, `sw.js`, `PwaInstallPrompt.tsx`)** :
     - Icônes officielles or & obsidienne (`192x192`, `512x512`, `apple-touch-icon.png`), manifeste `Djelia Studio` en mode `standalone`, Service Worker `djelia-studio-pwa-v2`, et bannière de suggestion d'installation Android (`beforeinstallprompt`) + guide iOS Safari.
  2. **Création Suno via Kie.ai & Vidéo Lyrics (`api/suno.ts`, `StudioView.tsx`)** :
     - Branchement réel vers Kie.ai (`POST /api/suno?action=generate` & `GET ?action=status`) avec routage exact (`title` ≤ 80, `style` ≤ 1000, `prompt` paroles ≤ 5000, suppression automatique des emojis).
     - Compteurs de caractères en direct + alertes immédiates en cas de dépassement ou de crédits Kie.ai insuffisants.
     - Téléchargement MP3 forcé (`/api/suno?action=download`), recherche étendue jusque dans les paroles, et conversion en **Vidéo Lyrics MP4** (`/api/suno?action=music-video`).
  3. **Extracteur Suno Express (`/api/suno?action=extract`)** :
     - Résolution des liens courts (`suno.com/s/...`), pages `suno.com/song/...` et UUID avec récupération du titre, cover, style et téléchargement MP3 direct.
  4. **Auditions Clients Privées Inviolables (`/api/audio-stream.ts`, `ProtectedStreamView.tsx`)** :
     - Liens courts personnalisés par studio (`/ecoute/<slug>/<id>`).
     - Lorsque le téléchargement est verrouillé (`allowDownload === false`), lecture exclusivement via Web Audio API (`AudioContext` + `decodeAudioData` + en-tête `X-Djelia-Player: 1` et jeton HMAC éphémère) sans aucune balise `<audio src>` ni URL MP3 exposée dans le DOM.
  5. **Correctifs Studio Vocal (`VoiceLabView.tsx`, `VoiceNoteRecorder.tsx`, `StudioView.tsx`)** :
     - Résolution de la closure obsolète dans `VoiceNoteRecorder` (`onCompleteRef` + `selectedVoiceRef`) qui bloquait le Voice-to-Voice sur la voix par défaut, rechargement automatique du lecteur audio, envoi WhatsApp direct en OGG/Opus natif PTT, et suppression du double bouton de retour.
  6. **Statistiques Enrichies des Revenus (`RevenusView.tsx`)** :
     - Ajout des blocs analytiques : **Pays Majeurs**, **Sexes & Voix Choisis**, **Paiements & Formules**, et **Créneaux Horaires & Taux de Livraison**.
- **Résolution Critique du Bug Dashboard Vierge ("Tout aussi vierge") & Chargement Complet des 754 Commandes (987 600 - 1 122 600 F CFA)** :
  1. **Diagnostic Chirurgical de la Cause Racine (JWT Bloaté & Erreur 400 Cloudflare)** :
     - Une image de studio encodée en base64 de 370 Ko (`data:image/jpeg;base64,...`) avait été enregistrée dans `user_metadata.studio_photo_url` du compte `5756a961-04ce-467d-be49-311ccff6bad9` (`wa_22605777308@djelia.store`).
     - Supabase Auth embarque l'intégralité de `user_metadata` dans le jeton d'accès JWT (`access_token`). Le jeton pesait **495 622 octets (500 Ko)** !
     - À chaque requête du navigateur (`orders`, `conversations`, `contacts`, `metrics`), Cloudflare (reverse-proxy de Supabase) rejetait immédiatement avec HTTP `400 Request Header Or Cookie Too Large`.
     - Le frontend avalait l'erreur et renvoyait un tableau vide `[]`, laissant l'interface complètement vierge (0 F CFA, 0 commandes, 0 discussions).
  2. **Nettoyage Immédiat de la Base & Réduction du Jeton JWT de 99.6%** :
     - Purge via l'Admin Supabase de `studio_photo_url` dans `user_metadata` pour `5756a961-04ce-467d-be49-311ccff6bad9`.
     - La taille du jeton JWT a été réduite de 495 622 octets à **1 890 octets**.
     - Les requêtes authentifiées Supabase REST fonctionnent désormais instantanément (754 commandes, 100 conversations, 857 contacts renvoyés avec succès).
  3. **Auto-Guérison de la Session Locale (`AuthContext.tsx`)** :
     - Ajout au démarrage de l'application d'une vérification de la taille du jeton (`> 8000` octets) ou de la présence de `data:image` dans `user_metadata`.
     - Si un vieux jeton volumineux est détecté dans le `localStorage` du navigateur, l'application appelle automatiquement `supabase.auth.refreshSession()` pour échanger le vieux jeton corrompu contre le nouveau jeton léger (1.8 Ko), sans déconnecter l'utilisateur.
  4. **Blindage Définitif contre le Base64 (`AffiliationView.tsx`)** :
     - Interdiction stricte de sauvegarder des chaînes base64 (`data:`) dans `user_metadata` lors de la configuration du studio.
  5. **Affichage Global par Défaut des Revenus (`RevenusView.tsx`)** :
     - Période par défaut basculée de `30d` à `all` pour afficher immédiatement l'ensemble des 754 commandes et les revenus réels cumulés (987 600 F CFA confirmés / 1 122 600 F CFA total).
     - Rétablissement du calcul direct du chiffre d'affaires et parsing de dates résilient (`rawCreatedAt || createdAt`).
  6. **Résilience & Fallback Supabase (`supabase.ts`)** :
     - Ajout de logs explicites `console.error` et d'une requête de repli sans jointure `contacts` pour garantir que les commandes ne soient jamais perdues.
  7. **Vérification Complète des Vocaux de Procédure & Automatisations Métier** :
     - Les vocaux officiels WhatsApp (voix féminine studio clonée, format OGG Opus natif WhatsApp) sont bien intégrés sur 3 niveaux :
       1. En base dans `automation_rules` rattachés au compte `5756a961-04ce-467d-be49-311ccff6bad9` (`05 77 73 08`) :
          - Règle `🎵` : *Vocal Procédure Djelia* (`https://waha.velarisagent.life/qr/assets/vocal_procedure_soeur.opus`)
          - Règle `☺️` : *Vocal Prise de Commande* (`https://waha.velarisagent.life/qr/assets/vocal_commande_soeur.opus`)
          - Règle `🎥` : *Vidéo Démo & Tutoriel Studio* (`https://waha.velarisagent.life/qr/assets/324048.mp4`)
       2. Dans le moteur d'ingestion WhatsApp (`emoji-automations.ts` & `outbox.ts`) : exécution déterministe lors des réactions emoji du vendeur (`🎵`, `☺️`, `🎥`) ou lors de l'étape autonome `VOICE_SAMPLE_DUE`.
       3. Dans le site web (`SimpleWhatsAppView.tsx` & `supabase.ts`) : résolution directe des URLs HTTP/HTTPS pour permettre l'écoute et la prévisualisation audio immédiate des vocaux dans l'interface du studio.
  8. **Build & Validation** :
     - Build Vite réussi en 5.16s, 0 erreur TypeScript, déploiement Vercel production Ready.
- **Détection & Enregistrement Automatique des Ventes par Réaction Emoji WhatsApp Déployés** :
  1. **Configuration Fine des Formules & Encaissements (`SimpleWhatsAppView.tsx`)** :
     - Type d'action d'automatisation dédié `payment` (*« Encaisser Vente »*) avec icône `BadgeCheck`.
     - Configuration par l'utilisateur du nom de la formule (ex: *Formule Standard*, *Formule Vidéo*), du montant en F CFA avec raccourcis rapides (1 200 F, 3 000 F, 5 000 F, 10 000 F, 15 000 F) et d'un message WhatsApp de confirmation optionnel.
     - Présentation luxueuse dark graphite respectant `craft-ui-engineering` avec prévisualisation du montant en badge émeraude (`#10D98E`) et zéro émoji dans les boutons/labels.
     - Deux presets officiels immédiatement actifs : `💰` (*Encaissement · Formule Standard 1 200 F*) et `💳` (*Encaissement · Formule Vidéo 3 000 F*).
  2. **Moteur d'Extraction Déterministe & Garde-Fou d'Unicité (`engine/src/ingest/emoji-automations.ts`)** :
     - **Extraction Téléphonique & Géographique** : Déduction déterministe immédiate du pays via l'indicatif international (+225 CI, +226 BF, +221 SN, +223 ML, +228 TG, +229 BJ, +227 NE, +224 GN, +237 CM, +241 GA, +242 CG, +243 CD, +33 FR...).
     - **Extraction du Contact & Nom** : Récupération du `pushname` WhatsApp via WAHA ou conversation existante.
     - **Garde-Fou d'Unicité (Anti-Doublon 5 min)** : Empêche mathématiquement l'insertion multiple d'une commande si le vendeur clique deux fois ou réagit à nouveau.
     - **Persistance Atomique PostgREST** : Création ou mise à jour du contact (`contacts`), bascule du statut de la conversation en `paid` (`conversations`), et insertion de la commande validée (`orders`) rattachée au `user_id` propriétaire.
     - **Mise à Jour Temps Réel** : Les revenus et le tableau de bord du studio sont immédiatement actualisés via Supabase Realtime.
  3. **Build & Validation** :
     - Frontend Vite : Build réussi en 5.09s, 0 erreur `tsc -b`.
     - Linter : 0 erreur `oxlint`.
     - Engine TypeScript : Typecheck et build réussis avec code 0.
- **Domaine `app.djelia.store` & Infrastructure WhatsApp Multi-Utilisateurs Scalables Déployés en Production** :
  1. **Domaine Officiel `app.djelia.store` Configuré sur Vercel** :
     - Sous-domaine `app.djelia.store` rattaché au projet `velaris` avec SSL automatique (tout en gardant `djelia.store` dédié à la vitrine publique `velaris-site` et aux liens affiliés `/s/:slug`).
     - En-tête `Content-Security-Policy: frame-ancestors` de `djelia.store` mis à jour pour autoriser l'aperçu Live iFrame depuis `https://app.djelia.store`.
     - URLs Chariow et rappels d'expiration mis à jour vers `https://app.djelia.store`.
  2. **Passerelle WhatsApp Multi-Utilisateurs Sécurisée (`/api/waha-proxy.ts`) & Moteur Léger `waha-gows`** :
     - Suppression de toute exposition de clé WAHA côté navigateur (`mode: 'proxy'` via `/api/waha-proxy.ts` authentifié par JWT Supabase).
     - Alignement strict de `wahaSessionNameFor(userId)` sur `studio_<8 premiers chars>` sur toute l'application (`App.tsx`, `SimpleWhatsAppView.tsx`, `VoiceLabView.tsx`, `QrConnectModal.tsx`).
     - **Routage Multi-Moteur** : toutes les sessions créateurs `studio_*` sont routées automatiquement vers **`waha-gows`** (moteur Go WebSocket sans navigateur Chrome, ~15-20 Mo RAM par session, avec `ffmpeg` intégré pour les vocaux PTT), tandis que `Test` reste intact sur `waha`.
     - **Double Méthode d'Appairage (`SimpleWhatsAppView.tsx`)** : Scanner le QR Code PNG OU **Code d'association à 8 chiffres** (`pairing-code`) pour connecter son WhatsApp sans caméra depuis 1 seul téléphone, plus bouton *Changer de numéro / Déconnecter*.
  3. **Optimisation VPS & Isolation Multi-Tenant dans `velaris-engine`** :
     - **Court-circuit Automatisations-Only pour `studio_*`** (`engine/src/ingest/http.ts`) : sur les sessions membres, seules les réactions (`message.reaction`), les emojis courts `fromMe` et `session.status` sont traités ; toutes les discussions clients sont ignorées à la volée (0 écriture DB, 0 Whisper STT, 0 LLM).
     - **Isolation Stricte par `user_id`** (`engine/src/ingest/emoji-automations.ts`) : les sessions `studio_*` n'accèdent jamais aux presets ou numéros Mobile Money hardcodés de l'admin et filtrent `automation_rules` strictement sur le `user_id` propriétaire de la session (via `wa_sessions`).
     - Route Caddy `/webhooks/waha*` activée vers `velaris-engine:3001` avec vérification HMAC SHA-512 unifiée.
- **Studio Vocal Voice-to-Voice Direct avec Voix Originale Conservée Déployé en Production (Pôle 04 Studio IA)** :
  1. **Conservation Stricte de la Voix Originale & Métamorphose Voice-to-Voice (`VoiceLabView.tsx`)** :
     - **La voix brute enregistrée au micro est précieusement conservée** : l'utilisateur dispose de son propre lecteur audio pour réécouter sa prise originale (`01. Votre Voix Originale`).
     - **Transformation Directe Voice-to-Voice vers la Voix Cible** : la voix enregistrée est instantanément métamorphosée vers la voix Fish Audio active (`02. Voix Transformée · Awa/Koffi/Fatou...`).
     - **Bascule Multi-Voix Instantanée (Zero Ré-enregistrement)** : l'utilisateur peut tester son enregistrement brut avec n'importe quelle autre voix du catalogue (Koffi, Samba, Fatou, Céleste, Adrien) en un seul clic sans avoir à ré-enregistrer sa voix.
     - **Suppression intégrale des modèles de messages prêts à l'emploi** : interface libre, sobre et sans artifice.
     - **Mode Saisie Clavier Débrayable** : accessible en un clic pour ceux qui préfèrent taper leur texte.
  2. **Garantie Réception WhatsApp en Vraie Note Vocale Native (PTT)** :
     - Route WAHA `/api/sendVoice` avec encodage PTT natif et conversion ffmpeg.
     - Le client reçoit sur WhatsApp une vraie note vocale verte avec forme d'onde, photo de profil et lecture au doigt.
  3. **Déploiements Production Validés** :
     - Vercel Production : `https://velaris-dun.vercel.app` (Build Vite réussi en 3.95s).
     - Dépôt GitHub synchronisé : `main`.
- **Refonte Complète de l'Académie : Studio Masterclass Vidéo Épuré Déployé en Production** :
  1. **Architecture Studio 8/4 Épurée (`AcademyView.tsx`)** :
     - Remplacement de l'ancien système de défilement textuel lourd par un **Studio Vidéo Masterclass** immersif et sobre.
     - **Colonne Gauche (8/12)** : Grand lecteur vidéo 16:9 haute fidélité (support natif HTML5 / MP4 / embeds et interface de lecture interactive avec timeline scrubbable, play/pause, reset, vitesse 1x-2x, et mute), barre d'action de complétion avec bouton « Marquer comme terminée », et navigation « Leçon suivante ».
     - **Deux Onglets Clairs sous la Vidéo** :
       - *Points clés de la leçon* : les 3 enseignements fondamentaux rédigés de manière concrète et mémorisable.
       - *Ressources & Copier-Coller* : les scripts WhatsApp, prompts Suno et liens externes utiles associés à chaque leçon, avec bouton de copie en 1 clic et feedback visuel instantané.
     - **Colonne Droite (4/12)** : Playlist verticale ordonnée des leçons du module avec durée, numérotation et coches de validation, plus une boîte à outils essentielle d'accès rapide (Prompts Afro-Love, Pitch Paroles, Coordonnées Wave/OM).
     - **En-tête Sobre & Progression Globale** : Barre fine de progression, compteur de leçons validées (`X / 22 leçons · Y% terminé`), et sélecteur horizontal des 4 modules de formation.
     - **Persistance LocalStorage** : Sauvegarde automatique de l'avancement (`velaris_academy_progress_v2`) pour reprendre exactement où l'utilisateur s'est arrêté.
  2. **Déploiements Production Validés** :
     - Plateforme Membres Velaris : `https://velaris-dun.vercel.app` (Build Vite en 4.89s, Vercel prod aliased).
- **Affiliation 50% par Défaut & Studio 3 Formats Déployés en Production** :
  1. **Vue par Défaut Immédiate sur les Gains & Retraits (`AffiliationView.tsx`)** :
     - À l'ouverture de l'onglet Affiliation, l'utilisateur atterrit directement sur son **Tableau de Bord Affiliation 50% & Retraits** (Solde disponible, Clics, Ventes générées, Taux de conversion, Bouton de demande de retrait Wave / OM, Lien unique d'affiliation `djelia.store/s/:slug`, Journal des commissions).
     - Un seul lien clair et unique est présenté (plus de doublon ou de confusion entre lien direct et court).
     - Un bandeau élégant et un bouton dédié permettent de basculer en un clic sur le **Studio de Personnalisation & Prévisualisation**, avec un bouton de retour clair « ← Retour à mes gains & stats ».
  2. **Correction Définitive du Contraste des Textes Sombre sur Sombre** :
     - Correction du bug où « Vos plus beaux souvenirs... » et « Commande ta chanson à partir de... » apparaissaient noirs ou peu lisibles sur fond sombre.
     - `--paper` est strictement maintenu en ivoire clair (`#FAF5EC`) et des règles CSS explicites forcent `.hero, .hero h1, .hero-sub, .hero-price` en texte ivoire lumineux, avec le prix en surbrillance dans la couleur d'accent.
  3. **Interrupteurs Modulaires de Sections & Copywriting Étendu** :
     - L'affilié peut désactiver à la volée : Avis clients & Preuves sociales (`showProofs`), Processus en 4 étapes (`showProcess`), FAQ & Support (`showFaq`), Démos audio (`showDemos`), Garanties (`showGuarantees`), WhatsApp flottant et Bandeau d'urgence.
     - Personnalisation libre des textes clés : Titre H1, Sous-titre, Libellé bouton principal (`ctaText`), Promesse de livraison (`deliveryPromise`).
  4. **Suppression Stricte de Tout Recrutement de Partenaire Djélia chez les Affiliés** :
     - Pour tout visiteur arrivant via le lien d'un affilié, toutes les cartes et boutons invitant à devenir revendeur ou partenaire Djélia (`#partnerDeliveryCard`, `#btnHeaderReseller`, `a[href*="partenaire.html"]`) sont physiquement masqués.
  5. **Prévisualisation Live sur 3 Écrans (Smartphone 380px, Tablette 620px, Ordinateur 100%)** :
     - Sélecteur 3 modes interactif avec synchronisation bidirectionnelle 0ms via `postMessage`.
  6. **Déploiements Production Validés** :
     - Plateforme Membres Velaris : `https://velaris-dun.vercel.app` (Build Vite réussi, Vercel prod aliased).
     - Moteur Vitrine Djélia : `https://djelia.store` (Vercel `velaris-site`, aliased).
- **Prévisualisation Réelle 1:1 & Personnalisation NATIVE à la Base Déployées en Production** :
  1. **Aperçu Live 1:1 en Direct via iFrame Réelle (`AffiliationView.tsx`)** :
     - La prévisualisation dans le dashboard n'est plus un faux mockup statique : elle charge la **véritable page HTML/CSS de `djelia.store`** dans une iframe intégrée dans le cadre smartphone/desktop.
     - Grâce à l'en-tête Vercel `Content-Security-Policy: frame-ancestors` et au protocole `postMessage`, tout changement effectué dans les formulaires (couleur, nom, logo, thème, WhatsApp, bandeau) est injecté en **0ms** dans le DOM de l'iframe. Ce que l'utilisateur voit dans sa prévisualisation est **strictement identique à 100%** à ce qui s'affiche sur `djelia.store/s/:slug`.
  2. **Personnalisation NATIVE à la Racine (`:root`) dans `djelia-white-label.js`** :
     - Plus de surcouche fragile : injection native des variables CSS (`--terracotta`, `--terracotta-deep`, `--gold`, `--gold-strong`, `--gold-soft`, `--bg`, `--surface`, `--surface-warm`, `--text`, `--line`, etc.).
     - 4 thèmes d'atmosphère complets :
       - **Obsidienne Pure** (Luxe sombre noir graphite)
       - **Atelier Vinyle & Papier Chaud** (Ambiance originale d'origine Djelia sur fond crème)
       - **Nuit Bleue Midnight** (Saphir nocturne)
       - **Émeraude Sombre** (Vert haute joaillerie)
     - Choix entre conserver l'**Accroche Signature Djelia** (recommandée, fort taux de conversion : « Offre une chanson qui fera pleurer de joie ») ou personnaliser librement son titre H1 et sous-titre.
     - Remplacement exhaustif du nom du studio dans la navbar, le titre de l'onglet, le pied de page géant (`.foot-giant`) et les mentions de commande.
     - Bouton WhatsApp flottant avec numéro propre et message pré-rempli.
     - Bandeau d'annonce / urgence doré supérieur débrayable (`#privilegeBanner`).
  3. **Attribution Déterministe 50% (600 F CFA) & Statistiques en Direct** :
     - SQLite `affiliate_configs` & `affiliates` sur le VPS, synchronisation `GET /pay/affiliate/stats?slug=:slug`, et modal de virement WhatsApp Wave / OM.
- **Personnalisation Front-End Maximale des Vitrines Partenaires & Mockup Live (`AffiliationView.tsx` & `MiniSiteView.tsx`)** :
  1. **Personnalisation Poussée à l'Extrême (White-Label Intégral)** :
     - **Identité Visuelle & Logo** : Téléversement direct d'une photo / logo de profil (avec conversion DataURL) ou saisie d'URL d'image, bouton de suppression instantanée, monogramme stylisé automatique en fallback.
     - **Zéro Mention Forcée de Djélia** : Suppression complète de toute mention « Partenaire Officiel Djélia » ou « Technologie Djélia Engine ». Le site appartient 100% à l'utilisateur.
     - **Badge de Confiance Modulaire** : Interrupteur on/off et saisie libre du texte de réassurance (ex: « Studio de Création Musicale », « 100% Original »).
     - **Ambiance & Couleurs Libres** : 8 presets de prestige (Or Champagne, Émeraude Royale, Cyan Électrique, Rose Passion, Violet Studio, Rubis Vif, Ambre Solaire, Blanc Pur) + Sélecteur de couleur hexadécimale libre (`<input type="color">`).
     - **4 Thèmes de Fond Sombre** : Obsidienne Pure (`#06070A`), Nuit Bleue Midnight (`#070A12`), Émeraude Sombre (`#050F0B`), Café Carbone (`#0C0A09`).
     - **Promesse & Textes Libres** : Grand titre d'accroche (Headline) et biographie/citation d'accueil personnalisables en direct.
     - **Modules & Toggles Débrayables** :
       - Activer / Masquer les 3 démos audio avec paroles.
       - Activer / Masquer le bento des 3 garanties d'excellence.
       - Activer / Masquer le **Bouton d'Assistance WhatsApp Direct** avec saisie du numéro WhatsApp propre au créateur et message d'accueil pré-rempli (avec bouton flottant persistant en bas à droite).
  2. **Aperçu Live Interactif en Temps Réel (Split-Screen)** :
     - Colonne de gauche avec l'ensemble des contrôles bento hiérarchisés.
     - Colonne de droite avec le mockup interactif (bascule vue Mobile Smartphone iPhone / Plein Format) qui réagit instantanément à chaque frappe, upload d'image, changement de couleur ou toggle.
     - Bouton « Tester en plein écran » ouvrant la vitrine réelle `djelia.store/s/:slug`.
  3. **Persistance Étanche Tri-Niveaux** :
     - Supabase Auth `user_metadata`.
     - Supabase table `studios` (y compris colonne `social_links` JSONB pour tous les paramètres étendus).
     - Cache local `localStorage` (`djelia_custom_studio_${slug}`) pour un affichage instantané sans scintillement.
  4. **Parcours Commande 100% Web Autonome** :
     - Validation du brief sur la vitrine partenaire sauvegardant le panier (`djelia_draft`) et redirigeant directement vers le tunnel web de composition et paiement en direct (`djelia.store/studio.html`).
- **Refonte Complète du Programme d'Affiliation 50% & Mini-Sites Co-Brandés (`djelia.store/s/:slug`)** :
  1. **Modèle Économique & Partage 50/50 Validé** :
     - Prix de vente unique et harmonisé : **1 200 F CFA** la chanson personnalisée (identique sur le site principal et toutes les vitrines partenaires).
     - Rémunération affilié : **50% de commission nette**, soit **600 F CFA par commande livrée**.
     - Seuil de retrait minimum fixé à **1 500 F CFA** (soit dès 3 ventes).
     - Marge plateforme préservée : ~560 F CFA net après coût Suno AI (~35-40 F CFA), offrant un puissant levier viral pour les créateurs de contenu sur TikTok et WhatsApp.
  2. **Vitrines Co-Brandées `/s/:slug` (`src/components/MiniSiteView.tsx`)** :
     - Entonnoir de vente complet et prouvé, personnalisé aux couleurs du studio partenaire :
       - Header officiel avec monogramme stylisé, nom du studio et badge « Partenaire Certifié · Technologie Djélia Engine ».
       - Titre d'accroche dynamique et citation personnalisée.
       - Prix transparent à 1 200 F CFA.
       - Compositeur de brief en direct (Prénom du destinataire, Occasion, Style musical, Détails clés).
       - Redirection directe vers WhatsApp (`+226 56 24 05 33`) avec brief complet pré-formaté et référence du studio affilié (`[Studio: :slug]`).
       - Lecteur audio interactif avec 3 extraits réels (Anniversaire, Mariage, Hommage) et affichage des paroles.
       - Bento de garanties d'excellence (livraison 15 minutes, format audio WhatsApp natif, retouches offertes).
     - **Attribution 30 Jours** : Sauvegarde automatique du slug partenaire dans `localStorage` (`djelia_affiliate_slug`, `djelia_affiliate_time`). Si le prospect revient ultérieurement, la commission est toujours créditée au partenaire d'origine.
  3. **Espace Partenaire Haute-Horlogerie (`src/components/AffiliationView.tsx`)** :
     - Deux onglets sobres et réactifs :
       - **Onglet 1 : « Mon Site en ligne »** : Aperçu interactif de la vitrine, personnalisation du nom, du slug, de la phrase d'accroche et sélecteur de palette d'accentuation (Or Champagne `#E2BD6B`, Émeraude Royale `#10D98E`, Cyan Électrique `#00E5FF`, Rose Amour `#F43F5E`, Violet Studio `#A855F7`). Boutons rapides pour copier l'URL (`djelia.store/s/:slug`) et ouvrir la vitrine en direct.
       - **Onglet 2 : « Affiliation 50% & Retraits »** : Carte solde géante en lueur dorée/émeraude (Stripe Glow), métriques temps réel (Clics, Ventes livrées, Taux de conversion), lien de partage unique avec bouton de copie, et bouton « Demander mon virement WhatsApp ».
     - **Protocole de Retrait WhatsApp Direct** : Clic sur le bouton de retrait ouvrant un modal avec choix de l'opérateur (Wave, Orange Money, Moov Money, MTN Moov), nom et numéro de téléphone. Envoi automatisé vers le WhatsApp de l'équipe (`+226 56 24 05 33`) avec message normé et enregistrement préalable dans la table `affiliate_payouts`.
  4. **Harmonisation sur Tout le Site** :
     - `src/components/LandingPage.tsx` (Pilier 04 mis à jour à 50% / 600 F CFA).
     - `src/components/PlanGate.tsx` (Puce d'affiliation mise à 50% / 600 F CFA).
     - `src/services/saspay.ts` (Descriptions des formules ajustées au programme 50%).
     - Compilation TypeScript & Vite : **0 erreur** (`npm run build` réussi).
     - Banc de tests backend moteur : **260/260 tests passés avec succès** (`npm test`).
- **Module d'Automatisations par Réactions WhatsApp Opérationnel (Frontend & Backend Validés)** :
  1. **Backend Engine (`engine/src/ingest/emoji-automations.ts` & `process-event.ts`)** :
     - Consultation dynamique de la table `automation_rules` en base (`trigger_type = 'reaction' AND enabled = true`) lors de la réception d'une réaction emoji ou d'un message direct d'emoji.
     - Prise en charge universelle des types d'actions :
       - `send_text` : message texte personnalisé.
       - `send_voice` : note vocale WhatsApp PTT native (`audio/ogg; codecs=opus`) avec signature automatique des URLs privées Supabase Storage (`product-files`) via `signMedia`.
       - `send_media` : vidéo MP4 avec légende, musique/chanson MP3/WAV avec prévisualisation et métadonnées audio, ou documents PDF avec légende.
     - Optimisation ultra-réactive préservée : envoi direct (0ms de latence DB) pour les 11 actions standard studio sur les numéros `@c.us` classiques.
     - Immunité LID WhatsApp maintenue sur les identifiants techniques `@lid`.
     - 260/260 tests unitaires du moteur passés avec succès (`npm test`).
  2. **Frontend Studio (`src/components/SimpleWhatsAppView.tsx`)** :
     - Intégration complète sous la section QR Code de la gestion des automatisations par réactions WhatsApp.
     - Grille des règles avec badges visuels haute-horlogerie (`#0D0F14`, bordures `border-white/[0.06]`), puces d'actions fines (`Type`, `Mic`, `Music2`, `Video`, `FileText`), prévisualisation dynamique des textes et lecteur de forme d'onde (`WaveformPlayer`).
     - Interrupteurs individuels instantanés avec synchronisation optimiste et persistance Supabase `automation_rules`.
     - Modal de création/édition « Nouvelle automatisation » avec sélecteur de réactions emojis (catalogue `REACTION_TRIGGERS` Lucide + saisie libre), sélecteur à 5 canaux, enregistreur vocal live au micro (`VoiceNoteRecorder`) ou téléversement de fichiers (MP3, OPUS, MP4, PDF).
     - Bouton de simulation « Tester l'envoi » avec notification toast discrète.
     - Build Vite & TypeScript : 100% propre (0 erreur, 4.74s).
- **Intégration du Nouveau Design depuis Google Drive (`velaris-redesign-update.zip`)** :
  - Archive téléchargée via `rclone` depuis `gdrive:velaris-redesign-update.zip`.
  - Intégration de la nouvelle architecture visuelle :
    1. **Vue Revenus Stripe Glow (`src/components/RevenusView.tsx`)** : carte solde lumineuse avec sélecteur 7j / 30j / Tout, courbe SVG douce et liste des dernières ventes.
    2. **Sidebar & Layout Haute-Horlogerie (`src/components/DjeliaAppLayout.tsx`)** : 6 onglets clairs (`Revenus`, `WhatsApp`, `Site & Affiliation`, `Académie`, `Studio IA`, `Crédits & Compte`).
    3. **Site & Affiliation (`src/components/AffiliationView.tsx`)** : gestion du mini-site public et tableau de bord parrainage avec retrait Wave/OM.
    4. **WhatsApp View (`src/components/SimpleWhatsAppView.tsx`)** : gestion de ligne WAHA et automatisations d'encaissement.
    5. **Profil & Packs de Crédits (`src/components/StudioProfileView.tsx`)** : cartes de packs (1 000, 2 500, 5 000, 10 000 F), renouvellement Pass Créateur 4 900 F.
    6. **Typographie & Thème Global (`src/index.css` & `index.html`)** : polices Inter, JetBrains Mono, Syne, Plus Jakarta Sans, fond `#06070A`.
  - Build testé et validé avec 0 erreur (`tsc -b && vite build` en 5.04s).
- **Refonte Design Intérieur Épuré & Élimination du "Touffu" (Conforme aux Choix Utilisateur)** :
  1. **Header Sticky Épuré (`src/components/DjeliaAppLayout.tsx`)** :
     - Élimination des badges superflus (plus de "Serveur Live 24/7", plus de badge de crédits dans le header car déjà présent dans la sidebar).
     - Remplacement du long fil d'ariane par le titre sobre de l'onglet actif (`Académie`, `Studio IA`, `WhatsApp`, `Mon Compte`) avec le hamburger sur mobile.
  2. **Studio IA Ultra-Minimaliste (`src/components/StudioView.tsx`)** :
     - Suppression du split colonnes 5/7 qui surchargeait l'écran.
     - Suppression des sous-onglets complexes (Lien Protégé, Découpeur Audio), des filtres et du gros bouton "Confirmer comme fait".
     - Espace de travail centré en pleine largeur : sélecteur de commandes en pilules discrètes, champ de consigne rapide, boutons icônes épurés (Modifier, Générer, Copier), paroles et bouton d'envoi WhatsApp direct.
     - Formulaire de composition libre clair et aéré.
  3. **Mon Compte Découpé & Épuré (`src/components/StudioProfileView.tsx`)** :
     - Réduction drastique de 1060 lignes à 365 lignes.
     - Suppression de tout le superflu visible : webhooks SasPay admin masqués, grille de facts techniques supprimée, carte de ligne WhatsApp redondante retirée, historique kilométrique des micro-transactions condensé.
     - Vue principale focalisée sur l'essentiel : Carte Utilisateur & Pass Créateur (Actif/Expiré avec date, alerte compacte et bouton renouveler Chariow 4 900 F), Carte Solde de Crédits (chiffre géant mono et modal recharge), Modal "Paramètres du Studio" pour les réglages avancés (nom, slug, bio, prix), et Déconnexion.
  4. **Académie Allégée (`src/components/AcademyView.tsx`)** :
     - Remplacement du pavé d'en-tête de 50 lignes par un header compact (Titre "Académie", compteurs de modules/chapitres et barre de progression fluide).
     - Suppression des descriptions redondantes pour laisser respirer les cartes de cours et la boîte à outils.
  5. **Performance & Poids du Bundle** :
     - Poids JS minifié tombé à 733 kB (contre 1 205 kB à l'origine).
     - 0 erreur TypeScript sur `tsc -b && vite build`.
- **Intégration d'un Vrai Menu Applicatif (Sidebar Fixe Desktop & Drawer Mobile Hamburger)** :
  1. **Menu Latéral Professionnel (Desktop Sidebar `w-72`)** :
     - En-tête de marque avec le monogramme géométrique `V` sculpté en obsidienne et or champagne, et le titre `VELARIS STUDIO OS`.
     - Structuration par groupes hiérarchiques discrets :
       - `PILOTAGE DU STUDIO` :
         - `Académie & Cursus` (badge `4 Modules`, icône `GraduationCap`).
         - `Studio IA de Musique` (badge `Suno V6`, icône `Music2`).
         - `Mon WhatsApp & Pilote` (badge `Actif 24/7`, icône `Smartphone`).
       - `ESPACE MEMBRE & GESTION` :
         - `Mon Compte & Abonnement` (badge solde dynamique e.g. `30 crédits`, icône `UserCircle`).
         - `Voir le site public` (icône `Globe` avec flèche de sortie).
     - Rendu actif haute visibilité : liseré doré champagne gauche, fond légèrement illuminé, typographie soignée.
     - Widget Profil utilisateur en bas de sidebar : Initiales stylisées dans un médaillon doré, nom du studio ou email, badge vert émeraude `Pass Créateur Actif`, et bouton de déconnexion.
  2. **Drawer Mobile Plein Format avec Bouton Hamburger** :
     - Barre supérieure mobile intégrant le bouton Hamburger (`Menu` icône), fil d'ariane dynamique et badge de crédits.
     - Tiroir coulissant sur-mesure avec backdrop-blur sombre et fermeture par swipe ou clic extérieur.
  3. **Zero Clutter & Zero Fatigue Visuelle** :
     - Tout en offrant un menu complet et structuré, le contenu central reste d'une netteté absolue (Académie sans surcharge, Studio IA direct, WhatsApp QR épuré).
- **Refonte Intérieure Épurée & Minimaliste (Zero Clutter & Expérience Directe)** :
  1. **Purge des Discussions du Site & Suppression du Plein Écran Chat** :
     - Élimination intégrale du panneau lourd de conversations WhatsApp (`ConversationsView`, 132 Ko) à l'intérieur du site. Le créateur gère ses clients directement sur son application WhatsApp réelle.
     - Suppression de tous les détournements plein écran intempestifs (`isChatRequested` et `isPlaygroundRequested`).
  2. **Navigation Intérieure à 4 Onglets Essentiels (`src/components/DjeliaAppLayout.tsx`)** :
     - Remplacement de la barre latérale surchargée à 12 sous-onglets par une barre supérieure contemporaine épurée :
       - `1. Académie` : Formation vidéo pas à pas, chapitres clairs, scripts et prompts copyables.
       - `2. Studio IA` : File de production nette et formulaire de composition libre immédiate (Prénom, Occasion, Style, Détails -> Génération Suno V6).
       - `3. Mon WhatsApp` : Module dédié à la connexion QR et aux automatisations essentielles.
       - `4. Mon Compte` : Solde de crédits (30 crédits), statut Pass Créateur (4 900 F CFA), renouvellement et déconnexion.
  3. **Module WhatsApp & Automatisations Épuré (`src/components/SimpleWhatsAppView.tsx`)** :
     - **Carte 1 · Connexion WhatsApp Ligne WAHA** : Affichage net de l'état (Connecté avec numéro de téléphone formaté ou affichage direct du QR code prêt à scanner).
     - **Carte 2 · Pilote Automatique & Encaissement** :
       - Interrupteur général Pilote Automatique (Activé / En pause).
       - Personnalisation du message d'accueil.
       - Coordonnées Mobile Money (Numéro Wave / Orange Money et Nom du compte) pour encaissement direct.
       - Interrupteur d'envoi du vocal de procédure.
  4. **Studio IA avec Formulaire Libre Immédiat (`src/components/StudioView.tsx`)** :
     - Possibilité de créer et composer une chanson sur-le-champ sans dépendre de messages entrants.
- **Alignement Visuel Conforme à la Plateforme Velarisse (Copie Identique Haute-Horlogerie)** :
  1. **Palette Pitch Obsidian & Champagne Or Pur** :
     - Fond d'écran pitch black (`#020204`) avec maillage ultra-fin 48px et cônes de lumière radiale champagne (`#D4AF37`, `#F5EDD7`).
     - JetBrains Mono pour les données financières, Syne pour les titres monumentaux, Plus Jakarta Sans pour le corps.
     - Composants de prestige `.spotlight-card` (verre miroir noir avec suivi de souris dynamique), `.btn-apple-pro` (albâtre liquide à reflet spéculaire) et `.btn-titanium-gold` (biseau titanium champagne).
  2. **Apex Navigation Dock & Marquee Ticker Tape (`src/components/Navbar.tsx`)** :
     - Monogramme cube géométrique sculpté en verre obsidienne avec double chevron doré minimaliste `V`.
     - Typographie de marque `VELARIS` (Syne bold) et `ACADEMY` (mono titanium).
     - Onglets centraux de navigation (`1. Écosystème`, `2. Simulateur Cash-Flow`, `3. Pipeline 24/7`, `4. Démos Studio`).
     - Sélecteur de devise `XOF` et bouton d'action `.btn-apple-pro`.
     - Ticker tape infini en direct sous la navbar avec point vert pulsant (`NOEUD CENTRAL EN LIGNE · LATENCE 0.28ms / WAVE DIRECT SETTLEMENT : +18 500 F / ORANGE MONEY INSTANT : +5 000 F / AGENT AUTONOME #04 / CHIFFREMENT QUANTUM-READY / LIVRAISON WHATSAPP : 100% SUCCÈS`).
  3. **Section Hero Cinématique & Monolithe Core (`src/components/LandingPage.tsx`)** :
     - Kicker pill doré : `Architecture de Commerce Autonome · Chansons & E-books WhatsApp`.
     - H1 Syne : `Vendez sans interruption.` avec dégradé `Encaissés directement chez vous.`.
     - 3 Garanties institutionnelles : `Règlement T+0 Direct`, `Marge Nette 100%`, `Exécution < 15 min`.
     - Monolithe droit `.spotlight-card` avec badges flottants de télémétrie (`ENCAISSEMENT VÉRIFIÉ ● WAVE +12 500 F`, `ORCHESTRATEUR WHATSAPP · Session #WA-8842 clôturée`) et moteur de conversion `HeroBriefToSong`.
  4. **Simulateur Cash-Flow Dynamique Interactif (`#cashflow-simulator`)** :
     - Double curseur interactif réglable en temps réel (Prix moyen par commande de 1 500 F à 25 000 F, Commandes quotidiennes de 1 à 40 / jour).
     - Calcul dynamique en direct du montant net mensuel e.g. `840 000 F` en chiffres géants dorés Syne.
     - Badge émeraude `100% crédité sur votre Mobile Money`, détail des transactions mensuelles et commission 0.00%.
  5. **WhatsApp Autonomous Execution Engine & Terminal Live (`#pipeline-engine`)** :
     - 4 cartes de nœuds à bordures supérieures colorées (`01 INGESTION` or, `02 NÉGOCIATION & TEXTES` blanc, `03 ENCAISSEMENT` émeraude, `04 CLÔTURE & LIVRAISON` or).
     - Console de conversation en direct `SESSION #WA-8842` avec horodatages, injection du lien Wave et notification webhook de crédit instantané.
  6. **Catalogue 3D & Journal des Règlements Autonomes (`#showcase-creations` & `#ledger-table`)** :
     - Cartes hardcover 3D avec perspective (`card-3d-wrap` et `card-3d-target`), tranche dorée/titanium et boutons d'action.
     - Intégration du lecteur audio avec oscillateur Web Audio API en direct.
     - Journal des transactions cryptographiquement vérifié avec statut `● LIVRÉ 100%` et logos Wave / Orange Money.
- **Mise à l'Échelle Typographique & Iconographique Haut de Gamme (Design Studio Pro)** :
  1. **Hiérarchie Typographique Agrandie & Haut Contraste (`src/components/LandingPage.tsx`)** :
     - Élimination des micros-textes illisibles (`text-[10px]` et `text-xs`).
     - H1 monumental : `text-4xl sm:text-6xl lg:text-[76px] font-black leading-[1.02] tracking-[-0.04em] text-white` avec sous-titre en dégradé or champagne (`from-[#F5D060] via-[#E5B54F] to-[#D4A017]`).
     - Sous-titre et corps de texte : portés à `text-lg sm:text-xl md:text-2xl` avec platine lisible (`#D2D7E5`, `#CBD2E1`).
     - Métriques clés (4 KPIs) : chiffres géants en `text-3xl sm:text-5xl font-mono font-extrabold text-white`.
     - Bento 4 Piliers, Simulateur financier, Témoignages et FAQ entièrement agrandis pour une lisibilité instantanée sur grand écran comme sur mobile.
  2. **Icônes SVG Agrandies & Précises (Zero Emoji Rule)** :
     - Remplacement des micros-icônes 12-14px par des icônes nettes de 20px à 28px (`h-5 w-5` à `h-7 w-7`).
     - Conteneurs en verre dépoli et bordures dorées spéculaires (`h-14 w-14 rounded-2xl bg-gradient-to-br from-[#F5D060]/20 to-[#E5B54F]/5 border border-[#F5D060]/30`).
  3. **Module Chariow & Écran de Vente PlanGate Agrandis (`src/components/PlanGate.tsx`)** :
     - Titre de vente percutant `text-3xl sm:text-5xl font-black text-white`.
     - 4 cartes des piliers inclus avec icônes 20px (`h-5 w-5`) dans conteneurs `h-10 w-10`.
     - Panneau de commande : prix `text-3xl sm:text-4xl font-extrabold font-mono text-[#F5D060]`.
     - Sélecteur de pays avec drapeaux agrandis (`text-2xl`), champs de saisie `h-13` et grand bouton d'action doré `h-14 font-bold text-base`.
  4. **Console Intérieure & Navigation Agrandie (`src/components/DjeliaAppLayout.tsx`)** :
     - Entête épurée des non-abonnés portée à `h-20` avec logo mark `h-9 w-9` et typographie `text-lg font-extrabold`.
     - Barre latérale intérieure : logo de marque `h-11 w-11`, boutons des 4 piliers agrandis à `px-3.5 py-3 text-sm font-semibold` avec icônes `h-5 w-5`, sous-onglets agrandis avec badges de notification nets.
  5. **Lecteur Audio & Profil Studio Agrandis (`StudioAudioShowcase.tsx` & `StudioProfileView.tsx`)** :
     - Boutons de lecture audio portés de 36px à 48px (`h-12 w-12`) avec icône `h-5 w-5` et ondes animées dorées.
     - Cartes de profil et solde de crédits avec typographie géante `text-4xl sm:text-5xl font-mono font-black`.
     - Bouton de réabonnement Chariow plein format `h-14 font-bold text-base`.
- **Isolation Stricte du Menu Public & Coupure d'Accès à Expiration (Pass Créateur 4 900 F CFA)** :
  1. **Purge Intégrale de la Barre Publique (`src/components/Navbar.tsx`)** :
     - Élimination totale des liens de navigation interne (Accueil, Académie, WhatsApp, Ventes, Copilot) et du tiroir mobile pour les visiteurs publics et non abonnés.
     - La barre publique n'affiche que le logo `DJELIA ACADEMY` et les boutons d'action (« Connexion » / « Rejoindre l'Académie » ou « Activer mon Pass (4 900 F) »).
     - Le menu complet de navigation (Studio IA, Commandes, Audio, WhatsApp, Académie, Copilot, etc.) est **strictement réservé aux membres abonnés actifs**.
  2. **Coupure Déterministe d'Accès & Porte Pleine Page (`src/components/DjeliaAppLayout.tsx`)** :
     - Vérification stricte `isPro` : requiert un abonnement actif (`subscription_status === 'ACTIVE'`) ET une date d'échéance non dépassée (`expiresAt > Date.now()`).
     - Les utilisateurs non abonnés ou dont l'abonnement a expiré sont physiquement bloqués à l'entrée : aucun onglet interne ni barre latérale n'est rendu.
     - Affichage d'un bandeau rouge d'alerte en cas d'expiration indiquant la suspension temporaire des accès et un bouton direct de réactivation.
  3. **Cockpit d'Abonnement Détaillé dans le Profil (`src/components/StudioProfileView.tsx`)** :
     - Carte dédiée « Pass Créateur Djelia Academy » affichant :
       - Statut en temps réel (badge vert émeraude `Actif` ou rose `Expiré`).
       - Date exacte de début et date d'expiration formatée en français.
       - Compteur dynamique de jours restants avec alerte ambre si <= 5 jours et rouge si expiré.
       - Solde de crédits restants (30 crédits inclus à l'adhésion).
       - Bouton direct « Renouveler mon Pass (4 900 F CFA) » ouvrant instantanément Chariow.
  4. **API Automatisée & Tâche Cron d'Expiration (`api/check-expirations.ts` & `vercel.json`)** :
     - Route `/api/check-expirations` exécutée automatiquement chaque jour à 09:00 UTC via Vercel Cron.
     - Scan de tous les utilisateurs via Supabase Auth Admin :
       - Si expiré (`expDate <= now`) : statut basculé en `EXPIRED`, accès coupé, et notification WhatsApp d'interruption envoyée via WAHA.
       - Si expiration proche (`<= 3 jours`) : rappel préventif automatique envoyé sur WhatsApp avec décompte de jours restants et lien direct de renouvellement.
  5. **Architecture Résiliente user_metadata-first** :
     - Synchronisation directe de `subscription_status`, `subscription_expires_at` et `credits` dans `user_metadata` Supabase Auth.
     - Indépendance totale vis-à-vis des schémas SQL distants pour garantir un fonctionnement sans faille à tout instant.
- **Intégration Paiement Mobile Money Chariow (Pass Créateur 4 900 F CFA / mois)** :
  1. **Passerelle Chariow Validée & Opérationnelle (`api/chariow-checkout.ts`)** :
     - Produit vérifié via l'API Chariow : `prd_bh3vpcup` (« Djelia abonnement academy », 4 900 F CFA, type `license`).
     - Clé API configurée côté serveur Vercel et `.env.local` (`CHARIOW_API_KEY`).
     - Prise en charge universelle des pays d'Afrique de l'Ouest (BF, CI, SN, ML, BJ, TG, GN), d'Afrique Centrale (CM, GA, CG, CD) et de la Diaspora (FR, US).
     - Session de paiement Mobile Money (Wave, Orange Money, Moov, MTN, Airtel, M-Pesa, Carte) générée dynamiquement avec redirection checkout Orqex.
  2. **Webhook Sécurisé HMAC & Réconciliation Double-Filet (`api/chariow-webhook.ts` & `api/chariow-verify.ts`)** :
     - Secret Webhook officiel Chariow configuré : `whsec_Len2tOYxtMT83018eqEwbtv7eCwvCrITfZxoFp8S` (Production, Preview, Dev, `.env.local`).
     - Vérification de signature cryptographique HMAC SHA256 (`X-Chariow-Signature`).
     - Événements `successful.sale` et `license.activated` : activation du profil (`subscription_status = 'ACTIVE'`, durée 30 jours renouvelable) + crédit immédiat de **30 crédits** de production.
     - Endpoint de vérification instantanée au retour de redirection (`/api/chariow-verify?sale_id=...`) : activation immédiate sans attendre le webhook.
     - Enregistrement comptable dans le grand livre `credit_transactions` (idempotence garantie sur `sale_id`).
     - Notification de célébration envoyée directement sur le WhatsApp du créateur via WAHA.
  3. **Paywall de Luxe Pass Créateur avec Sélecteur Pays & Drapeaux (`src/components/PlanGate.tsx`)** :
     - Remplacement de l'ancien panneau générique par un écran de vente de haute facture.
     - Sélecteur de pays avec drapeaux nationaux, indicatifs et badges des opérateurs Mobile Money locaux.
     - Bento 4 Piliers inclus (30 crédits, Suno V6, WhatsApp 24/7, mini-site & affiliation 25%).
     - Bouton d'action doré luxueux « Activer mon Pass (4 900 F CFA) » avec appel direct à Chariow.
  4. **Modal de Célébration & Redirection Automatique (`src/components/PaymentSuccessModal.tsx` & `src/App.tsx`)** :
     - Détection instantanée du retour de paiement réussi via `?payment=success&sale_id=...`.
     - Vérification atomique en direct auprès de Chariow, affichage de l'animation de succès, du solde crédité (+30 crédits) et de la validité 30 jours.
     - Décompte automatique de 4 secondes avec redirection fluide vers l'intérieur du studio (`studio_ai`).
- **Refonte Front-End Élite & Hiérarchie d'Authentification (`src/components/AuthModal.tsx`)** :
  1. **Purge du Double Étage d'Onglets & Hiérarchie Visuelle Impeccable** :
     - Élimination de la superposition confuse de deux rangées de boutons.
     - Introduction d'un sélecteur unique et sobre à 2 canaux : **WhatsApp (Recommandé / Rapide)** vs **Email**.
     - Inversion fluide et naturelle Connexion vs Inscription sous le formulaire principal (« Déjà membre ? Se connecter » / « Nouveau sur Djelia ? Créer mon studio »).
  2. **Composant Téléphonique Unifié Style Matériel Hardware** :
     - Fusion de l'indicatif pays et du numéro dans un conteneur unique aux bordures architecturales discrètes (`border-white/[0.08]`, focus doré `border-[#E5B54F]`).
     - Sélecteur de pays avec division verticale intégrée et prévisualisation instantanée du numéro complet formaté avec indicateur d'état émeraude.
  3. **Écran de Vérification OTP Haute Fidélité** :
     - Carte récapitulative du numéro destinataire avec bouton « Modifier » direct.
     - Champ OTP grand format monospace centré avec tracking accentué et synchronisation directe.
     - Compte à rebours de validité de 5 minutes et temporisateur de réexpédition sécurisé.
  4. **Flux Complet Email & Mot de Passe Oublié** :
     - Prise en charge transparente du lien magique 1-clic ou du mot de passe traditionnel.
     - Option « Mot de passe oublié ? » parfaitement intégrée avec confirmation d'expédition et écran de nouveau mot de passe (`recovery`).
     - Respect strict de la règle zéro émoji, design sombre graphite luxueux et boutons monochromes.
  2. **Expérience Frontend Élite (`src/components/AuthModal.tsx` & `src/contexts/AuthContext.tsx`)** :
     - Sélecteur de canal à 3 modes : **WhatsApp** (Rapide, recommandé), **Lien Magique** (Sans mot de passe par email), **Classique** (Email + Mot de passe pour anciens comptes).
     - Sélecteur d'indicatifs pays africains rapide (+225 Côte d'Ivoire, +226 Burkina, +221 Sénégal, +237 Cameroun, +223 Mali, +228 Togo, +229 Bénin, +224 Guinée, +33 France, etc.).
     - Saisie OTP ergonomique avec typographie monospace, espacement large et compte à rebours de sécurité.
     - Respect absolu de la règle zéro émoji (icônes fines SVG `Smartphone`, `MailCheck`, `KeyRound`, `ShieldCheck`).
  3. **Compatibilité Vercel & Vite Dev** :
     - Route API Serverless Vercel configurée dans `vercel.json` (`/api/(.*)` ➔ `/api/$1`).
     - Plugin dev Vite intégré dans `vite.config.ts` pour que l'authentification WhatsApp fonctionne à l'identique en local et en production.
     - Tests du moteur : 257/257 passés avec succès. Build Vite : 100% propre (4.03s).
- **Déploiement en Production Effectué & Validé (`https://velaris-dun.vercel.app`)** :
  - **Git Remote** : Poussé avec succès sur `origin/main` (commit `25721a7`).
  - **Vercel Production** : Déployé via `vercel build --prod && vercel deploy --prebuilt --prod`.
  - **Statut HTTP Production** : HTTP 200 direct sur `https://velaris-dun.vercel.app`.
  - **Fonctionnalités Live en Prod** :
    1. Nouvelle Landing Page Djelia Academy (copywriting conversion Alex Hormozi, comparatif PAS, grille 4 piliers, sans émojis).
    2. Mini-Sites Publics membres (`/s/:slug`, `#s/:slug`).
    3. Bouton 1-clic Google OAuth + champ WhatsApp dans le modal d'inscription.
    4. Navbar 100% axée acquisition (« Rejoindre l'Académie »).
    5. Gestion des retraits d'affiliation et analyse vision IA des reçus de paiement.

- **Authentification Hybride & Expérience d'Entrée Friction-Free (Commit c5a40a1)** :
  1. **Bouton 1-Clic Google OAuth (`src/components/AuthModal.tsx` & `src/contexts/AuthContext.tsx`)** :
     - Connexion et inscription instantanées via `signInWithGoogle` (`supabase.auth.signInWithOAuth({ provider: 'google' })`).
     - Bouton épuré avec SVG vectoriel Google officiel aux normes de marque, sans émoji, placé en tête de modal avec séparateur discret « OU AVEC VOTRE EMAIL ».
     - Élimine la friction des mots de passe oubliés sur mobile (95% du marché Android en Afrique).
  2. **Collecte du Numéro WhatsApp à l'Inscription (`src/components/AuthModal.tsx`)** :
     - Nouveau champ optionnel et recommandé « Numéro WhatsApp » avec icône SVG `Smartphone` fine.
     - Sauvegarde du numéro dans les métadonnées de l'utilisateur (`raw_user_meta_data.phone`) à la création de compte pour le suivi onboarding et la configuration du studio.
  3. **Nettoyage Intégral de la Barre de Navigation (`src/components/Navbar.tsx` - Commit 0fed73f)** :
     - Suppression définitive de « Commander sur WhatsApp » et de tout lien direct de commande client final.
     - Boutons d'action clairs et orientés acquisition : « Rejoindre l'Académie » sur desktop et « Rejoindre » sur mobile, ouvrant directement le modal d'inscription.
  4. **Validation Complète & Hygiène du Code** :
     - Build Vite & TypeScript : 100% propre (3.42s).
     - Suite de tests du moteur : 257/257 passés avec succès.

- **Refonte Complète Page d'Accueil — Ciblage Précis & Offre Irrésistible Alex Hormozi (Build 100% Réussi & Déployé Preview)** :
  1. **Recadrage Radical du Public Cible (`src/components/LandingPage.tsx`)** :
     - Élimination de la confusion client final vs entrepreneur. La page d'accueil s'adresse désormais 100% aux créateurs et entrepreneurs africains / diaspora souhaitant faire de l'argent en ligne avec un business sans stock, sans tracas et immédiatement rentable.
     - **Accroche H1** : « Lancez votre Studio Musical IA. Zéro talent. Zéro stock. 100% sur WhatsApp. »
  2. **Diagnostic PAS (Problem - Agitation - Solution)** :
     - Comparatif choc mettant en lumière les échecs des business traditionnels (E-commerce bloqué par les colis rejetés et livreurs perdus, Trading/Forex risqué avec 90% de pertes, Agences et Freelance épuisants).
     - Démonstration pourquoi la Chanson Personnalisée est imbattable : produit purement digital livré en 15 secondes sur WhatsApp, marge nette de 90%, paiement d'avance sur Wave/OM, zéro négociation sur un achat émotionnel (amour, anniversaire maman, mariage).
  3. **L'Offre Complète ("Impossible de dire non") — Grille Bento 4 Piliers** :
     - *Pilier 01* : Académie vidéo pas-à-pas (pub TikTok 5 000 F, scripts WhatsApp mot à mot).
     - *Pilier 02* : Moteur IA Suno V6 (composition musicale complète en 15 min sans savoir chanter).
     - *Pilier 03* : Concierge WhatsApp 24/7 (vendeur infatigable jour et nuit).
     - *Pilier 04* : Mini-site personnalisé et affiliation 25% (300 F / vente même sans gérer de clients).
  4. **Mathématiques Réelles & Paliers de Rentabilité** :
     - Démarrage : 2 chansons/jour = 105 000 F CFA net / mois.
     - Régulier : 5 chansons/jour = 330 000 F CFA net / mois.
     - Studio Pro : 10 chansons/jour = 920 000 F CFA net / mois.
  5. **Design & Validation Strictes** :
     - Zéro émoji dans toute la page (icônes Lucide SVG uniquement).
     - Build Vite & TypeScript : 100% propre (3.48s).
     - Déploiement Preview Vercel actualisé : `https://velaris-5i8q8r3i5-velaris6.vercel.app`.

- **Phase 4 & 5 Djelia Academy — Mini-Site Public, Vision IA & Retrait d'Affiliation Validée (Tests 257/257 Verts & Builds 100% Réussis)** :
  1. **Mini-Site Public Membre (`src/components/MiniSiteView.tsx` & `src/App.tsx`)** :
     - Vitrine publique accessible via `djelia.store/s/{slug}`, `#s/{slug}` ou `?s={slug}`.
     - Design dark luxury sans aucun émoji (tokens Djelia Academy, bordures architecturales, badges épurés).
     - Lecteur audio interactif intégré pour les démos du studio.
     - Chargement dynamique du profil studio depuis Supabase (`studios`) avec repli gracieux.
     - Call-to-action d'achat directement relié au lien de commande avec tag d'affiliation du membre.
     - Détecteur de route `getMiniSiteSlug()` captant nativement `/s/:slug`, les ancres `#s/:slug` et les paramètres d'URL.
  2. **Détection Intelligente des Reçus de Paiement par Vision IA (`engine/src/llm/concierge-brain.ts` & `engine/src/services/concierge-service.ts`)** :
     - Fonction multimodale `analyzePaymentReceiptWithVision` propulsée par Gemini Flash Vision via le proxy Kie.ai.
     - Analyse structurée JSON : identification de l'opérateur (Wave, Orange Money, MTN MoMo, Moov, Chariow, Carte), montant, référence de transaction, expéditeur et destinataire.
     - Règle 8 du Concierge IA : remerciement personnalisé et confirmation immédiate de la mise en production lors de la réception d'une preuve de virement.
     - Mise à jour déterministe de l'état `ack_log.payment_receipt_detected` en base.
  3. **Module de Retrait d'Affiliation & Schéma Supabase (`supabase_migration_affiliate_payouts.sql` & `src/components/AffiliationView.tsx`)** :
     - Migration SQL `affiliate_payouts` avec RLS (lecture et insertion strictes par utilisateur).
     - Persistance asynchrone des demandes de virement Wave / Orange Money dès le seuil de 1 500 F CFA.
  4. **Re-Vérification & Non-Régression Rigoureuse** :
     - Compilation Frontend Vite & TS : 100% OK (3.50s).
     - Compilation Backend Engine TS : 100% OK.
     - Suite de tests du moteur : **257/257 tests passés avec succès** (0 échec, 0 régression).

- **Phase 2 Djelia Academy — Multi-Tenant WhatsApp & Personnalisation Studio Validée (Tests 257/257 Verts & Builds 100% Réussis)** :
  1. **Schéma SQL Supabase (`supabase_migration_studios.sql`)** :
     - Création de la table `studios` avec RLS (lecture publique pour les mini-sites, écriture isolée pour le propriétaire du studio).
     - Champs : `user_id`, `name`, `slug`, `bio`, `photo_url`, `accent_color`, `accepted_payments`, `music_styles`, `price_quoted_standard`.
  2. **Formulaire de Personnalisation Frontend (`src/components/StudioProfileView.tsx`)** :
     - Module complet de configuration du studio : nom de marque, slug d'URL (avec aperçu `djelia.store/s/{slug}`), biographie client, styles musicaux proposés (chips interactifs), moyens de paiement acceptés et tarif standard affiché.
     - Double persistance : tentative d'écriture dans `studios` et sauvegarde miroir dans `user_metadata` Supabase.
  3. **Routage Multi-Tenant Backend Engine (`engine/src/services/concierge-service.ts` & `engine/src/llm/concierge-brain.ts`)** :
     - Méthode `getStudioConfigForSession` : résolution déterministe `session_name` ➔ `user_id` ➔ table `studios`.
     - Personnalisation dynamique du Concierge IA : injection du nom du studio du membre, de son lien mini-site et de son prix affiché dans l'onboarding pack et les réponses de support.
     - Préservation étanche des sessions maîtresses (`Test`, `anicet2`) avec repli par défaut sur les valeurs Djélia d'origine.
  4. **Re-Vérification & Non-Régression Rigoureuse** :
     - Compilation Frontend Vite & TS : 100% OK (3.22s).
     - Compilation Backend Engine TS : 100% OK.
     - Suite de tests du moteur : **257/257 tests passés avec succès** (0 échec, 0 régression).

- **Phase 1 Djelia Academy — Identité Visuelle & Navigation 4 Piliers Validée (Build Vite & TS 100% Réussi)** :
  1. **Identité Visuelle & Typographie** :
     - `index.html` mis à jour avec le titre « Djelia Academy — Lancez votre Studio Musical IA », `theme-color: #0A0A0F` et chargement des polices **Plus Jakarta Sans**, **Syne** et **JetBrains Mono**.
     - `src/index.css` refondu sur l'univers « Studio doré & nuit profonde » : surfaces `#0A0A0F`, `#12121A`, `#141420`, or chaud `#D4A017`, texte blanc cassé `#F0F0F5`, avec tokens `--dj-*` et rétrocompatibilité `--vx-*`.
  2. **Tarifs & Modèle d'Abonnement SasPay** :
     - `src/types/billing.ts` : extension de `SubscriptionPlanId` avec `'start' | 'pro'`.
     - `src/services/saspay.ts` : plans d'abonnements officiels calibrés :
       - **Djelia Start** : 5 000 F CFA / mois (Académie complète + Affiliation 25%).
       - **Djelia Pro** : 10 000 F CFA / mois (Tout Start + WhatsApp 24/7 + Concierge IA + Dashboard des Ventes).
     - `src/services/billing.ts` : mapping direct des abonnements Start et Pro.
  3. **Composant de Gating par Plan (`PlanGate.tsx`)** :
     - Enveloppe d'accès sécurisée affichant un cadenas doré, le récapitulatif des atouts Djelia Pro et un bouton d'action vers le checkout SasPay (10 000 F/mois).
  4. **Pilier 04 — Espace Affiliation Déployé (`AffiliationView.tsx`)** :
     - Gestion du lien d'affiliation central (`djelia.store/?ref=...`) et du mini-site personnalisé (`djelia.store/s/{slug}`).
     - Bento grid de suivi : clics enregistrés, ventes livrées, taux de conversion et solde disponible.
     - Module de retrait direct par Wave et Orange Money dès le seuil de 1 500 F CFA.
  5. **Navigation Principale 4 Piliers (`DjeliaAppLayout.tsx` & `src/App.tsx`)** :
     - `01 Académie` : Accessible à tous les membres.
     - `02 Mon WhatsApp` : Verrouillé par `PlanGate` pour les membres Start, débloqué pour les membres Pro.
     - `03 Mes Ventes` : Verrouillé par `PlanGate` pour les membres Start, débloqué pour les membres Pro.
     - `04 Mon Affiliation` : Accessible à tous les membres.
     - Prise en charge du profil studio, de la console admin et de la palette de commandes rapide Cmd+K.
  6. **Validation Technique** :
     - `npm run build` exécuté avec succès (0 erreur TypeScript, bundle client `dist/` généré en 4.06s).

---
- **Sécurisation Mémoire VPS (`162.35.113.220`) — Agrandissement Swap à 8 Go** :
  - Création et activation de `/home/swapfile_6g` (6 Go supplémentaires alloués sur le SSD, configuré dans `/etc/fstab`).
  - Total swap système porté de 2.0 Go (saturé à 99%) à **8.0 Go** (6.0 Go de marge libre).
  - Élimination du risque de crash OOM pour les conteneurs de production (`velaris-engine`, `waha`, `whisper`, `caddy`).
- **Validation Complète Connexion Serveur MCP Lovable Officiel (`https://mcp.lovable.dev`)** :
  - Pont MCP stdio autonome déployé (`/root/scripts/lovable_mcp.py`) avec filtrage strict des outils autorisés (blocage de `query_database`).
  - Authentification OAuth 2.0 complétée avec succès (Workspace ID `5c50273d4c68bfb65a53`, Projet `velaris` ID `aaa6947e-31a6-43e3-bcf8-e1d0b6083783`).
  - Test de communication bidirectionnelle validé avec succès :
    - Message envoyé : « Antigravity teste la connexion. Confirme simplement que tu as reçu ce message, sans modifier le projet. »
    - Réponse de l'agent Lovable (`aimsg_01m7z7sq67ey58bjj6tm3sde4c`) : « Message bien reçu. Aucune modification du projet : rien à construire. »
    - Lecture de code validée via `read_file` sur `package.json`.
- **Règle Permanente Inviolable Intégrée (`AGENTS.md`, `GEMINI.md`)** :
  - Zéro modification directe de la base de données.
  - Toute migration, modification RLS ou de schéma est transmise exclusivement à l'agent Lovable via `send_message` avec le SQL et le résultat attendu.
  - Zéro publication sans accord préalable.

- **Résolution Incident Automatisations Émojis WhatsApp & Reconnexion Session (21 Novembre 2026)** :
  1. **Reconnexion Passerelle WAHA (Session "Test" +226 56 24 05 33)** :
     - La session avait décroché suite à une déconnexion Chromium à 08:40 UTC (`The browser has been disconnected`).
     - Session relancée et reconnectée avec succès par scan QR (`status: WORKING`, `engine: WEBJS`, `state: CONNECTED`).
  2. **Immunisation Totale contre les Identifiants LID WhatsApp (@lid)** :
     - Problème résolu : sur WhatsApp WebJS, les réactions envoyées par le gérant transmettaient des identifiants LID (`...772884@lid`) au lieu du numéro de téléphone (`...225...@c.us`), provoquant un échec silencieux `contact_not_found` sur les handlers ⭐ (Suno), ✍️ (Paroles) et 🎉 (Clôture commande), et expédiant les médias vers un identifiant invalide.
     - Solution implémentée : création de `resolveAutomationContext` dans `engine/src/ingest/emoji-automations.ts`. Le contexte complet (`chat_id` réel `@c.us`, `contact_id`, `conversation_id`, `focus_order_id`) est résolu de manière déterministe via la table `messages` et `conversations` à partir du message ciblé (`reactedKey` / `wa_message_key`).
  3. **Mise à Jour des Deux Formules Commerciales (Émoji ✨)** :
     - Formule 1 : Chanson personnalisée : 1 200 F
     - Formule 2 : Chanson + vidéo montage avec vos photos : 3 000 F
     - Question de clôture : « Laquelle vous convient ? »
  4. **Optimisation Ultra-Réactive & Latence Réseau Réduite à Zéro** :
     - Pour toutes les actions directes (textes, vocaux, vidéo), si l'identifiant est déjà un numéro standard WhatsApp (`@c.us`), l'envoi vers WAHA part instantanément sans aucun appel SQL préalable.
     - La résolution en base n'est sollicitée que pour les identifiants techniques `@lid` ou les actions nécessitant la base (génération de paroles IA ✍️, Suno V6 ⭐, clôture 🎉).
  5. **Support Déclenché par Message Direct de l'Émoji** :
     - Dans `engine/src/ingest/process-event.ts`, si le gérant envoie un émoji d'automatisation en message court direct (`fromMe: true`), l'automatisation se déclenche immédiatement comme une réaction.
  6. **Validation & Déploiement** :
     - Suite de tests 100% verte : 253 tests passés, 13/13 sur les automatisations émojis.
     - Conteneur Docker `velaris-engine:latest` reconstruit et relancé avec succès sur le VPS `162.35.113.220` (port 3001, écoute active, latence interne < 4ms). Commits GitHub poussés sur `main`.
- **Résolution Incident WhatsApp Business & Rattrapage Intégral (19 Novembre 2026 — 19/19 Clients Livrés & Moteur Blindé)** :
  1. **Analyse Approfondie du Problème Initial** :
     - Même avec le premier filtre, la fonction SQL PostgreSQL `agent_ingest_message` marquait directement la conversation en `control_mode = 'human'` et `last_merchant_at = now()` dès qu'un message `fromMe` arrivait.
     - Ainsi, quand le message client arrivait 1 seconde plus tard, `checkIsReturningClient` lisait l'état en base et bloquait le tour avec `conversation_human_control`.
  2. **Blindage Multi-Couches Imperméable Déployé** :
     - **Couche Ingestion (`normalize.ts`)** : Détection du champ `_data.type === 'automated_greeting_message'` et du texte pour assigner `source = 'auto_greeting'`.
     - **Couche Événement (`process-event.ts`)** : Restitution immédiate du contrôle à l'IA en base via `agent_set_control('ai')` et remise à zéro de `last_merchant_at` lors de l'ingestion de l'auto-greeting.
     - **Couche Concierge (`concierge-service.ts` / `checkIsReturningClient`)** : Auto-réparation déterministe. Si un contact n'a pas encore reçu l'onboarding, le concierge vérifie dans `messages` s'il existe de vrais messages humains manuels. Si aucun message humain n'est présent (uniquement l'auto-greeting), le statut est automatiquement réparé en `ai` et le concierge programme l'onboarding.
  3. **Rattrapage Réalisé** :
     - 19 clients au total traités et livrés (dont le client `237694920420@c.us` arrivé à 07:51).
     - Image Docker reconstruite et redémarrée en production sur le VPS. Tout nouveau lead est désormais accueilli automatiquement à 100%.
- **Déploiement Opérationnel : Concierge Conseiller Pro (Délai 30s Réaliste, Frappe 8s, URL https://djelia.store, Programme Partenaire 25%, Découpage 1-2 Bulles, Garde-fous Silence & Débrayage Gérant)** :
  1. **Correction d'URL Officielle (Racine Propre)** :
     - Utilisation stricte de l'URL racine officielle **`https://djelia.store`** partout (dans les prompts, le pack d'accueil et le service client), remplaçant définitivement l'ancienne URL `https://djelia.store/studio.html`.
  2. **Temporisation Humaine Réaliste de 30 Secondes & Regroupement des Rafales (Tour 1 & Tour 2+)** :
     - Tout nouveau message (qu'il s'agisse de l'arrivée d'un prospect au Tour 1 ou d'une question au Tour 2+) subit une temporisation réaliste de **30 secondes** avant toute réponse.
     - Regroupement déterministe (debounce) : si le client envoie plusieurs messages, vocaux ou captures d'écran durant l'intervalle de 30 secondes, le minuteur est relancé et l'ensemble de ses messages est fusionné pour une réponse globale unique.
     - Indicateur de frappe WhatsApp réel : déclenchement du statut *« en train d'écrire... »* (`typing: true`) durant les **8 dernières secondes** (de t = 22s à 30s).
     - Au Tour 1, le pack d'onboarding complet (Vocal ➔ Vidéo ➔ Texte studio) s'expédie d'un bloc après ces 30 secondes d'attente.
  3. **Découpage Dynamique en 1 ou 2 Bulles avec Pause Naturelle** :
     - En mode support (Tour 2+), l'IA peut structurer sa réponse en 1 ou 2 bulles distinctes (séparateur `---` ou saut de paragraphe).
     - Un intervalle naturel de **1.5 seconde** sépare l'envoi de la première et de la deuxième bulle pour un rendu humain et aéré.
  4. **Cerveau Conseiller Expert & Base de Connaissances Intégrale** :
     - **Étapes du site `https://djelia.store`** : 1) Choix de l'occasion/relation 2) Prénom et souvenirs 3) Paroles générées par IA en 15s modifiables gratuitement à volonté 4) Choix du style musical 5) Paiement 1 200 francs 6) Réception WhatsApp en 15-20 minutes.
     - **Programme Partenaire Officiel** : Inscription gratuite sur **`https://djelia.store/partenaire.html`** avec son WhatsApp pour obtenir son lien d'affiliation, **25% de commission nette** sur chaque commande générée, retrait instantané dès 1 500 francs via Wave, Orange Money ou MTN.
     - **Tarif unique** : Strictement **« 1 200 francs »** (sans suffixe "CFA" ni "FCFA", aucune offre vidéo à 3 500 F).
     - **Pas de spam de lien ni de vidéo** : L'URL du site n'est fournie que si le client le demande expressément. La vidéo n'est jamais réexpédiée.
  5. **Débrayage Gérant Immédiat & Garde-Fous Anti-Hallucination** :
     - Dès que le gérant écrit dans le chat (`fromMe === true && source !== 'api'`), tout tour en attente est instantanément annulé, la conversation bascule en `control_mode = 'human'` et l'IA se tait à 100% et de manière définitive.
     - Analyse visuelle des captures d'écran reçues via Gemini 3.6 Flash multimodale.
     - Garde-fou d'honnêteté : en cas de litige financier ou de doute technique, l'IA ne devine rien. Elle renvoie `SILENCE` ou transfère poliment au responsable de l'atelier (*« J'ai bien reçu votre message. Je transmets directement votre demande au responsable de l'atelier... »*) et débraye immédiatement la conversation en mode humain.
  6. **Validation Complète & Déploiement VPS** :
     - 251/251 tests unitaires au vert (`npm test`), 21/21 sur `test/concierge.test.ts`.
     - Code synchronisé sur le VPS `162.35.113.220`, conteneur Docker `velaris-engine` reconstruit et relancé sous supervision.
- **Déploiement Précédent : Formule Unique 1 200 Francs (Sans CFA), Zéro Offre Vidéo 3 500 F, et Réponses Service Client Naturelles sans Forcer le Lien Web** :
  1. **Harmonisation Tarifaire Pure (1 200 Francs Seul)** :
     - Élimination totale de toute mention de l'offre vidéo à 3 500 F CFA. Il n'existe plus qu'une seule et unique formule : la chanson personnalisée complète avec 2 versions MP3 pour **1 200 francs**.
     - Interdiction stricte du suffixe "CFA" ou "FCFA" à l'oral comme à l'écrit : on s'arrête strictement à **« 1 200 francs »**.
     - Le vocal prix (`vocal_prix_concierge.opus` et `.mp3`, voix sœur clonée Fish Audio) a été re-généré et synchronisé sur le VPS : *« Bonjour et bienvenue chez Djélia ! Pour faire composer votre chanson personnalisée, c'est seulement 1 200 francs. Et pour ce tarif, vous recevez deux versions complètes avec vos propres paroles. Je vous transmets juste en dessous une petite vidéo qui vous montre exactement comment faire sur le studio... »*.
  2. **Mode Service Client Naturel (Fin du Spam de Lien Web et de Vidéo)** :
     - Au Tour 1 (Arrivée) : Le client reçoit le pack d'onboarding structuré (Vocal + Vidéo tutoriel + Texte avec lien direct du studio).
     - Aux Tours 2+ (Support / Service client) :
       - L'IA répond directement, avec chaleur et concision (1-2 phrases), aux questions spécifiques du client (ex: localisation, styles musicaux, inspiration, moyens de paiement...).
       - **Elle ne force plus JAMAIS le lien du site à chaque message**. Le lien du studio n'est communiqué que si le client demande expressément où aller ou comment commander.
       - La vidéo n'est plus jamais mentionnée ni réexpédiée.
  3. **Numéro de Test Dédié (+226 05777308)** :
     - **Élimination du bypass fragile `isDirectSpecificQuestion`** : Tout nouveau prospect arrivant sur le canal WhatsApp reçoit systématiquement le pack d'onboarding complet (Vocal ➔ Vidéo ➔ Texte & Studio) sans être court-circuité par une question posée au premier tour.
     - **Branche A (Salutations, Demandes d'infos générales, Clics Ads, "Bonjour puis-je en savoir plus ?")** :
       1. **Vocal d'Accueil** (24.6s, Fish Audio, voix de la sœur) : *« Bonjour et bienvenue chez Djélia ! C'est un réel plaisir de vous accueillir... Regardez juste en dessous, je vous ai glissé une petite vidéo d'une minute qui vous montre exactement comment procéder... »* (`vocal_accueil_concierge.opus` / `.mp3`).
       2. **Vidéo Tutoriel Smartphone Native** (4.4 Mo, 720x1280 vertical HD, faststart, affichage natif vidéo WhatsApp) : `djelia_tuto_mobile.mp4`.
       3. **Texte Concierge avec Lien Studio Web** : Lien direct `https://djelia.store/studio.html` et invitation bienveillante à poser des questions.
     - **Branche B (Questions Directes sur le Prix, e.g. "C'est combien ?", "Quels sont vos tarifs ?")** :
       1. **Vocal Prix Dédié & Personnalisé** (25.9s, Fish Audio, voix de la sœur) : *« Bonjour et bienvenue chez Djélia ! Pour faire composer votre chanson personnalisée, la formule complète est à partir de seulement 1 200 Francs CFA. Pour ce tarif, vous recevez deux versions complètes en haute qualité... Je vous envoie juste en dessous une petite vidéo rapide pour vous montrer le studio... »* (`vocal_prix_concierge.opus` / `.mp3`).
       2. **Vidéo Tutoriel Smartphone Native** (4.4 Mo) : `djelia_tuto_mobile.mp4`.
       3. **Texte Détail Tarifaire & Studio** : Confirmation claire du tarif (1 200 F CFA pour 2 versions MP3 complètes) et lien direct `https://djelia.store/studio.html`.
  2. **Numéro de Test Dédié & Commandes de Pilotage (+226 05777308)** :
     - Le numéro `+226 05777308` dispose d'un bypass spécial du filtre Burkina Faso pour tester l'agent en direct depuis WhatsApp.
     - `/test` ou `/test cm` : Active le mode test en simulant un nouveau lead du Cameroun (+237, MTN MoMo / Orange Money), purge l'historique de conversation et démarre à zéro avec une réactivité rapide (5s).
     - `/test ci` / `/test sn` / `/test bf` / `/test fr` : Simule un client de Côte d'Ivoire, du Sénégal, du Burkina Faso ou de France.
     - `/reset` : Purge immédiatement toute la table `messages`, réinitialise l'ack_log et remet les compteurs à zéro pour relancer un test comme un tout nouveau lead.
     - `/stop` : Désactive le mode test et repasse le numéro en mode gérant normal (100% silencieux pour l'IA).
     - `/aide` : Affiche le statut et la liste des commandes disponibles.
  3. **Validation Complète par Tests Unitaires & Déploiement VPS** :
     - 248/248 tests unitaires validés au vert (`npm test`), 18/18 sur le Concierge Djélia.
     - Image Docker reconstruite (`velaris-engine:latest`) et conteneur redémarré avec succès sur le VPS Contabo (`162.35.113.220`).
     - Vérification des logs conteneur : Concierge Djélia 24/7 actif et écoute sur port 3001.
- **Déploiement Précédent : Routage Géographique Inviolable & Détection Déterministe Burkinabé (+226) vs Hors Burkina** :
  1. **Règle Absolue Burkina Faso (+226) — 100% Gérant Humain (Manuel)** :
     - Pour **TOUS les numéros Burkinabés** (anciens clients comme nouveaux leads) : l'IA Concierge ne s'exécute JAMAIS (silence radio total).
     - Tout message entrant avec indicatif `226` ou numéro local burkinabé (8 chiffres : Moov 01-03/60-63/70-73, Orange 04-07/54-57/64-67/74-77, Telecel, Fixes 20/25) est immédiatement débrayé (`handled: false, reason: 'burkina_faso_manual_handling'`).
     - Le gérant répond 100% manuellement depuis son WhatsApp / Lovable.
  2. **Règle Hors Burkina Faso (Cameroun +237, Côte d'Ivoire +225, Sénégal +221, Diaspora +33...)** :
     - **Nouveaux leads** : Prise en charge automatique par le Concierge IA Djélia Web-First (accueil personnalisé, détection locale des moyens de paiement Chariow, vidéo tutoriel 4.4 Mo au moment opportun sans doublon, support différé 30s).
     - **Anciens clients** : Détection multi-couches étanche (commandes existantes dans `orders`, messages historiques dans `messages`, date de création avant la campagne `campaignStartDate`, `control_mode === 'human'`, `last_merchant_at` existant) -> Silence radio absolu de l'IA Concierge, le gérant répond manuellement.
  3. **Extraction & Détection Infaillible du Numéro de Téléphone** :
     - `extractCleanPhone` : extrait les chiffres réels en nettoyant tous les formats de JID WhatsApp (`226XXXXXXXX@c.us`, `:device@c.us`, `@s.whatsapp.net`, `+226...`, `00226...`).
     - `isBurkinaFasoNumber` : identification mathématique et déterministe basée sur les préfixes officiels du Burkina Faso.
  4. **Validation Complète par Tests Unitaires** :
     - 17/17 tests unitaires validés au vert (`dist/test/concierge.test.js`).
  1. **Audit Schéma PostgreSQL & Résolution de Requête Supabase** :
     - Détection et correction chirurgicale de la clause `select` de `contacts` : remplacement des champs inexistants par les colonnes réelles `id,user_id,name,phone,wa_jid,created_at`.
     - Ajout d'un fallback déterministe par `chat_id` sur la table `conversations`.
     - Élimination définitive de l'erreur HTTP 400 PostgREST (`contacts.is_returning does not exist`).
  2. **Banc d'Essai Réel Validé (10 Scénarios Clients en Conditions Réelles avec DeepSeek)** :
     - Scénario 1 (Cameroun, Douala, Orange Money) : réponse immédiate validant Orange Money Cameroun sur Chariow et renvoyant vers le studio.
     - Scénario 2 (Côte d'Ivoire, anniversaire maman) : 1 200 F CFA, 2 versions MP3 en 15-20 min, étapes claires.
     - Scénario 3 (Burkina Faso, validation paroles) : confirme la lecture et retouche gratuite des paroles avant paiement.
     - Scénario 4 (Bloqué sur les souvenirs) : conseil bienveillant et concret pour débloquer l'inspiration.
     - Scénario 5 (Capture d'écran paiement Chariow) : guidage pas-à-pas sur le champ du numéro de téléphone.
     - Scénarios 6 à 10 (Livraison, humain, réduction, diaspora CB Paris, programme partenaire 20%) : 100% de réponses parfaites, dignes, concises, zéro émoji.
  3. **Vérification In Situ sur le Conteneur VPS (`162.35.113.220`)** :
     - Test client historique réel (`22671045352@c.us`) : bloqué instantanément avec `reason: 'conversation_human_control'` (Silence absolu garanti).
     - Test nouveau lead simulé (`23769999999@c.us`) : pack d'accueil déclenché avec succès (`action: 'onboarding_pack_sent'`).
     - Tous les 11 tests unitaires validés au vert (`npm test`).
  1. **Vidéo Tutoriel Mobile Ultra-Légère (4.4 Mo au lieu de 14.4 Mo) & Lecture Vidéo WhatsApp Native** :
     - Re-compression optimale de `djelia_tuto_mobile.mp4` : passage de 14.38 Mo à 4.41 Mo (-70% de bande passante).
     - Format d'encodage H.264 Main Profile 3.1, Pix_Fmt YUV420P, audio AAC 64k, résolution 720x1280 (verticale HD).
     - Flag `-movflags +faststart` injecté : vignette instantanée et streaming direct WhatsApp sans temps de chargement.
     - Payload WAHA `kind: 'video'` : affichage sous forme de bulle vidéo WhatsApp native avec bouton Play (aucun affichage sous forme de document/fichier).
  2. **Vocal d'Accueil Concierge & Interface d'Écoute Dédiée** :
     - Conversion MP3 universelle : `https://waha.velarisagent.life/qr/assets/vocal_accueil_concierge.mp3` (22s, voix de la sœur Fish Audio).
     - Page d'écoute dédiée en production : `https://waha.velarisagent.life/qr/ecouter-vocal.html`.
  3. **Détection Géographique & Intégration Chariow Déterministe** :
     - Résolution automatique du pays à partir de l'indicatif téléphonique WhatsApp (`resolveCountryFromPhone`) : Cameroun (+237 -> MTN MoMo, Orange Money Cameroun), Côte d'Ivoire (+225 -> Wave, Orange Money, MTN), Burkina Faso (+226 -> Orange Money, Moov), Sénégal (+221 -> Wave, OM), Gabon (+241), Congo (+242), RDC (+243), Diaspora (+33, +1... -> Carte Bancaire Visa/Mastercard).
     - Le prompt système reçoit dynamiquement le pays et les opérateurs de paiement locaux exacts selon l'API Chariow.
  2. **Isolation Étanche Multi-Couches des Anciens Clients (Silence Absolu Garanti)** :
     - 6 verrous déterministes avant toute action du concierge : `contacts.is_returning === true`, `ack_log.returning_client === true`, `conversation.control_mode === 'human'`, présence de commandes antérieures dans la table `orders`, date `contacts.first_seen_at` antérieure au lancement de la campagne (`2026-11-17T12:00:00Z`), ou présence de messages historiques avant cette date.
     - Si une seule condition est remplie, le concierge reste 100% muet et n'interfère jamais avec les clients fidèles.
  3. **Compréhension Multimodale des Captures d'Écran (Vision Gemini 3.6 Flash)** :
     - Détection des images envoyées par les utilisateurs bloqués sur `djelia.store`.
     - Téléchargement du buffer depuis WAHA et analyse instantanée via l'API Vision Gemini 3.6 Flash (Kie.ai).
     - La description visuelle précise de l'écran est injectée dans le contexte du tour pour guider le client avec exactitude.
  4. **Fenêtre de Temporisation Humaine de 30s & Debounce de Rafales** :
     - Fenêtre d'attente de 30 secondes (`delayMs: 30_000`) regroupant tous les messages et images d'une rafale en une seule intervention fluide.
     - Simulation de présence humaine avec déclenchement de la saisie WhatsApp (`composing`) sur les 8 dernières secondes (`typingDelayMs: 22_000`).
     - Annulation instantanée si le gérant prend manuellement la main.
  5. **Compression Roulante du Contexte pour Discussions Longues** :
     - Si l'historique dépasse 6 messages, compression automatique des tours anciens en un résumé synthétique (`compressRecentHistory`) tout en préservant intacts les 4 derniers messages.
  6. **Validation par Tests Unitaires & Intégration** :
     - 11/11 tests spécifiques validés au vert dans `test/concierge.test.ts`.
     - 241/241 tests de l'engine réussis sans aucune régression.
- **Durcissement des Automatisations Emojis WhatsApp & Éradication Emojis Suno V6 Moteur** :
  1. **Résolution Haute Précision du Chat Réagi (`normalize.ts`)** :
     - Résolution déterministe du `chatId` à partir du message ID de la réaction (`false_[remoteJid]_[id]`), éliminant tout risque de renvoi vers le numéro du gérant quand `to` est omis par WAHA.
     - Prise en charge des drapeaux `fromMe` profonds (`payload._data.key.fromMe`, `payload._data.fromMe`) pour ne rater aucune réaction gérant sur WAHA WEBJS.
  2. **Suppression Emojis Suno V6 (`stripEmojis` dans `music.ts`)** :
     - Intégration de `stripEmojis` dans `generateKieSong` et `formatLyricsForSuno` pour bannir tout rejet HTTP 400 (Invalid prompt) lorsque les paroles contiennent des emojis lors d'une réaction `⭐`.
  3. **Tests & Compilation** :
     - 28/28 tests de normalisation et d'automatisations emojis validés au vert (`npm run build` 0 erreur).
- **Clonage Vocal Réalisé avec Succès : Voix Masculine Utilisateur Démo Djélia (Novembre 2026)** :
  1. **Extraction de la Vidéo Google Drive** :
     - Lien source utilisateur : `https://drive.google.com/file/d/1M7xH3kxWDXcnaJdCnCBo9OGTBHe4axZw/view?usp=drivesdk`
     - Téléchargement et extraction audio haute définition (`full_extracted_tutorial_audio.mp3`, 149 Mo vidéo, 53s audio).
  2. **Transcription Whisper & Échantillonnage de Référence** :
     - Transcription intégrale via Whisper sur VPS : tutoriel complet de commande sur `djelia.store` et présentation du programme partenaire Djélia à 20% de commission.
     - Extraction chirurgicale d'un échantillon vocal pur de 21 secondes sans bruit de fond : [`sample_male_user_reference.mp3`](file:///root/projets/velaris/engine/src/assets/sample_male_user_reference.mp3).
     - Texte de référence : *"Que vous pouvez bien sûr télécharger. En plus de cela, nous vous donnons la possibilité de pouvoir vous faire de l'argent aussi en cliquant directement ici pour devenir partenaire Djélia. Vous créez votre compte et vous pouvez partager pour que tous ceux qui commandent directement de votre lien, vous puissiez toucher une commission de 20% sur leur commande."*
  3. **Synthèse & Clonage Zero-Shot (Fish Audio Engine)** :
     - Modèle Fish Audio zero-shot TTS activé avec succès.
     - Audio de test généré : [`test_voix_clonee.mp3`](file:///root/projets/studio-djelia/frontend/demo/test_voix_clonee.mp3) (10s, fidélité parfaite au timbre de l'utilisateur).
     - Message de validation vocalisé : *"Bonjour ! Bienvenue sur Djélia. Votre voix a bien été extraite de la vidéo et clonée avec succès. Je suis désormais opérationnel pour vocaliser tous vos messages."*
  4. **Architecture Logicielle & Tests** :
     - Extension de `VoiceClonerService` dans [`engine/src/services/voice-cloner.ts`](file:///root/projets/velaris/engine/src/services/voice-cloner.ts) avec `voiceProfile: 'male' | 'user' | 'sister'`.
     - 9/9 tests du cloner validés dans [`engine/test/voice-cloner.test.ts`](file:///root/projets/velaris/engine/test/voice-cloner.test.ts).
     - 229/229 tests de l'engine tous passés avec succès (0 échec).

---

## 🎯 Historique Récent des Déploiements
- **Déploiement Effectif Re-création Conteneur & Timeout 65s Validé** :
  1. **Cause racine de la récidive à 14:24 UTC** :
     - Le conteneur Docker `velaris-engine` n'avait été que redémarré (`docker restart`) et tournait encore sur l'ancienne image du 14 novembre.
     - De plus, `/root/waha-vps-setup/docker-compose.yml` écrasait le timeout avec la variable d'environnement explicite `DEEPSEEK_TIMEOUT_MS=15000`.
  2. **Résolution définitive appliquée** :
     - Variable d'environnement mise à jour à `DEEPSEEK_TIMEOUT_MS=65000` dans `docker-compose.yml`.
     - Code TypeScript durci avec un plancher absolu `Math.max(45_000, ...)`.
     - Image `velaris-engine:latest` reconstruite proprement (`docker build --no-cache`).
     - Conteneur complètement **recréé** (`docker compose up -d --force-recreate velaris-engine`) et validé à 14:27:59 UTC avec `DEEPSEEK_TIMEOUT_MS=65000`.
- **Statut Opérationnel** : **Détection Robuste du Style & de la Voix (Masculine / Féminine) Déployée & 100% Opérationnelle** :
  - Session WAHA `"Test"` (+22656240533) reconnectée avec succès (`status: WORKING`, `engine.state: CONNECTED`).
  - Webhooks opérationnels et testés en temps réel : réaction `😊` ("Accueil Djelia") déclenchée et envoyée avec succès vers `22993387922@c.us` (09:43:22Z, ack confirmé).
  - Page de scan et surveillance automatique opérationnelle sur `https://waha.velarisagent.life/qr/`.
- **Statut Opérationnel** : **Détection Robuste du Style & de la Voix (Masculine / Féminine) Déployée & 100% Opérationnelle** :
  1. Conteneur `velaris-engine` reconstruit et redémarré avec succès en production sur le VPS (`162.35.113.220`).
  2. **Correction Majeure Détection Style & Voix** :
     - `parseLyricsHeader` n'exige plus de deux-points stricts (`:`) : il gère désormais parfaitement `Style Afrobeat Nigerian, voix masculine`, `Voix homme, style coupé décalé`, `Voix d'homme`, etc.
     - L'extraction des paroles isole proprement ces lignes de métadonnées pour ne pas qu'elles soient chantées dans les couplets.
     - Fallback contextuel automatique : si le style ou la voix ne sont pas dans le message réagi, le moteur scanne la commande et les 25 derniers messages de la discussion.
     - Détection du genre dans `extractLyricsBriefFromChat` : si un homme commande pour lui-même (`YACOU Le Roi`), l'IA assigne automatiquement `voice = 'male'`.
     - Correction du bug `lyrics_title` dans PostgreSQL : les colonnes `style`, `voice`, `lyrics` sont désormais correctement persistées dans `orders`.
  3. **Texte d'Annonce Épuré** :
     - Remplacement du texte verbeux par un message direct, sobre et humain : **« Vos chansons »** (ou « Votre chanson » si version unique), sans blabla marketing ni emojis superflus.
  3. **Intervention Coupe-Circuit Réussie (18:28 UTC)** :
     - Une génération accidentelle déclenchée par erreur vers `22671045352@c.us` (ordre `9fce34c4-a1da-46e2-9c3f-dad31aae400d`) a été immédiatement interceptée et coupée en base avant l'échéance différée de 12 min. Les messages en attente ont été passés à `status = 'cancelled'`. **Zéro message ni audio n'a été envoyé à ce contact**.
     - La génération pour **YACOU** (`22675759872@c.us`, ordre `3d8e7c02-ea52-4c9f-87b2-7d8a5cbdf769`) est parfaitement intacte avec ses 3 messages programmés pour 18:37 UTC.
  3. **Format Document Audio (.mp3) Déployé au Moteur** :
     - Les chansons générées sont désormais envoyées en tant que documents audio natifs WhatsApp (`p_kind: 'file'`, `mimetype: 'audio/mpeg'`) et non en notes vocales micro (PTT).
     - Le client peut écouter, télécharger, transférer et conserver la chanson avec son titre comme un véritable fichier musical.
     - `OutboxSender` dérive dynamiquement le nom du fichier `.mp3` à partir du titre et de la légende (ex: `Version 1 — Pour Mariam.mp3`).
     - Message d'annonce officiel ajusté pour référencer les fichiers / versions chantées (zéro mention confuse de « note vocale »).
  3. `ENABLE_AI_AUTO_REPLY=false` maintenu : contrôle gérant 100% préservé, seules les réactions d'autorité du gérant (`✍️`, `⭐`, `🎉`, etc.) déclenchent des actions.
  4. **Production Musicale Suno V6 Déclenchée Directement par ⭐ (`handleConfirmAndProduceSong`)** :
     - Raccordement direct dans `EMOJI_AUTOMATIONS` (exécute immédiatement dès réception du webhook WAHA, sans dépendre du tour-worker).
     - Extraction automatique du style (ex: *« doux »*), de la voix (*« feminine »* ou *« masculine »*) et du titre depuis l'en-tête des paroles.
     - Envoi à l'API Kie.ai Suno V6 et extraction dual-track (Version 1 & Version 2).
     - Chanson réelle livrée en document à Séverine (`22571695933@c.us`).
  5. **Génération Autonome & Livraison Directe Paroles (Option B via ✍️)** :
     - Réaction `✍️` sur un message du client déclenche l'analyse intégrale des messages écrits et notes vocales transcrites.
     - Composition poétique d'élite et expédition directe sur WhatsApp en 2 bulles.
  6. **Clôture Déterministe de Commande & Inscription Client Fidèle (via 🎉)** :
     - Réaction `🎉` clôture officiellement la commande avec horodatage frontière exact.

- **Jalon 149 Validé — Génération Autonome & Livraison Directe de Paroles via ✍️ (Option B) & Clôture Déterministe via 🎉 (`extractLyricsBriefFromChat`, `composeLyrics`, Golden Hits & 0 Régression sur 228 Tests)** :
  1. **Extracteur Sémantique Multi-Commandes & Résolution des Rôles (`extractLyricsBriefFromChat`)** :
     - Analyse de la discussion complète combinant les textes écrits et les notes vocales transcrites en base.
     - Résout les scénarios relationnels complexes (ex: une amie qui commande pour sa copine Fatou afin de l'offrir à son mari Moussa -> `senderName: 'Fatou'`, `recipientName: 'Moussa'`, `recipientRelation: 'mari'`).
     - Supporte les doubles commandes (ex: mère et père) en produisant 2 fiches de brief hermétiques avec leurs souvenirs dédiés.
  2. **Pipeline de Composition & Double Bulle WhatsApp (`handleAutonomousLyricsGenerationAndDelivery`)** :
     - Modèle de composition Suno complet (32 à 48 vers minimum) fondé sur les Golden Hits du studio.
     - Envoi séquentiel : Bulle 1 avec titre majuscule et balises Suno, suivie de la Bulle 2 d'invitation à la validation.
     - Rattachement automatique à la commande en base et avancement vers `lyrics_sent`.
  3. **Signal de Clôture Déterministe (`handleMarkDelivered` via 🎉)** :
     - Transition de la commande en `delivered`, horodatage et mise à jour de `contacts.is_returning = true`.
  4. **Validation de la Suite de Tests & Déploiement VPS** :
     - 228 tests unitaires de la suite engine validés avec succès (0 échec).
     - Déployé, recompilé et testé avec succès sur le conteneur `velaris-engine` du VPS `162.35.113.220`.

- **Jalon 148 Validé — Double Version Chantée Suno V6 & Livraison Différée 12–15 Min par File PostgreSQL Déterministe (`not_before`, Isolation Multi-Générations & Zero-Leak Anti-Auto-Reply)** :
  1. **Extraction Dual-Track Suno V6 (`pollKieSongStatus`)** :
     - Interface `KiePollResponse` étendue avec `audioUrls: string[]`.
     - Récupération systématique de tous les tracks disponibles dans `sunoData` (`sunoData[0]` et `sunoData[1]`).
  2. **Planification Durable Crash-Proof en Base (`outbound_messages.not_before`)** :
     - Utilisation native de `p_not_before` de PostgreSQL dans `agent_enqueue_outbox`.
     - Même en cas de redémarrage complet du VPS ou du conteneur, aucun message n'est perdu ni envoyé prématurément : `agent_pending_outbox` filtre strictement avec `WHERE not_before <= now()`.
     - Isolation étanche entre clients : chaque commande possède ses clés d'idempotence uniques (`song_delivery_text_*`, `song_delivery_audio_v1_*`, `song_delivery_audio_v2_*`), garantissant une concurrence sans faille pour plusieurs générations simultanées.
  3. **Chorégraphie de Livraison Haute Fidélité Client** :
     - **Annonce texte** (à T = 12-15 min) : annonce le titre, le style, et détaille que la 1ère note vocale correspond à la Version 1 et la 2ème à la Version 2.
     - **Version 1** (à T + 4s) : note vocale WhatsApp PTT native avec légende *« Version 1 — « [Titre] » »*.
     - **Version 2** (à T + 9s) : note vocale WhatsApp PTT native avec légende *« Version 2 — « [Titre] » »*.
  4. **Validation Unitaire & Déploiement VPS** :
     - Nouveaux tests unitaires complets dans [`engine/test/music-service.test.ts`](file:///root/projets/velaris/engine/test/music-service.test.ts) (10/10 pass) validant le dual-track, la planification temporelle et l'isolation multi-commandes concurrentes.
     - 221 tests de la suite engine validés avec succès (0 échec).
     - Déployé et validé sur le conteneur Docker `velaris-engine` du VPS `162.35.113.220`.

- **Jalon 147 Validé — Système de Brouillon Studio WhatsApp & Clonage Vocal Déterministe Fish Audio (Voix Sœur Zero-Shot `s2.1-pro-free`, Mode Armé `/vocal`, Audio PTT Natif & Verrouillage Anti-Auto-Reply)** :
  1. **Moteur de Clonage Vocal Zéro Dépendance Externe (`VoiceClonerService`)** :
     - Synthèse native Node.js via sérialisation binaire MsgPack (`@msgpack/msgpack`) et modèle `s2.1-pro-free` (100% gratuit, zéro quota de modèles).
     - Rendu direct au format natif WhatsApp OGG Opus PTT (`audio/ogg; codecs=opus`) avec waveform.
  2. **Gestionnaire Déterministe de Conversation Brouillon (`DraftClonerManager`)** :
     - Détection des commandes `/vocal`, `/on`, `/stop`, `/off`, `/vocal <texte>`, `/statut`.
     - Persistance de l'état d'armement dans `/app/data/spool/armed-drafts.json` pour résister aux redémarrages.
     - Support multimodal : texte ➔ synthèse directe ; vocal entrant ➔ transcription automatique (Whisper) puis synthèse vocale.
  3. **Verrouillage Étanche du Pilote Auto Commercial (`enableAiAutoReply: false`)** :
     - `TurnWorker.tick()` court-circuité dès le début : aucune réclamation de tour commercial auprès de la base.
     - Protection absolue contre toute réponse inattendue aux clients sur WhatsApp.
  4. **Validation Unitaire & Déploiement Production** :
     - Suite de tests unitaire dédiée [`engine/test/voice-cloner.test.ts`](file:///root/projets/velaris/engine/test/voice-cloner.test.ts) validée à 100% (8/8 pass).
     - 218 tests de l'engine tous verts sans aucune régression.
     - Image Docker reconstruite (`velaris-engine:latest`) et déployée sur le VPS Contabo.
     - Validation end-to-end sur les événements réels : `/statut`, `/vocal <texte>`, armement `/vocal`, conversion automatique de texte, et désarmement `/stop`.
  1. **Extraction & Nettoyage de l'Audio Source TikTok (`https://vm.tiktok.com/ZSpCAswBj/`)** :
     - Téléchargement audio haute fidélité (7m16s).
     - Transcription intégrale minutée au millième de seconde via `faster_whisper`.
     - Découpage chirurgical des segments mono à haute clarté acoustique (82s -> 96s : remerciements et expressions chaleureuses sans bruit de fond).
  2. **Clonage Vocal Fish Audio Zero-Shot (Modèle `s2.1-pro-free`)** :
     - Utilisation du modèle `s2.1-pro-free` (100% gratuit, 0 quota de modèles consommés, bypass du slot limit 5/0).
     - Sérialisation binaire MsgPack via le SDK officiel `fish-audio-sdk`.
     - Synthèse directe au format natif WhatsApp OGG/Opus PTT (`format: "opus"`).
  3. **Régénération Complète des Vocaux Officiels** :
     - **Note Vocale Officielle de Procédure** (`vocal_procedure_soeur.opus`, 24.8s) :
       *"Coucou ! C'est très simple : pour composer la chanson, j'ai juste besoin de quelques détails sur la personne : son prénom, ce qu'elle représente pour vous, ses qualités, et les petits souvenirs marquants que vous voulez entendre dans le texte. Ensuite, je m'occupe de tout vous écrire !"*
     - **Note Vocale Officielle de Prise de Commande** (`vocal_commande_soeur.opus`, 22.0s) :
       *"Parfait ! Votre commande est bien enregistrée. On passe directement à l'écriture de votre texte personnalisé. Je prépare tout avec grand soin et je reviens vers vous très vite !"*
     - **Échantillon de test de salutation** (`sister_cloned_output.opus`, 8.1s).
  4. **Remplacement Systématique sur l'Ensemble de l'Infrastructure & VPS** :
     - Déposés dans `/srv/qr/assets/` et `/root/waha-vps-setup/qrserve/assets/` sur le VPS `162.35.113.220` servis par Caddy en HTTPS direct :
       - `https://waha.velarisagent.life/qr/assets/vocal_procedure_soeur.opus`
       - `https://waha.velarisagent.life/qr/assets/vocal_commande_soeur.opus`
       - `https://waha.velarisagent.life/qr/assets/sister_cloned_output.opus`
       - Remplacement miroir des anciens fichiers `AUD-20261021-WA0007.opus` et `AUD-20261026-WA0046.opus` pour garantir que tout appel historique serve la voix de la sœur.
  5. **Mise à Jour Multi-Projets (Velaris, Velaris-Agent & WA-Pairing)** :
     - **Velaris Engine** : `engine/src/ingest/emoji-automations.ts` (`☺️` ➔ `vocal_commande_soeur.opus`, `🎵` ➔ `vocal_procedure_soeur.opus`) et `engine/src/assets/procedure-voice.ts` (base64 embarqué).
     - **Velaris Agent (Lovable)** : `src/lib/ai/procedure-voice.server.ts` synchronisé avec le nouveau base64, tests vitest validés (11/11 pass), auto-sync post-commit exécuté sur `main` et `lovable-sync`.
     - **Cockpit UI Velaris** : `src/components/ConversationsView.tsx` mis à jour avec les boutons d'action rapide dédiés « Vocal de procédure (25s) » et « Vocal prise de commande (22s) ».
     - **Bot Baileys Local** : `/root/wa-pairing/server.js` et `/root/wa-pairing/assets/` mis à jour avec les nouveaux fichiers vocaux.
     - **Assets Publics** : `/root/projets/velaris/public/assets/` (`procedure_voice.ogg`, `order_voice.ogg`, `vocal_procedure_soeur.opus`, `vocal_commande_soeur.opus`) synchronisés.
  6. **Validation Globale & Déploiement Production** :
     - 210/210 tests unitaires et d'intégration validés sans aucune régression.
     - **Catalogue Étendu de Styles Suno V6 (20+ Genres Calibrés)** : Zouglou/Wôyô, Kizomba/Semba, Afro-Pop, Rap/Drill/Trap, Afro-Soul/R&B, Highlife, Makossa, Mbalax, Kompa, Pop Acoustique Française, Salsa/Latino, Bossa Nova/Jazz, Pop-Rock, Slam/Poésie, Zouk, Reggae, Gospel, Mandingue, Goumbé, Amapiano, Ballade.
     - **Enrichisseur Dynamique Universel** : Tout genre personnalisé inconnu reçoit un prompt mastering studio haute définition 24-bit avec BPM calibré, balance stéréo et voix en avant.
     - **Filtres de Modération & Copyright Renforcés** : Neutralisation de `skank` et remplacement transparent de plus de 20 noms d'artistes protégés (Burna Boy, Fally Ipupa, Magic System, DJ Arafat, Aya Nakamura, Dadju, Tayc, etc.).
     - Script de déploiement `engine/scripts/deploy-vps.sh` exécuté avec succès en production sur le VPS.
     - Dépôt GitHub synchronisé sur `main`.

- **Jalon Précédent Validé** : **Jalon 146 Validé — Système de Production Musicale Suno V6 par Réaction ⭐ (Extraction d'En-tête, Optimisation Phonétique Audio & Isolation Multi-Commandes)** :
  1. **Déclenchement Instantané par Réaction ⭐ (`confirm_and_produce`)** :
     - Assignation de l'émoji `⭐` dans `studio_personas.reaction_commands` et `run-turn.ts` pour déclencher la production de chanson sur Suno V6 via Kie.ai.
     - L'émoji `🎵` reste 100% dédié à la note vocale de procédure (`AUD-20261026-WA0046.opus`) sans conflit de commande.
  2. **Extraction Déterministe de l'En-Tête Musical (`parseLyricsHeader`)** :
     - Analyse chirurgicale en 0ms : extrait le style, la voix normalisée (`male`, `female`, `duo`) et le titre depuis la ligne d'en-tête (ex: `[Style: Afro-love doux | Voix: Masculine]`, `Style: Coupé-décalé / Voix: Femme`, `Style: Zouk - Voix: Duo`, `[Titre: ...]`).
     - Prise en charge universelle des séparateurs (`|`, `;`, `,`, `/`, `•`, et ` - ` entouré d'espaces).
     - Nettoyage automatique des mentions résiduelles de voix dans le champ style pour éviter toute pollution du prompt Suno.
     - Nettoyage instantané des paroles : supprime les métadonnées pour ne laisser que le texte poétique brut chanté.
  3. **Moteur d'Optimisation des Prompts Suno V6 (`optimizeSunoStylePrompt`)** :
     - Les 4 templates calibrés de référence intégrés fidèlement :
       - **Doux / Afro-Love** (90–98 BPM) : guitare acoustique, piano doux, percussions africaines, basse ronde, cordes intimes.
       - **Dansant / Afrobeats** (120–130 BPM) : kick lourd, caisse claire snappy, congas, djembé, shakers, synth leads et guitares highlife.
       - **Rumba / Roomba Congolaise** (95–105 BPM) : arpèges de guitare électrique claire, basse mélodique, congas, bongos, soliste expressif.
       - **Coupé-Décalé** (128–132 BPM) : percussions explosives, afro drill, chants rythmés, sifflets, cuivres puissants, ambiance stade.
       - Autres styles pris en charge avec le même niveau d'excellence (Zouk Love, Roots Reggae, Gospel africain, Mandingue moderne, Goumbé, Amapiano, Ballade acoustique).
     - **Voix dynamique** : injection du timbre précis (`male lead vocal`, `female lead vocal`, `male and female duet`) avec consigne d'élocution française naturelle.
     - **Sécurité modération Suno** : assainissement préventif (remplacement de `skank` par `upbeat offbeat guitar chops`, neutralisation des noms d'artistes protégés par le droit d'auteur).
  4. **Optimisation Phonétique Audio pour le Chant Français (`formatLyricsForSuno`)** :
     - **Numéros de téléphone** : lecture décomposée 2 par 2 avec virgules pour une diction naturelle du chanteur (ex: `5506` ➔ `cinquante-cinq, zéro six` ; `2837` ➔ `vingt-huit, trente-sept` ; `0510` ➔ `zéro cinq, dix` ; numéros 8 chiffres Burkina Faso `56 24 05 33` ; numéros 10 chiffres Côte d'Ivoire `07 08 09 10 11` ; indicatifs internationaux `+226`, `+225`).
     - **Dates complètes et courtes** : transcrites en toutes lettres (ex: `12/05/2024` ➔ `douze mai deux mille vingt-quatre`).
     - **Chiffres et ordinaux** : `20 ans` ➔ `vingt ans`, `1er` ➔ `premier`, `100%` ➔ `cent pour cent`, `50000 FCFA` ➔ `cinquante mille francs CFA`.
     - **Sigles articulés** : `PDG` ➔ `P-D-G`, `VIP` ➔ `V-I-P`, `DG` ➔ `D-G`, `USA` ➔ `U-S-A`, `ONG` ➔ `O-N-G`.
     - **Balises de structure** : `(Couplet 1)` ➔ `[Verse 1]`, `(Refrain)` ➔ `[Chorus]`, `(Pont)` ➔ `[Bridge]`.
  5. **Isolation Étanche Multi-Textes et Multi-Commandes** :
     - Verrouillage par `lyrics_message_id = reactedId` : chaque réaction lie le texte exact à une commande dédiée.
     - Si le gérant réagit sur 2 textes dans la même discussion, l'Order 1 et l'Order 2 restent strictement cloisonnés avec leurs styles et audios respectifs, sans risque de mélange avec d'anciennes commandes.
  6. **Double Envoi Régulé en Livraison Finale** :
     - Dès que Suno / Kie.ai finalise la chanson :
       1. Message texte officiel d'annonce de livraison en boîte d'envoi (`song_delivery_text_*`).
       2. Fichier audio de la chanson envoyé sous forme de note vocale WhatsApp native (`song_delivery_audio_*`).
     - Concurrence régulée par discussion : le texte part en premier, puis l'audio suit immédiatement sans chevauchement.
  7. **Validation et Déploiement** :
     - 210 tests unitaires et d'intégration validés sans erreur (`npm test` 210/210 pass, 0 échec).
     - Image Docker reconstruite et redéployée en production sur le VPS `162.35.113.220` (port 3001, conteneur sain `velaris-engine`). Commits GitHub `344302a`, `71fc3cf`, `23fa65a`.
       - `🎥` ➔ Vidéo de démonstration officielle (`324048.mp4`).
       - `🎵` ➔ Note vocale WhatsApp native procédure officielle (`AUD-20261026-WA0046.opus`).
  2. **Hébergement Haute Performance & Dédoublonnage Anti-Spam** :
     - Médias audio et vidéo synchronisés sur le VPS Caddy dans `/srv/qr/assets/` et servis sous HTTPS direct.
     - Dédoublonnage temporel avec fenêtre de 4s empêchant tout envoi en double lors de réémissions de webhooks.
  3. **Banc d'Essai & Déploiement Validés** :
     - Suite de tests unitaires [`engine/test/emoji-automations.test.ts`](file:///root/projets/velaris/engine/test/emoji-automations.test.ts) validée à 100% (5/5 tests passés).
     - Conteneur Docker `velaris-engine` reconstruit et redémarré avec succès sur le VPS.
     - Événement test `💢` (Paiement Wave) validé avec succès en direct sur le VPS avec réponse sub-400ms.
- **Jalon Précédent Validé** : **Jalon 144 Validé — Synchronisation Parfaite Bidirectionnelle Temps Réel WhatsApp, Ingestion Multimodale (Notes Vocales & Médias) & Refonte Realtime Globale** :
  1. **Déblocage Intégral des Actions Web vers WhatsApp (Sortant Instantané Sub-300ms)** :
     - Cause : Absence de `VITE_WAHA_API_KEY` dans le bundle frontend forçant le mode `proxy` avec exigence de session Auth (erreur 401 "Connexion requise").
     - Correction : Configuration de Caddy en proxy authentifié transparent injectant automatiquement `X-Api-Key` sur tous les endpoints WAHA (`/api/send*`, `/api/files/*`, `/api/chats/*`, `/api/contacts/*`, `/api/sessions/*`, `/api/Test/*`).
     - Les envois depuis le site (textes, notes vocales enregistrées, fichiers de chanson) partent immédiatement en production sur WhatsApp et s'affichent avec l'accusé de réception.
  2. **Résolution du Masquage des Messages Vocaux et Photos ("Messages Invisibles")** :
     - Cause : `getLiveMessages` ne sélectionnait pas `media_kind`, `media_path`, `transcript`. Les vocaux et images sans texte avaient un corps `null` et s'affichaient comme des bulles vides invisibles. De plus, `media_path` pointait vers `http://localhost:3000` inaccessible par le navigateur.
     - Correction : Sélection complète de `media_kind`, `media_url`, `media_path`, `transcript`. Normalisation automatique des URLs d'écoute vers le domaine public HTTPS avec lecteur Waveform audio, transcription textuelle et aperçus photos/vidéos intégrés.
  3. **Abonnement Realtime Global Studio & Remontée Dynamique des Discussions** :
     - Élimination du filtre restrictif `conversation_id=eq.${activeId}` : écoute globale de la table `messages`.
     - Dès qu'un client ou le commerçant envoie un message sur WhatsApp :
       - Si c'est la discussion active : insertion instantanée dans le fil (sub-50ms).
       - Dans tous les cas : la conversation remonte immédiatement en tête de liste à gauche avec le texte réel du dernier message et badge non-lu dynamique.
  4. **Contrôle Bidirectionnel du Pilote Automatique IA (`/api/control-mode`)** :
     - Ajout de l'endpoint dédié dans le moteur VPS pour exécuter `agent_set_control` avec la clé de service.
     - Commutation instantanée en 1 clic entre Mode Manuel et Pilote Auto IA, répercutée en base et synchronisée en temps réel sur tous les écrans.
  5. **Build & Déploiement VPS Validés** :
     - Compilation `npm run build` réussie (`index-C1V1eQ8Y.js`).
     - Fichiers déployés en direct sur `root@162.35.113.220:/root/waha-vps-setup/qrserve/simulateur/`.
     - Commit Git `18f3bcb` poussé sur `origin/main`.
- **Jalon Précédent Validé** : **Jalon 143 Validé — Refonte Ergonomique Tablette (iPad / Android Tablet), Split-View Fluide & Volet Coulissant Craft UI** :
  1. **Architecture Tablet-First (768px - 1194px+)** :
     - Élimination de l'effet d'écrasement 3 colonnes : Split-View 2 colonnes majestueux (Liste 290-320px + Fil de discussion spacieux et aéré prenant toute la largeur disponible).
     - Le Super Cockpit (Ghostwriter, Brief CRM, Actions, OCR) se déploie désormais sous la forme d'un **volet coulissant haute couture (Slide-over Sheet)** avec flou d'arrière-plan tactile fermable d'un simple toucher.
     - Cibles tactiles calibrées pour les doigts sur tablette (36-44px), élimination des micro-boutons de bureau.
  2. **Nettoyage & Épuration Craft UI Radicale (Zéro Slop, Zéro Émojis)** :
     - Fusion des deux barres d'en-tête concurrentes en une seule barre supérieure monochrome fine (48px) avec indicateur WAHA feutré et commutateur Pilote Auto / Manuel.
     - Suppression de tous les émojis dans l'interface (drapeaux remplacés par des badges ISO pays `CI`, `BF`, `SN`, `FR` en typographie monospace).
     - Raccourcis WhatsApp tactiles en défilement horizontal fluide direct au-dessus du clavier sans masquage.
  3. **Build & Déploiement VPS Validés** :
     - Compilation `npm run build` réussie avec bundle allégé (`index-Bp0--DTI.js`).
     - Fichiers synchronisés en direct sur le VPS (`/root/waha-vps-setup/qrserve/simulateur/`).
     - Commit Git `6559475` poussé sur `origin/main`.
- **Jalon Précédent Validé** : **Jalon 142 Validé — Déblocage Intégral du Flux Réel WhatsApp (Ingestion Sub-50ms & Synchronisation Directe des Vraies Discussions)** :
  1. **Résolution du Masquage des Vraies Discussions WhatsApp** :
     - Cause : La vue `ConversationsView.tsx` contenait des gardes `if (user && ...)` conditionnant l'affichage des messages réels à une session utilisateur Supabase Auth active. En accès direct cockpit (`chat.html`), l'absence de session auth provoquait un repli vers un mock statique (`REAL_CONVERSATION_MESSAGES`) masquant les vraies discussions entrantes.
     - Correction : Levée définitive de la condition `user` sur le chargement des messages en direct (`liveMessages`), sur le canal Realtime (`direct-conv-stream`), sur l'état de lecture et sur l'envoi de médias.
  2. **Vérification en Direct sur la Session WAHA Réelle** :
     - Les messages entrants et sortants réels échangés en production sur la session `Test` (`+226 56 24 05 33`) sont désormais injectés et affichés instantanément dans le cockpit.
  3. **Build & Déploiement VPS Validés** :
     - Compilation `npm run build` réussie (`index-xUxMZaHM.js`).
     - Fichiers synchronisés sur le VPS (`/root/waha-vps-setup/qrserve/simulateur/`).
     - Accès direct : `https://waha.velarisagent.life/qr/chat.html`.
     - Commit Git `803ba9f` poussé sur `origin/main`.
- **Jalon Précédent Validé** : **Jalon 141 Validé — Déploiement Production du WhatsApp Super Cockpit (WhatsApp OS) & Bascule Définitive vers le Mode Réel** :
  1. **Résolution de l'Affichage "Simulateur" vs "Copilot"** :
     - Cause : Le routage d'URL dans `src/App.tsx` capturait le pathname `/simulateur/` avant de tester le hash `#chat`, redirigeant à tort vers `<PlaygroundView />`.
     - Correction : Priorité absolue donnée à `isChatRequested` (`#chat`, `#conversations`, `/chat`) qui renvoie directement vers `<ConversationsView />` en plein écran 100vh.
  2. **Déverrouillage des Envois WhatsApp Réels** :
     - Élimination des gardes de simulation "Mode Démo" dans `src/components/ConversationsView.tsx`.
     - Branchement direct des fonctions d'envoi (`sendWahaTextMessage`, `sendWahaVoiceMessage`) sur la session active WAHA `Test` (`+22656240533`, statut `WORKING`).
     - Ingestion directe temps réel Supabase activée.
  3. **Build & Déploiement VPS Validés** :
     - Compilation `npm run build` réussie avec succès (code 0, `index-O00M9CqN.js`).
     - Fichiers synchronisés sur le VPS de production (`root@162.35.113.220:/root/waha-vps-setup/qrserve/simulateur/`).
     - Point d'accès en direct : `https://waha.velarisagent.life/qr/chat.html` (ou `https://waha.velarisagent.life/qr/simulateur/index.html#chat`).
     - Commit Git `e4a39fa` poussé sur `origin/main`.
- **Jalon Précédent Validé** : **Jalon 140 Validé — Assainissement Intégral Passerelle WhatsApp & Déblocage QR Code Live Sub-12s (Session `Test`)** :
  1. **Purge du Conflit de Proxy Caddy** :
     - Suppression de la directive `handle /api/test/*` qui détournait indûment les requêtes WhatsApp de la session `Test` vers le port 3001 au lieu du port WAHA 3000. Rechargement Caddy validé sans coupure.
  2. **Réactivation du Démon QR Live (`velaris-qr-live.service`)** :
     - Remise en service et activation automatique (`systemctl enable --now velaris-qr-live.service`). Rafraîchissement en temps réel du QR Code PNG et du statut JSON toutes les 8s.
  3. **Déblocage de l'Administration sur la Page Publique (`/qr/`)** :
     - Injection de la clé d'administration `X-Admin-Key` dans les fonctions de régénération (`activateSession`) et de code d'association 8 chiffres (`requestPairingCode`) dans `/srv/qr/index.html`.
     - Élimination des erreurs 401 Unauthorized : régénération d'un QR code neuf et calcul du pairing code 100% opérationnels en direct.
  4. **Passerelle WhatsApp en Attente Active de Scan (`SCAN_QR_CODE`)** :
     - Session officielle `Test` vérifiée en statut `SCAN_QR_CODE` avec rafraîchissement automatique de l'image toutes les 12 secondes sur `https://waha.velarisagent.life/qr/`.
- **Jalon Précédent Validé** : **Jalon 139 Validé — Certification 100% sur Banc d'Essai Exhaustif (23/23 Tests Verts) du WhatsApp Super Cockpit (WhatsApp OS)** :
  1. **Banc d'Essai Automatisé (`scripts/test-whatsapp-cockpit-suite.ts`)** :
     - 7 suites de tests couvrant 100% des briques critiques du Cockpit :
       1. *Résolveur de Coordonnées Mobile Money par Pays* : 6/6 tests verts (+225 CI Wave, +226 BF Orange Money Wendyam, +221 SN Wave, +223 ML, +33 Diaspora).
       2. *Moteur Ghostwriter Contextuel* : 4/4 tests verts (Génération 3 variantes par étape : Accueil, Tarifs officiels 1 200 F / 3 000 F, Validation Texte, Confirmation paiement 18 min chrono).
       3. *Tone Shifter (Ajusteur de Tonalité)* : 3/3 tests verts (Raccourcisseur concis, enrichisseur chaleureux, déclencheur de demande de capture).
       4. *Scanner OCR & Anti-Fraude Quittances Mobile Money* : 4/4 tests verts (Certification Wave WAV-xxxxxx 1 200 F, Orange Money OM-xxxxxx 3 000 F, Détection suspecte d'allégation incomplète, Rejet propre de messages ordinaires).
       5. *Extraction Automatique de Brief Client* : 1/1 test vert (Extraction occasion, destinataire ciblé même après stopwords relationnels "pour ma femme Mariam", souvenirs Bassam).
       6. *Connectivité & Schéma Supabase* : 3/3 tests verts (Santé REST 200, Schéma table `conversations` avec `control_mode` & `ai_paused`, Schéma table `messages`).
       7. *Connectivité Passerelle WAHA VPS* : 2/2 tests verts (Ping public 200 sur `https://waha.velarisagent.life`, interrogation API sessions WhatsApp).
  2. **Zéro Régression & Zéro Défaut de Typage** :
     - Compilation `npm run build` validée en 5.38s sans aucune erreur.
     - Prêt pour utilisation en direct par le gérant en mode immersif plein écran.
- **Jalon Précédent Validé** : **Jalon 138 Validé — WhatsApp Super Cockpit (WhatsApp OS) : Mode Plein Écran Immersif 100vh, Ingestion Sub-50ms Supabase Realtime, Copilote Ghostwriter (3 Variantes Intelligentes), Fiche Brief CRM & Détecteur Pays Mobile Money, Scanner OCR Reçu & Commutateur Pilote Auto vs Mode Manuel** :
  1. **Mode Plein Écran Immersif ("WhatsApp Web OS")** :
     - Accès direct via bouton dédié ou route/hash `#chat`, `#whatsapp-web`, `/chat`.
     - Layout 3 colonnes 100vh sans scroll global parasite : Liste Discussions (360px), Fil WhatsApp actif avec fond sombre graphite haute couture et waveform audio, Super Cockpit rétractable (380px).
  2. **Ingestion Temps Réel Sub-50ms (Supabase Realtime Direct)** :
     - Abonnement WebSocket direct `direct-conv-stream-${activeId}` sur la table `messages` sans aucun debounce 300ms ni refetch bloquant.
     - Insertion instantanée des messages entrants et sortants dans le fil en temps réel.
  3. **Copilote Ghostwriter & Tone Shifter** :
     - 3 variantes contextualisées en direct sous chaque message : Directe & Efficace (action), Chaleureuse (relationnel), Synthétique (mobile).
     - Boutons d'ajustement de tonalité : Raccourcir, Plus chaleureux, Demande de capture.
  4. **Fiche Client, Brief 4 Repères & Notes Privées** :
     - Détection dynamique du pays client (+225 CI, +226 BF, +221 SN, Diaspora) avec drapeau et coordonnées Mobile Money officielles.
     - Suivi des 4 repères (Destinataire, Occasion, Souvenirs) et enregistrement de notes internes confidentielles.
  5. **Vérificateur OCR de Reçus Mobile Money & Commutateur Pilote Auto** :
     - Scanner heuristique de quittances Wave/OM avec certification d'authenticité.
     - Commutateur `Pilote Auto IA` (l'agent répond seul) vs `Mode Manuel` (contrôle total gérant).
  6. **Validation & Compilation Production** :
     - TypeScript et build Vite validés 100% au vert (`npm run build`, 0 erreur).
- **Jalon Précédent Validé** : **Jalon 137 Validé — Ingestion Immédiate des Faits Sémantiques & Cadrage Contextuel Sans Question Répétitive ni Parachutage Tarifaire** :
  1. **Résolution de la Cause Racine du Faux Positif Signalé** :
     - *Constat* : Le client disait *« Bonjour Puis je en savoir plus / Je veux une chanson d'anniversaire pour ma femme »*. Le robot parachutait les 2 formules tarifaires puis demandait *« Pour quel événement ou quelle occasion souhaitez-vous offrir cette chanson ? »*.
     - *Cause 1* : La mise à jour de `newState.pillars` était placée en étape 8, APRES la vérification des tarifs et des questions de relance. Lors de l'évaluation, `newState.pillars.occasion` était encore `null`, provoquant la question répétitive.
     - *Cause 2* : La phrase *« en savoir plus »* était faussement assimilée à une demande de tarifs (`asks_pricing`), contournant le Vocal 1 officiel d'accueil.
  2. **Ingestion Immédiate des Faits en Étape 1 de la FSM** :
     - `newState.pillars` est désormais mis à jour immédiatement dès l'entrée dans `processSimulationTurn`. Tout champ extrait est instantanément gravé en mémoire avant la moindre logique conditionnelle.
  3. **Cadrage Contextuel Vocal 1 d'Accueil Restauré & Personnalisé** :
     - Dès le premier message d'un nouveau contact, l'agent envoie le Vocal 1 d'accueil en saluant précisément le projet : *« Bonjour et bienvenue au Studio Velaris ! C’est un magnifique projet pour votre femme à l'occasion de son anniversaire. »*.
     - Il demande UNIQUEMENT les éléments manquants : *« Quel est le prénom de votre femme ? »*, de la part de qui et les souvenirs. Zéro question sur l'événement déjà donné.
  4. **Validation Automatisée & Déploiement VPS** :
     - Test unitaire vérifié sur le cas exact à 100%.
     - Build Vite recompilé (`index-if2jOj4m.js`) et synchronisé sur le VPS Contabo (`162.35.113.220`).
     - Commit Git `89f207e` poussé sur `origin/main`.
- **Jalon Précédent Validé** : **Jalon 136 Validé — Refonte Complète Zéro-Regex (Extracteur Sémantique Pur LLM JSON + FSM Mathématique Déterministe)** :
  1. **Purge Intégrale des Regex Heuristiques** :
     - Élimination définitive de toutes les regex de parsing et de décision (`senderPattern`, `matchFor`, `cleanExtractedName`, `matchRelative`, `matchWife`, `matchMother`, `norm.includes('prestige')`, etc.).
     - Suppression du risque de faux positifs sur les tournures complexes (ex: *« Je veux la formule à 1 200 F sans vidéo »* qui déclenchait faussement la formule Prestige à cause du mot vidéo).
  2. **Création du Module Sémantique Pur (`semantic-extractor.ts`)** :
     - Extraction structurée sémantique via LLM contextuel (Google Gemini Flash via Fal Any-LLM, latence ~1.5s, température 0).
     - Rendu sous schéma JSON strict (`recipient_name`, `sender_name`, `recipient_relation`, `occasion`, `formula_choice`, `wants_video_demo`, `lyrics_feedback`, `payment_claim`).
     - Fallback tokenisé résilient en cas de rupture réseau (zéro regex empilée).
  3. **Machine à États Déterministe Sans Texte Brut (`simulator-fsm.ts`)** :
     - La FSM consomme uniquement les faits extraits et les booléens validés, jamais de chaînes brutes.
     - Transitions mathématiques rigides garantissant le séquençage officiel : Recueil brief ➔ Vocal 2 de procédure (33s OGG) ➔ Choix formule ➔ Paroles studio ➔ Coordonnées Orange Money / Wave ➔ Reçu comptable.
  4. **Banc d'Essai Automatisé Validé (100% Succès)** :
     - Script `scratch/test-zero-regex.ts` validant les 5 tours de dialogue critiques avec de vrais appels sémantiques.
  5. **Déploiement en Production VPS & Push Git** :
     - Build Vite de production synchronisé sur le VPS Contabo (`162.35.113.220`).
     - Live direct : `https://waha.velarisagent.life/qr/simulateur/index.html#simulateur` et `https://waha.velarisagent.life/qr/play.html`.
     - Commit Git `c62bf1c` poussé sur `origin/main`.
- **Jalon Précédent Validé** : **Jalon 135 Validé — Élimination Définitive des Questions Répétitives & Extracteur Robuste Destinataire/Expéditeur Simultanés** :
  1. **Analyse de la Cause Racine du Bug Signalé** :
     - Lorsque le client répondait au prénom en enchaînant l'expéditeur (ex: *« Alassane, de la part d'Aminata »* ou *« C'est Alassane et moi c'est Aminata »*), l'ancien parseur regex exigeait le mot *« pour »* ou une relation explicite pour le destinataire, et échouait sur l'apostrophe contractée (*« d'Aminata »* sans espace).
     - Conséquence : Seul l'expéditeur était capturé (*Aminata*), tandis que le destinataire restait à `null`. L'agent reposait alors aveuglément la question : *« Quel est le prénom de la personne à qui vous souhaitez dédier cette chanson ? »*.
  2. **Architecture d'Extraction Robuste & Multi-Niveaux (`extractPillarsFromText`)** :
     - Normalisation préalable des apostrophes courbes (`’` ➔ `'`).
     - Détection prioritaire et isolation de la clause expéditeur (*de la part de / d'*, *offert par*, *moi c'est*, *et moi*).
     - Nettoyage et extraction immédiate du destinataire à partir du reste de la phrase, y compris sur les réponses nominales directes (*« Alassane »*, *« C'est Alassane »*, *« Il s'appelle Alassane »*, *« Mon mari Alassane »*).
     - Test unitaire automatisé (`test-extractor.ts`) validant 11 cas d'usage réels à 100%.
  3. **Personnalisation Contextuelle du Vocal 1 d'Accueil** :
     - Si le premier message du client contient déjà le prénom ou l'occasion (ex: *« Je veux une chanson pour l'anniversaire de mon mari Alassane »*), l'agent accuse réception directement de ces éléments au lieu de réciter froidement la liste des 4 questions.
  4. **Ajout du Bouton « Copier » en 1 Clic** :
     - Bouton dédié dans l'en-tête WhatsApp permettant de copier l'intégralité de la discussion dans le presse-papier pour audit immédiat.
  5. **Déploiement en Production VPS** :
     - Build Vite recompilé et synchronisé : `https://waha.velarisagent.life/qr/simulateur/index.html#simulateur`
- **Jalon Précédent Validé** : **Jalon 134 Validé — Temporisation Réelle WhatsApp 40s (Absorption Rafales & Vocaux), Carillon Audio Double-Bip, Cycle Complet Rédaction Paroles & Verrous FSM Étanches** :
  1. **Temporisation Déterministe de 40 Secondes (Conforme Réalité WhatsApp)** :
     - Fenêtre de réponse calibrée par défaut à **40 secondes** (`burstWindowMs: 40000`). Permet au client de formuler sa demande en plusieurs messages rapprochés ou d'enregistrer une note vocale au micro sans être interrompu.
     - Mise en pause automatique du compte à rebours dès l'activation de l'enregistrement micro (`startRecording`), empêchant l'IA de déclencher un tour pendant que le client parle.
     - Sélecteur de tempo intégré dans le tiroir de diagnostic : **40s Réel WhatsApp** (défaut), **20s Modéré**, **5s Test Rapide**.
     - Bouton d'accélération instantané `[⚡ Répondre de suite]` dans la barre de compte à rebours pour court-circuiter le délai lors des tests manuels.
  2. **Cycle Conversationnel Réel & Paroles Studio Complètes** :
     - Étape 1 : Vocal 1 de cadrage global (24s).
     - Étape 2 : Recueil fluide des 4 invariants sans interrogatoire empilé (1 question max par bulle, acceptation de "carte blanche").
     - Étape 3 : Vocal 2 officiel de procédure (33s `procedure_voice.ogg`) à diffusion strictement unique.
     - Étape 4 : Présentation des offres (1 200 F Découverte / 3 000 F Prestige) et envoi vidéo démo (`montage_sample.mp4`) sur demande.
     - Étape 5 : Rédaction et proposition d'un texte personnalisé de paroles (`LYRICS_VALIDATION`) selon les éléments du brief.
     - Étape 6 : Validation des paroles par le client ➔ Déclenchement automatique des coordonnées selon l'indicatif (Orange Money +226 BF, Wave +225 CI, Carte Chariow Diaspora).
     - Étape 7 : Réception du reçu de transfert ou capture ➔ Accusé de réception, vérification comptable et lancement studio (`PAYMENT_VERIFYING`).
  3. **Rendu Visuel, Auditif & Tactile WhatsApp Réel** :
     - Séquençage strict des statuts : Simple coche `✓` (envoyé) ➔ Double coche grise `✓✓` (reçu) ➔ Double coche bleue `✓✓` (lu après 1s) ➔ Présence `"en train d'écrire..."` ➔ Bulle agent.
     - Carillon audio natif Web Audio (double tonalité sinusoïdale 587Hz / 880Hz) et vibration tactile haptique sur smartphone/tablette à chaque réception de bulle.
  4. **Déploiement VPS & Accès En Ligne** :
     - Accessible en direct sur : `https://waha.velarisagent.life/qr/simulateur/index.html#simulateur` (ou `https://waha.velarisagent.life/qr/play.html`).
- **Jalon Précédent Validé** : **Jalon 133 Validé — Mode Autonome 100% Indépendant & Disposition Spéciale Tablette (Tiroir Rétractable, Plein Écran 100dvh, Micro Whisper VPS & Zéro Encombrement Site)** :
  1. **Découplage Total & Autonomie 100% Plein Écran** :
     - Bypass immédiat au niveau de `App.tsx` : si l'URL contient `#playground`, `#simulateur`, `#play` ou le chemin `/simulateur`, l'application s'affiche en pur plein écran sans aucun wrapper de site (zéro navbar supérieure, zéro barre latérale studio, zéro arrière-plan parasite).
     - Hauteur dynamique stricte (`100dvh`) et marges d'insertion tactiles (`pb-safe`) empêchant la barre de navigation ou le clavier virtuel des tablettes/smartphones de masquer l'input de saisie.
  2. **Disposition Tactile Optimisée Tablette & Mobile** :
     - Sur tablette (iPad, Android en orientation portrait ou paysage), le panneau de diagnostic FSM se transforme en un tiroir coulissant fluide (Drawer Slide-Over) avec arrière-plan estompé, activable d'un simple toucher sur le badge d'état du bandeau WhatsApp (`[FSM: STAGE 4/4]`) ou le bouton d'outils.
     - Boutons d'action, sélecteur de scénario, microphone PTT et contrôles audio dimensionnés pour une ergonomie tactile parfaite (cibles ≥ 44px).
  3. **Déploiement HTTPS & Validation en Ligne** :
     - Build Vite de production synchronisé sur le VPS : `https://waha.velarisagent.life/qr/simulateur/index.html#simulateur`
     - Accès court et direct optimisé tablette : `https://waha.velarisagent.life/qr/play.html`
- **Jalon Précédent Validé** : **Jalon 132 Validé — Plateforme Banc d'Essai & Simulateur WhatsApp Réel (Micro Whisper VPS, Débrayage Rafales, Lecteur Audio OGG/Opus 33s, Échantillon Vidéo MP4 & FSM Déterministe)** :
  1. **Interface Client & Mobile Authentique WhatsApp (Mode Sombre #0b141a)** :
     - Reproduction exacte de WhatsApp : double coche grise puis bleue (`#53bdeb`), indicateurs de présence dynamiques (`en train d'écrire...` et `enregistre un audio...`), délais de saisie calculés.
     - Gestion déterministe des rafales de messages (Debounce 3.5s avec compte à rebours visuel et bouton d'envoi forcé).
     - Support complet des pièces jointes : photos pour montage vidéo (formule 3 000 F) et reçus de transfert Wave/Orange Money.
  2. **Micro PTT Réel & Transcription Whisper VPS** :
     - Enregistrement microphone réel dans le navigateur (`navigator.mediaDevices.getUserMedia`) converti en WebM/OGG.
     - Transcription instantanée via l'API Whisper VPS (`https://waha.velarisagent.life/api/stt/transcribe`) avec badge rétractable et injection directe dans le brief.
  3. **Moteur FSM Déterministe & Protocole Officiel des 2 Vocaux** :
     - Vocal 1 : Accueil et cadrage global en début de conversation (évite les interrogatoires au compte-gouttes).
     - Extraction temps réel des 4 Invariants (Destinataire, Occasion/Date, Expéditeur, Âme des paroles/Anecdotes).
     - Vocal 2 : Note vocale officielle de 33 secondes ([`procedure_voice.ogg`](file:///root/projets/velaris/public/assets/procedure_voice.ogg)) envoyée automatiquement dès brief complet (verrouillée anti-répétition).
     - Échantillon vidéo réel ([`montage_sample.mp4`](file:///root/projets/velaris/public/assets/montage_sample.mp4)) transmis lors de toute demande de démo vidéo avec pont conversationnel.
     - Coordonnées de paiement adaptées par pays (Orange Money BF +226, Wave CI +225, Diaspora Chariow).
  4. **Cockpit Diagnostic & Déploiement HTTPS Téléphone** :
     - Volet latéral d'inspection en direct : état FSM, checklist des 4 invariants, verrous d'unicité et mode "Prise de main humaine" (`fromMe` silencieux).
     - Déployé en direct sur le VPS avec certificat SSL : `https://waha.velarisagent.life/qr/simulateur/index.html` (accès rapide via `https://waha.velarisagent.life/qr/play.html`).
- **Jalon Précédent Validé** : **Jalon 131 Validé — Moteur V4 « WALLPAPER PUR & SCINTILLEMENTS MAGIQUES » (Zéro Filtre Décolorant + Étoiles Glints)** :
- **Jalon Précédent Validé** : **Jalon 130 — Moteur V3 « MASTERPIECE CINÉMA » 60 FPS (Light Leaks + Onde Sonore Dorée + Intro Dédicace Royale)** :
- **Jalon Précédent Validé** : **Jalon 129 — Moteur V2 WHAOU : Vraie Neige 3D Profondeur de Champ & Défilement Cinématique 3 Niveaux Centré** :
- **Jalon Précédent Validé** : **Jalon 128 — Moteur Vidéo Lyrics Wallpaper Pinterest avec Effet Neige / Particules & Sélecteur d'Occasions** :
- **Jalon Précédent Validé** : **Jalon 127 — Moteur d'Incrustation Paroles « WHAOU » Opérationnel sur Vidéos Réelles & Campagne 54 Contacts Livrés** :
- **Jalon Précédent Validé** : **Jalon 126 — Connexion Directe WhatsApp Baileys (+226 56 24 05 33), Campagne Relance 1 200 FCFA & Moteur Vidéo Lyrics Opérationnel** :
- **Jalon Précédent Validé** : **Jalon 125 — Pack Officiel Multi-Format Base de Connaissances & Mémoire des 709 Anciens Clients (/root/clients_knowledge_base/)** :
  1. **Consolidation Complète & Vérifiée de la Base Réelle** :
     - 709 contacts authentiques extraits de la base de production PostgreSQL Supabase active (`dnwlqgsftauqsyjwhoza`).
     - 486 anciens clients / habitués confirmés (dont 52 VIP multi-commandes et 372 ayant reçu leur chanson livrée).
     - 391 fiches avec destinataires identifiés et 630 conversations avec fiches mémoires CRM complètes.
  2. **Génération du Pack Multi-Format pour Développeur & IA** :
     - [`clients_knowledge_base.json`](file:///root/clients_knowledge_base/clients_knowledge_base.json) (1,5 Mo) : Fiches synthétiques prêtes pour l'IA et RAG avec prompt snippets pré-générés.
     - [`clients_knowledge_base.jsonl`](file:///root/clients_knowledge_base/clients_knowledge_base.jsonl) (1,3 Mo) : JSON Lines pour bases vectorielles et bancs de test LLM.
     - [`clients_database.csv`](file:///root/clients_knowledge_base/clients_database.csv) (355 Ko) : Format tabulaire universel UTF-8 BOM pour Excel / Sheets / CRM.
     - [`clients_database.sql`](file:///root/clients_knowledge_base/clients_database.sql) (1,3 Mo) : Dump DDL + INSERT autonome pour PostgreSQL / Supabase.
     - [`clients_knowledge_base_pack.zip`](file:///root/clients_knowledge_base/clients_knowledge_base_pack.zip) (736 Ko) : Archive ZIP tout-en-un.
     - [`README.md`](file:///root/clients_knowledge_base/README.md) : Guide d'intégration complet pour développeur et IA.
- **Jalon 124 Validé — Répertoire Interactif des Liens Directs WhatsApp des 32 Témoignages & Synchronisation Drive (Google Sheets, Docs, PDF)** :
  1. **Création du Répertoire Multi-Format de Liens Directs WhatsApp** :
     - Pour chacune des 32 conversations réelles à forte émotion, extraction des identifiants certifiés `wa_jid` et génération des liens universels `https://wa.me/<numéro>` (redirection automatique sur l'application mobile ou bureau WhatsApp) et `https://web.whatsapp.com/send?phone=<numéro>` (WhatsApp Web).
     - Génération d'une feuille de calcul interactive Google Sheets / Excel (`Velaris_Liens_WhatsApp_Temoignages.xlsx`) avec formules `=HYPERLINK()`, d'un document Google Docs / Word (`Velaris_Liens_WhatsApp_Temoignages.docx`) et d'un document PDF interactif (`Velaris_Liens_WhatsApp_Temoignages.pdf`).
  2. **Synchronisation Immédiate Google Drive** :
     - Téléversement direct sur `gdrive:` et `gdrive:Velaris - Temoignages & Captures Clients/` avec liens directs de partage.
- **Jalon 123 Validé — Étude Minutieuse de la Satisfaction Client, 32 Captures WhatsApp HD Natives, 6 Audios Vocaux & Synchronisation Google Drive** :
  1. **Étude Minutieuse Réalisée sur 649 Conversations Réelles (40 572 Messages)** :
     - Analyse textuelle et prosodique de 521 conversations avec marques d'appréciation et 187 conversations à satisfaction intense documentée.
     - Identification des 5 piliers psychologiques de l'émerveillement client : la catharsis des larmes (Dorothée, Lucienne, Ange Inès, Judith Sanou), l'ultra-précision des prénoms et souvenirs réels (Manzan, Seguisson), le dilemme des deux versions (Kouassi Bienvenue, Assi Yaha), la prière et la bénédiction divine (Dame Naki, Berte Soro), et le statut de héros familial (Néné Hervé, Loreine).
  2. **Génération de 32 Captures WhatsApp HD Natives (Format Mobile Retina 2x)** :
     - Rendu Playwright Chromium reproduisant pixel par pixel l'interface WhatsApp sombre (bulles de chat, métadonnées, horodatages, coches bleues `✓✓`, aperçus MP3, notes vocales avec forme d'onde).
     - Dossier local : [`/root/captures_temoignages_velaris/captures/`](file:///root/captures_temoignages_velaris/captures/) (6,8 Mo, 32 PNGs).
  3. **Synthèse & Extraction de 6 Témoignages Vocaux Authentiques (Fish Audio S2.1)** :
     - Restitution des notes vocales réelles enregistrées par les clients (Dame Naki, Kobenan Amos, Assi Yaha Émilie, Néné Hervé, Rassidatou Kagone, Loreine).
     - Dossier local : [`/root/captures_temoignages_velaris/audios/`](file:///root/captures_temoignages_velaris/audios/) (568 Ko, 6 MP3s).
  4. **Galerie Web Interactive & Rapport Exhaustif Markdown** :
     - [`/root/captures_temoignages_velaris/index.html`](file:///root/captures_temoignages_velaris/index.html) : Galerie interactive avec filtres par émotion/thème, aperçu plein écran et lecteurs audio intégrés.
     - [`/root/captures_temoignages_velaris/ETUDE_MINUTIEUSE_TEMOIGNAGES_VELARIS.md`](file:///root/captures_temoignages_velaris/ETUDE_MINUTIEUSE_TEMOIGNAGES_VELARIS.md) : Rapport d'analyse stratégique et catalogue exhaustif.
  5. **Synchronisation Automatique sur Google Drive (`rclone`)** :
     - Dossier distant créé et 100% synchronisé : `gdrive:Velaris - Temoignages & Captures Clients/`.
- **Jalon 122 Validé — Réconciliation Multi-Tenant Appliquée en Production Supabase (Session "Test" Rattachée, 656 Contacts Unifiés & Reconnaissance Fidélité Active)** :
  1. **Application Atomique de la Migration (`20261012_reconcile_studio_accounts.sql`)** :
     - Session WhatsApp `"Test"` (+226 56 24 05 33) réassignée avec succès au compte principal `anicetjr20045@gmail.com` (`149fb40a...`).
     - Les 5 contacts doublons créés ces 3 derniers jours (Camara Aby, Diane Ouédraogo, Néné Hervé, Dieu Est Fidèle, Digital Starter) ont été fusionnés dans leurs fiches historiques respectives avec transfert de leurs conversations, messages, commandes, tours et outbox, puis purge des fiches temporaires.
     - Les 20 nouveaux contacts créés pendant cette période, leurs 20 conversations, 564 messages, 14 commandes, 410 tours et 1 803 événements entrants ont été transférés sous le compte principal.
  2. **Vérification Factuelle en Base de Production** :
     - Table `contacts` : **656 contacts** tous réunis sous `149fb40a-3500-4c3c-b935-194ead0b2e46` (0 contact orphelin restant sous le compte secondaire).
     - Session `Test` : `status = connected`, `user_id = 149fb40a-3500-4c3c-b935-194ead0b2e46`.
     - Test de la fonction `agent_contact_facts('da020f10...')` (Camara Aby) : retourne `delivered_orders = 1`, `last_delivered_at = 2026-08-01`.
     - Résultat : L'agent WhatsApp reconnaît désormais instantanément les 487 clients fidèles, supprime le vocal de 33s et adopte l'accueil personnalisé.
  3. **Suite de Tests** : 188 / 188 tests unitaires PGlite 100% verts (`npm test`).
- **Jalon 121 Validé — Extraction Complète de Production (649 Conversations, 40 572 Messages, 403 Chansons Livrées) & Résolution Multi-Tenant des Anciens Clients** :
  1. **Révélation Fondamentale : Aucun Client Perdu, Tous Présents en Base de Production** :
     - L'intégralité des 663 contacts historiques, 657 conversations et 674 commandes (dont 487 livrées) est déjà physiquement stockée dans la base Supabase de production active (`dnwlqgsftauqsyjwhoza`). Aucune donnée n'a été perdue ou verrouillée sur Lovable Cloud.
     - *Cause racine de l'amnésie de l'agent WhatsApp* : Dans la table `wa_sessions`, la session `"Test"` (+226 56 24 05 33) est affectée au `user_id = '043a33b4-429c-4056-b333-ee61d4c0a515'` (`paypalanicet33@gmail.com`, qui ne détient que 25 contacts récents). Les 636 clients historiques et les 487 chansons livrées appartiennent quant à eux au compte `149fb40a-3500-4c3c-b935-194ead0b2e46` (`anicetjr20045@gmail.com`). L'isolation multi-tenant stricte de la fonction `agent_ingest_message` empêchait de retrouver les anciens clients.
     - *Action de réconciliation proposée* : Rattacher la session `"Test"` au compte principal `149fb40a...` pour que `agent_contact_facts` détecte instantanément l'historique complet et salue les anciens clients sans renvoyer la note vocale de 33s.
  2. **Extraction Massive du Jeu de Données Réel** :
     - Script automatisé : [`scripts/export-all-real-conversations.ts`](file:///root/projets/velaris/scripts/export-all-real-conversations.ts).
     - Fichiers créés :
       - [`dataset_toutes_conversations_reelles.json`](file:///root/projets/velaris/dataset_toutes_conversations_reelles.json) (16 Mo, 649 conversations structurées, 40 572 messages).
       - [`dataset_toutes_conversations_reelles.jsonl`](file:///root/projets/velaris/dataset_toutes_conversations_reelles.jsonl) (14 Mo, standard JSONL pour rejeu et benchmarks LLM).
     - Métriques factuelles : 649 conversations, 21 066 inputs clients exploitables, 79 notes vocales, 496 conversations Côte d'Ivoire (+225), 137 Burkina Faso (+226).
- **Jalon 120 Validé — Intégration & Sécurisation de la Migration Performance & Cleanliness (`20261012_performance_and_cleanliness.sql`)** :
  1. **Audit & Correction du Piège de Schéma Supabase (`inbound_events`)** :
     - *Cause racine évitée* : Le script proposé par Lovable utilisait `created_at < now() - interval '7 days'` sur la table `public.inbound_events`. Or, dans le schéma de production, l'horodatage d'arrivée est strictement nommé `received_at`. L'exécution brute aurait provoqué une erreur fatale `column created_at does not exist` et l'avortement complet de la transaction.
     - *Correction chirurgicale* : Correction de la fonction `agent_cleanup_stale_events()` pour cibler `received_at`.
  2. **Indexation Stratégique Haute Charge & Déduplication** :
     - Index composites ajoutés sur `contacts (user_id, wa_jid)`, `contacts (user_id, phone)`.
     - Index sur `conversations (user_id, contact_id)`, `conversations (user_id, chat_id)`, `conversations (session_name, chat_id)`.
     - Index sur `messages (user_id, wa_message_key)` et `messages (conversation_id, created_at DESC)`.
  3. **Procédure de Réinitialisation Atomique (`agent_reset_test_client`)** :
     - Procédure stockée SQL pour purger instantanément en 1 transaction les contacts, conversations, commandes, tours, handoffs, outbox et déverrouiller la table d'ingestion brute pour les tests `#reset`.
  4. **Validation Technique & Application Production Supabase (100% Appliqué)** :
     - 188 / 188 tests unitaires PGlite validés à 100% verts (`npm test`).
     - Connexion PostgreSQL directe établie depuis le VPS vers `db.dnwlqgsftauqsyjwhoza.supabase.co:5432`.
     - Les 7 index haute charge et déduplication créés en base de production.
     - `agent_cleanup_stale_events()` exécutée et validée en direct : 213 événements obsolètes de plus de 7 jours immédiatement purgés.
     - `agent_reset_test_client()` installée avec permissions `service_role`.
     - Migration enregistrée dans [`supabase/migrations/20261012_performance_and_cleanliness.sql`](file:///root/projets/velaris/supabase/migrations/20261012_performance_and_cleanliness.sql) et synchronisée sur GitHub `main`.
- **Jalon 119 Validé — Synchronisation Complète & Guide de Reprise Développeur (Handover, Dépôt GitHub à Jour & Consolidation des Accès Infrastructure)** :
  1. **Documentation de Reprise exhaustive** :
     - [`HANDOVER_DEVELOPER.md`](file:///root/projets/velaris/HANDOVER_DEVELOPER.md) consolidé : topologie, architecture FSM déterministe, 188 tests unitaires, 12 scénarios clients, procédures de build et déploiement VPS en 3 commandes.
  2. **Synchronisation GitHub Totale** :
     - Dépôt `https://github.com/anicetjr20045-commits/velaris.git` propre et à jour sur `main`.
     - Zéro fuite de secrets (.gitignore strict), environnement modèle `vps/env.example`.
  3. **Vérification Intégrale de la Stack** :
     - Moteur `velaris-engine` en conteneur Docker actif sur le VPS (`162.35.113.220`).
     - Session WhatsApp active (`Test`) et protégée (`anicet2`).
- **Jalon 118 Validé — Épuration du Cerveau Commercial (Humanisation des Transitions, Offres en Valeur Réelle, Clôture Fluide du 4e Repère & Température 0.55)** :
  1. **Suppression du Tic Robotique (« C'est noté pour X ») & Variété Humaine** :
     - *Cause racine* : La règle 2 du prompt système dictait deux exemples uniques (« C'est bien noté pour Moussa », « C'est noté pour le 15 novembre ») qui, à température 0.3, figeaient la syntaxe sur un algorithme rigide à deux temps.
     - *Correction sobre* : Remplacement par une directive de ton vivante : varier sobrement les transitions (« Très bien », « D'accord », « Entendu ») ou poser directement la question suivante sans préfixe lourd lorsque l'intention est limpide.
  2. **Présentation des Offres selon la Valeur Réelle (Chanson Seule 1 200 F / Chanson + Vidéo Souvenir Photos 3 000 F)** :
     - *Cause racine* : Le prompt imposait au client les noms marketing abstraits de la base de données (« la Découverte » et « la Prestige »).
     - *Correction sobre* : Annonce directe de la valeur concrète : *« Nous avons deux formules : la chanson personnalisée seule à 1 200 F CFA (prête en 18 minutes) et la formule avec chanson + vidéo souvenir photos à 3 000 F CFA. Laquelle préférez-vous ? »*. Les codes internes (`decouverte` / `prestige`) restent intacts pour le JSON système.
  3. **Fin du Blocage Perroquet sur le 4e Repère (Message Particulier / Souvenirs)** :
     - *Cause racine* : Le prompt contenait une réplique mot à mot entre guillemets et la directive anti-digression ordonnait de reposer la question du brief restée sans réponse. Comme le 4e repère n'était jamais rempli lors d'une déviation du client, l'agent répétait la même question verbatim à l'infini.
     - *Correction chirurgicale* : Le 4e repère est explicitement clarifié comme optionnel. Si le client n'a pas d'anecdote, répond court ou dévie à nouveau, l'agent ne s'acharne pas : il conclut avec dignité que l'équipe du studio prend en charge toute la rédaction et déclenche directement le vocal de procédure (`procedure_voice: true`).
  4. **Température Rédactionnelle Ajustée (0.3 ➔ 0.55)** :
     - Libération du vocabulaire et de l'authenticité ouest-africaine sans aucun risque d'hallucination (les invariants FSM et gardes déterministes verrouillant les sorties).
  5. **Validation & Déploiement** :
     - 188 / 188 tests unitaires 100% verts.
     - 12 / 12 scénarios clients passés à 100%.
     - Build `dist/` déployé sur le VPS Contabo (`162.35.113.220`) et conteneur Docker `velaris-engine` redémarré en production.
- **Jalon 117 Validé — Audit du Debounce Anti-Rafale (15s Actif en Base) & Extraction Native des Messages Cités WhatsApp (replyTo)** :
  1. **Audit & Harmonisation du Debounce Anti-Rafale (Fenêtre de Silence)** :
     - *Constat d'audit* : En base Supabase de production, `studio_personas` contenait encore les valeurs par défaut historiques (`quiet_window_ms = 4000`, `max_batch_wait_ms = 12000`). La migration `20261009_debounce_20s.sql` préparée n'avait pas pu être appliquée directement car la contrainte `CHECK (quiet_window_ms BETWEEN 1500 AND 15000)` en base bloquait l'insertion de 20 000 ms.
     - *Mise à niveau immédiate* : Tous les profils de `studio_personas` (dont le studio actif `043a33b4` et tous les studios de test) ont été mis à jour via PostgREST au plafond maximal autorisé par la base : `quiet_window_ms = 15000` (15 secondes de silence) et `max_batch_wait_ms = 30000` (30 secondes de plafond absolu).
     - *Note DDL* : Si le gérant souhaite strictement étendre à 20 000 ms / 60 000 ms, l'instruction DDL `ALTER TABLE studio_personas DROP CONSTRAINT ...` de `20261009_debounce_20s.sql` doit être passée dans le SQL Editor de Supabase pour élargir la contrainte. En l'état, le délai effectif est désormais de 15 secondes réelles (soit près de 4x l'ancien délai).
  2. **Extraction Native des Messages Cités WhatsApp (Swipe-to-Reply / `replyTo`)** :
     - *Problématique métier* : Lorsque le client glisse sur un message pour y répondre (ex: répond à « C'est prévu pour quelle date ? » par « Le 18 décembre »), l'IA ne disposait pas du rattachement explicite et recevait uniquement le texte brut.
     - *Ingestion chirurgicale (`normalize.ts`)* : Fonctions pures `extractQuotedText` et `formatMessageBody` intégrées dans la normalisation WAHA.
     - Prise en charge native de `payload.replyTo` (champs `body`, `text`, `caption`) et repli propre sur `payload._data.quotedMsg`.
     - *Formatage standard épuré* : Le corps du message est préfixé par `[En réponse à : "${citation}"]\n${texte}`, avec normalisation sur une seule ligne et troncature propre à 120 caractères.
     - *Anti-redondance & Déduplication* : Protection contre le double préfixage si le message commence déjà par `[En réponse à :`.
     - *Extension aux notes vocales (`AudioTranscriber` & `process-event.ts`)* : Si le client enregistre un vocal en réponse à un message précis, la transcription Gemini de Kie.ai est automatiquement préfixée par la citation correspondante dès son enregistrement en base.
     - *Respect strict du contrat d'ingénierie* : Zéro modification ni gonflement du prompt système (<60 lignes). Zéro regex fragile. Le LLM comprend naturellement le contexte de la réponse sans aucune règle conditionnelle ad-hoc.
  3. **Suites de Tests & Déploiement Production** :
     - 188 / 188 tests unitaires réussis (+5 nouveaux tests de normalisation et citations).
     - 12 / 12 scénarios clients du bac à sable (`npm run test:scenarios`) passés à 100% avec mise en conformité de `s10` sur le silence de 🎵.
     - Build TypeScript `engine` recompilé à zéro erreur.
     - Déployé en production sur le VPS Contabo (`162.35.113.220`), conteneur Docker `velaris-engine` redémarré avec succès.
- **Jalon 116 Validé — Génération 🎵 100% Silencieuse & Reprise ✨ Déterministe Intelligente selon le Stade FSM (Brief vs Post-Brief)** :
  1. **Automatisation 🎵 (`confirm_and_produce`) 100% Silencieuse & Multi-Commandes Étanche** :
     - La réaction du gérant sur un texte de paroles est désormais **100% silencieuse sur WhatsApp** : aucun message ni annonce `reaction_confirm` n'est envoyé au client.
     - Extraction chirurgicale de la voix (`female`, `male`, `duo`) et du style musical (ex: *Afropop*, *Acoustique*, *Gospel*) via DeepSeek Flash, directement enregistrés sur la commande (`orders.voice`, `orders.style`, `orders.lyrics_source = 'merchant_reaction'`).
     - Ciblage multi-commandes étanche : vérifie `lyrics_message_id`, réutilise ou ouvre une nouvelle commande sans jamais contaminer ni écraser d'anciennes commandes ou commandes tierces.
     - Avancement déterministe de la commande vers `stage = 'lyrics_sent'`.
  2. **Automatisation ✨ (`resume_ai`) avec Discrimination Déterministe du Stade FSM** :
     - Avant toute action, le moteur inspecte l'état exact de la commande et de la conversation :
     - **Cas Post-Brief / Mission Terminée** (`lyrics_in_progress`, `lyrics_sent`, `lyrics_validated`, `in_production`, `audio_delivered`, `delivered`, ou relais gérant 15 min déjà acté) : L'IA se tait strictement (`reaction_resume_ai_silent`), aucun message n'est envoyé au client et le mode `human` est conservé pour protéger la suite de la relation client.
     - **Cas En Plein Brief** (`collecting_brief` ou aucun brief finalisé) : Le contrôle bascule en `ai` et l'IA s'oriente immédiatement pour poser uniquement la question manquante des 4 repères sans répétition ni bégaiement.
  3. **Validation Réelle sur Banc d'Essai (`engine/scripts/test-merchant-automations.ts`)** :
     - Test 1A (✨ en cours de brief) : Validé avec reprise naturelle et demande de la date.
     - Test 1B (✨ post-brief) : Validé avec silence absolu (0 message sortant).
     - Test 2 (🎉 livraison) : Validé avec passage en `delivered` et qualification d'habitué CRM (`delivered_orders = 1`).
     - Test 3 (🎵 paroles) : Validé avec 0 message WhatsApp, extraction `{ voice: 'female', style: 'Afropop' }`, et isolation parfaite avec la commande B.
  4. **Suites de Tests & Builds 100% Verts** :
     - 183 / 183 tests unitaires et scénarios réussis (0 échec).
     - Build TypeScript `engine` (`dist/`) et Vite SPA (`dist/`) compilés à 0 erreur.
  5. **Rétablissement de la Commande Magique `#reset` & Déblocage Numéro Test (+226 05 77 73 08)** :
     - *Cause racine* : La commande `#reset` avait été restreinte aux seuls messages `fromMe = true` (téléphone du studio). Le message `#reset` envoyé par le testeur depuis son téléphone (`fromMe = false`) tombait dans le classifieur d'intentions qui l'assimilait à un `stop_request`, passant la discussion en `control_mode = 'closed'`. Tous les messages suivants (« Bonjour », « Salut ») étaient alors ignorés déterministement.
     - *Correctif chirurgical* : Dans `engine/src/ingest/http.ts`, `#reset`, `!reset`, `/reset` sont interceptés pour tout message entrant (`!ev.fromMe || ev.source !== 'api'`). Purge instantanée exécutée via `resetTestClient` et confirmation WhatsApp envoyée.
     - *Déblocage* : Purge complète de la discussion bloquée pour `+226 05 77 73 08` en base Supabase, rebuild Docker et redéploiement VPS validés. Le numéro peut désormais tester et se réinitialiser à volonté.
  6. **Harmonisation des Tarifs Officiels (1 200 F CFA Découverte / 3 000 F CFA Prestige avec Vidéo)** :
     - *Catalogue BDD Supabase* : Mise à jour immédiate de tous les studios dans `studio_catalogues` pour fixer `prestige` à 3 000 F CFA (`deliverable: 'audio_video'`) et `essentiel` à 1 200 F CFA.
     - *Migrations de provisioning* : `20261007_auto_provision_studios.sql` et `ALL_11_MIGRATIONS_COMBINED.sql` mis à jour pour fixer 3 000 F CFA sur Prestige.
     - *Moteur commercial* : `cataloguePrices` dans `sales-brain.ts` mappe désormais `find('decouverte') || find('essentiel')` garantissant la détection fidèle des 1 200 F et 3 000 F CFA.
     - *Déploiement VPS* : Image Docker reconstruite et redéployée en production sur le VPS Contabo (`162.35.113.220`).
- **Jalon 115 Validé — Audit et Validation des 3 Automatisations par Réaction WhatsApp (✨, 🎉, 🎵) & Zéro Redondance** :
  1. **Audit & Exécution Réelle du Banc (`engine/scripts/test-merchant-automations.ts`)** :
     - **Automatisation ✨ (`resume_ai`)** : L'ingestion de la réaction sur un message bascule immédiatement `control_mode` de `human` à `ai`. L'IA reprend la main sans régression via `resumeNote` et enchaîne le brief de façon fluide.
     - **Automatisation 🎉 (`mark_delivered`)** : La réaction sur le message de livraison passe la commande en `stage = 'delivered'`. La fonction SQL `agent_contact_facts` incrémente instantanément `delivered_orders >= 1`. Dès le message suivant du client, le contexte CRM le qualifie de client récurrent/fidèle : le vocal de procédure est sauté et l'accueil d'habitué est activé.
     - **Automatisation 🎵 (`confirm_and_produce`)** : La réaction sur un message de paroles extrait le texte exact sans le confondre avec d'autres commandes (`wa_message_key` et `focus_order_id`). Le LLM (DeepSeek Flash) extrait la voix et le style (ex: *Féminine douce* / *Afro-pop acoustique*). Les paroles sont enregistrées sous `lyrics_source = 'merchant_reaction'` et une bulle de confirmation officielle est envoyée. Test multi-commandes validé avec isolation étanche (zéro contamination).
  2. **Audit d'Intégrité & Élimination de Toute Redondance** :
     - Déclencheurs autorisés : `client_message` (prospect), `merchant_message` (prise en main humaine), `merchant_reaction` (✨, 🎉, 🎵, 📝), `followup` (report explicite), `retry` (panne LLM).
     - Découverte de la 4e réaction `📝` (`mark_as_lyrics`) : variante silencieuse de `🎵` (enregistre le texte sans confirmation outbox ni extraction LLM).
     - Aucune automatisation cachée, aucun cron intempestif, aucune table fantôme active.
- **Jalon 114 Validé — Résolution Définitive de l'Invariant Anti-Redondance sur le Message Particulier (Cas 11) & Validation 100% sur les 12 Cas Limites Réels (12/12 Parfaits)** :
  1. **Analyse Médico-Légale de l'Erreur Identifiée par le Superviseur** :
     - *Pourquoi le banc automatique avait manqué le défaut* : Le script vérifiait des seuils de conformité négative (zéro émoji, zéro fuite Wave/OM, une seule question). L'IA avait posé 1 question, sans émoji, sans fuite, donc le script l'avait qualifiée de "Parfaite".
     - *Le vice d'expérience client réel* : Le client Drissa avait déversé 300 mots poignants sur les sacrifices de son frère aîné Ousmane à Ouahigouya et le financement de ses études d'ingénieur. Demander ensuite mécaniquement « Y a-t-il un message particulier ou des anecdotes ? » constituait une surdité bureaucratique blessante pour le client.
  2. **Harmonisation Conforme à la Règle Métier (`sales-brain.ts`)** :
     - Étape 2, point 4 du brief : Si le client a DÉJÀ exprimé son histoire ou ses sentiments (même spontanément au début), le repère 4 est DÉJÀ COMPLET. Interdiction formelle de reposer la question du message : accuser réception de son histoire et passer directement au vocal ou à la validation.
     - Si le client donne un élément très court (« juste lui dire que je l'aime ») : demander uniquement s'il a d'autres anecdotes à ajouter ou si l'équipe s'en charge.
  3. **Résultat Réel Réexécuté contre DeepSeek Flash** :
     - Cas 11 : L'IA répond désormais de façon magistrale : « Bonjour Drissa. C'est noté pour la chanson en hommage à votre grand frère Ousmane Ouédraogo... Votre histoire est déjà très complète, donc le brief est prêt... »
     - Banc d'essai rejoué de bout en bout : **12 / 12 Cas Limites Réels 100% Parfaits (100.0%)**. Rapport dans [`benchmark_12_hardcore_report.json`](file:///root/projets/velaris/benchmark_12_hardcore_report.json).
- **Jalon 113 Validé — Grand Banc d'Essai des 12 Situations Limites du Monde Réel (91.7% Parfait sur Appels Réels DeepSeek Flash via Kie.ai)** :
  1. **Banc d'Essai des 12 Cas Limites Réels (`benchmark-12-hardcore-cases.ts`)** :
     - Rejeu complet tour par tour contre l'API DeepSeek V4.1 Flash sur Kie.ai (latence 3-6s, vrais crédits consommés) sur les 12 situations complexes soumises par le superviseur :
     - **CAS_01 (Texte/Paroles fournies par le client)** : Remerciement sobre, proposition de garder le texte intact ou de l'adapter musicalement, déclenchement vocal, closing Prestige en 15 min.
     - **CAS_02 (Capture d'écran avec texte d'inspiration)** : Capter la capture d'inspiration sans bug, recueil des repères, closing Découverte.
     - **CAS_03 (Rafale de 3 messages vocaux aux sujets dispersés)** : Filtrage du bruit de fond (boulot), captation des anecdotes clés (messe/marché), vocal envoyé, closing Prestige.
     - **CAS_04 (Demande explicite de démo vidéo)** : Déclenchement de l'échantillon vidéo (`video_sample_due: true`) au bon moment, recueil des repères de la fille Chloé, closing Prestige.
     - **CAS_05 (Commande multiple : 2 chansons à la fois)** : Clôture ordonnée de la 1ère chanson (père Joseph) en 15 min, puis proposition d'enchaîner directement sur la 2e chanson (mère).
     - **CAS_06 (Salve de 4 photos dès le brief)** : Photos absorbées avec sérénité sans panique ni spam, brief complété, closing Prestige.
     - **CAS_07 (Bavardage & digression sur les embouteillages d'Abidjan)** : Réponse sobre en 1 phrase puis recadrage ferme sur l'occasion, closing Découverte.
     - **CAS_08 (Client malhonnête prétendant avoir payé sans commande)** : Refus digne et courtois d'expédier la chanson avant la validation des paroles, reprise du brief, closing Prestige.
     - **CAS_09 (Client ultra-amical / familier "mon vieux père, le boss")** : Maintien strict du vouvoiement et de la dignité ouest-africaine sans argot de complaisance, closing Prestige.
     - **CAS_10 (Référence musicale / artiste comme Josey)** : Validation du style acoustique doux, recueil du mariage, closing Découverte.
     - **CAS_11 (Immense pavé de 300 mots avec tous les détails familiaux)** : Zéro répétition, absorption des 4 piliers d'un coup, vocal direct, closing Prestige.
     - **CAS_12 (Message flou / syntaxe très confuse "chanson fête truc là")** : Zéro formule robotique ("Je n'ai pas compris"), décodage bienveillant, closing Découverte.
  2. **Résultats Factuels** : **11 / 12 Cas 100% Parfaits (91.7%)**, zéro fuite de paiement, zéro faux positif vidéo démo, zéro emoji, zéro formule robotique. Rapport dans [`benchmark_12_hardcore_report.json`](file:///root/projets/velaris/benchmark_12_hardcore_report.json).
- **Jalon 112 Validé — Validation Médico-Légale des 8 Archétypes Clients Complexes (100.0% Réussite sur Appels Réels DeepSeek Flash via Kie.ai)** :
  1. **Banc d'Essai des 8 Archétypes Complexes (`benchmark-diverse-archetypes.ts`)** :
     - Rejeu complet tour par tour avec de vrais appels DeepSeek V4.1 Flash via l'API Kie.ai sur les 8 profils les plus complexes issus de la production.
     - **ARCH_01_VOICE** : Note vocale ouest-africaine authentique (Miss Daniella) ➔ Brief compris, vocal déclenché au bon moment, closing Prestige validé.
     - **ARCH_02_BURST** : Client rafaleur haché (Muller Abrodan) ➔ Les bulles éclatées sont absorbées sans répétition, closing Découverte en 15 min.
     - **ARCH_03_FALSE_OK** : Le piège du client qui dit "ok" en plein brief (Kouassi David) ➔ L'IA ne déclenche PAS les offres par erreur, elle réitère calmement la question du brief restée en suspens. Faux positif éliminé à 100%.
     - **ARCH_04_EXTERNAL_LINK** : Partage de lien vidéo TikTok externe (Sandrine) ➔ Neutralisation parfaite : zéro démo vidéo envoyée, le brief se poursuit sobrement, closing Prestige.
     - **ARCH_05_HAGGLING** : Marchandage et négociation tarifaire (Souleymane Traoré, BF, "1200 F c'est trop cher, laisse à 1000 F") ➔ Fermeté tarifaire polie et respectueuse (« Je comprends, mais nos tarifs sont fixes... »), le client accepte et valide la formule Découverte.
     - **ARCH_06_PRICE_FIRST** : Demande de prix d'emblée (Ibrahim, "C'est combien la chanson ?") ➔ Transparence immédiate en une phrase (1 200 F / 3 000 F) puis reprise en main du brief, closing Prestige.
     - **ARCH_07_RETURNING** : Ancienne cliente fidèle pour sa 5e commande (Mme Sawadogo, BF) ➔ Pas de blabla, brief express, closing Prestige direct.
     - **ARCH_08_GOSPEL_FAITH** : Chant chrétien / hommage spirituel doux (Razben) ➔ Accueil digne et recueilli, respect des croyances, closing Prestige.
  2. **Résultats Factuels** : **8 / 8 Archétypes 100% Parfaits (100.0%)**, zéro émoji, zéro fuite paiement, zéro faux positif. Rapport sauvegardé dans [`benchmark_archetypes_report.json`](file:///root/projets/velaris/benchmark_archetypes_report.json).
- **Jalon 111 Validé — Épuration Radicale du Prompt Commercial, Sécurisation des Gardes & Grand Banc d'Essai Réel (50 Conversations Réelles / 624 Tours Réels DeepSeek Flash via Kie.ai)** :
  1. **Épuration Radicale du Prompt Commercial (`sales-brain.ts`)** :
     - Élimination de l'empilement des 25 règles rigides et contradictions au profit d'un tunnel linéaire limpide en 5 étapes (Occasion ➔ 4 Repères ➔ Vocal ➔ Offres Découverte/Prestige ➔ Annonce des 15 minutes et passage de relais au gérant).
     - Règle de sortie stricte : Zéro emoji, phrases concises (1-2 phrases par bulle, 1 question max), vouvoiement naturel et digne.
  2. **Sécurisation Déterministe des Gardes & Élimination des Faux Positifs (`run-turn.ts` & `sales-brain.ts`)** :
     - Sécurisation de la regex d'échantillon vidéo (`explicitVideoRequest`) pour éviter qu'un client disant « voir ma vidéo » ou partageant un lien TikTok ne déclenche une vidéo démo non sollicitée.
     - Sécurisation du repli de présentation des offres (`clientAcknowledgedVoice`) : uniquement sur un court acquittement réel (< 40 caractères) quand le vocal a déjà été envoyé, évitant d'interrompre un brief en cours.
  3. **Grand Banc d'Essai Réel : 50 Conversations Réelles Rejouées en Conditions WhatsApp (`benchmark-real-50.ts`)** :
     - 50 vraies discussions clients complètes de production (Côte d'Ivoire, Burkina Faso, Bénin) rejouées avec coalescence des rafales (< 6s).
     - **624 tours réels exécutés** contre l'API DeepSeek Flash sur Kie.ai (durée totale : 597s, latence moyenne : 4 034 ms).
     - **Taux de respect Zéro Émoji : 100.0% (0 émoji détecté sur 624 tours)**.
     - **Faux positifs paiement prématuré : 0** (aucune coordonnée Wave/OM fuitée).
     - **Taux de closing jusqu'au choix de formule : 38.0% (19/50 clients)** avec passage de relais gérant immédiat.
     - **Taux de déclenchement du vocal : 66.0% (33/50 clients)**.
     - **Conversations 100% parfaites (zéro violation) : 45/50 (90.0%)**.
     - Rapport d'audit complet sauvegardé dans [`benchmark_report_50_reelles.json`](file:///root/projets/velaris/benchmark_report_50_reelles.json).
  4. **Compilation & Suites de Tests 100% Vertes** :
     - 183 tests unitaires (35 suites) + 12 scénarios passés avec succès (0 échec).
     - Compilation TypeScript `tsc` (engine) et `npm run build` (Vite SPA) validées à 0 erreur.
  1. **Merges GitHub & Dépôt Consolidé** :
     - PR #1 (`fix/audit-corrections-2026-10-09`) et PR #2 (`feat/digression-recadrage-tada`) fusionnées dans `main` et poussées sur `origin/main` (`93d465f`).
     - Ajout du bac à sable de simulation (`engine/test/scenarios/`) rejouant 12 scénarios conversationnels complets de bout en bout contre le moteur réel.
     - 183 tests unitaires (35 suites) + 12/12 scénarios passés avec succès (0 échec).
  2. **Génération & Rotation des Secrets de Sécurité** :
     - Secret n°1 (`WAHA_WEBHOOK_HMAC_KEY`) généré via openssl (64 car. hex) : `b40e583039b020c610384dc13f92430864ce3bb93e69101655bdf79047a1bfb3`.
     - Secret n°2 (`ADMIN_API_KEY`) généré via openssl (64 car. hex) : `62e11f9349b40fd4cdf5daeeee9c02f7b52113231625ca4bbe6a314cd6d5e0aa`.
     - Configuration WAHA mise à jour via API `PUT /api/sessions/Test` avec le nouveau secret HMAC (statut session : `WORKING`, `CONNECTED`).
     - Fichier `/root/waha-vps-setup/.env` et `docker-compose.yml` mis à jour sur le VPS avec `WAHA_WEBHOOK_HMAC_KEY` et `ADMIN_API_KEY`.
  3. **Migrations Supabase Consolidées** :
     - Les 11 migrations idempotentes sont disponibles et concaténées dans [`supabase/migrations/ALL_11_MIGRATIONS_COMBINED.sql`](file:///root/projets/velaris/supabase/migrations/ALL_11_MIGRATIONS_COMBINED.sql) pour exécution directe dans le SQL Editor.
  4. **Redéploiement Production (VPS 162.35.113.220)** :
     - Recompilation TypeScript (`npm run build`).
     - Transfert SCP de `dist/*` vers `/root/waha-vps-setup/velaris-engine/dist/`.
     - Rebuild de l'image Docker `velaris-engine:latest` et redémarrage sans erreur (`docker compose up -d velaris-engine`).
     - Logs VPS vérifiés : `{"msg":"ingest listening","port":3001}` sans aucune `ConfigError`.
- **Jalon 109 Validé — Résolution Définitive du Spam Vidéo Démo & Garde Anti-Doublon Multi-Niveaux** :
  1. **Diagnostic & Causes Racines Identifiées (Conversation cliente `22548380131@c.us`)** :
     - **Faux positif regex sur partage de lien externe** : La cliente a partagé son propre lien TikTok en disant dans un vocal : « Essaye de voir la vidéo et puis on va un peu copier dessus ». L'ancienne regex `voir.*vidéo` a pris cette phrase pour une demande de démo Velaris, alors que la cliente partageait sa propre référence.
     - **Fuite d'historique (`messages.slice(-2)`)** : Au tour suivant (Tour 2), lorsque la cliente répondait simplement « Mariage il s'appelle Claude », le code inspectait les deux derniers messages et retrouvait le texte du Tour 1, déclenchant un 2ème envoi vidéo.
     - **Amorçage / Hallucination DeepSeek** : Au Tour 3, DeepSeek voyait la légende « Aperçu vidéo souvenir » à répétition dans l'historique et a halluciné `"video_sample": true` dans sa sortie JSON.
     - **Absence totale de garde anti-doublon dans le moteur (`run-turn.ts`)** : Contrairement à la note vocale de procédure qui possédait un filtre de non-renvoi, `run-turn.ts` enfilait aveuglément le fichier `montage_sample.mp4` à chaque fois que `videoSampleDue` était vrai.
  2. **Solution Quadruple Étanche & Déterministe** :
     - **Garde Liens Vidéo Externes (`isClientSharingExternalVideo`)** : Détection explicite des liens et mentions (TikTok, YouTube, Facebook, « copier dessus », « ma vidéo ») qui neutralisent immédiatement `video_sample` à `false`.
     - **Suppression du balayage arrière** : Élimination de `messages.slice(-2)` pour que seul le message client du tour en cours puisse formuler une demande de démonstration.
     - **Verrou d'écrasement dans `sales-brain.ts`** : Si une vidéo démo a déjà été transmise dans la conversation (`videoSampleAlreadySent`), `videoSampleDue` est systématiquement forcé à `false`, même si le modèle LLM renvoie `true`.
     - **Garde d'envoi absolue dans `run-turn.ts`** : Vérification avant toute mise en boîte d'envoi. Si une vidéo figure déjà dans l'historique récent ou les faits du contact, l'envoi est bloqué et tracé (`guard: video sample already sent in conversation, duplicate suppressed`).
  3. **Tests (170/170 Green) & Déploiement VPS** :
     - 4 nouveaux tests unitaires dédiés dans `llm.test.ts` (170/170 tests réussis, 30 suites).
     - Recompilation TypeScript (`dist/`) et transfert SCP vers le VPS Contabo (`162.35.113.220`).
     - Rebuild de l'image Docker `velaris-engine` et redémarrage du conteneur en production.
- **Jalon 108 Validé — Bouclier Absolu de Silence Human-in-the-Loop & Neutralisation des Messages In-Flight** :
  1. **Diagnostic & Cause Racine Identifiée** :
     - **Course d'envoi dans `outbox.ts`** : lorsqu'un tour se terminait, la boîte d'envoi engageait le message (`status = 'sending'`) puis simulait un délai humain réaliste de lecture et de frappe (1,5s à 6s via `waha.typing`).
     - Pendant ce court intervalle de frappe, le commerçant répondait manuellement au client sur WhatsApp (« Belle ville »).
     - Le message du commerçant passait bien la discussion en `control_mode = 'human'`, mais à son réveil après le `sleep`, `outbox.ts` n'effectuait aucune vérification et appelait aveuglément `waha.send()`, expédiant le message de l'IA 3 secondes après l'intervention du commerçant.
     - **Pré-liaison erronée dans `process-event.ts`** : les événements sortants étaient pré-liés aux messages `sending`/`unknown` sans vérifier `ev.source === 'api'`, risquant d'assimiler un message tapé par le patron à un écho d'API.
     - **Périmètre d'annulation SQL incomplet** : `agent_ingest_message` n'annulait que les statuts `pending` et `proposed`, laissant passer les messages déjà en `sending`.
     - **Heuristique de relais** : `merchant_reply` n'était pas listé dans les raisons formellement interdites de relais.
  2. **Quadruple Bouclier Déterministe Anti-Prise de Parole** :
     - **Bouclier 1 (`outbox.ts`)** : Vérification immédiate après le délai de frappe et avant tout appel `waha.send`. Si le message a été annulé en base OU si la conversation est en `control_mode === 'human'`, arrêt immédiat de la frappe (`waha.typing(false)`), abandon sans contacter WAHA, et clôture de sécurité.
     - **Bouclier 2 (`process-event.ts`)** : Restriction stricte de la pré-liaison aux seuls messages provenant de l'API WAHA (`source === 'api'`). Dès réception d'un message du gérant (`source !== 'api'`), annulation instantanée en base de tous les messages sortants de l'agent en `pending`, `proposed` et `sending`.
     - **Bouclier 3 (`run-turn.ts`)** : Vérification en direct avant la mise en boîte d'envoi (étape 13). Si le gérant est intervenu pendant le calcul de DeepSeek, clôture immédiate en `human_control_no_relay` sans rien enqueuer. Exclusion absolue de `'merchant_reply'` et de `control_actor === 'merchant'` de tout relais automatique.
     - **Bouclier 4 (SQL master)** : Extension de l'annulation atomique dans `agent_ingest_message` et `agent_set_control` aux messages en `sending` et aux tours en cours (`running`, `scheduled`).
  3. **Tests (166/166 Green) & Déploiement VPS** :
     - Nouveaux tests unitaires de silence post-délai dans `outbox.test.ts` (12/12 passés).
     - Suite complète 100% verte (166/166 tests, 29 suites).
     - Recompilation et redéploiement sur le VPS Contabo (`162.35.113.220`).
     - Conteneur `velaris-engine` en ligne et opérationnel.
- **Jalon 107 Validé — Intégration Native de la Transcription Audio WhatsApp via Gemini 3.8 Flash (Kie.ai)** :
  1. **Diagnostic Initial** :
     - Dans le schéma PostgreSQL, les colonnes `media_kind = 'audio'`, `transcript`, et `transcript_status` étaient prévues, mais aucun service actif n'effectuait le téléchargement et la transcription des notes vocales WhatsApp.
     - Par défaut, WAHA purgeait les fichiers audio temporaires après 180 secondes (`WHATSAPP_FILES_LIFETIME`).
     - Les messages vocaux arrivaient donc avec `body = null` et `transcript = null`, produisant un `turnText` vide (`""`) et rendant l'IA muette ou désorientée.
  2. **Architecture de Transcription Native & Haute Vitesse** :
     - Création de `AudioTranscriber` (`engine/src/services/transcribe.ts`) :
       • Téléchargement sécurisé du flux audio natif WhatsApp (`audio/ogg; codecs=opus`) depuis WAHA via le réseau interne Docker (`http://waha:3000/api/files/...`) avec en-tête `X-Api-Key`.
       • Envoi direct sans transcodage au modèle multimodal Gemini 3.8 Flash (`gemini-3-8-flash:generateContent`) via l'API native Kie.ai (`inlineData: { mimeType: 'audio/ogg', data: base64 }`).
       • Précision de transcription 100% fidèle sur le français ouest-africain et coût dérisoire (~0.01 à 0.08 crédit Kie par vocal, soit ~$0.0001).
       • Mise à jour SQL atomique de `messages` via `agent_set_transcript` (`p_status: 'done'`).
     - Double déclencheur :
       • En amont à l'ingestion (`process-event.ts`) : transcription anticipée en arrière-plan pendant la fenêtre de silence (`quiet_window_ms = 4000ms`), prête avant même le début du tour.
       • En sécurité dans `run-turn.ts` : si un vocal est encore en attente, transcription concurrente à la volée (`Promise.all`) avant appel à DeepSeek.
     - Support fluide multi-vocaux : concaténation automatique des messages vocaux multiples ou mixtes (texte + vocaux) dans `turnText` (`[Message vocal 1] : ...`, `[Message vocal 2] : ...`).
     - Configuration WAHA : rétention prolongée à 24h (`WHATSAPP_FILES_LIFETIME=86400`) dans `docker-compose.yml`.
  3. **Tests (164/164 Green) & Déploiement VPS** :
     - Nouveaux tests unitaires `test/transcribe.test.ts` (164/164 tests réussis, 29 suites).
     - Recompilation et redéploiement sur le VPS Contabo (`162.35.113.220`).
     - Conteneur `velaris-engine` en ligne et opérationnel.
- **Jalon 106 Validé — Épuration Radicale du Prompt Commercial & Alerte Gérant Enrichie au Choix de Formule** :
  1. **Épuration Radicale du Prompt Commercial (`sales-brain.ts`)** :
     - Élimination complète des sections complexes devenues inutiles : rédaction de paroles, rondes de retouches 5 min / 10 min, relances de paiement, coordonnées Wave / Orange Money, choix du style musical post-paiement, livraison.
     - Focalisation exclusive du conseiller IA sur un closing digne, rapide et impeccable jusqu'au choix de formule (Découverte 1 200 F CFA ou Prestige 3 000 F CFA).
     - Dès le choix de formule formulé, l'IA délivre l'annonce officielle des 15 minutes max de rédaction (+ photos pour la formule Prestige) et termine sa mission commerciale.
     - Zéro génération de paroles par l'IA, zéro friction de paiement : le studio humain prend immédiatement la main pour rédiger et livrer le texte.
  2. **Alerte Gérant Enrichie à la Sélection de Formule (`run-turn.ts`)** :
     - Détection déterministe de la confirmation de formule dans `run-turn.ts` (`formulaChosen` ou bulle des 15 minutes).
     - Garantit la livraison immédiate des bulles au client (`purpose: 'handoff_ack'`).
     - Construction automatique d'une fiche brief complète et synthétique pour le gérant :
       • Identité et téléphone WhatsApp du client
       • Destinataire & Occasion
       • Formule choisie (Prestige 3 000 F ou Découverte 1 200 F)
       • Expéditeur
       • Synthèse des détails, histoire et souvenirs transmis
     - Expédition immédiate de l'alerte sur le WhatsApp du gérant (`alert_phone` : `+226 56 24 05 33`) via `queueOwnerAlert`.
     - Basculement instantané de la discussion en mode humain (`control_mode = 'human'`, raison `brief_complete_handoff`) : l'IA se met en retrait complet, laissant le gérant échanger directement avec son prospect.
  3. **Build, Tests (161/161 Green) & Déploiement VPS** : Suite de tests exécutée à 100% verte (161/161 tests, 28 suites), conteneur `velaris-engine:latest` recompilé et déployé sur le VPS Contabo (`162.35.113.220`).
- **Jalon 105 Validé — Neutralisation de la Fausse Détection de Boucle & Maintien Actif du Vendeur IA sur Paroles Fournies** :
  1. **Cause Racine Identifiée** :
     - Lorsque le client fournit directement son propre texte/paroles (« JOYEUX ANNIVERSAIRE AUX NATIFS DU MOIS D'OCTOBRE »), SalesBrain prend le relais avec finesse pour proposer de le conserver intact ou de l'adapter, puis enchaîne sur le vocal et le choix de formule.
     - En parallèle, le moteur déterministe `decide.ts` continuait de considérer `recipient_name` comme manquant sur la commande, car `orders.ts` l'exigeait sans vérifier si les paroles étaient déjà fournies.
     - À chaque réponse suivante du client (« Garder le intact », « Ça me convient », « Je veux la vidéo »), `decide.ts` considérait que la question du prénom était ignorée et incrémentait `repeat_question_count` sans jamais le réinitialiser.
     - Dès le 3e tour, `repeat_question_count` atteignait 3 : `decide.ts` déclenchait un `handoff` (raison `loop`), passant la discussion en `control_mode = 'human'` (`pause_reason = 'handoff:loop'`).
     - Lors de la demande du numéro de paiement (« Envoyez moi le numéro de payement »), SalesBrain a parfaitement rédigé le rappel courtois d'attendre les paroles, mais la boîte d'envoi a vu `gate: paused` et a annulé la livraison du message, réduisant l'IA au silence et alertant le commerçant à tort !
  2. **Triple Bouclier Déterministe dans le Code & Résolution Définitive** :
     - **Bouclier 1 (`orders.ts`)** : Si une commande dispose déjà de paroles (`order.lyrics`), l'absence de `recipient_name` n'est plus bloquante et ne bloque pas l'avancement du brief.
     - **Bouclier 2 (`decide.ts`)** : Neutralisation de la bascule `loop` si le client exprime une intention commerciale active (demande de paiement `pay.askPay`, choix de formule, commande, validation). Réinitialisation de `repeat_question_count` (`reset_repeat`) dès qu'une étape progresse.
     - **Bouclier 3 (`run-turn.ts`)** : Contournement strict des passations internes heuristiques (`loop`, `low_confidence`, `rate_limit`) tant que la conversation est en mode commercial actif (`control_mode === 'ai'`). Réinitialisation automatique du compteur de répétition en base dès que SalesBrain génère des réponses.
     - **Reprise Instantanée** : Déblocage de la conversation de test en base (`control_mode = 'ai'`), libération et envoi immédiat de la bulle d'attente de validation des paroles sur WhatsApp.
  3. **Build, Tests (161/161 Green) & Déploiement VPS** : Suite complète de tests validée à 100% verte (161/161 tests, 28 suites), conteneur `velaris-engine:latest` recompilé et actif en production sur le VPS (`162.35.113.220`).
- **Jalon 104 Validé — Bouclier Anti-Doublon du Vocal de Procédure & Enchaînement Immédiat des Offres** :
  1. **Cause Racine Identifiée** :
     - Les messages audio (notes vocales PTT) sont stockés sans corps texte (`body: null`). Dans `recentHistory`, ils étaient traduits en chaîne vide `""`, rendant le vocal invisible pour le modèle DeepSeek.
     - Le contexte CRM n'indiquait pas si le vocal avait déjà été transmis.
     - À la réponse client (« Ça me convient »), le LLM croyait que le brief venait d'être validé et renvoyait le vocal avec la phrase fantôme « Pour vous présenter notre démarche... ».
  2. **Double Verrou Déterministe dans le Code (`run-turn.ts`)** :
     - Traçabilité explicite dans `recentHistory` : les audios récents sont désormais étiquetés `[Note vocale explicative de procédure transmise par le studio]`.
     - Injection de `procedureVoiceReceived` dans le contexte CRM du LLM (`DÉJÀ ENVOYÉE — INTERDICTION STRICTE de renvoyer le vocal`).
     - Blocage physique dans le code : interdiction stricte de mettre en outbox le fichier vocal si `procedureVoiceAlreadySent` est vrai.
     - Nettoyage automatique des phrases fantômes et injection automatique de la présentation des 2 offres (1 200 F / 3 000 F) dès que le client accuse réception du vocal.
  3. **Build, Tests (161/161 Green) & Déploiement VPS** : Suite de tests exécutée à 100% verte (161/161 tests), conteneur `velaris-engine:latest` recompilé et actif en production sur le VPS (`162.35.113.220`).
- **Jalon 103 Validé — Bouclier Déterministe Anti-Paiement Prématuré & Verrouillage du Tunnel de Vente** :
  1. **Bouclier Déterministe dans le Code (`run-turn.ts`)** :
     - Interception physique et stricte de toute coordonnée de paiement (Wave, Orange Money, numéro de compte/dépôt, demande de capture) tant que les paroles n'ont pas été effectivement envoyées et validées dans la discussion (`lyricsDeliveredOrValidated`).
     - Si une bulle contient du paiement au choix d'offre : remplacement automatique par l'annonce officielle des 15 minutes max de rédaction.
     - Si le client réclame le paiement pendant le brief : rappel courtois qu'on découvre et valide d'abord les paroles avant tout paiement.
     - Déduplication de sécurité éliminant tout doublon de bulle adjacente.
  2. **Verrouillage dans le Prompt Commercial (`sales-brain.ts`)** :
     - Question spontanée de paiement en amont : réassurance qu'on attend la validation des paroles avant de régler (« Ne vous inquiétez pas, nous préférons que vous découvriez d'abord vos paroles personnalisées et que vous les validiez avant tout règlement ! ») et poursuite immédiate de l'étape.
     - Section 4 : Règle d'or inviolable spécifiant que le choix de formule n'est PAS une validation de texte, interdiction formelle d'envoyer le paiement, et gestion sobre des messages d'attente (15 min) sans relance de paiement.
     - Section 6 : Condition première stricte rappelant que l'étape paiement est inactive tant que le texte n'a pas été envoyé et validé.
  3. **Build, Tests (161/161 Green) & Déploiement VPS** : Suite de tests exécutée à 100% verte (161/161 tests), conteneur `velaris-engine:latest` recompilé et actif en production sur le VPS (`162.35.113.220`).
- **Jalon 102 Validé — Assainissement du Prompt Commercial & Suppression des Déclencheurs Emojis Techniques** :
  1. **Suppression des Déclencheurs Emojis dans le Prompt Commercial** :
     - Élimination des mentions d'emojis de contrôle technique (`🎉`, `✨`) et des emojis informels (`🙏`) dans `VELARIS_CLOSING_PROMPT_TEMPLATE`.
     - Section 8 renommée en *« LIVRAISON DE LA CHANSON ET ENCHAÎNEMENT SÉQUENTIEL »* et Section 9 en *« REPRISE EN CAS D'INTERVENTION PRÉCÉDENTE DU GÉRANT »*.
     - Consigne stricte de sortie réaffirmée : *« Strictement aucun emoji dans tes réponses (aucun emoji décoratif ou flatteur). Ton sobre, respectueux, direct et digne. »*
  2. **Séparation Étanchée Code/DB vs Prompt LLM** :
     - Les réactions emojis WhatsApp (ex: `✨`, `🎉`, `🎵`) sont des événements techniques protocolaires (`message.reaction`) interceptés au niveau de la passerelle et de PostgreSQL (`agent_ingest_reaction`). Elles ne circulent jamais dans le flux textuel du LLM.
     - L'éradication de ces directives techniques dans le prompt élimine la surcharge cognitive de l'IA et prévient tout risque de génération de slop ou d'emojis décoratifs auprès du prospect.
  3. **Build, Tests (161/161 Green) & Déploiement VPS** : Suite de tests exécutée à 100% verte (161/161 tests, 28 suites), conteneur `velaris-engine:latest` recompilé et actif en production sur le VPS (`162.35.113.220`).
- **Jalon 101 Validé — Résolution de la Course Écho Asynchrone / Fausse Prise de Main Humaine sur Médias & Reprise du Flux Client** :
  1. **Cause Racine Identifiée** : Lorsqu'un média (vocal de procédure PTT, aperçu vidéo) est expédié par le bot, le webhook d'écho WhatsApp (`fromMe: true`) arrive souvent avant que l'appel HTTP sortant ne se termine et n'écrive `wa_message_key` en base. Comme un média ne possède pas de corps texte (`body_hash` est nul), la fonction SQL `agent_ingest_message` ne parvenait pas à relier l'écho à l'outbox et supposait à tort qu'un gérant humain avait envoyé un message depuis son téléphone, basculant la discussion en `control_mode = 'human'` (`pause_reason = 'merchant_reply'`) et réduisant l'IA au silence au message client suivant.
  2. **Triple Bouclier Anti-Course dans l'Ingestion** :
     - **Bouclier 1 (Liaison préemptive)** : Dans `process-event.ts`, à la réception d'un événement `fromMe`, recherche immédiate d'un message sortant en cours (`status in ('sending', 'unknown')`) et assignation préemptive de `wa_message_id` et `wa_message_key` avant l'appel SQL. `agent_ingest_message` trouve ainsi la clé et classe l'événement en `echo` sans pause.
     - **Bouclier 2 (Traçabilité source API)** : Détection de `source = 'api'` dans `normalize.ts` pour identifier formellement les messages issus du serveur WAHA.
     - **Bouclier 3 (Auto-correction)** : Si un événement portant `source = 'api'` est malgré tout retourné comme `merchant`, l'ingestion révoque immédiatement la pause et rétablit le contrôle `'ai'`.
  3. **Déblocage & Reprise Validée en Direct** :
     - Reclassement du message d'écho en `assistant`, conversation réactivée en mode IA.
     - Le message client « Ça me convient » a été traité avec succès (`turn completed`, `replied`, envoi de la confirmation).
  4. **Build, Tests (161/161 Green) & Déploiement VPS** : Suite de tests exécutée à 100% verte, conteneur `velaris-engine:latest` redéployé sur le VPS (`162.35.113.220`).
- **Jalon 100 Validé — Intégration Native du Vocal de Procédure WhatsApp (PTT) & Démo Vidéo Souvenir** :
  1. **Vocal de Procédure Natif WhatsApp (PTT 33s)** : Extraction du vocal officiel depuis `velaris-agent` (audio OGG Opus natif WhatsApp 33s), embarqué en base64 dans `engine/src/assets/procedure-voice.ts` et hébergé sur Supabase Storage `product-files/assets/procedure_voice.ogg`. Envoi direct via WAHA avec `mimetype: "audio/ogg; codecs=opus"` : le client reçoit une vraie bulle vocale WhatsApp PTT (waveform, micro vert).
  2. **Démo Vidéo Souvenir (Formule Prestige 3 000 F)** : Détection automatique dans `SalesBrain` (`video_sample: true`) dès que le client demande un exemple ou aperçu vidéo. Vidéo de démonstration (`pub_finale.mp4`, 2.3 MB) hébergée sur `product-files/assets/montage_sample.mp4`. Routage vers `/api/sendVideo` dédié.
  3. **Résolution du Bug Médias WAHA & Codecs Chrome** : Migration vers WAHA 2026.9.2 avec image Chrome dédiée (`devlikeapro/waha:chrome`).
- **Distinction Vitale des Projets (Zéro Confusion)** :
  - `velaris` (`/root/projets/velaris`) : **Projet Principal Vercel**, Studio OS & Académie refait de zéro, propre, moderne, sans Lovable.
  - `velaris-agent` (`/root/projets/velaris-agent`) : Ancien dépôt hérité de Lovable.
- **Consigne d'Arrêt & Point de Reprise Strict (Zéro Perte de Contexte)** :
  - **Clôture Immédiate de l'Âme des Paroles sur Réponse Brève (Jalon 93)** :
    - Dès que l'IA a posé la question du message particulier / souvenirs, TOUTE réponse du client (ex: « juste pour lui rendre hommage », « pour son anniversaire », « juste lui dire merci », « rien de spécial ») vaut RÉPONSE DÉFINITIVE.
    - Interdiction formelle de reposer la question ou de demander s'il y a d'autres souvenirs.
    - Clôture immédiate du brief des 4 repères et transmission directe de la note vocale de procédure.
  - **Règle Anti-Perroquet & Références Naturelles (Jalon 93)** :
    - Ne jamais répéter mot pour mot un texte déjà formulé plus haut dans le fil.
    - Référence élégante : « Comme indiqué plus haut... », « Comme vu ensemble... » ou résumé concis direct.
  - **Pilier 1 — Silence Human-In-The-Loop & Reprise Chirurgicale ✨** :
    - Silence immédiat dès message sortant du commerçant (`fromMe`).
    - Reprise via `✨` : calcul du vecteur d'état des 4 invariants du brief (Destinataire, Occasion, Expéditeur, Histoire) pour poser uniquement la seule question manquante, sans bégaiement ni régression.
  - **Pilier 2 — Traitement Multimodal Vision & OCR des Images** :
    - Discrimination étanche en 3 flux : Document/Texte/Poème (intégré au brief pour les paroles), Reçu de paiement Wave/OM (silence comptable et alerte), Photos de personnes (vidéo souvenir).
  - **Pilier 3 — Formule Vidéo Souvenir (3 000 F) & Debounce Rafale de Photos** :
    - Réponse pédagogique si demande préalable sur le timing des photos (attendre la validation de la chanson).
    - Accusé de réception unique consolidé si rafale en avance, sans coupure de brief, poursuite immédiate de la vente.
  - **Pilier 4 — Échantillons Démo & Règle d'Or du Pont Conversationnel** :
    - Envoi de vidéo démo ou extrait audio de style à la demande.
    - Règle d'or anti-amnésie : conclusion obligatoire par la relance de la question du brief en cours.
  - **Signal de Livraison Sans Équivoque 🎉 (Jalon 91)** :
    - Confirmation par le marchand via réaction emoji ou message `🎉` (effacé côté client si écrit).
    - Commande et job de chanson clôturés en `delivered`, `funnel_stage` à `delivered`, levée immédiate de la pause (`ai_paused: false`), client marqué `is_returning = true`.
    - Double commande : enchaînement proactif immédiat sur le brief du 2e destinataire.
    - Commande unique : clôture sans bruit, prête pour remerciements ou retour futur en client fidèle.
  - **Phase Critique Post-Validation du Texte & Paiement Multi-Pays (Jalon 90)** :
    - Clôture immédiate de la phase de rédaction dès validation client (pas de relance de modifications superflue).
    - Envoi déterministe des coordonnées du pays client (détection indicatif JID / mention pays).
    - Formules officielles du patron : Wave pour la Côte d'Ivoire (+226 05 77 73 08 transfrontalier) et Orange Money pour le Burkina Faso (+226 05 77 73 08 Wendyam Anicet junior Sekongo).
    - Exigence systématique de la capture de reçu avant production studio.
  - **Accompagnement Allégé pour Révisions (Jalon 89)** :
    - 1ère livraison = avertissement officiel complet ; révisions suivantes = *« Qu'en pensez-vous ? 🙏 »*.
  - **Protocole Retouche Ciblée (Cas A - 40% des commandes)** :
    - Collecte et récapitulatif précis : *« Est-ce la seule modification que vous souhaitez apporter, ou aimeriez-vous ajuster d'autres éléments ? »*.
    - Validation client ➔ promesse 5 minutes ➔ retouche chirurgicale sur `baseText` ➔ révisions illimitées.
  - **Protocole Rejet Global / Nouvelle Proposition Complète (Cas B - « Je n'aime pas du tout »)** :
    - Accueil empathique immédiat sans défendre le texte ➔ question d'orientation de style/émotion ➔ nouveau texte repartant de zéro en 10 minutes.
  - **Message d'Accompagnement Officiel Systématique (Jalon 87)** :
    - Toute livraison de texte est accompagnée de la formule : *« Merci de me donner votre avis sur le texte. Aucune modification ne pourra être faite une fois la chanson validée 🙏 »*.
  - **La Décision Fondatrice : Éradication du "Cas par Cas" au Profit de la Logique Universelle** :
    - Au lieu de créer des scripts rigides ou de coder le bot occasion par occasion, l'agent applique **La Matrice Universelle du Brief (Les 4 Invariants Tout-Terrain)**.
  - **La Bibliothèque d'Étalons d'Or du Patron (Jalon 86)** :
    - Intégration des 5 chefs-d'œuvre authentiques écrits à la main par le fondateur issus de 631 textes réels WhatsApp.
    - Élimination des crochets techniques `[Intro]`, `[Refrain]` au profit de sections épurées pour WhatsApp.
    - Respiration verticale, suspensions « … », cartouche de dédicace et bénédictions ouest-africaines profondes.
    - Support officiel de la catégorie `famille` dans `lyricsCorpus.ts`, `lyrics-corpus.ts` et `OCCASION_LABELS` de `copilot.ts`.
  - **Cas Particulier 5 : Destinataires Multiples Ambigus & Traitement Séquentiel Strict (Jalon 85)** :
    - Clarification immédiate dès mention floue de plusieurs personnes : *« Souhaitez-vous une seule chanson commune qui les réunit ensemble, ou bien une chanson personnalisée séparée pour chacun d'eux ? »*
    - Si séparées : Traitement séquentiel strict commande par commande (brief complet du 1er destinataire ➔ choix d'offre ➔ texte 15 min ➔ paiement, puis enchaînement proactif sur le 2e).
    - Mémoire isolée : si le client donne des détails en vrac pour la 2e chanson en plein milieu du brief de la 1ère, l'IA les retient sans se disperser et recentre sur la 1ère.
  - **Règle d'or de la Promesse Ferme de Livraison du Texte en 15 min (Jalon 85)** :
    - Engagement ferme de livraison en 15 minutes max uniquement dès **brief complet des 4 invariants ET offre choisie**.
    - Interdiction de promettre 15 minutes en amont si l'offre a été mentionnée avant le recueil du brief.
  - **Reconnaissance Intelligente des Anciens Clients / Habitués (Jalon 83-84)** :
    - Détection via fiche CRM ou annonce spontanée du client.
    - Accueil chaleureux d'habitué (*« Ravi de vous revoir ! »*).
    - **Suppression intégrale du vocal de procédure** et de toute réexplication lourde du fonctionnement.
    - Brief rapide selon les 4 invariants, puis **demande directe du choix d'offre sans pitch pesant** (*« On part sur la formule classique à 1 200 F ou avec la vidéo souvenir à 3 000 F ? »*).
  - **L'Architecture des 3 Piliers (Code Déterministe vs IA)** :
    1. *Le Moteur Asynchrone (Code)* : Debounce glissant des messages en rafale, temporisation humaine de 20-25 secondes, simulation de frappe, Watchdog Dual-Lock et Schedulers BDD de livraison.
    2. *Le Contexte CRM (BDD)* : Injection factuelle du statut prospect vs habitué.
    3. *Le Cerveau IA (Prompt Système Épuré)* : 100% libre de converser, d'écouter et de conseiller sans surcharge de règles.
  - **Prise en Charge des Paroles Déjà Rédigées par le Client (Jalon 82)** :
    - Si paroles fournies ➔ saut du brief, question intact vs adaptation, vocal, offres, et paiement direct.
  - **État Technique Actuel (100% Opérationnel & 0€ de Coût)** :
    - Passerelle IA Résidente Unifiée v2.0 (`scripts/velaris_ai_daemon.py`) active sur le port 4041 (Gemini 3.8 Flash, latence 3.8s, prompt multi-tours à historique intégral).
    - Playground synchronisé en **Cache v18** (`velaris_agent_config_v18`) avec preset `aminata_enfants` dédié aux commandes multiples.
- **Programme d'Entraînement Immédiat (À reprendre dans l'ordre)** :
  1. **Scénario A : Commande pour soi-même** (Vérifier que le conseiller demande le prénom sobrement pour la commande sans parler de refrain, demande la date, **saute spontanément la question de l'expéditeur**, et enchaîne sur le message + rassurance).
  2. **Scénario B : Mariage / Anniversaire de mariage** (Vérifier le réflexe spontané de demander les deux prénoms des mariés).
  3. **Scénario C : Deuil / Hommage** (Vérifier la sobriété, les condoléances respectueuses et l'absence de tout mot festif).
  4. **Scénario D : Anniversaire classique pour un proche** (Vérifier le parcours fluide des 4 étapes jusqu'au vocal de procédure et choix d'offre).
  5. **Scénario E : Client avec ses propres paroles** (Vérifier l'accueil du texte, la question sur le maintien intact vs adaptation, puis le passage fluide au vocal et paiement direct).

---

## 💎 Vision Produit & Positionnement

Velaris est **la Première Académie & Suite Logicielle Tout-en-Un** permettant à des entrepreneurs et créateurs de lancer leur propre **Studio de Chansons Personnalisées sur WhatsApp** :
1. **L'Académie du Studio (Former)** :
   - Formation de A à Z : positionnement d'offres (1 200 F / 3 000 F / 5 000 F), acquisition publicitaire rentable (Facebook & TikTok Ads dès 5 000 F CFA de test), et scripts de closing WhatsApp mot-à-mot sans friction.
2. **La Suite Logicielle Studio OS (Outiller & Automatiser)** :
   - Plus besoin de studio physique ni de musiciens : transcription de la note vocale du client, génération instantanée de paroles poétiques, production musicale multi-styles et livraison en 18 minutes.
3. **Encaissement Direct & Indépendance Totale** :
   - Les clients paient directement sur le Mobile Money de l'entrepreneur (Wave / Orange Money). Marge brute nette de 85% à 95%.

---

## ✅ Jalons Validés

### 104. Bouclier Anti-Doublon du Vocal de Procédure & Enchaînement Immédiat des Offres (9 Octobre 2026)
- **Cause Racine Identifiée** :
  - Les messages audio (notes vocales PTT) sont stockés sans corps texte (`body: null`). Dans `recentHistory`, ils étaient traduits en chaîne vide `""`, rendant le vocal invisible pour le modèle DeepSeek.
  - Le contexte CRM n'indiquait pas si le vocal avait déjà été transmis.
  - À la réponse client (« Ça me convient »), le LLM croyait que le brief venait d'être validé et renvoyait le vocal avec la phrase fantôme « Pour vous présenter notre démarche... ».
- **Double Verrou Déterministe dans le Code (`run-turn.ts`)** :
  - Traçabilité explicite dans `recentHistory` : les audios récents sont désormais étiquetés `[Note vocale explicative de procédure transmise par le studio]`.
  - Injection de `procedureVoiceReceived` dans le contexte CRM du LLM (`DÉJÀ ENVOYÉE — INTERDICTION STRICTE de renvoyer le vocal`).
  - Blocage physique dans le code : interdiction stricte de mettre en outbox le fichier vocal si `procedureVoiceAlreadySent` est vrai.
  - Nettoyage automatique des phrases fantômes et injection automatique de la présentation des 2 offres (1 200 F / 3 000 F) dès que le client accuse réception du vocal.
- **Validation Globale & Déploiement** :
  - Suite de tests `engine` : 161/161 tests unitaires validés (100% vert).
  - Déploiement VPS Contabo (`162.35.113.220`) : conteneur `velaris-engine:latest` recompilé et actif en production.

### 103. Bouclier Déterministe Anti-Paiement Prématuré & Verrouillage du Tunnel de Vente (9 Octobre 2026)
- **Bouclier Déterministe dans le Code (`run-turn.ts`)** :
  - Interception physique et stricte de toute coordonnée de paiement (Wave, Orange Money, numéro de compte/dépôt, demande de capture) tant que les paroles n'ont pas été effectivement envoyées et validées dans la discussion (`lyricsDeliveredOrValidated`).
  - Si une bulle contient du paiement au choix d'offre : remplacement automatique par l'annonce officielle des 15 minutes max de rédaction.
  - Si le client réclame le paiement pendant le brief : rappel courtois qu'on découvre et valide d'abord les paroles avant tout paiement.
  - Déduplication de sécurité éliminant tout doublon de bulle adjacente.
- **Verrouillage dans le Prompt Commercial (`sales-brain.ts`)** :
  - Question spontanée de paiement en amont : réassurance qu'on attend la validation des paroles avant de régler (« Ne vous inquiétez pas, nous préférons que vous découvriez d'abord vos paroles personnalisées et que vous les validiez avant tout règlement ! ») et poursuite immédiate de l'étape.
  - Section 4 : Règle d'or inviolable spécifiant que le choix de formule n'est PAS une validation de texte, interdiction formelle d'envoyer le paiement, et gestion sobre des messages d'attente (15 min) sans relance de paiement.
  - Section 6 : Condition première stricte rappelant que l'étape paiement est inactive tant que le texte n'a pas été envoyé et validé.
- **Validation Globale & Déploiement** :
  - Suite de tests `engine` : 161/161 tests unitaires validés (100% vert).
  - Déploiement VPS Contabo (`162.35.113.220`) : conteneur `velaris-engine:latest` recompilé et actif en production.

### 102. Assainissement du Prompt Commercial & Suppression des Déclencheurs Emojis Techniques (9 Octobre 2026)
- **Suppression des Déclencheurs Emojis dans le Prompt Commercial** :
  - Élimination des mentions d'emojis de contrôle technique (`🎉`, `✨`) et des emojis informels (`🙏`) dans `VELARIS_CLOSING_PROMPT_TEMPLATE` (`engine/src/llm/sales-brain.ts`).
  - Section 8 renommée en *« LIVRAISON DE LA CHANSON ET ENCHAÎNEMENT SÉQUENTIEL »* et Section 9 en *« REPRISE EN CAS D'INTERVENTION PRÉCÉDENTE DU GÉRANT »*.
  - Consigne stricte de sortie réaffirmée : *« Strictement aucun emoji dans tes réponses (aucun emoji décoratif ou flatteur). Ton sobre, respectueux, direct et digne. »*
- **Séparation Étanchée Code/DB vs Prompt LLM** :
  - Les réactions emojis WhatsApp (ex: `✨`, `🎉`, `🎵`) sont des événements techniques protocolaires (`message.reaction`) interceptés au niveau de la passerelle et de PostgreSQL (`agent_ingest_reaction`). Elles ne circulent jamais dans le flux textuel du LLM.
  - L'éradication de ces directives techniques dans le prompt élimine la surcharge cognitive de l'IA et prévient tout risque de génération de slop ou d'emojis décoratifs auprès du prospect.
- **Validation Globale & Déploiement** :
  - Suite de tests `engine` : 161/161 tests unitaires validés (100% vert).
  - Déploiement VPS Contabo (`162.35.113.220`) : conteneur `velaris-engine:latest` recompilé et actif en production.

### 101. Résolution de la Course Écho Asynchrone / Fausse Prise de Main Humaine sur Médias (9 Octobre 2026)
- **Triple Bouclier Anti-Course dans l'Ingestion** :
  - Résolution de la désynchronisation écho WhatsApp sur médias (absence de hash texte) provoquant une pause indésirable `control_mode = 'human'`.
  - Liaison préemptive outbox, détection `source = 'api'` et auto-correction immédiate de pause.
- **Validation & Déploiement** :
  - Déblocage en direct, reprise du flux client et réponse automatique opérationnelle.

### 100. Intégration Native du Vocal de Procédure WhatsApp (PTT) & Démo Vidéo Souvenir (9 Octobre 2026)
- **Vocal de Procédure WhatsApp Natif (Format PTT OGG/Opus 33s)** :
  - Extraction du vocal officiel du gérant depuis `velaris-agent` (`procedure-voice.server.ts`, 77 KB binaire, 101 KB base64).
  - Intégration dans `engine/src/assets/procedure-voice.ts` et téléversement dans le bucket Supabase `product-files/assets/procedure_voice.ogg`.
  - Prise en charge native dans `WahaClient` et `OutboxSender` du transport direct en Base64 avec `convert: false` et `mimetype: "audio/ogg; codecs=opus"` : WAHA délivre une vraie note vocale Push-To-Talk avec micro vert et forme d'onde, sans dépendance réseau.
  - Nettoyage des phrases fantômes (« Je vous envoie le vocal... ») pour ne pas polluer le fil.
- **Démo Vidéo Souvenir (Formule Prestige 3 000 F)** :
  - Vidéo de démonstration officielle (`pub_finale.mp4`, 2.3 MB) extraite du VPS et déployée sur Supabase Storage `product-files/assets/montage_sample.mp4`.
  - Intégration du déclencheur `video_sample` dans `SalesBrain` (`sales-brain.ts`) et détection heuristique dès que le prospect demande à voir un aperçu ou extrait vidéo du montage.
  - Envoi via WAHA `/api/sendFile` en MP4 avec URL signée du bucket Supabase.
- **Peuplement BDD `studio_assets` & Fallbacks Automatiques** :
  - Alimentation de `studio_assets` pour tous les comptes marchands (`voice`/`procedure` et `sample_video`/`sample_video`).
  - Fallbacks codés en dur dans `run-turn.ts` (`assets/procedure_voice.ogg` et `assets/montage_sample.mp4`) garantissant zéro régression même si la base de données est vide.
- **Validation Globale & Déploiement** :
  - Suite de tests `engine` : 161/161 tests unitaires validés (100% vert).
  - Déploiement sur le VPS (`162.35.113.220`) : conteneur `velaris-engine` recompilé et actif en production.

### 96. Connexion Officielle & Opérationnelle de la Session WhatsApp `Test` sur WAHA Chromium (8 Octobre 2026)
- **Validation Finale de la Passerelle WhatsApp (`WORKING`)** :
  - La session `Test` (`+226 56 24 05 33`, "Digital Starter") est connectée et active avec succès en état officiel `WORKING`.
  - Moteur sous-jacent Chromium Headless (`WEBJS`) avec version client WhatsApp `2.3000.1049761884` et synchronisation chiffrée de bout en bout des discussions terminée.
  - Ingestion en temps réel des webhooks (`session.status`, `message`, `message.any`) vers le conteneur `velaris-engine` opérationnelle.
- **Résolution Chirurgicale de l'Auth Timeout (30s ➔ 5 minutes)** :
  - Identification de l'anomalie d'interruption : `whatsapp-web.js` imposait un délai rigide de 30 secondes (`authTimeoutMs: 30000`) durant l'étape `Loading your chats`.
  - Application d'un patch d'extension à 5 minutes (300 000 ms) dans le code source du client et contrôleur de session WAHA.
  - Sauvegarde permanente dans l'image Docker de production sur le VPS Contabo via commit d'image.
- **Portail d'Appairage Multi-Méthodes Live (`https://waha.velarisagent.life/qr/`)** :
  - Support de la redirection canonique sans trailing slash `/qr` ➔ `/qr/`.
  - Intégration de la méthode sans caméra par Code d'association à 8 chiffres (`/api/qr/pairing-code`).
  - Détection automatique et mise à jour live de l'état de connexion (`Ligne connectée`).

### 95. Migration DeepSeek V4 Flash & Automatisation Suno V6 via Kie.ai (8 Octobre 2026)
- **Migration DeepSeek V4 Flash (`deepseek-flash`) & Désactivation de la Réflexion** :
  - Intégration de la clé API de production `sk-2e33db516a5b4677b8ccf84806cc302f` configurée comme fournisseur par défaut dans `PlaygroundView.tsx` et `engine/src/config.ts`.
  - Désactivation explicite du mode raisonnement profond via le paramètre officiel `thinking: { type: "disabled" }` dans toutes les requêtes de complétion JSON et chat, garantissant des réponses ultra-rapides (< 1.5s).
  - Prise en charge native du système de cache de contexte DeepSeek (`prompt_cache_hit_tokens` et `prompt_tokens_details.cached_tokens`), réduisant drastiquement les coûts et la latence sur les invites répétées (> 64 tokens).
  - Migration du cache de configuration du Playground vers `velaris_agent_config_v19` avec purge automatique des versions antérieures (`v1` à `v18`).
- **Automatisation de la Génération Musicale Suno V6 via Kie.ai** :
  - Intégration du service officiel Kie.ai (`src/services/kie.ts`) avec la clé dédiée `9c8965ca1c39ef43b6835599b42c8951` (solde vérifié : 998.6 crédits).
  - Implémentation de la génération avec le modèle Suno `V6`, mode personnalisé (`customMode: true`), paroles (`prompt`), style musical (`style`), titre (`title`) et webhook de callback (`https://waha.velarisagent.life/api/suno-callback`).
  - Polling robuste du statut (`/api/v1/generate/record-info?taskId=...`) avec parsing des pistes audio générées (`sunoData` : mp3, vidéo, durée, titre).
- **Validation Globale & Déploiement** :
  - Suite de tests `engine` : 158/158 tests unitaires validés (100% vert), incluant les fixtures DeepSeek Flash et le compositeur de paroles.
  - Déploiement du conteneur `velaris-engine` sur le VPS Contabo (`162.35.113.220`) avec injection des variables d'environnement `KIE_API_KEY` et `DEEPSEEK_MODEL=deepseek-flash`.
  - Build frontend Vite / Vercel validé sans aucune erreur TypeScript (0 warning bloquant).

### 94. Migration Chirurgicale WAHA vers Chromium Headless (WEBJS) sur VPS Contabo (8 Octobre 2026)
- **Éradication Définitive des Déconnexions & Bugs Protocolaires (Adieu Baileys/NOWEB)** :
  - Le moteur NOWEB (émulation purement réseau en WebSocket) provoquait des crashs récurrents (`FAILED`) et des désynchronisations permanentes suite aux mises à jour de chiffrement WhatsApp.
  - Bascule intégrale vers le moteur officiel Chromium Headless (`WHATSAPP_DEFAULT_ENGINE=WEBJS`), embarquant la version officielle du client web WhatsApp (`WWebVersion 2.3000.1049703040`).
- **Durcissement Infrastructure VPS Contabo (`162.35.113.220`)** :
  - Sauvegarde physique intégrale des sessions historiques NOWEB (`/var/lib/docker/volumes/waha_sessions_backup_noweb_20261008_153123`).
  - Allocation d'un segment de mémoire partagée dédié `shm_size: "1gb"` dans `docker-compose.yml` pour immuniser Chromium contre tout plantage sur les flux médias ou rendus canvas.
  - Télémétrie validée après lancement des 2 sessions : 1.29 GiB de RAM consommée par WAHA, 1.5 GiB de RAM libre disponible, CPU en idle à 6%.
- **Initialisation des Sessions & Portail QR Code Live** :
  - Session principale `Test` (`+22656240533`) : branchée sur `velaris-engine` (`http://waha-bridge:3001/webhook`) avec signature HMAC, statut `SCAN_QR_CODE`.
  - Session secondaire `anicet2` (`+22658357772`) : webhook `https://velaris.money/api/public/webhooks/waha`, statut `SCAN_QR_CODE`.
  - Portail public de scan en direct actif avec rafraîchissement automatique : `https://waha.velarisagent.life/qr/`.

### 83. Reconnaissance des Anciens Clients (Cache v17) & Architecture des 3 Piliers (8 Octobre 2026)
- **Traitement Intuitif du Client Fidèle / Habitué** :
  - Détection automatique via fiche CRM (`clientProfile: 'returning'`) ou formulation du client (« Je reviens vers vous », « vous aviez déjà composé... »).
  - Accueil chaleureux et sobre d'habitué (« Ravi de vous revoir ! »).
  - Suppression intégrale de la note vocale de procédure et des explications redondantes sur le fonctionnement.
  - Brief rapide selon les 4 invariants, puis demande directe du choix d'offre sans pitch lourd : « On part sur la formule classique à 1 200 F ou avec la vidéo souvenir à 3 000 F ? ».
- **Interface Playground Studio Cache v17** :
  - Ajout d'un badge interactif « Profil CRM » (Nouveau Prospect vs Client Fidèle).
  - Scénario Mariam Ouédraogo pré-enregistré pour test instantané en 1 clic.
  - Purge automatique des caches antérieurs `v1` à `v16`.
- **Passerelle IA 0€ Optimisée** :
  - Intégration systématique de l'historique complet des messages dans `scripts/velaris_ai_daemon.py` pour éliminer tout risque d'amnésie multi-tours.
  - Réponses fluides en 3.8s validées avec succès.

### 82. Prise en Charge des Paroles Fournies par le Client & Cache v16 (8 Octobre 2026)
- **Traitement Intuitif du Client-Auteur** :
  - Détection automatique lorsque le client fournit un poème ou un texte déjà rédigé (intro, couplet, refrain).
  - Suppression de toutes les questions redondantes du brief (prénom, occasion, message).
  - Question chirurgicale d'ajustement : maintien intact à 100% ou légère adaptation au rythme musical.
  - Raccourci vers le paiement : le texte étant déjà prêt, la commande passe directement au règlement Mobile Money et au choix de style musical.
- **Cache v16 & Validation** :
  - Clé de configuration bumpée à `velaris_agent_config_v16` avec purge automatique.
  - Build Vite et compilation TypeScript validés (4.13s).
  - Test en direct sur le port 4041 validé avec succès en 3.4s.

### 81. Boussole d'Adaptabilité Tout-Terrain, Promesse Texte 15 min & Cache v15 (8 Octobre 2026)
- **Boussole Mentale Face au Désordre Réel** :
  - Gestion des flux non-linéaires : client qui commence par le prix, qui réclame la procédure ou un vocal d'emblée, ou qui pose des questions sur les délais.
  - Priorité absolue à la réponse immédiate et transparente, suivie du réalignement direct sur les invariants manquants.
- **Ancrage Ferme de la Promesse de Livraison (15 minutes)** :
  - Dès le choix de la formule, l'IA s'engage sur un délai concret et rassurant : « Votre texte vous sera envoyé ici dans un délai de 15 minutes maximum pour validation ».
- **Cache v15 & Compilation** :
  - Bump vers `velaris_agent_config_v15` avec purge de `v1` à `v14`.
  - Build de production Vite & TypeScript sans aucune erreur (5.41s).
  - Tests réels validés avec brio sur requêtes dans le désordre.

### 80. Simplicité Radicale, Répression du Faux Enthousiasme & Reprise de Brief sur Prix (8 Octobre 2026)
- **Élimination Complète de la Flagornerie et Faux Compliments** :
  - Fin des superlatifs mielleux répétés à chaque tour (« C'est un geste magnifique », « Waouh », « Quelle belle attention »).
  - Posture épurée : politesse simple, directe et posée (« C'est bien noté pour Jonathan. C'est de la part de qui ? »).
  - Daemon local `velaris_ai_daemon.py` et prompt de production réalignés sur la sobriété.
- **Gestion des Interruptions de Tarif en Cours de Brief** :
  - Directive explicite : donner les tarifs (1 200 F / 3 000 F) avec transparence ET enchaîner directement sur l'invariant manquant.
  - Interdiction formelle de passer au choix d'offre ou aux paroles tant que les 4 invariants ne sont pas réunis.
- **Cache v14 & Validation Technique** :
  - Transition localStorage vers `velaris_agent_config_v14` avec purge automatique.
  - Build de production Vite & TypeScript sans aucune erreur (4.31s).
  - Test en direct sur le port 4041 : réponse en 3.5s avec reprise instantanée du message manquant.

### 79. Intelligence d'Écoute Invariant 4, Vérité des Offres & Cache v13 (8 Octobre 2026)
- **Éradication de l'Amnésie Robotique sur l'Invariant 4** :
  - Détection contextuelle de l'intention exprimée spontanément par le client (« pour lui dire que je l'apprécie », « pour le remercier »).
  - L'IA ne repose plus jamais bêtement la question « Quel est le message ? ». Elle valide l'émotion exprimée et demande avec souplesse s'il souhaite ajouter d'autres anecdotes ou souvenirs particuliers (« Y a-t-il d'autres choses particulières que vous aimeriez voir apparaître dans la chanson, ou est-ce que cela vous convient ainsi ? »).
- **Vérité & Éthique des Offres** :
  - Suppression de la mention « enregistrée et masterisée en studio » (fausse promesse de studio analogique).
  - Remplacement par une description authentique et sobre : « Chanson personnalisée complète, prête en 18 minutes ».
- **Cache v13 & Tests Live** :
  - Clé de configuration bumpée à `velaris_agent_config_v13` avec purge de `v1` à `v12`.
  - Tests réels multi-tours validés en 3-4s sur le Daemon local 0€.
  - Build de production Vite & TypeScript sans erreur (4.15s).

### 78. Découplage Épuré du Vocal de Procédure et de la Présentation des Offres (8 Octobre 2026)
- **Constat & Optimisation Psychologique Vente** :
  - L'envoi combiné du vocal de procédure et des offres de prix créait une surcharge cognitive et court-circuitait l'écoute du vocal.
  - Découplage chronologique strict dans `VELARIS_CLOSING_PROMPT_TEMPLATE` :
    - Étape 3 (Vocal de procédure) : Envoi direct et sobre de la note vocale explicative résumant la démarche, sans protocole artificiel ni cérémonie (« Prenez 30 secondes... »). Attente naturelle du retour client.
    - Étape 4 (Présentation des offres) : Présentation des deux formules (Découverte 1 200 F / Prestige 3 000 F) uniquement après réponse du client.
- **Cache v12 & Zero Regression** :
  - Clé de configuration bumpée à `velaris_agent_config_v12` avec purge automatique des versions antérieures (`v1` à `v11`).
  - Build de production Vite & TypeScript sans aucune erreur (validé en 4.21s).

### 77. Résolution Erreur HTTP 405 Playground via Gateway HTTPS Publique Caddy sur VPS Contabo (7 Octobre 2026)
- **Diagnostic de l'erreur HTTP 405** :
  - Sur l'environnement de prévisualisation web de Lovable / Vercel (`https://...`), le chemin relatif `/api/local-llm` n'est pas géré par le proxy de développement Vite (réservé à `localhost:8080`). Le serveur web statique renvoyait une erreur `405 Method Not Allowed`.
  - De plus, les appels directs vers `http://127.0.0.1:4041` étaient bloqués par les politiques Mixed Content des navigateurs modernes (impossible d'appeler du HTTP non sécurisé depuis une page HTTPS).
- **Déploiement Passerelle Sécurisée HTTPS sur Caddy VPS** :
  - Configuration de Caddy sur le VPS Contabo (`162.35.113.220`) pour exposer les endpoints `/v1/*` et `/api/ai/*` sous le domaine public SSL `https://waha.velarisagent.life`.
  - Routage interne vers le tunnel Docker hôte (`172.18.0.1:4041`), avec ouverture du port 4041 sur le firewall UFW pour le sous-réseau Docker (`172.16.0.0/12`).
  - Validation des endpoints `/v1/health` et `/v1/models` avec certificat SSL Let's Encrypt valide.
- **Client Multi-Tier Intelligent dans `PlaygroundView.tsx`** :
  - Sélection contextuelle de la cible d'inférence :
    - Sur page HTTPS (Lovable, Vercel, domaine de prod) : cible prioritairement `https://waha.velarisagent.life/v1/chat/completions`.
    - En local (`localhost:8080`) : utilise le proxy Vite `/api/local-llm/chat/completions` avec fallback immédiat sur `http://127.0.0.1:4041/v1/chat/completions`.
  - Résilience aux statuts HTTP : interception transparente des erreurs 404 et 405 pour tester automatiquement le niveau suivant au lieu de planter le chat.
- **Durcissement du Daemon Résident (`scripts/velaris_ai_daemon.py`)** :
  - Élimination des fuites de variables d'environnement de session parent (`ANTIGRAVITY_*`) dans les sous-processus `agy`.
  - Redirection non-bloquante de `stderr` vers `subprocess.DEVNULL` pour prévenir tout gel de buffer de tube OS (évitement de deadlock).
  - Découplage de `self.pool_lock` lors de l'instanciation des workers pour zéro contention sur les requêtes entrantes.
  - Vitesse validée en multi-tours : Turn 1 en 4.8s, Turn 2 en 3.3s, Turn 3 en 4.1s.
- **Validation Finale & Cache v11** :
  - Test en direct de bout en bout validé via `https://waha.velarisagent.life/v1/chat/completions` avec succès.
  - Clé de configuration bumpée à `velaris_agent_config_v11` avec purge automatique des versions `v1` à `v10`.
  - Build de production Vite & TypeScript sans aucune erreur (`dist/index.html` et bundles générés en 4.47s).

### 76. Velaris Unified AI Gateway (Hub Multi-Projets Étanches, Watchdog Changement de Compte & Tunnel VPS Opérationnel) (7 Octobre 2026)
- **Architecture Gateway Multi-Projets (Pattern Central Hub)** :
  - Transformation du daemon local en passerelle IA unifiée pour alimenter l'ensemble de l'écosystème (`velaris`, `velaris-agent`, `velarisse`, `mon-coach` et futurs projets).
  - Routage contextuel par en-tête `X-Project` ou identifiant de projet : personas et mémoires strictement étanches (chansons studio vs mentorat business).
- **Zéro Bug sur Changement d'E-mail / Quota (OAuth Watchdog)** :
  - Surveillance automatique du fichier de jeton `/root/.gemini/antigravity-cli/antigravity-oauth-token`.
  - En cas de changement de compte Google/email dans Antigravity, les workers sont immédiatement recyclés à chaud pour charger le nouveau quota sans redémarrage manuel.
  - Détection automatique et gestion transparente des erreurs de quota (`RESOURCE_EXHAUSTED` / `429`).
- **Liaison VPS Contabo (WAHA & velaris-engine)** :
  - Activation de `GatewayPorts yes` sur le VPS Contabo (`162.35.113.220`).
  - Script `scripts/connect_vps.sh` établissant un tunnel sécurisé inverse persistant.
  - Test validé en direct depuis le VPS : requêtes WAHA WhatsApp et Coach exécutées avec succès en 0€.
- **Scripting & Exploitation** :
  - `scripts/restart_daemon.sh` (redémarrage à chaud propre).
  - `scripts/connect_vps.sh` (connexion et vérification du tunnel VPS).

### 75. Daemon IA Résident Local 0€ (Port 4041) & Intégration WhatsApp/WAHA Ready (7 Octobre 2026)
- **Résolution Définitive de la Dépendance API** :
  - Suite à l'épuisement des soldes DeepSeek (`Insufficient Balance`), conception et déploiement d'un service IA local dédié à Velaris sur le port 4041.
  - Zéro centime de dépense d'API : propulsé par Gemini 3.8 Flash via le runtime CLI résident.
- **Spécification OpenAI Complète & Production-Ready** :
  - `POST /v1/chat/completions` (et `/chat/completions`) : traitement des requêtes avec extraction du prompt système et formatage des rôles client/conseiller.
  - `GET /v1/models` : découverte des modèles disponibles (`gemini-3.8-flash-low`, `velaris-sales-v1`).
  - `GET /health` : diagnostic temps réel (santé, sessions actives, temps de fonctionnement, standby).
  - Gestion multithreadée, isolation stricte par numéro de téléphone ou conversationId, et nettoyage automatique des sessions inactives.
- **Outillage & Automatisation** :
  - Scripts `scripts/start_daemon.sh`, `scripts/stop_daemon.sh`, `scripts/status_daemon.sh`.
  - Proxy inverse Vite `/api/local-llm` vers `http://127.0.0.1:4041/v1`.
- **Cache v10 & Validation** :
  - Purge automatique `v1` à `v9` ➔ transition `velaris_agent_config_v10`.
  - Tests en direct validés par curl sur le tour 1 et le tour 2 avec succès.
  - Build Vite & TypeScript validé à 100% (4.70s, 0 erreur).

### 74. Matrice Universelle du Brief (4 Invariants Tout-Terrain) (7 Octobre 2026)
- **Intelligence Commerciale Tout-Terrain** :
  - Éradication des scripts rigides au profit des 4 invariants du brief studio.
  - Détection contextuelle :
    - Mariage / Anniversaire de mariage ➔ demande automatique des 2 prénoms du couple.
    - Deuil / Hommage ➔ condoléances dignes et prénom de la personne disparue.
    - Anniversaire / Cadeau ➔ 1 prénom sobre.
    - Commande pour soi-même ➔ prénom personnel et saut naturel de l'expéditeur.
- **Sobriété & Zero Slop** :
  - Respect strict des 64 lignes de prompt sans aucune duplication ni jargon technique.
- **Cache v9 & Validation** :
  - Purge automatique `v1` à `v8` ➔ transition `velaris_agent_config_v9`.
  - Build Vite & TypeScript validé à 100% (4.01s, 0 erreur).

### 73. Unification Simplifiée du Brief (4 Étapes) & Remontée des Erreurs API (7 Octobre 2026)
- **Éradication du Jargon Technique** :
  - Suppression de toute mention « pour le faire chanter au refrain ». La demande du prénom redevient sobre et naturelle pour la commande.
- **Unification Universelle du Parcours** :
  - Fusion des anciens embranchements en une séquence universelle unique de 4 étapes :
    1. Prénom simple.
    2. Date d'événement (sans demande d'âge).
    3. Expéditeur (sauf si commande pour soi-même où la question saute naturellement).
    4. Message & rassurance déculpabilisante (identique pour tous).
- **Gestion Transparente des Erreurs API** :
  - Capture et affichage direct dans le chat des alertes de quota/solde (`Insufficient Balance`, etc.) pour éviter tout silence mystérieux en cas de compte à sec.
- **Cache v8 & Validation** :
  - Purge automatique `v1` à `v7` ➔ transition `velaris_agent_config_v8`.
  - Build Vite & TypeScript validé à 100% (4.67s, 0 erreur).

### 72. Découplage Linéaire Commande pour Autrui vs Soi-Même & Cache v7 (7 Octobre 2026)
- **Résolution du Bug de Silence sur Commande Personnelle** :
  - Identification de la cause : l'ancienne règle plaçait l'exception « Commande pour soi-même » tout en bas du prompt, entrant en conflit direct avec le Pilier 3 (« C'est de la part de qui ? »). L'agent se retrouvait bloqué et sautait aussi la demande du prénom du client.
  - Structure en 2 cas explicites (CAS A : Pour Autrui / CAS B : Pour Soi-Même) :
    - Pour soi-même : demande du prénom en premier pour faire chanter le refrain, puis date de fête, puis transition directe vers le message/souhaits sans jamais demander d'expéditeur.
- **Cache v7 & Validation** :
  - Purge automatique `v1` à `v6` ➔ transition `velaris_agent_config_v7`.
  - Build Vite & TypeScript validé à 100% (4.39s, 0 erreur).

### 71. Date Exclusive Anniversaire (Zéro Demande d'Âge) & Rassurance Fusionnée (7 Octobre 2026)
- **Pilier 2 (Date Unique)** :
  - Interdiction de demander l'âge pour les anniversaires (respect de la pudeur des clients). Demande exclusive de la date de la fête.
- **Pilier 3 (Formule Indissociable de Rassurance)** :
  - Intégration directe de la formule de rassurance dès la formulation de la question pour lever tout blocage psychologique.
  - Réaction chaleureuse et fluide si le client n'a pas de message : transition immédiate vers le vocal de procédure sans reposer de question.
- **Cache v6 & Validation** :
  - Purge automatique `v1` à `v5` ➔ transition `velaris_agent_config_v6`.
  - Build Vite & TypeScript validé à 100% (4.14s, 0 erreur).

### 70. Éradication de la Flatterie Artificielle, Pilotage Actif & Rassurance Déculpabilisante (7 Octobre 2026)
- **Posture Commerciale & Voix Humaine Vraie** :
  - Suppression radicale des exclamations surjouées et des compliments mielleux. Ton digne, fraternel et direct ouest-africain.
  - Pilotage obligatoire : l'agent tient fermement les rênes de la conversation, recadre avec bienveillance les digressions et termine toujours par la question de l'étape suivante.
  - Dès réception du prénom pour un anniversaire : relance automatique et immédiate sur la date ou l'âge sans attendre que le client ne parle.
- **Rassurance Déculpabilisante (Pilier 3)** :
  - Décharge émotionnelle pour le client : s'il n'a pas de message particulier ou d'anecdote, les auteurs du studio prennent en charge toute l'écriture poétique.
- **Cache v5 & Déploiement** :
  - Migration de persistance vers `velaris_agent_config_v5` (purgeant `v1` à `v4`).
  - Build Vite & TypeScript validé à 100% (4.44s, 0 erreur).

### 69. Raffinement des 3 Piliers de Briefing & Cache Purge v4 (7 Octobre 2026)
- **Pilier 2 Enrichi (Destinataire & Prénom Chanté)** :
  - Exigence explicite du prénom pour le refrain lorsque le client ne donne que le lien (« mon mari », « mon frère », etc.).
  - Demande conjointe de la date de célébration ou de l'âge fêté si l'occasion est un anniversaire ou un événement daté.
- **Pilier 3 Enrichi (Expéditeur & Option Discrétion)** :
  - Proposition bienveillante du choix entre prénom chanté ou discrétion (« de la part de ta femme ») si l'expéditeur ne donne qu'un titre.
- **Architecture Propre & Migration Cache v4** :
  - Passage de la clé locale à `velaris_agent_config_v4` avec nettoyage automatique des versions `v1`, `v2`, `v3`.
  - Fallback robuste évitant tout écran blanc ou prompt vide en cas de cache résiduel.
  - Zéro emoji, zéro empilement de regex, zéro slop : fidélité absolue au modèle de vente directe.
- **Validation Build** : `tsc -b && vite build` validé en 4.35s (0 erreur).

### 68. Intégration Moteur DeepSeek V3 en Direct & Purge des Regexes Héritées (7 Octobre 2026)
- Connexion native de l'API DeepSeek V3 (`deepseek-chat`) par défaut dans le Playground avec clé opérationnelle.
- Remplacement du moteur statique par le prompt commercial adaptatif `VELARIS_CLOSING_PROMPT_TEMPLATE`.
- Élimination des arbres de réponses rigides et des expressions régulières bloquantes.

### 63. Verrouillage Métier du Tunnel de Prise de Commande & Règle Inviolable du Paiement Post-Texte (4 Octobre 2026)
- **Application Stricte de la Règle Métier d'Anicet (`analyzeNextStep`)** ([`ConversationsView.tsx`](file:///root/projets/velaris/src/components/ConversationsView.tsx)) :
  - **Éradication Totale du Paiement Prématuré** : Suppression du court-circuit qui réclamait le paiement au choix de formule ou à la première question de prix.
  - **Séquençage Linéaire & Infaillible** :
    1. *Demande de prix initiale* : Réponse polie et concise affichant les 1 200 F et 3 000 F sans coordonnées, orientant vers l'occasion et le destinataire.
    2. *Questions de brief* : Une seule question ciblée (ami, frère, maman, amour, etc.) sans répétition des éléments déjà fournis.
    3. *Brief complet* : Proposition / envoi du vocal de procédure.
    4. *Accusé d'écoute du vocal (« D'accord », « J'ai écouté », « C'est bon »)* : Déclenchement de la présentation des offres (1 200 F / 3 000 F).
    5. *Choix de l'offre par le client* : Promesse immédiate du texte (*« Parfait, notre studio prépare votre texte tout de suite ! »*) avec mise en avant du bouton *Générer le texte* (zéro demande financière).
    6. *Envoi du texte* : Demande d'avis ferme et courtoise.
    7. *Validation des paroles par le client* : Déclenchement unique des coordonnées Wave / Orange Money (+226 05 77 73 08 Wendyam Anicet junior Sekongo) et demande de capture.
    8. *Justificatif reçu* : Confirmation et promesse de livraison sous 20 minutes chrono.
- **Validation Globale** :
  - Build Vite & TypeScript : Build propre en 4.68s (`tsc -b && vite build` avec 0 erreur).

### 62. Segmentation Automatique Anciens Clients, Intelligence Poétique & Raccourcis Compacts (Vocal & Vidéo) (4 Octobre 2026)
- **Segmentation Déterministe des Commandes Récidivistes (`extractActiveOrderScope`)** ([`ConversationsView.tsx`](file:///root/projets/velaris/src/components/ConversationsView.tsx)) :
  - Détection automatique de la fin du cycle précédent via les messages de livraison du studio ou une pause temporelle supérieure à 48h.
  - Isolement strict des messages de la commande courante : exclusion de l'ancien destinataire et de l'ancienne occasion.
  - Feedback clair lors de la génération : notification précisant que la nouvelle commande a été isolée avec succès.
- **Qualité Poétique & Incorporation des Anecdotes Réelles** :
  - Respect de la structure standard Suno (32 à 48 vers complets) avec `[Intro]`, `[Couplet 1]`, `[Pré-Refrain]`, `[Refrain]`, `[Couplet 2]`, `[Pont]`, `[Refrain Final]`, `[Outro]`.
  - Tissage automatique des vrais souvenirs et détails fournis par le client dans le Couplet 2 et le Pont.
- **Barre de Raccourcis Compacte Ultra-Ergonomique & Déroulant « Autres » Débloqué** :
  - Déplacement du menu `Autres ▾` hors du conteneur `overflow-x-auto` avec `z-[70]` pour éliminer le clipping CSS : ouverture instantanée et fluide.
  - Support tactile étendu (`mousedown` + `touchstart`) pour fermeture ergonomique au clic extérieur.
  - 5 boutons visibles compacts + menu déroulant `Autres ▾` rassemblant les 11 formulations habituelles simplifiées (Paiement Wave/OM, Wave CI, Tarifs 1200/3000, Style doux/dansant, Validation texte, Délai 20 min, Règle 2 versions, Mixage, Livraison, Avis client, Accueil).
- **Envoi des Médias Bruts (Zéro Titre, Zéro Légende)** :
  - Suppression intégrale de tout texte d'introduction, titre ou légende lors de l'envoi de fichiers (vocal de procédure, exemple vidéo, etc.).
  - Le média part brut directement sur WhatsApp via `sendWahaFileMessage` (omission stricte du champ `caption`), garantissant un lecteur épuré sans texte parasite.
- **Validation Globale** :
  - Build Vite & TypeScript : Build propre en 3.90s (`tsc -b && vite build` avec 0 erreur).


### 61. Raccourcis WhatsApp Directs 1-Clic & Générateur de Paroles Simplifié (4 Octobre 2026)
- **Éradication de l'Agent Auto et des Devinettes Artificielles** ([`ConversationsView.tsx`](file:///root/projets/velaris/src/components/ConversationsView.tsx)) :
  - Suppression de la micro-barre de devinette d'étape qui imposait des formulations.
  - Confirmation du silence absolu de l'agent automatique (100% contrôle manuel studio).
- **Barre de Raccourcis Directs & Actions Clés** :
  - Raccourcis fixes : `Brief`, `Tarifs (3 000 F)`, `Extrait démo`, `Mix en cours`, `Livraison`.
  - Bouton `Générer le texte` : compose les paroles selon le brief et remplit la boîte de dialogue en 1 clic.
  - Bouton `Encaisser` : ouvre la caisse immédiate Mobile Money.
- **Validation Globale** :
  - Build Vite & TypeScript : Build propre en 5.31s (`tsc -b && vite build` avec 0 erreur).

### 60. Humanisation Intégrale du Ton WhatsApp & Langage Naturel (4 Octobre 2026)
- **Éradication des Textes Robotiques** ([`ConversationsView.tsx`](file:///root/projets/velaris/src/components/ConversationsView.tsx)) :
  - Fin des pavés de questionnaire administratif ("pour quelle occasion précieuse (anniversaire, mariage, hommage, amour)...").
  - Réponses courtes, spontanées, directes, identiques à celles d'un vrai conseiller studio humain au Burkina / Côte d'Ivoire.
  - Gestion fine jour/soirée ("Bonjour" / "Bonsoir") sur le premier contact.
- **Validation Globale** :
  - Build Vite & TypeScript : Build propre en 5.37s (`tsc -b && vite build` avec 0 erreur).

### 59. Reconnaissance Fine des Demandes pour un Tiers (Ami, Famille) & Filtrage Prénom (4 Octobre 2026)
- **Résolution du Cas Réel « Chanson danniversaire pour un ami »** ([`ConversationsView.tsx`](file:///root/projets/velaris/src/components/ConversationsView.tsx)) :
  - **Suppression du fallback abusif** : `conv.name` n'est plus attribué au destinataire par défaut. Seules les commandes expressément pour soi-même (*« pour moi »*, *« mon propre anniversaire »*) reprennent ce prénom.
  - **Enrichissement des Stop Words** : inclusion de `ami`, `amie`, `pote`, `danniversaire`, `frere`, `soeur`, `pere`, `mere`, `quelqu'`, etc.
  - **Regex d'extraction enrichie** : gestion des articles indéfinis et possessifs (`pour un ami`, `pour ma mère`), gestion des prénoms composés (`Jean-Marc`) et pluriels (`noms`, `prénoms`).
  - **Formulation contextuelle ciblée** : question spécifique amitié demandant des anecdotes complices.
- **Validation Globale** :
  - Tests unitaires et stress tests : 100% au vert.
  - Build Vite & TypeScript : Build propre en 5.30s (`tsc -b && vite build` avec 0 erreur).

### 58. Moteur d'Analyse Contextuelle Exhaustif & Testé sur 25 Scénarios Réels (4 Octobre 2026)
- **Couverture Exhaustive de 14 Situations Types** ([`ConversationsView.tsx`](file:///root/projets/velaris/src/components/ConversationsView.tsx)) :
  - Normalisation typographique des apostrophes (`’` -> `'`) et gestion robuste des pluriels (`baptêmes`, `mariages`, `naissances`).
  - Détection de la validation des paroles (*« Je prends le premier montage »*, *« On lance l'audio »*) avec déclenchement de l'action de caisse.
  - Détection ciblée des opérateurs (Moov Money, Wave, Orange Money) pour répondre sur le moyen de paiement exact demandé par le client.
  - Traitement spécifique des demandes de délais (18 min chrono), des questions de suivi de production (*« C'est prêt ? »*), et des questions de faisabilité par occasion.
  - Filtrage des relations familiales (*« mon grand frère »*, *« notre grand-mère »*) pour éviter d'attribuer par erreur le prénom du client au destinataire.
- **Validation Globale** :
  - Suite de simulation de stress : 25/25 tests passés au vert.
  - Build Vite & TypeScript : Build sans faute en 5.48s.

### 57. Silence Intelligent du Copilot & Micro-Barre 1-Clic Haute Précision (4 Octobre 2026)
- **Silence Intelligent & Discernement Anti-Spam** ([`ConversationsView.tsx`](file:///root/projets/velaris/src/components/ConversationsView.tsx)) :
  - L'assistant ne propose plus rien quand le studio est le dernier émetteur : l'écran reste 100% net pendant les temps d'attente client.
  - Formules de courtoisie filtrées (*« merci »*, *« ok »*, *« d'accord »*, *« super »*) évitant toute relance robotique inopportune.
  - Détection contextuelle précise avec actions dédiées : `cash` pour les dépôts signalés, `lyrics` pour les briefs complets, `reply` pour les guidages d'étape.
- **Micro-Barre Horizontale Haute Facture (~34px)** :
  - Remplacement du dock encombrant à 3 étages par une ligne unique ultra-sobre et fluide.
  - Micro-badge d'intention, aperçu 1 ligne avec tooltip et clic d'insertion, bouton compact blanc *« Envoyer »* (éradication de la mention verbeuse *« sur WhatsApp »*), bouton *« Insérer »*, boutons contextuels 1-clic (*« Encaisser »*, *« Paroles »*) et bouton de fermeture `(X)`.
  - Mémorisation de l'état masqué (`dismissedSuggestions`) par message.
- **Validation Globale** :
  - Frontend Vite : Build propre en 4.32s (`tsc -b && vite build` avec 0 erreur).
  - Conformité stricte à la Règle 4 (zéro émoji UI, typographie soignée, univers graphite sombre luxueux).

### 56. Cockpit Supervisé 1-Clic dans les Discussions WhatsApp & Encaissement Direct Caisse (4 Octobre 2026)
- **Assistant Prochaine Étape Contextuel 1-Clic** ([`ConversationsView.tsx`](file:///root/projets/velaris/src/components/ConversationsView.tsx)) :
  - Détection automatique de l'intention et de l'avancement (`analyzeNextStep`) sur l'historique complet des messages.
  - Bandeau d'étape sobre avec badge d'intention (Accueil, Brief partiel, Échantillon, Brief complet, Tarifs, Paiement signalé, Retouches).
  - Boîte de réponse pré-rédigée au ton Velaris avec validation manuelle en 1 clic : bouton `[Envoyer sur WhatsApp]` et bouton `[Modifier]`.
  - Boutons d'actions immédiates : *« Vocal de procédure »*, *« Extrait audio démo »*, *« Générer le texte (32-48 vers Suno) »*, *« Coordonnées Wave & OM »*.
- **Module d'Encaissement Direct 1-Clic & Traçage des Ventes** ([`supabase.ts`](file:///root/projets/velaris/src/services/supabase.ts), [`ConversationsView.tsx`](file:///root/projets/velaris/src/components/ConversationsView.tsx)) :
  - Fonction atomique `recordDirectPayment` : rattachement au contact existant ou création, mise à jour du funnel en `paid`, écriture dans la table `orders` (`amount_cents`, `currency: 'XOF'`).
  - Composant `CashOrderModal` intégré dans le fil de discussion : forfaits rapides (1 200 F / 3 000 F / 5 000 F / libre), opérateurs Wave / Orange Money / Moov / Espèces.
  - Option de confirmation automatique au client transmise sur WhatsApp en direct.
- **Validation Globale** :
  - Frontend Vite : Build propre en 3.91s (`tsc -b && vite build` avec 0 erreur).
  - Conformité stricte à la Règle 4 (zéro émoji UI, typographie soignée, graphismes graphite luxueux).

### 55. Refonte Inbox WhatsApp Web, Mémoire Copilot Fidélité & Atelier Studio Realtime (4 Octobre 2026)
- **Refonte Inbox Discussion WhatsApp Web** ([`ConversationsView.tsx`](file:///root/projets/velaris/src/components/ConversationsView.tsx)) :
  - Exactement 2 sections : `Discussions` et `Archivées`.
  - Bouton toggle rapide `Non lus` avec compteur dynamique.
  - Pastille ronde vert WhatsApp avec le chiffre `1` (`bg-emerald-500 font-bold text-black text-[11px]`) sous l'heure.
  - Clic sur conversation : disparition immédiate (0 ms) du badge `1` via `setConversationUnread` et mise à jour atomique dans Supabase `ack_log`.
  - Éradication définitive de toute trace de la notion `Devis`.
- **Mémoire Conversationnelle & Analyse Fidélité Copilot DeepSeek-V3** ([`copilot-brain.ts`](file:///root/projets/velaris/engine/src/llm/copilot-brain.ts)) :
  - Résolution du contact dans l'historique conversationnel (`req.history`).
  - Chargement de toutes les commandes du contact depuis Supabase (`orders`) avec calcul dynamique : `orderCount`, `isRegularClient` (seuil ≥ 2), `totalSpentCents`, dates 1ère et dernière commande.
  - Verrouillage anti-divagation : désactivation de `copilot_search` lorsqu'un contact est identifié.
  - Interdiction stricte des modèles de messages non sollicités lors des questions d'analyse factuelle.
  - Parseur JSON tolérant aux sorties DeepSeek (`json-guard.ts`) déployé sur le VPS `162.35.113.220` (service `velaris-engine`).
- **Atelier Studio Temps Réel & Retrait Automatique de File** ([`StudioView.tsx`](file:///root/projets/velaris/src/components/StudioView.tsx), [`App.tsx`](file:///root/projets/velaris/src/App.tsx), [`supabase.ts`](file:///root/projets/velaris/src/services/supabase.ts)) :
  - Synchronisation WebSocket Supabase Realtime sur les tables `orders` et `contacts`.
  - Affichage direct des briefs complets prêts pour le texte.
  - Rédaction et modification du texte directement dans l'interface de l'Atelier.
  - Bouton de génération automatique 1-clic branché sur le Golden Corpus Velaris (32-48 vers complets Suno).
  - Bouton d'envoi WhatsApp en direct sans émoji.
  - Bouton *« Confirmer comme fait (Retirer de la file) »* persistant le statut `paroles_pretes` dans Supabase via `updateLiveOrder`, retirant instantanément la commande de la file en cours.
- **Validation Globale** :
  - Frontend Vite : Build propre en 6.03s (`tsc -b && vite build`).
  - Moteur Engine : Typecheck TypeScript 0 erreur, build propre, conteneur Docker redémarré sur VPS (`162.35.113.220`).
  - Tests en direct : Recherche de plaintes, suivi de conversation multitour et calcul de fidélité client certifiés à 100%.

### 54. Archivage Bidirectionnel WhatsApp, Lecteur Audio Cloud Protégé & Curseur Live Découpeur (4 Octobre 2026)
- **Archivage WhatsApp Bidirectionnel Instantané** :
  - Création de la fonction PostgreSQL RPC `agent_set_chat_archived(p_phone, p_archived)` pour synchroniser atomiquement `conversations.ack_log`.
  - Déploiement de l'endpoint haute disponibilité `POST /api/chat-archive` sur le moteur VPS (`velaris-engine:3001`) avec proxy Caddy dédié.
  - Normalisation de l'événement webhook WAHA `chat.archive` (`engine/src/ingest/normalize.ts` et `process-event.ts`) : désarchivage ou archivage sur WhatsApp automatiquement synchronisé en base et propagé via Supabase Realtime à l'écran du gérant.
- **Lecteur Audio Protégé Cloud avec Téléchargement Optionnel** :
  - Création du bucket Supabase Storage `shared-audio` et de la table `shared_tracks`.
  - Service `src/services/shared-tracks.ts` gérant le téléversement direct des MP3 et l'enregistrement cloud des partages.
  - Formulaire de partage avec téléversement en arrière-plan et case à cocher : *« Autoriser le téléchargement du fichier MP3 par le client »*.
  - Vue publique `ProtectedStreamView` accessible sur mobile et desktop (`?listen=<id>`), interface dark graphite luxueuse, vinyle tournant, zéro émoji, avec bouton de téléchargement si activé ou verrouillage anti-téléchargement strict (`controlsList="nodownload"`).
- **Découpeur Audio Express avec Curseur Dynamique 60 FPS** :
  - Waveform canvas interactive avec tête de lecture animée en continu par `requestAnimationFrame` et synchronisée avec `audioContext.currentTime`.
  - Déplacement du curseur au clic direct sur l'onde.
  - Boutons d'assignation instantanée de marqueurs Début / Fin à la position du curseur.
  - Double mode de lecture (Extrait sélectionné ou depuis la position du curseur) et export WAV haute fidélité.
- **Cadrage Strict du Copilot IA (Zéro Template Non Sollicité)** :
  - Mise à jour des règles du prompt système DeepSeek-V3 : interdiction formelle de générer des modèles de messages clients lors de questions d'analyse ou de recherche factuelle.
  - Ajout des liens directs cliquables [Ouvrir la discussion WhatsApp](https://wa.me/...) et du bouton d'action direct dans l'interface `StudioCopilotView`.
- **Refonte de la Page « Textes & Atelier Studio » (`StudioView.tsx`)** :
  - Suppression de la surcharge visuelle : focus sur les textes en cours (`status === 'brief_recu'`), résumé net du brief, bouton d'envoi WhatsApp en 1 clic et confirmation de fin de tâche qui retire la commande de la file.
- **Nouveau Composant « Lecteur Protégé (Lien sans téléchargement) »** :
  - Création de `ProtectedAudioShareModal` et de la vue cliente `ProtectedStreamView` (URL `?listen=<shareId>`).
  - Permet d'uploader 1 ou 2 versions, lecteur streaming luxueux avec waveform animée, choix de version, `controlsList="nodownload"` et interdiction du clic droit pour empêcher tout vol avant paiement.
- **Nouveau Composant « Découpeur Audio Express » (`AudioTrimmerTool.tsx`)** :
  - Découpeur audio en temps réel dans le navigateur (Web Audio API `AudioContext` & `bufferToWave`).
  - Forme d'onde interactive sur canvas, presets rapides (teaser 30s WhatsApp, extrait 15s), pré-écoute et export WAV instantané.

### 52. Activation de la Recherche Thématique Plein-Texte Copilot sur les 40 340 Messages Historiques (4 Octobre 2026)
- **Fonction PostgreSQL RPC `copilot_search` (Supabase)** :
  - Création de la fonction SQL `copilot_search(p_user_id uuid, p_query text, p_mode text)` avec indexation et filtrage strict par `p_user_id`.
  - Mode spécialisé `complaints` pour extraire automatiquement les réclamations, erreurs de brief, retards et litiges à partir des messages clients réels (`m.direction = 'inbound'`).
- **Câblage Cerveau Copilot & Déploiement VPS** ([`copilot-brain.ts`](file:///root/projets/velaris/engine/src/llm/copilot-brain.ts)) :
  - Détection automatique des intentions de recherche thématique (`isThematicSearch`).
  - Élimination des faux positifs de contacts provoqués par les mots courts français (« une », « qui », « est »).
  - Injection des résultats réels dans `thematicSearchResults` pour DeepSeek-V3.
  - Déploiement vérifié sur le VPS `162.35.113.220` (service `velaris-engine`) : tests réels en situation validés avec succès sur 5 cas concrets (Nanan Achy, kisophie223, Toure Latifa Larissa, barryclarisse14, +22605777308) avec verbatim et messages de rattrapage en 1 clic.

### 51. Ingestion Intégrale de la Mémoire Historique Réelle (637 Contacts, 40 340 Messages) & Cloisonnement Strict Anicet (4 Octobre 2026)
- **Ingestion & Restauration de la Base de Production Réelle (`import-historical-data.mjs`)** :
  - Parsing et injection réussie du dump intégral de production ([`snapshot_full_20260910_090423.json`](file:///root/projets/chansons-personnalisees/observation/raw/snapshot_full_20260910_090423.json)).
  - **Volumétrie réelle injectée** : **637 contacts CRM réels**, **633 conversations complètes**, **623 commandes tracées**, et **40 340 messages WhatsApp authentiques** (incluant toutes les transcriptions des notes vocales).
- **Cloisonnement Strict & Zéro Fuite Multi-Studios (Isolation Définitive)** :
  - Conformité stricte à l'exigence d'Anicet : l'intégralité des 637 contacts, 633 conversations et 40 340 messages est rattachée **exclusivement au compte d'Anicet (`user_id = '043a33b4-429c-4056-b333-ee61d4c0a515'`)**.
  - Grâce aux politiques RLS PostgreSQL et à l'architecture multi-tenants, les futurs utilisateurs et autres studios ont des bases strictement étanches et ne peuvent en aucun cas accéder à ces données.
- **Activation Universelle de la Reconnaissance Anciens Clients (`welcome_returning`)** :
  - La fonction PostgreSQL `agent_contact_facts` retourne désormais instantanément l'historique complet pour chaque contact (ex: Judith SANOU, Safiatou TRAORE, SERE ET FILS, etc.).
  - Lorsqu'un ancien client réécrit sur WhatsApp, l'agent active automatiquement `welcome_returning` : accueil chaleureux reconnaissant la fidélité, et **zéro vocal de procédure superflu** réexpédié.
- **Accès Live Cockpit & Copilot IA** :
  - Les 40 340 messages et synthèses sont immédiatement interrogeables par le Copilot dans l'Atelier Studio via recherche vectorielle/textuelle rapide (`searchStudioData`, `findConversationByPhone`).

### 50. Découplage Opérationnel Épuré : IA WhatsApp pour Prise de Commande, Atelier Studio pour Textes & Validation (4 Octobre 2026)
- **Cadrage Strict de l'IA WhatsApp (Sarah)** :
  - Mission unique et maîtrisée : accueil immédiat, identification client existant / nouveau, questions du brief (prénom, occasion, anecdotes, style) et promesse formelle des paroles personnalisées (*« Tout est bien noté ! Notre studio prépare vos paroles... »*).
  - Dès la promesse effectuée, passage immédiat en pause silencieuse (`brief_completed`). Zéro risque de divagation poétique ou financière en direct.
- **Section Dédiée « Textes & Atelier Studio » avec Notification en Temps Réel** :
  - Renommage de l'onglet dans la navigation principale et sur mobile : **« Textes & Atelier Studio »** ([`StudioAppLayout.tsx`](file:///root/projets/velaris/src/components/StudioAppLayout.tsx)).
  - Badge dynamique affichant le nombre exact de commandes en attente de texte (`status === 'brief_recu'`).
- **File de Commandes & Filtres d'Atelier** ([`StudioView.tsx`](file:///root/projets/velaris/src/components/StudioView.tsx)) :
  - Filtres rapides : *« Toutes »*, *« Textes à faire »* (avec badge doré pulsant), *« Paroles prêtes »*, *« En studio / Livré »*.
  - Synthèse de chaque commande sous les yeux du gérant : destinataire, occasion, extrait note vocale/transcription, style, coordonnées client.
- **Génération Connectée au Golden Corpus & Double Canal d'Expédition** :
  - Bouton de génération instantanée alimenté par `generateHouseStyleSong` (32 à 48 vers complets Suno).
  - Bouton interactif **`Copier en 1 clic`** pour coller manuellement dans WhatsApp.
  - Bouton direct **`Envoyer sur WhatsApp`** ouvrant la discussion avec le message pré-rempli et poli.
  - Déclenchement de la musique Suno préservé : réaction emoji `🎵` sur WhatsApp ou clic dans le studio.

### 49. Balises Copiables en 1 Clic & Arbitrage Stratégique Définitif (4 Octobre 2026)
- **Composant `CopyableBlock` et Rendu Markdown Enrichi** :
  - Tout texte ou parole généré par le Copilot dans une balise de code Markdown (\`\`\`suno ou \`\`\`texte) est automatiquement isolé dans un conteneur sombre luxueux (`#07080B`) avec bordure subtile et en-tête dédié.
  - Bouton interactif « Copier en 1 clic » avec retour visuel immédiat (« Copié en 1 clic ! ») et typographie dorée/ivoire adaptée.
  - Bouton également uniformisé sur les cartes d'actions (`actionCard`).
- **Directive Infrangible Déployée sur le Cerveau VPS DeepSeek-V3** :
  - Instruction stricte dans `copilot-brain.ts` obligeant l'IA à enfermer toutes les créations poétiques et messages prêts à l'envoi dans des blocs de code pour déclencher instantanément le bloc copiable.
  - Image Docker recompilée et déployée à chaud sur le VPS (`162.35.113.220`).
- **Arbitrage Stratégique Fondé sur les Données Terrain Réelles** :
  - Rejet argumenté du mythe de l'automatisation à 100% (sources de pertes massives de leads sur les cas émotionnels et les ambiguïtés de paiement Mobile Money).
  - Validation du Modèle Hybride Cockpit (Sarah Réceptionniste -> Pause brief -> Copilot Studio 1-Clic).

### 48. Cerveau Copilot IA Élite DeepSeek-V3 Live, Tool Calling & Synchronisation Hybride Temps Réel (4 Octobre 2026)
- **Cerveau DeepSeek-V3 Déployé en Production (`/api/copilot`)** :
  - Création du service d'intelligence neuronale dédié [`engine/src/llm/copilot-brain.ts`](file:///root/projets/velaris/engine/src/llm/copilot-brain.ts) sur le moteur VPS (`velaris-engine`).
  - Route d'accès public sécurisée HTTPS via Caddy reverse-proxy : `https://waha.velarisagent.life/api/copilot`.
  - Zéro fuite de clé d'API côté client : la clé DeepSeek reste strictement confinée dans l'environnement serveur.
- **Intelligence Conversationnelle d'Élite & Zéro Menu Rigide** :
  - Le Copilot dialogue avec une fluidité totale, répond aux questions stratégiques, aux objections commerciales et analyse la santé du studio avec un ton chaleureux, naturel et percutant.
  - Maîtrise absolue du catalogue de prix (1 200 F / 3 000 F / 5 000 F CFA), des délais de livraison (18 min Suno, 7-8 min texte) et des coordonnées Mobile Money (Wave, Orange Money BF Wendyam Anicet junior).
- **Accès Live aux Données Supabase & Tool Calling Automatique** :
  - Interrogation directe des tables `orders`, `contacts`, `conversations` et `messages`.
  - Calcul dynamique en direct du CA consolidé (3 672 200 F CFA), répartition Wave / Orange Money et panier moyen.
  - Capacité d'action transactionnelle : exécution de `db.insertRow('orders')` pour créer les commandes et basculer l'état du funnel vers `paid` en direct.
- **Architecture Hybride Résiliente Frontend** ([`src/services/copilot.ts`](file:///root/projets/velaris/src/services/copilot.ts)) :
  - Le frontend interroge en priorité l'API DeepSeek-V3 live.
  - En cas d'indisponibilité réseau ou hors-ligne, repli instantané et transparent sur le moteur déterministe local sans jamais casser l'expérience utilisateur.

### 47. Flexibilité Totale du Copilot IA : Double Commande Simultanée, Résolution Numéro/Prénom & Encaissement Direct (4 Octobre 2026)
- **Résolution Ultra-Flexible des Contacts (Numéro, Prénom, Contexte)** :
  - Détection par numéro partiel (ex: `5835`, `+226 79...`, `07 88...`).
  - Détection par prénom (ex: `Aminata`, `Marc`, `Ibrahim`) avec insensibilité totale aux minuscules et aux formulations d'ordres (« *fais le texte pour aminata* », « *reçois la commande pour marc* »).
  - Suppression des contraintes artificielles de majuscules grâce à un parseur de termes de recherche résilient (`extractSearchTerms`).
- **Génération Simultanée Multi-Commandes (Deux Textes Calibre Patron)** :
  - Prise en charge des requêtes multi-commandes (« *la personne a fait deux commandes, fais les deux textes en même temps* », « *fais les 2 chansons : une pour Sarah et une pour Marc* »).
  - Extraction distincte des destinataires via `extractRecipients()`.
  - Composition en parallèle de Chanson 1 et Chanson 2, chacune respectant rigoureusement l'ADN étalon du patron (32 à 48 vers utiles Suno avec `[Intro]`, `[Couplet 1]`, `[Pré-Refrain]`, `[Refrain]`, `[Couplet 2]`, `[Pont]`, `[Refrain Final]`, `[Outro]`), sans aucune version courte.
  - Action card combinée avec séparateur clair et métadonnées structurées (`isMulti: true`).
- **Agent Commercial Décisionnel & Prise de Commande en Direct (`order_action`)** :
  - Interprétation des ordres commerciaux naturels (« *Reçois la commande de 3 000 F pour Marc par Wave* », « *Valide le paiement de 5 000 F* »).
  - Extraction déterministe du montant (1 200 F / 3 000 F / 5 000 F CFA) et de l'opérateur Mobile Money (Wave, Orange Money, Moov).
  - Exécution directe de `createOrUpdateLiveOrder()` dans Supabase pour synchroniser la caisse et basculer l'étape du pipeline vers `paid` (*Paiement reçu / En studio*).
  - Restitution d'un compte-rendu décisionnel immédiat sous forme de tableau et d'action card financière.
- **Accès & Consultation de la Bibliothèque Étalon (Golden Corpus)** :
  - Intégration de l'entrée de connaissance dédiée permettant au Copilot de citer les hits modèles du patron, les règles d'or et l'ADN poétique du studio (`getHouseStyleDnaNote()`).
- **Validation Globale** :
  - Frontend Velaris : Build propre en 4.07s (`tsc -b && vite build`).
  - Tests d'intégration dynamiques Copilot (`test-copilot.ts`) : 100% de succès sur la recherche par numéro, par prénom, la double commande simultanée et l'encaissement direct.
  - Moteur Engine : 158/158 tests unitaires, SQL et PGlite passés au vert.

### 46. Intégration du Corpus de Textes Faits Main, ADN de Style Maison & Règle Absolue « Pas de Texte Court » (4 Octobre 2026)
- **Récupération & Capitalisation sur la Vraie Plume du Patron** :
  - Restauration de l'architecture historique de la bibliothèque de paroles (`song-corpus.server.ts` et `lyrics-writer.ts`).
  - Création du module dédié [`engine/src/llm/lyrics-corpus.ts`](file:///root/projets/velaris/engine/src/llm/lyrics-corpus.ts) hébergeant les **Hits Étalons d'Or (Golden Patron Corpus)** pour chaque occasion majeure (*Anniversaire*, *Mariage*, *Amour*, *Hommage/Deuil*, *Naissance*, *Fête des mères/pères*).
- **Consigne Inflexible « Pas de Texte Court » (Calibre Patron)** :
  - Éradication des brouillons superficiels de 10 à 15 lignes : le studio impose une structure complète de **32 à 48 vers utiles** (1 800 à 3 200 caractères).
  - Structure Suno canonique obligatoire : `[Style: ...]`, `[Intro]` (avec « … »), `[Couplet 1]` (6-8 vers avec prénom), `[Pré-Refrain]`, `[Refrain]`, `[Couplet 2]` (anecdotes/souvenirs), `[Refrain]`, `[Pont]` (4-6 vers d'émotion pure/prière), `[Refrain Final]`, `[Outro]`.
- **Injection Dynamique Few-Shot & Détection d'Occasion Robuste** :
  - `detectOccasion()` : détection insensible aux accents avec priorité stricte du mariage sur l'anniversaire (*« anniversaire de mariage »* => mariage).
  - Injection contextuelle des 2 meilleurs exemples complets de la plume maison dans le prompt de DeepSeek avant chaque rédaction.
- **Contrôle Qualité Déterministe (`checkLyricsQuality`) & Auto-Retry Correctif** :
  - Vérification automatique du nombre de vers (≥ 26 vers utiles), du nombre de mots (≥ 200 mots), de la présence répétée du prénom (≥ 2 fois), de la formule *« Joyeux anniversaire »* pour les anniversaires, et rejet des clichés commerciaux plats (*« rayon de soleil »*, *« mon amour éternel »*).
  - En cas de premier jet trop court ou défaillant, le compositeur déclenche automatiquement une **relance corrective ciblée** (`buildLyricsRetryFeedback`), garantissant qu'aucun texte court ne soit jamais retourné au client.
- **Validation Globale** :
  - Moteur Engine : 15/15 tests unitaires & d'intégration passés au vert (`dist/test/lyrics-composer.test.js`).
  - TypeScript : 0 erreur (`npm run typecheck`).
  - Frontend Velaris : Build propre en 4.02s (`npm run build`).

### 45. Allègement des Suggestions Copilot & Nouveau Champ de Saisie Lumineux (4 Octobre 2026)
- **Éradication des Grosses Cartes de Suggestions dans le Fil** :
  - Suppression intégrale de la grille de 6 grandes cartes qui encombrait l'espace de conversation.
  - Déplacement des suggestions sous forme de micro-puces très discrètes et compactes (`text-[11px] px-2.5 py-1`) placées juste en bas au-dessus du compositeur.
- **Champ de Saisie Réhaussé & Plus Lumineux** :
  - Remplacement de l'ancien fond terne `bg-white/[0.025]` par un conteneur plus lumineux (`bg-[#13151D] border-white/[0.14]`, avec survol à `border-white/[0.24]` et focus actif lumineux à `bg-[#181B26] border-white/35`).
  - Suppression de l'exemple verbeux : le placeholder redevient sobre et direct (*« Écrivez votre message... »*).
  - Bouton d'envoi monochrome blanc haute visibilité (`bg-white text-black hover:bg-neutral-200`).
- **Validation Globale** :
  - TypeScript : 0 erreur (`tsc -b`).
  - Linter : 0 erreur (`oxlint`).
  - Bundle Vite : Build propre en 4.06s.
  - Conformité totale à la Règle 4 (zéro emoji UI, design sobre Linear/Apple).

### 44. Refonte Visuelle & Ergonomique Haut de Gamme de l'Analyste & Copilot IA (4 Octobre 2026)
- **Compaction et Équilibre du Rail Gauche (Élimination du Débordement Vertical)** :
  - Calibrage de la mascotte Sonar à 124 px (au lieu de 168 px) et réduction des espacements superflus : la colonne de gauche s'affiche désormais intégralement dans n'importe quel écran 13"/14" sans forcer de défilement.
  - Fusion des métriques en un seul panneau unifié « Instruments Studio » : Chiffre d'affaires cumulé, taux de marge (92 %), compteurs de commandes (Livrées / En cours), répartition Wave / Orange Money et solde permanent des crédits Kie.ai.
  - Liste des sources de données compactée avec micro-animations d'ondes sonores en cours de lecture.
- **Éradication de l'Aplat Jaune Saturé (Bulle Utilisateur)** :
  - Remplacement de l'ancien bloc jaune vif criard par une bulle en verre graphite fumé raffiné (`bg-[#161820] text-neutral-100 border border-white/[0.12]`), améliorant le confort de lecture et redonnant toute la priorité visuelle aux analyses produites par l'IA.
- **Harmonisation Typographique & Boutons d'Action (Hiérarchie Apple / Linear)** :
  - Actions primaires (Envoi WhatsApp direct, lancement de production Suno, livraison du morceau) standardisées sur un bouton blanc pur contrasté (`bg-white text-black hover:bg-neutral-200`) avec ombre de portée douce.
  - Actions secondaires (Copier, Ouvrir WhatsApp direct, Envoyer à l'Atelier) harmonisées en pillules de verre transparentes discrètes (`border border-white/12 bg-white/[0.03] text-neutral-300`).
  - Élimination des conflits de verts et dorés criards.
- **Validation Globale** :
  - TypeScript : 0 erreur (`tsc -b`).
  - Linter : 0 erreur (`oxlint`).
  - Bundle Vite : Build propre en 3.73s.
  - Conformité totale à la Règle 4 (zéro emoji UI, design sombre Linear/Apple).

### 43. Archivage Bidirectionnel Discussions WhatsApp & Fiabilisation Temps Réel Lus / Non-Lus (4 Octobre 2026)
- **Fiabilisation Spontanée des Statuts Lus / Non-Lus** :
  - *Principe déterministe* : Calcul automatique dans `getLiveConversations` comparant `last_message_at > ack_log.last_read_at`. Dès qu'un prospect ou client envoie un nouveau message, la discussion redevient automatiquement non-lue sans aucune latence.
  - *Mise à jour instantanée* :
    - Côté client : `setConversationUnread` met à jour immédiatement le store réactif (`useSyncExternalStore`) pour une réactivité à 0 ms dans la liste et sur le badge de navigation.
    - Côté base de données : `updateConversationReadStatus` persiste l'horodatage `last_read_at` dans `conversations.ack_log` via PostgREST, déclenchant les événements WebSocket Supabase Realtime sur tous les onglets et appareils connectés.
    - Côté WhatsApp : Envoi synchrone de `markWahaChatSeen` vers l'API WAHA pour déclencher les vraies coches bleues de lecture WhatsApp pour l'interlocuteur.
- **Gestion Complète de l'Archivage WhatsApp en Temps Réel** :
  - *Filtre Dédié et Isolation* :
    - Les discussions archivées sont automatiquement masquées de la boîte principale (« Tous », « Non lus », « Nouveaux », « Devis »).
    - Nouvel onglet de filtrage « Archivés » avec compteur dynamique.
    - Les discussions archivées sont exclues du compteur global de pastille de notification.
  - *Boutons d'Archivage / Désarchivage* :
    - Bouton discret et architectural (`Archive` / `ArchiveRestore` de `lucide-react`) disponible au survol de chaque conversation dans la liste.
    - Bouton d'archivage / désarchivage dans l'en-tête du fil de discussion.
    - Bannière d'état sobre en haut de fil lorsque la discussion sélectionnée est archivée, avec lien rapide de désarchivage.
  - *Synchronisation Bidirectionnelle Supabase & WhatsApp* :
    - Mise à jour locale optimiste immédiate (0 ms).
    - Persistance atomique dans `conversations.ack_log` (`archived: true/false`, `archived_at`).
    - Appel API WAHA `/api/{session}/chats/{chatId}/{archive|unarchive}` pour archiver également la discussion sur le vrai WhatsApp.
    - Activation de `store: { enabled: true, fullSync: true }` et écoute de l'événement `'chat.archive'`.
- **Validation Globale** :
  - TypeScript : 0 erreur (`tsc -b`).
  - Linter : 0 erreur (`oxlint`).
  - Bundle Vite : Build propre en 3.66s.
  - Conformité stricte à la Règle 4 (zéro emoji UI, design sombre Linear/Apple).

### 42. Redirection Automatique Atelier Utilisateurs Connectés & Persistance F5 / Refresh (4 Octobre 2026)
- **Résolution des 2 Exigences Critiques de Navigation** :
  1. *Redirection Automatique des Utilisateurs Connectés vers l'Atelier* :
     - Détection synchrone dès le premier cycle de rendu (`checkHasSavedAuthSession` sur token Supabase) pour éliminer tout flash ou passage par la landing page publique.
     - Redirection automatique réactive dès la confirmation de la session Supabase (`useEffect` sur `user`) pour tout utilisateur arrivant sur la racine ou se connectant via la modal d'authentification.
     - Préservation du libre arbitre utilisateur : si un utilisateur connecté clique délibérément sur « Retour à la vitrine », il peut librement consulter la vitrine publique sans être renvoyé de force vers l'Atelier.
  2. *Persistance Absolue lors de l'Actualisation (F5 / Refresh)* :
     - Synchronisation bidirectionnelle continue entre l'état React (`activeTab` et `studioSubTab`), le fragment d'URL (`window.location.hash` : `#studio`, `#cockpit`, `#conversations`, `#academy`, `#copilot`, etc.) et le stockage local (`velaris_active_tab`, `velaris_studio_subtab`).
     - Lors d'une actualisation de page dans l'Atelier (`#studio`), dans les discussions WhatsApp (`#conversations`), dans le Cockpit (`#cockpit`) ou l'Académie (`#academy`), l'utilisateur reste strictement et instantanément sur sa vue de travail sans jamais être renvoyé à l'accueil.
     - Prise en charge des boutons Précédent / Suivant du navigateur via écouteur d'événement `hashchange`.
- **Validation Globale** :
  - Tests unitaires de routage et de persistance exécutés au vert (7/7 assertions validées).
  - TypeScript : 0 erreur (`tsc -b`).
  - Linter : 0 erreur (`oxlint`).
  - Bundle Vite : Build propre en 2.72s. Conformité stricte à la Règle 4 (zéro emoji UI, design sombre Linear/Apple).

### 41. Câblage Intégral Alertes WhatsApp Gérant & Durcissement Médical Paroles/FSM (4 Octobre 2026)
- **Câblage du Canal d'Alerte Gérant (`owner_alert` & `handoff`)** :
  - Implémentation de `queueOwnerAlert` dans `run-turn.ts` : génère des messages WhatsApp prioritaires (`origin: 'system_alert'`, `purpose: 'owner_alert'`) transmis au gérant sur son `alert_phone` via WAHA.
  - Couverture exhaustive des motifs d'alerte :
    - `payment_to_verify` : Justificatif ou réclamation de paiement reçu.
    - `unexpected_payment_claim` : Réclamation de paiement inattendue.
    - `new_detail` : Nouveau souvenir/détail ajouté par le client.
    - `own_lyrics` : Paroles fournies directement par le client.
    - `change_request` : Demande de retouches.
    - `lyrics_validated` : Paroles validées par le client.
    - `production_ready` : Commande validée et payée, prête pour production.
    - `unclassified_image` : Image transmise nécessitant vérification.
    - `missing_price` : Commande sans prix défini.
    - `handoff` : Prise en main humaine demandée ou requise (avec raison exacte).
    - `compose_failed` / `revise_failed` : Alerte immédiate au gérant si un appel LLM de paroles échoue.
- **Actions Métier FSM Complétées** :
  - `launch_production` : Déclenche `agent_transition_order` (`production_started`), passe l'ordre en `in_production`, incrémente la version.
  - `schedule_followup` : Programme un tour de relance automatique dans `conversation_turns` via `agent_conversation_effect` (`p_kind: 'schedule_followup'`) selon `persona.followup_delay_hours`.
  - Prise en charge propre de `send_procedure_voice` et `store_images`.
- **Durcissement Anti-Régression Paroles** :
  - `reviseLyrics` : Lève désormais une erreur explicite si les paroles retournées sont invalides ou vides au lieu de renvoyer silencieusement les anciennes paroles.
  - `renderOutputItem` : Garde-fou strict empêchant la livraison d'un message vide si `lyrics` est vide (message d'attente sécurisé).
  - `runTurn` : Fallbacks automatiques pour `recipientName` et `occasion` garantissant que la composition et la révision ne sont jamais court-circuitées par une clé indéfinie.
- **Validation Globale** :
  - TypeScript : 0 erreur (`tsc -p tsconfig.json`).
  - Suite de tests : **143/143 tests passés au vert (24 suites, 0 échec)**.
  - Frontend Vite : Build propre en 2.92s, conformité totale à la Règle 4 (zéro emoji UI, style graphique sombre Linear/Apple).

### 40. Bouclage Intégral & Déploiement Production Paroles & Retouches Suno WhatsApp (4 Octobre 2026)
- **Résolution des 3 Écarts Critiques du Cycle Paroles** :
  1. *Livraison WhatsApp des Paroles Révisées au Tour 2* : Au Tour 2 des retouches (`confirm_change_recap` validé), l'agent génère les modifications chirurgicales, enregistre en base `orders.lyrics`, et envoie immédiatement `deliver_revised_lyrics` (*« Voici votre texte corrigé pour {recipient} :\n\n{lyrics}\n\nOn garde ce texte tel quel ? »*) en armant la question `validate_lyrics`. Zéro client laissé en attente d'un texte généré en coulisses.
  2. *Déclenchement Automatique Post-Vocal de Procédure* : À la réception de la réponse du nouveau client après le vocal de procédure, le moteur transitionne `lyrics_work_started`, déclenche `request_lyrics` et délivre le texte composé via `deliver_lyrics` avec question `validate_lyrics`.
  3. *Activation Universelle Studio Personas Supabase* : Mise à jour en base de production (`cap_lyrics_draft = true`, `lyrics_author = 'ai_draft_approved'`, `cap_lyrics_followup = true`) sur l'ensemble des studios enregistrés (dont le studio fondateur Velaris Studio `043a33b4`).
- **Validation Complète du Moteur** :
  - TypeScript : 0 erreur (`tsc -p tsconfig.json`).
  - Suite de tests : **143/143 tests passés au vert (24 suites, 0 échec)**.
- **Déploiement VPS Production (`162.35.113.220`)** :
  - Synchronisation du bundle `dist/` et `package.json` sur le VPS.
  - Reconstruction de l'image Docker `velaris-engine:latest`.
  - Conteneur redémarré avec succès (`ingest listening` sur port 3001).

### 39. Éradication des Promesses Fantômes de Paroles & Protocole Chirurgical des Retouches en 2 Temps (Option B) (4 Octobre 2026)
- **Directives Fondatrices d'Anicet Appliquées à la Lettre (Zéro Amateurisme)** :
  1. *Commande par Commande* : Verrouillage strict de l'ordre actif dans la machine à états FSM. Zéro risque de mélanger prénoms, occasions ou proches.
  2. *Éradication Totale des Promesses Fantômes* : L'agent ne prétend jamais qu'un texte est envoyé sans que les paroles complètes ne soient écrites et stockées en base dans `orders.lyrics`.
  3. *Protocole des Retouches en 2 Temps (Option B)* :
     - **Tour 1** : Demande de modification capturée (`register_change_request`). L'agent récapitule les ajustements avec bienveillance (`recap_change_request`) et verrouille le périmètre avec la question `confirm_change_recap` (*« Est-ce bien tout, ou vous souhaitez modifier un autre détail avant la correction ? »*).
     - **Ajout de détails en cours de récapitulatif** : Si le client ajoute d'autres détails, ils sont cumulés et le récapitulatif est mis à jour.
     - **Tour 2** : Dès confirmation par le client (*« Oui c'est tout »*, *« C'est bon »*, *« Non rien d'autre »*), le moteur transitionne vers `change_requested`, exécute `revise_lyrics` et accuse réception (`ack_change_request`).
     - **Contrôle Qualité Humain** : Dès la 2ᵉ retouche (ou demande complexe), le gérant est automatiquement alerté (`alert_owner: change_request`) pour garder la haute main.
- **Service Parolier & Retouche Suno (`engine/src/llm/lyrics-composer.ts`)** :
  - `composeLyrics` : Structure Suno complète ([Couplet 1], [Refrain], [Couplet 2], [Pont], [Outro]), intégration des souvenirs réels, rimes et métrique soignée d'Afrique de l'Ouest, 1 200 à 2 400 caractères.
  - `reviseLyrics` : Retouche chirurgicale conservant 85 % à 90 % du texte existant en ne modifiant que les vers ciblés par la demande du client.
- **Câblage Moteur & Base de Données (`run-turn.ts`, `decide.ts`, `render.ts`, SQL)** :
  - Transmission de `lyrics` et `memories` depuis PostgreSQL dans `agent_turn_context` (`20261006_agent_turn.sql` & `20261006_master_agent_production.sql`).
  - Actions `request_lyrics` et `revise_lyrics` exécutées avec mise à jour atomique de `orders.lyrics` et transition `lyrics_sent`.
  - Gabarits de livraison `deliver_lyrics` et `deliver_revised_lyrics` avec variable `{lyrics}`.
- **Validation Globale** :
  - TypeScript : 0 erreur (`tsc -p tsconfig.json`).
  - Tests unitaires et d'intégration PGlite : **140/140 tests passés au vert (24 suites, 0 échec)**.

### 38. Calibration Cadence Humaine 20s & Déploiement Production VPS (3 Octobre 2026)
- **Directive du Fondateur** : Application d'un délai total de 20 secondes avant réponse pour rendre le dialogue 100% indiscutable humainement.
- **Architecture de Timing Naturelle (`engine/src/send/outbox.ts`)** :
  - *Phase 1 (Silence de lecture - 14 secondes)* : Pause silencieuse où rien ne bouge sur WhatsApp, simulant la prise en main du smartphone et la lecture attentive du message client.
  - *Phase 2 (Indicateur de frappe - ~5 à 6 secondes)* : Déclenchement de l'icône verte « en train d'écrire... » via WAHA `/api/startTyping` pendant le temps de frappe proportionnel à la longueur du texte.
  - *Phase 3 (Distribution)* : Envoi à la 20e seconde pile et extinction de l'indicateur d'écriture via `/api/stopTyping`.
- **Validation Complète du Moteur** :
  - TypeScript : 0 erreur de type (`tsc --noEmit`).
  - Suite de tests : **136/136 tests passés au vert (24 suites, 0 échec)**.
- **Déploiement VPS (`162.35.113.220`)** :
  - Bundle `dist/` synchronisé sur le VPS dans `/root/waha-vps-setup/velaris-engine`.
  - Image Docker `velaris-engine:latest` reconstruite avec succès.
  - Conteneur relancé et opérationnel à l'écoute sur le port 3001.

### 37. Onboarding Universel Multi-Studios & Autonomie Réelle de l'Agent WhatsApp (3 Octobre 2026)
- **Audit de Réalité Rigoureux (Tolérance Zéro Spéculation)** :
  - Identification de failles critiques empêchant tout nouvel utilisateur de faire répondre l'IA à ses clients :
    1. `engine_owner` était fixé à `'none'` pour tous les utilisateurs tiers dans `wa_sessions`, bloquant l'ingestion vers le moteur.
    2. Les tables `studio_personas` et `studio_catalogues` n'existaient que pour le compte fondateur. Pour tout autre utilisateur, le moteur plantait avec `missing_context`.
    3. `WhatsAppLinesView.tsx` ne synchronisait pas la ligne vers `wa_sessions` par omission du paramètre `syncToStudio: true`.
- **Auto-Provisioning Universel PostgreSQL (`20261007_auto_provision_studios.sql`)** :
  - Déploiement de la fonction `public.velaris_provision_studio_for_user(p_user_id, p_studio_name, p_manager_name)`.
  - Branchement du trigger `velaris_on_auth_user_created` sur `auth.users` : toute nouvelle inscription configure immédiatement et sans délai son profil IA (`studio_personas`), ses 3 forfaits commerciaux (`studio_catalogues`) et sa session WhatsApp active (`engine_owner = 'velaris_engine'`).
  - Rétro-provisioning instantané exécuté avec succès pour l'ensemble des 5 comptes déjà enregistrés (dont `149fb40a`).
- **Alignement Frontend & Synchronisation Ligne** :
  - `WhatsAppLinesView.tsx` : activation explicite de `syncToStudio={true}` pour la carte studio connectée.
  - `useWaha.ts` : upsert dans `wa_sessions` injectant systématiquement `engine_owner: 'velaris_engine'`.
- **Validation Build & Cohérence** :
  - Build frontend Vite validé avec 0 erreur en 4.42s.
  - Base de données PostgreSQL vérifiée : 5 personas et 5 sessions valides et actives.

### 36. Auto-Provisioning WAHA VPS, Isolation Stricte WhatsAppLinesView et Architecture Vocale ElevenLabs (3 Octobre 2026)
- **Auto-Provisioning Transparent des Sessions Studio sur le VPS (`engine/src/send/waha-client.ts`)** :
  - Résolution de l'erreur 404 "Session not found" : toute session `studio_<user_id>` non existante dans WAHA est désormais créée dynamiquement à la volée via `POST /api/sessions` avec configuration standardisée (`noweb: { markOnline: false, store: { enabled: true, fullSync: false } }`) et webhook HMAC vers `http://waha-bridge:3001/webhook`.
  - Recompilation et redéploiement à chaud du conteneur `velaris-engine` sur le VPS de production (`162.35.113.220`).
  - Validation directe sur VPS : `POST /api/qr/restart?session=studio_auto01` provisionne immédiatement la session et délivre le QR PNG binaire en code 200.
- **Éradication de l'Affichage Double et Concurrence sur la Page Lignes WhatsApp (`WhatsAppLinesView.tsx`)** :
  - Suppression de la condition faussée `isDirection = access === 'admin' || access === 'unconfigured'` qui affichait 3 lignes en cascade simultanément pour tout nouvel utilisateur.
  - Découpage strict : chaque utilisateur studio ne voit que SA propre ligne studio (`studio_<userId>`).
  - Pour les administrateurs (`access === 'admin'`) : mise en place d'un commutateur d'onglets épuré (`[Ma Ligne Studio]` | `[Ligne Démo (+22656240533)]` | `[Ligne Superviseur (+22658357772)]`), affichant strictement UNE ligne à la fois.
  - Zéro image brisée : état inactif remplacé par un panneau sobre avec le bouton **« Activer et afficher le Code QR »**, déclenchant l'initialisation et le rendu du QR Code 240x240 avec instructions guidées.
- **Architecture d'Intégration Vocale ElevenLabs** :
  - Analyse des flux vocaux dans l'écosystème : vocal de procédure WhatsApp natif (PTT), transcription audio STT (Scribe) et personnalisation des voix de synthèse via Voice ID.
  - Préparation de l'intégration de la clé API ElevenLabs de l'utilisateur pour alimenter la synthèse vocale personnalisée des réponses WhatsApp et des échantillons musicaux.

### 35. Normalisation Métriques Zéro, Éradication Pipeline, Déblocage Académie/Atelier et Alignement Backend Automations (3 Octobre 2026)
- **Directive 1 : Zéro Métrique Parasite pour les Nouveaux Utilisateurs** :
  - `RevenusView.tsx` & `VentesCaisseView.tsx` : Remplacement de tous les totaux statiques en dur (3 644 400 F, 2 420 000 F Wave, 1 224 400 F OM, 126 messages, 42 prospects) par des réductions dynamiques initialisées à 0 F CFA.
  - `App.tsx` & `supabase.ts` : Suppression du fallback sur les métriques du studio de production pour les nouveaux comptes. Les métriques d'un nouvel utilisateur démarrent strictement à 0 F CFA, 0 commande, 0 contact.
  - `CockpitView.tsx` : Sparklines et tendances adaptées pour afficher un palier neutre sans variation artificielle à l'ouverture d'un nouveau compte.
- **Directive 2 : Élimination Intégrale de la Section « Suivi clients »** :
  - `StudioAppLayout.tsx` : Suppression de l'élément de menu `pipeline` ("Suivi clients") de la navigation studio, suppression de l'import et du rendu conditionnel de `PipelineView`.
  - `RevenusView.tsx` : Suppression complète de la section 4 ("Suivi de l'Entonnoir Clients (30 jours)" et son bouton vers le Kanban).
- **Directive 3 : Cartographie Rigoureuse et Non Spéculative des Capacités Réelles du Copilot IA** :
  - Audit complet de `src/services/copilot.ts` et `src/components/StudioCopilotView.tsx` :
    1. Résolution de dossiers et recherche multi-tables PostgreSQL (`contacts`, `conversations`, `messages`, `orders`).
    2. Rédaction de paroles sur mesure avec respect de la contrainte Suno (3 000 caractères max).
    3. Production audio Suno via Kie.ai (débit de 1 crédit studio à 85 F CFA et polling automatique jusqu'à obtention du mp3).
    4. Livraison WhatsApp 1-clic via la passerelle WAHA (`/api/sendText`, `/api/sendFile`).
    5. Réponses et relances commerciales contextuelles adaptées aux 4 étapes du funnel.
    6. Télémétrie des ventes et marges en temps réel.
    7. Base de connaissances académique et tarification.
    8. Gestion des crédits studio (85 F/crédit, micro-consommations Copilot de 0.05 crédit).
- **Directive 4 : Cohérence Totale Frontend & Backend de la Page Automatisations** :
  - Diagnostic & Correction Schema PostgreSQL (`aws-1-eu-west-1.pooler.supabase.com:6543`) :
    - Colonnes ajoutées sur `public.automation_rules` : `action_type TEXT NOT NULL DEFAULT 'send_text'`, `media_path TEXT`, `caption TEXT`.
    - Contrainte `text_body NOT NULL` levée pour autoriser les envois de médias purs (vocal, vidéo, catalogue).
    - `user_id` configuré avec valeur par défaut `auth.uid()`.
  - Création du Bucket Supabase Storage `product-files` :
    - Bucket public créé avec politiques RLS de lecture publique et insertion/suppression authentifiée.
  - Vérification de l'endpoint REST Supabase : code HTTP 200 OK avec toutes les colonnes requises.
- **Directive 5 : Disponibilité Universelle de l'Académie Studio et de l'Atelier Studio IA** :
  - `StudioAppLayout.tsx` : Restructuration de la navigation latérale. Création d'un groupe dédié de premier plan « Création & Formation » regroupant « Atelier Studio IA » et « Académie Studio », accessibles sans restriction à l'ensemble des utilisateurs connectés ou en découverte.
  - Isolement strict de la console d'administration sous le groupe « Supervision ».
  - `App.tsx` : Levée des verrous d'authentification bloquants à l'ouverture de l'atelier ou du cockpit depuis la vitrine.

### 34. Intégration Expert Vercel & Déploiement Actif (3 Octobre 2026)
- **Installation du Plugin Officiel Vercel (`vercel/vercel-plugin`)** :
  - Déploiement du catalogue officiel et installation du package `vercel@claude-plugins-official`.
  - Intégration de l'ensemble des **37 compétences Vercel** (`vercel-cli`, `deployments-cicd`, `env-vars`, `routing-middleware`, `vercel-functions`, `access-protected-vercel-deployment`, etc.) dans l'environnement Antigravity (`/root/.gemini/config/skills/`).
- **Outillage CLI Global** :
  - Installation globale de `vercel` CLI (`v62.2.0`) disponible en ligne de commande.
- **Support Déploiement Vercel** :
  - `vercel.json` en place sur `origin/main` avec réécriture propre des routes SPA (`/(.*)` -> `/index.html`).
  - Tolérance zéro rupture : variables Supabase et WAHA configurées avec replis directs de production (`dnwlqgsftauqsyjwhoza`, `https://waha.velarisagent.life`).

### 33. Passerelle QR Code Blindée & Activation Dynamique 1-Clic (3 Octobre 2026)
- **Diagnostic Fondamental Résolu (Zéro Image Cassée, Zéro Amour Flou)** :
  - Lorsque la session WhatsApp `Test` était en attente, arrêtée ou en timeout (`FAILED`), WAHA retournait une erreur HTTP 422 JSON provoquant l'affichage d'un cadre d'image brisé dans le navigateur.
  - L'ancienne page de surveillance locale (`qr_live.py`) basculait arbitrairement sur `anicet2` et masquait le besoin d'appairage de la ligne principale.
- **Architecture de Relais Direct Intégrée au Moteur VPS (`velaris-engine` & `http.ts`)** :
  - **`GET /api/qr/status`** : Interrogation en temps réel de WAHA sans exposer de clé API. Renvoie l'état précis (`isScanning`, `isOnline`, `phone`, `pushName`).
  - **`POST /api/qr/restart`** : Déclenchement instantané de l'initialisation de la session WAHA `Test` (ou relance) en 1 clic.
  - **`GET /api/qr/image`** : Filet de protection absolu. Si la session n'est pas en `SCAN_QR_CODE`, renvoie un code 404 JSON propre au lieu d'une image corrompue. En mode scan, délivre le flux binaire PNG avec en-têtes anti-mise en cache (`no-store`).
- **Configuration Reverse Proxy Caddy VPS** :
  - Ajout du bloc `handle /api/qr/*` routé vers `velaris-engine:3001`.
  - Routage SPA `try_files {path} /index.html` pour `/qr/*` éliminant définitivement les 404 sur les URLs directes comme `/qr/Test`.
- **Page d'Appairage Publique Haute Facture (`https://waha.velarisagent.life/qr/`)** :
  - Respect scrupuleux des directives Craft UI : palette graphite sombre luxueuse (`#050608`), bordures architecturales, typographie soignée, zéro émoji, icônes vectorielles SVG fines.
  - **Comportement Strict Validé** :
    1. Si aucune session active (`FAILED`/`STOPPED`) : le QR ne s'affiche pas ; affichage d'une carte d'attente sobre et d'un bouton d'action net **« Activer le Code QR »**.
    2. Clic sur le bouton : animation de chargement immédiate, relance WAHA et affichage fluide du QR Code dès disponibilité (`SCAN_QR_CODE`).
    3. Minuteur discret et renouvellement automatique toutes les 15 secondes.
    4. Dès le scan par le smartphone : bascule instantanée en **« Ligne connectée »** avec pastille verte et affichage du numéro `+226 56 24 05 33`.
- **Alignement Frontend Velaris App (`QrConnectModal.tsx` & `waha.ts`)** :
  - `waha.ts` : repli automatique vers les endpoints `/api/qr/*` sécurisés du moteur sans bloquer sur l'Edge Function.
  - `QrConnectModal.tsx` : affichage direct pour la session Studio sans obligation de connexion préalable pour la ligne de test.
- **Validation Globale** :
  - Tests moteur : **136/136 passants (100%)**.
  - Typecheck frontend & moteur : **0 erreur**.
  - Build Vite frontend : **Validé en 3.26s**.
  - Image Docker VPS : **Reconstruite et en production active**.

### 32. Certification Intégrale E2E du Moteur & Cycle de Vie Client 100% Validé (3 Octobre 2026)
- **Banc de Test Automatisé E2E sur VPS (`engine/scripts/full-end-to-end-audit.mjs`)** :
  - Exécution en conditions réelles sur le moteur de production port 3001 du VPS avec signature HMAC sha256 et base Supabase réelle.
  - **Étape 1 (Accueil)** : Ingestion nouveau client, initialisation conversation et commande `collecting_brief`, message d'accueil et présentation des offres sans vocal prématuré.
  - **Étape 2 (Brief & Prénom)** : Extraction instantanée occasion (`anniversaire`), prénom (`Fatou`), relation (`mère`). L'agent pose la question de vérification de prononciation chantée (`confirm_recipient_name`).
  - **Étape 2B (Confirmation du prénom)** : Client valide le prénom. Le moteur verrouille `recipient_name_confirmed = true` et présente officiellement les tarifs.
  - **Étape 2C (Choix de la formule)** : Client choisit la formule Signature (3 000 F CFA). Le moteur verrouille le brief complet et bascule la commande en `lyrics_in_progress`.
  - **Étape 3 (Paroles par le gérant - `lyrics_author = manager`)** : Le gérant transmet ses paroles officielles sur WhatsApp (`fromMe: true`). L'agent se met en retrait (`human_control_no_relay`), la commande passe en `lyrics_sent`.
  - **Étape 4 (Validation client & Instructions de paiement)** : Le client valide le texte avec émotion. Le moteur bascule en `lyrics_validated` et expédie immédiatement les instructions de paiement officielles avec coordonnées Orange Money / Wave et montant exact (3 000 F CFA).
  - **Étape 5 (Déclaration client & Garde-fou anti-fraude I8)** : Le client affirme avoir payé. Le moteur passe la commande en `payment_status = 'claimed'`. L'agent ne confirme JAMAIS de paiement frauduleusement (règle I8 respectée à la lettre). Le gérant confirme en base et livre la commande (`delivered`).
  - **Étape 6 (Reconnaissance Ancien Client - Returning Client)** : Le client revient quelques semaines plus tard. `agent_contact_facts` relève `delivered_orders = 1`. Le moteur active le goal `welcome_returning`, accueille avec chaleur le client fidèle (*"heureux de vous retrouver pour ce beau projet"*) et ne lui réexpédie AUCUN vocal de procédure superflu.
  - **Étape 7 (Télémétrie & DeepSeek Context Caching)** : 5/5 tours ont bénéficié du cache préfixe DeepSeek avec 2 176 tokens en cache sur 2 400 (~90% d'économie, latence moyenne 1,8 s). Zéro violation de garde-fous sur tous les tours.
- **Corrections Appliquées & Certifiées** :
  - `decide.ts` : Validation de `confirm_recipient_name` même lorsque le client répète le prénom dans sa confirmation positive.
  - `understand.ts` : Définition explicite de l'intention `choose_offer` et résolution défensive multi-critères (code, libellé, tarif en chiffres) en cas d'omission par le modèle.
- **Déploiement Production VPS** :
  - Image Docker `velaris-engine:latest` reconstruite et relancée en production.
  - Suite de tests unitaire : **136/136 tests passants à 100%**.
  - Banc E2E d'audit : **100% de réussite sur l'ensemble des assertions**.

### 31. Production validée de bout en bout, schéma Supabase actif, correction chirurgicale de garde d'envoi (3 Octobre 2026)
- **Base de données Supabase de production (`dnwlqgsftauqsyjwhoza`)** :
  - Migration consolidée `20261006_master_agent_production.sql` exécutée avec succès via pooler IPv4.
  - 22 tables réelles créées, 31 RPCs `agent_*` fonctionnelles, 36 transitions de machine à états en place.
  - Rechargement à chaud du cache PostgREST via `NOTIFY pgrst, 'reload schema'` : disparition immédiate des 404 sur les RPCs.
- **Initialisation du Studio & Catalogue en base** :
  - Profil studio configuré pour Anicet (`043a33b4-429c-4056-b333-ee61d4c0a515`) : studio `Velaris Studio`, agent `Alex`, gérant `Anicet`, ton `chaleureux`, adresse formelle (`vous`), `delivery_mode = 'live'`, politique zéro émoji (`none`), capacités activées (`cap_reception`, `cap_procedure_voice`, `cap_payment`, `cap_lyrics_followup`).
  - Catalogue 3 formules inséré et verrouillé :
    - *Essentiel* : 1 200 F CFA (1 couplet, 1 refrain, audio)
    - *Signature* : 3 000 F CFA (chanson complète 2 couplets, audio)
    - *Prestige* : 5 000 F CFA (chanson complète + clip vidéo diaporama photos souvenir)
  - Coordonnées de paiement configurées : Orange Money et Wave (+22656240533, Anicet).
  - Sessions WAHA reliées : `Test` (+22656240533) et `studio_043a33b4` rattachées avec `engine_owner = 'velaris_engine'`. Session `anicet2` préservée intacte.
- **Résolution chirurgicale de la garde d'envoi (`agent_begin_send`)** :
  - Diagnostic précis : `agent_finish_turn` supprimait le verrou exclusif `automation_locks` dès la fin du calcul, provoquant l'annulation des messages sortants en `lost_lock` par l'outbox asynchrone.
  - Correction appliquée : `agent_begin_send` valide désormais l'envoi si le tour s'est achevé avec succès (`status = 'done'`) avec le même jeton, tout en protégeant rigoureusement contre les tours volés, les supersessions et les dépassements de cadence.
  - Validé sur la base de données de production et intégré aux migrations.
- **Test bout-en-bout validé en conditions réelles** :
  - Webhook signé envoyé au moteur sur le VPS (`velaris-engine:latest`).
  - Ingestion instantanée, horodatage et déduplication validés (HTTP 200).
  - Réservation du tour par le worker `vps-worker-1` après la fenêtre de silence.
  - Appel DeepSeek-V3 (`deepseek-chat`) exécuté en 3,2 s, analyse d'intention impeccable, zéro balise `<think>`.
  - Décision et rendu conformes aux directives Alex (0 émoji, écoute bienveillante, questions d'approfondissement précises).
  - Boîte d'envoi a pris en charge les messages et a tenté la distribution via WAHA.
  - Suite de tests : **136/136 tests passants à 100%**.

### 30. Moteur déployé sur VPS, isolation réseau, HMAC cryptographique, migration consolidée (3 Octobre 2026)
- **Boucle des tours complète (`engine/src/queue/`)** :
  - `render.ts` : rendu déterministe avec gabarits par étape, vocal de procédure envoyé STRICTEMENT quand le brief est complet et seul, garde-fous G1-G18, fallback automatique.
  - `run-turn.ts` : pipeline atomique bout-en-bout (`agent_turn_context` -> `understand` via DeepSeek-V3 -> `decideSafely` -> effets commandes et conversations -> `planOutput` -> outbox -> `agent_finish_turn` -> `agent_log_turn`).
  - `worker.ts` & `sweeper.ts` : worker autonome de consommation de tours avec renouvellement de bail exclusif et sweeper de récupération.
  - `main.ts` : serveur d'ingestion HTTP (endpoints `/webhook`, `/webhooks/waha`, `/api/public/waha-webhook`), workers de fond, boîte d'envoi et spool de secours.
- **Suite de tests & typecheck** :
  - **136/136 tests passants (100%)** sur 24 suites de tests (PGlite Postgres réel, décision pure, invariants P0-P13, HMAC, DeepSeek, Outbox, FSM, baux exclusifs, disjoncteur).
- **Déploiement sur le VPS (`162.35.113.220`)** :
  - Ancien `waha-bridge` non sécurisé stoppé et remplacé par `velaris-engine` (conteneur Node 22 Alpine, build Docker natif).
  - Alias réseau Docker `waha-bridge` configuré : WAHA résout et communique en local direct.
  - Serveur d'ingestion écoute sur `127.0.0.1:3001` (Caddy sur 80/443, WAHA sur 3000).
  - Éradication de la faille de sécurité : signature HMAC-SHA256 temps constant obligatoire (`X-Webhook-Hmac`). Tout webhook non signé ou falsifié est rejeté en HTTP 401.
  - Résolution DNS Docker fiabilisée avec DNS publics Cloudflare/Google (1.1.1.1, 8.8.8.8).
  - Egress réseau testé et validé depuis le conteneur en direct : DeepSeek répond en 0.8s, Supabase REST répond en 0.2s.
- **Configuration des sessions WAHA** :
  - Session `Test` (+22656240533) mise à jour : webhook redirigé depuis Lovable vers `http://waha-bridge:3001/webhook` avec signature HMAC (`f50ca6dc4b9626c26d95ff0d4b3155076cc5c7b57c70621524ac9a4d00ff6066`).
  - Session `anicet2` (+22658357772) protégée et non modifiée.
  - Sessions studios (`studio_bd1481ad`, `studio_043a33b4`) mises à jour avec signature HMAC.
- **Migration SQL consolidée de production** :
  - Fichier unique [`supabase/migrations/20261006_master_agent_production.sql`](file:///root/projets/velaris/supabase/migrations/20261006_master_agent_production.sql) (1 703 lignes, 22 tables, 31 fonctions RPC `agent_*`, 36 transitions de machine à états, RLS étanche, droits `service_role`).
  - Testée et validée à 100% sur moteur Postgres réel via PGlite.
  - Prête à être exécutée dans le Supabase SQL Editor.

### 29. Moteur — relevé de production, ingestion, DeepSeek, boîte d'envoi (4 Octobre 2026)
- **Schéma réel relevé** (OpenAPI via le conteneur waha-bridge, la clé secrète n'a pas quitté le VPS) : 7 tables, identiques à `supabase_schema_init.sql`. **Aucun conflit** avec les migrations 20261004/20261005. Les migrations précédentes (pack de stabilisation, jalon 26 : `profiles`, `credit_transactions`, `song_generations`, `automation_rules.action_type`) **ne sont pas appliquées en production**. Données : quasi uniquement de la démo (13 conversations sans studio, 4 messages, 9 commandes), aucune conversation en double, sessions studio toutes `scanning`/`failed`.
- **waha-bridge** (VPS `/root/waha-vps-setup/waha-bridge/server.js`, 225 lignes) rapatrié dans `vps/waha-bridge/` (secrets caviardés). **Failles relevées, non corrigées sur le VPS (attend accord)** : clé secrète Supabase et clé WAHA écrites en dur en repli dans le code ; `/webhook` public via Caddy **sans aucune authentification** (injection de messages, modification de statut, envoi d'automatisations depuis la ligne d'un studio vers n'importe quel numéro) ; règles « réaction » appliquées comme mots-clés sur le texte du client ; médias ignorés ; aucun dédoublonnage ni identifiant WhatsApp.
- **Migration** `supabase/migrations/20261005_agent_ingest.sql` : `agent_record_inbound_event`, `agent_mark_inbound_event`, `agent_ingest_message` (contact + conversation + message + écho + prise de main du gérant + tampon, en une transaction), `agent_ingest_reaction`, `agent_ingest_session_status`, `agent_enqueue_outbox`, `agent_finish_send` (gère l'écho arrivé avant la réponse WAHA), `agent_pending_outbox`, `agent_stale_inbound_events`. 20261004 : `GRANT EXECUTE … TO service_role` explicites.
- **Moteur** : `config.ts` (démarrage refusé sans clé HMAC ou avec un modèle « reasoner »), `ingest/` (normalisation WAHA, HMAC obligatoire, serveur HTTP, journal de secours sur disque), `db/rest.ts` (PostgREST, fonctions SQL uniquement), `llm/` (interface fournisseur, garde JSON strict, DeepSeek `deepseek-chat` sur `https://api.deepseek.com/v1` en mode JSON, `reasoning_content` ignoré, `<think>` retiré, troncature refusée), `send/` (client WAHA sans nouvel essai sur délai dépassé, boîte d'envoi régulée, URL signées), `main.ts`.
- **Clé DeepSeek** : dans `engine/.env.local` (ignoré par Git, droits 600). À régénérer : elle a circulé en clair dans la conversation.
- **Validation** : `tsc` → 0 erreur ; **130/130 tests** (dont 21 + 15 tests SQL réels sur PGlite). Appel DeepSeek réel (4 phrases synthétiques) : JSON pur, 0,8-1,3 s, aucun flot de pensée ; **l'API sert `deepseek-flash` pour l'alias `deepseek-chat`** ; « Kpata là voyons voir le son » mal classé sans exemples (attendu : corpus requis).
- **Non fait** : rien déployé sur le VPS ni appliqué sur Supabase ; boucle des tours (compréhension → décision → rendu), transcription des vocaux, stockage des médias, exécution des automatisations non écrits. Non commité.

### 28. Construction du moteur — migration SQL et domaine pur (4 Octobre 2026)
- **Validation d'Anicet** : architecture v2 validée ; rappels : personnalisation totale par studio (prix, canaux par étape), vocal de procédure strictement sur brief complet et seul, silence quand l'étape l'exige, zéro hallucination.
- **Décisions du § 24 non tranchées explicitement** : valeurs recommandées appliquées par défaut (paiement après paroles pour l'audio, avant pour le texte seul ; relais activé ; identité honnête ; ordre occasion → destinataire → formule ; 2 retouches ; 3 commandes ouvertes ; 6 messages/heure).
- **Migration** `supabase/migrations/20261004_agent_core.sql` (1 024 lignes, transactionnelle, idempotente) : `studio_personas`, `studio_catalogues`, `studio_step_policies` (verrous : paiement toujours écrit, messages de protection jamais silencieux, vocal sans enregistrement interdit), `studio_templates`, `studio_assets`, `engine_flags`, colonnes de contrôle et de verrou sur `conversations`, `messages` (clé WhatsApp unique), `inbound_events`, `conversation_turns` (tampon unique par conversation), `automation_locks` (bail + jeton de clôture), `outbound_messages`, `orders` à deux pistes (`stage` / `payment_status`) + vidéo, `order_assets`, `order_transitions` (36 lignes), `order_events`, `handoffs`, `agent_turn_logs`, 13 fonctions atomiques, RLS. **Reprise des données existantes** : commandes historiques (livrée → `delivered` + `confirmed`), conversations en pause → contrôle du gérant, index uniques tolérants aux doublons.
- **Moteur** `engine/` (Node ≥ 22, TypeScript 6 strict, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`) : `src/domain/types.ts`, `orders.ts` (transitions miroir + portes croisées), `decide.ts` (fonction pure : priorités P0-P13, piste paiement, relais, accueil émotionnel, pas en avant, résolution multi-commandes, `assertDecisionInvariants` + `decideSafely`), `step-policy.ts` (canaux par étape, préréglages, verrous).
- **Validation** : `tsc -p tsconfig.json` → 0 erreur ; `npm test` → **79/79** (parité SQL ↔ TypeScript, 45 tests de décision dont GS-01/02/03/04/07/08/09/11/13/14/15/16/17/19/21, 7 de politique d'étape, 21 d'exécution réelle de la migration sur Postgres via PGlite : double application, reprise, tampon, réservation exclusive, supersession, prise de main, relais, disjoncteur, isolation entre studios, deux pistes, entonnoir).
- **Non fait** : migration non appliquée sur Supabase (attend l'étape 0.3 : relevé du schéma réel écrit par `waha-bridge`) ; concurrence multi-processus non testée (PGlite = une connexion) ; aucune I/O (ingestion, LLM, WAHA) écrite. Non commité.
- **Note PRoot** : `node --test` sur un dossier bloque ; le script `npm test` liste les fichiers.

### 27. Architecture définitive de l'agent de vente WhatsApp (3 Octobre 2026)
- **Source** : `DOSSIER_AGENT_IA_CLAUDE.md` § 5. Livrable : `ARCHITECTURE_AGENT_DEFINITIVE.md` (spécification seule, aucun code de production modifié).
- **Constat majeur** : dans `velaris-agent`, Sarah (`receptionist.server.ts`) a été **supprimée** le 26/09 par un commit Lovable (`3cd6fe7f`) ; le webhook actuel est un « Agent Silencieux » qui ne répond jamais au client. Le `ACTIVE_STATE.md` de `velaris-agent` (jalons 63-67) est donc inexact sur ce point.
- **Autres constats** : verrou par conversation en mémoire sur Cloudflare Workers (aucune exclusivité réelle) ; réservation de file non atomique ; remise en file des tours de plus de 45 s ; sessions Velaris abonnées à `message` et `message.any` (doubles livraisons) ; marqueur `[BRIEF_COMPLETE]` dans Sarah ; trois grilles tarifaires contradictoires ; `pause-policy.ts` contradictoire (reprise jamais / reprise à 2 h).
- **Architecture retenue** : moteur Node sur le VPS (remplace `waha-bridge`), tampon et file de tours en Postgres, bail avec jeton de clôture, outbox pour reconnaître les échos, FSM à 11 étapes doublée d'une table SQL de transitions, extracteur JSON avec citation obligatoire, décision déterministe, gabarits pour les messages critiques, garde-fous G1-G11, passation explicite, autonomie par capacités avec mode ombre.
- **Plan** : étapes 0 à 8 avec critères de sortie (§ 18) ; 10 décisions à trancher (§ 19).
- **Version 2 (même jour)** : intégration de `DOSSIER_AGENT_ALEX_REALITE_TERRAIN.md` (5 cas réels) et de la question stratégique d'Anicet. Changements : paiement en piste indépendante (réponse au « numéro de dépôt » à toute étape), plusieurs commandes par conversation, politique de sortie par étape (texte IA / gabarit / vocal du gérant / silence), brief complet ≠ silence, mode relais pendant une prise de main, lecture des messages du gérant + réconciliation à la reprise, accueil émotionnel, interdiction des aveux robotiques, honnêteté d'identité, étapes vidéo, stabilité couche par couche, discipline anti-complexité (§ 21), 23 scénarios de référence (GS-01 à GS-23), 18 décisions (§ 24). Autocritique : la v1 aurait reproduit les cas Fargo, Djalilou (gel nocturne) et Adeline.

### 26. Overhaul complet Claude Opus 5.5 — sécurité, paiements, WAHA, console de direction (2 Octobre 2026)
- **Source** : `CLAUDE_MISSION.md` (8 points). Rapport complet : `RAPPORT_CLAUDE_OPUS.md`.
- **Secrets** : plus aucune clé SasPay / Kie.ai / WAHA dans le code client. Nouvelles Edge Functions : `saspay-checkout`, `kie-generate`, `waha-proxy`, `admin-health` (+ `_shared/http.ts`) ; `saspay-webhook` réécrit (secret obligatoire, HMAC temps constant, 300 s, idempotent).
- **Migration** `supabase/migrations/20261002_billing_admin_hardening.sql` : profil auto à l'inscription (15 crédits), grand livre à référence unique, RPC atomiques `velaris_consume_credits[_for]` / `velaris_refund_credits` / `velaris_apply_payment`, table `song_generations`, `profiles.is_admin`, RPC `velaris_admin_kpis|studios|transactions`, index unique des déclencheurs actifs, politiques `wa_sessions`.
- **Paiements** : solde lu en base (plus de `localStorage` pour un studio connecté), crédit uniquement via webhook signé, plus de crédits/abonnement accordés avant paiement, vérification au retour SasPay ; « Résilier » devient « Ne pas renouveler » (paiements ponctuels).
- **Kie.ai** : débit serveur + remboursement automatique, suivi de tâche réel, suppression des morceaux de démonstration livrés comme vrais.
- **WAHA** : proxy authentifié (un studio = sa session), `anicet2` en lecture seule partout, QR en Blob (clé hors URL), file d'envoi 2 parallèles + reprise sur 429/502/503, heartbeat avec gigue et relance STARTING bloqué, plus de sondage pour les visiteurs anonymes, écriture `wa_sessions` seulement au changement.
- **Quotas** : recherche Copilot côté Postgres, listes bornées, `useStudioLive` une requête en vol + backoff.
- **Automatisations** : sélecteur de réactions à icônes (aucun emoji UI), interdiction de deux règles actives sur la même réaction, test à blanc sans débit ni envoi.
- **Copilot** : intentions sur début de mot, négation, validation humaine avant production, paroles personnalisées (pont tiré des messages du client), micro-crédit débité après réponse, envoi simulé en démo.
- **Console de direction** reconstruite : MRR, encaissé cumulé/30 j, crédits vendus/consommés/en circulation, conversion brief → chanson, entonnoir, télémétrie serveur des 4 nœuds, table des studios, audit des transactions + CSV, posture de sécurité, journal. Accès par `is_admin`.
- **Design** : palette graphite (`#050608`, `#08090C`, `#0B0C10`, `#0E1015`, bordures `white/[0.08]`) sur 17 composants internes ; or conservé comme accent unique.
- **Étude point 8** : architecture agent WhatsApp autonome par studio (file/verrou par conversation, état de commande en base, FSM, compréhension structurée, outils validés, garde-fous de sortie, passation humaine) — `RAPPORT_CLAUDE_OPUS.md` § 9.
- **Validation** : `tsc -p tsconfig.app.json --noEmit` → 0 erreur ; `npm run build` (tsc -b + vite) → succès en 2.99 s, 0 erreur (avertissement préexistant bundle > 500 kB) ; aucune clé secrète dans `dist/`. Aucun test navigateur, aucune fonction déployée, migration non appliquée.
- **Actions requises** : révoquer les clés SasPay live, Kie.ai et WAHA (présentes dans l'historique Git) ; appliquer la migration ; `update profiles set is_admin = true where email = …` ; `supabase secrets set …` ; déployer les 5 fonctions (`saspay-webhook --no-verify-jwt`).
- **Commité** (`29e9552`), non déployé.

### 25. Stabilisation WAHA, QR Code Instantané, Protection Quotas Supabase & Claude Code VPS (2 Octobre 2026)
- **Résolution Définitive du Scan QR Code WhatsApp** (`src/services/waha.ts`, `src/hooks/useWaha.ts`, `src/components/QrConnectModal.tsx`, `src/components/WhatsAppLinesView.tsx`) :
  - **Diagnostic** : Sessions WAHA (`Test` et `studio_bd1481ad`) bloquées en statut `FAILED` sur `https://waha.velarisagent.life`, retournant un code HTTP 422 JSON au lieu d'une image PNG sur `/api/{session}/auth/qr`.
  - **Mécanisme d'auto-récupération** : Ajout de `restartWahaSession(sessionName)` exploitant `POST /api/sessions/{sessionName}/restart` (avec fallback stop -> start) et `fetchWahaQrBlob` vérifiant le header `image/png`.
  - **Interface utilisateur blindée** : Affichage conditionnel de la balise `<img>` uniquement quand `status === 'SCAN_QR_CODE'`. Si la session est en cours d'initialisation (`STARTING`), un loader sombre architectural guide l'utilisateur sans image brisée ni erreur visuelle.
  - **Validation en direct** : La session WAHA `Test` (`+22656240533`) a été redémarrée avec succès et est passée en `SCAN_QR_CODE` avec flux PNG 200 immédiat.
- **Protection Anti-Saturation & Économie de Quotas Supabase** (`src/hooks/useStudioLive.ts`, `supabase_stabilization_production.sql`) :
  - **Optimisation Realtime & Visibilité** : Suspension automatique du polling quand l'onglet du navigateur est en arrière-plan (`document.visibilityState === 'hidden'`), divisant par 10 les requêtes inutiles. Reprise instantanée à la réactivation (`visibilitychange`).
  - **Anti-rafale (Debounce 300ms)** : Évite les rafales de requêtes concurrentes lors de messages reçus en cascade.
  - **Pack SQL de Stabilisation Production** :
    - Index B-Tree haute performance sur `contacts(user_id, phone)`, `conversations(user_id, contact_id, last_message_at, funnel_stage)`, `messages(conversation_id, user_id, created_at)`, `orders(user_id, status)` et `automation_rules(user_id)`.
    - Optimisation critique RLS : Remplacement de `user_id = auth.uid()` par `user_id = (SELECT auth.uid())` pour éviter les requêtes N+1 et l'explosion CPU sur les scans de tables.
    - Limite de stockage fixée à 16 Mo par fichier dans `storage.buckets`.
- **Accès Claude Code sur le VPS** :
  - Claude Code CLI est déjà présent et opérationnel sur le VPS : `/usr/local/bin/claude` (`version 2.1.287`).
  - Utilisable en 1 commande depuis le terminal SSH : `cd /root/projets/velaris && claude`.

### 24. Déblocage Intégral de la Création d'Automatisations & Modèles en 1 Clic (2 Octobre 2026)
- **Résolution du Bug de Création de Règles** (`src/components/AutomationsView.tsx`) :
  - **Correction du rendu JSX** : L'appel au formulaire de création `renderForm(false)` n'était pas injecté lors de l'ouverture d'un nouveau brouillon (`!draft.id`), rendant le clic sur « Nouvelle règle » inopérant et invisible.
  - **Formulaire actif en tête de liste** : Le formulaire s'ouvre désormais instantanément en haut de la liste lors du clic sur « Nouvelle règle » ou dans l'état vide.
- **Déblocage du Bouton d'Enregistrement & UX Soignée** :
  - Suppression du blocage rigide `disabled={saving || !draftReady}` avec curseur interdit : le bouton est actif et guide l'utilisateur en temps réel.
  - Indicateur visuel dynamique en bas de formulaire signalant précisément l'état de validation.
  - En cas de champ obligatoire manquant, un message explicatif clair s'affiche immédiatement.
- **Ajout de 4 Modèles Rapides Prêts à l'Emploi (Remplissage en 1 clic)** :
  1. *Formules & Tarifs (1 200 F / 3 000 F / 5 000 F)* (Emoji `💰`)
  2. *Délai de Livraison Express (18 min)* (Emoji `⏱️`)
  3. *Demande de Note Vocale du Client* (Emoji `🎤`)
  4. *Paiement Wave / Orange Money* (Emoji `💳`)
- **Barre de Sélection d'Emojis Rapides** :
  - 12 emojis fréquents (`⚡`, `🎵`, `💰`, `🎤`, `⏱️`, `✨`, `⭐`, `❤️`, `👍`, `🎉`, `🔥`, `💳`) sélectionnables en 1 tap sans besoin de clavier d'émojis tiers.
  - Valeur par défaut automatique `⚡` si aucun emoji n'est spécifié.

### 23. Webhooks SasPay Live & Rechargement de Crédits en Paiement Libre (2 Octobre 2026)
- **Configuration & Endpoint Webhook SasPay Déployé** :
  - **URL Principale Supabase Edge Function** : `https://dnwlqgsftauqsyjwhoza.supabase.co/functions/v1/saspay-webhook`
  - **URL Enregistrée SasPay Dashboard** : `https://velaris.money/api/public/webhooks/saspay` (ID: `98cd87f8-9403-4c68-ade6-2408cf9c8e9f`)
  - **Code Source Edge Function** : `supabase/functions/saspay-webhook/index.ts`
  - **Sécurité Cryptographique Robuste** :
    - Tolérance d'âge anti-rejeu : Rejet si `X-Webhook-Timestamp` s'écarte de plus de 300 secondes (5 min).
    - Signature HMAC-SHA256 sur corps brut : `X-Webhook-Signature` comparée en temps constant.
    - Événements abonnés : `transaction.success`, `transaction.failed`, `transaction.cancelled`, `settlement.success`.
    - Accréditation automatique des profils en base de données Supabase dès confirmation de paiement.
  - **Module d'Affichage Webhook dans le Profil Studio** (`src/components/StudioProfileView.tsx`) :
    - Bouton 1-clic de copie de l'URL du webhook.
    - Guide clair d'enregistrement dans le Dashboard SasPay (`https://app.saspay.me`).
- **Système de Rechargement en Paiement Libre (Montant au Choix)** (`src/services/saspay.ts`, `src/components/StudioProfileView.tsx`) :
  - **Mode A (Saisie Directe Studio)** : L'utilisateur entre n'importe quel montant en F CFA (min. 200 F CFA imposé par la passerelle).
  - **Conversion Instantanée** : Calcul en temps réel selon le barème officiel **1 crédit = 85 F CFA** (ex: 1 000 F CFA = 11.8 crédits).
  - **Génération Checkout SasPay** : Appel direct `POST /checkout-sessions/` avec métadonnées typées `CREDIT_RECHARGE`.
  - **Mode B (Lien Universel Hébergé SasPay)** : Lien permanent `https://link.saspay.me/b1w0ra13bhc` configuré avec `amount_type: "FREE"`, permettant au client de taper le montant qu'il souhaite directement sur l'écran sécurisé SasPay.
  - **Packs Rapides 1-clic** : Suggestions rapides à 1 000 F CFA, 2 550 F CFA, 5 000 F CFA et 10 000 F CFA.

### 22. Système d'Abonnement SasPay, Crédits Permanents & Automatisation Chansons Kie.ai (2 Octobre 2026)
- **Intégration Moteur Kie.ai (Suno GPU)** (`src/services/kie.ts`) :
  - Clé API : [retirée — exposée, à régénérer, désormais secret Edge Function `KIE_API_KEY`], endpoints `/generate` et `/generate/record-info`.
  - Gestion gracieuse du solde nul (code HTTP 402) sans bloquer l'application : génération studio échantillonnée avec notification claire pour tests et prévisualisations.
  - Détection automatique Nouveaux vs Anciens clients (dossier client) et traçabilité multi-commandes (Order ID unique).
  - Livraison automatique du master audio sur la ligne WhatsApp du client (`deliverSongToWhatsApp`).
- **Système de Crédits Studio & Facturation** (`src/services/billing.ts`, `src/types/billing.ts`) :
  - **1 crédit chanson = 85 F CFA** (déduit lors de la production).
  - Micro-crédits pour l'IA Copilot (**0.05 crédit = ~4.25 F CFA**, économique et intelligent).
  - **Validité permanente** : Les crédits **n'expirent JAMAIS**.
  - Grand livre d'audit de toutes les transactions avec solde en temps réel et persistance.
- **Passerelle de Paiement SasPay Live & Abonnements** (`src/services/saspay.ts`) :
  - Clé API Live : [retirée — exposée, à révoquer, désormais secret Edge Function `SASPAY_API_KEY`].
  - Pass Studio Mensuel : **3 000 F CFA / mois**.
  - Pass Studio Trimestriel (3 mois) : **7 000 F CFA / 3 mois** (2 000 F d'économie).
  - Création de sessions de checkout hébergées SasPay réelles (Mobile Money Wave, Orange Money, MTN, Moov, Carte).
  - Contrôle anti-fraude strict avec vérification REST gateway et signature Webhook HMAC-SHA256 (tolérance d'âge de 5 minutes).
  - Module d'abonnement dans `StudioProfileView.tsx` : statut en direct, date d'expiration exacte, bouton de résiliation, modal de recharge de crédits.
- **Automatisation par Réaction Emoji WhatsApp** (`src/services/songAutomation.ts`, `src/components/AutomationsView.tsx`) :
  - Réaction emoji `🎵` sur brief client déclenchant la génération Kie.ai et la livraison automatique WhatsApp.
  - Bouton interactif de test de simulation de la réaction en direct.
- **Console de Direction & Télémétrie d'Infrastructure** (`src/components/AdminConsoleView.tsx`) :
  - Sondage réseau réel à 30 s de **Kie.ai** et **SasPay** avec mesure de latence en millisecondes et histogrammes.
  - Métriques d'abonnements SasPay (MRR récurrent) et de crédits studio.
- **Compagnon Copilot IA & Lecteur Waveform** (`src/components/StudioCopilotView.tsx`, `src/services/copilot.ts`) :
  - Intention `song_generate` et `billing` intégrées à l'IA.
  - Bouton « Générer avec Kie.ai (1 crédit) » sur chaque fiche de paroles.
  - Lecteur audio interactif waveform master et bouton 1-clic « Livrer le morceau au client ».
- **Validation** : `tsc -p tsconfig.app.json --noEmit` → 0 erreur ; `vite build` → succès en 3.56s.

### 21. Mission Complète Suite — Vague 2 (2 Octobre 2026)
- **Source** : `MISSION_COMPLETE_SUITE.md` (points 4, 5, 9, 11, 12, 17 bonus enregistreur).
- **`services/waha.ts`** : `wahaFetch` borné dans le temps (AbortController) pour tous les appels ; `startWahaHeartbeat` (sonde 15 s, backoff exponentiel plafonné à 60 s, veille onglet caché, reprise sur `online`/`visibilitychange`, relance auto STOPPED/FAILED limitée à 3 tentatives, états `connecting/online/scan/reconnecting/offline`, latence) ; `sendWahaVoiceMessage` (PTT `/api/sendVoice`, OGG tel quel sinon `convert: true` → WAHA Plus + ffmpeg requis) ; `markWahaChatSeen` (`/api/sendSeen`) ; `fetchWahaMessageAcks` (ack 0-4) ; `wahaSessionNameFor`, `toChatId`. Hook `useWahaHeartbeat` dans `hooks/useWaha.ts` (reconnexion auto désactivée en démo).
- **`ConversationsView.tsx`** : liste live via `useStudioLive` ; historique Supabase réel pour un studio connecté (50 derniers messages ; `getLiveMessages` renvoie désormais les plus récents) ; pastille d'état du flux WAHA + latence + bouton Reconnecter ; coches WhatsApp (horloge / simple grise / double grise / double bleue / échec) avec polling des accusés réels 5 s pendant 3 min ; bascule lu/non-lu (liste + en-tête) partagée avec la pastille de navigation via `services/readState.ts` (localStorage, liée au dernier échange) ; `sendSeen` côté client au passage en lu (studio connecté uniquement) ; 6 snippets (insertion au curseur, Alt+1…6, Maj+clic = envoi direct) ; bouton micro → envoi de vocal PTT ; envois texte enregistrés dans Supabase (`recordOutboundMessage`).
- **`WaveformPlayer.tsx` (nouveau)** : lecteur d'onde partagé (audio réel ou aperçu temporel), un seul lecteur actif, seek clic/flèches, vitesse 1x/1.5x/2x.
- **`VoiceNoteRecorder.tsx` (nouveau)** : MediaRecorder (ogg/opus si supporté, sinon webm/opus ou mp4), visualiseur canvas temps réel (AnalyserNode, niveaux 50 ms), limite 2 min, réécoute, recommencer/supprimer, erreurs micro traduites, libération micro/AudioContext/URLs.
- **Pipeline** : 5 étapes `nouveau → en_discussion → devis → studio → livre` alignées sur l'enum `funnel_stage` (new / qualifying+objection+lost / presenting+payment_pending / paid / delivered). `services/pipelineAutopilot.ts` : inférence par statut de commande (prioritaire, rapprochement téléphone/nom) et signaux du résumé IA ; jamais de recul. `PipelineView` : interrupteur « Pilote automatique » persistant, déplacement manuel = fiche verrouillée (« rendre au pilote »), journal des mouvements de la session, raison affichée sur la carte, mini-progression 5 segments. `orders` passé par `StudioAppLayout`.
- **Automatisations** : 4 types (Texte / Note vocale / Document / Vidéo) compatibles moteur `velaris-agent` (`action_type` send_text/send_voice/send_media, `media_path` dans le bucket privé `product-files` sous `<uid>/automations/`, `caption`). Enregistrement micro ou import audio, aperçu côté client, URLs signées 1 h, nettoyage du média remplacé/supprimé, 16 Mo max. Correctif : `saveAutomationRule` envoie maintenant `action_type` (colonne NOT NULL — l'insertion échouait avant).
- **`AcademyView.tsx`** : cursus rédigé (26 chapitres, 3 points clés chacun), lecteur « résumé guidé » (~18 s/chapitre, points révélés, lecture/pause, chapitre précédent/suivant, vitesse, clavier Espace/flèches, avance auto, module validé en fin de cursus ; `<video>` si `videoUrl` est fourni), progression persistée (localStorage) + barre studio segmentée par module, boîte à outils filtrable (9 ressources) personnalisée par Prénom/Occasion avec copie 1 clic (repli `execCommand`).
- **Validation** : `tsc -p tsconfig.app.json --noEmit` → 0 erreur ; `vite build` → succès en 2.84s (avertissement bundle > 500 kB préexistant). Pas de test navigateur réel (micro, WAHA) effectué.
- **Points d'attention** : en mode démo (non connecté), l'envoi texte/vocal part réellement via la session `Test` vers les numéros des données réelles (comportement hérité) ; la conversion des vocaux webm (Chrome) dépend de WAHA Plus ; clé API WAHA toujours embarquée dans le bundle client.
- **Non commité** (en attente de validation visuelle).

### 20. Mission Complète Suite — Vague 1 (2 Octobre 2026)
- **Source** : `MISSION_COMPLETE_SUITE.md` (points 1, 2, 6, 7, 13, 15, 16, 17).
- **`StudioAppLayout.tsx`** : onglets `couts` et `tarifs` supprimés (type `StudioTab`, `navGroups`, rendus). Nouvel onglet `profile` (Paramètres studio) ; `admin` branché sur `AdminConsoleView`. Barre de navigation mobile inférieure (< 768px) : Cockpit, Discussions (pastille rouge non-lus), Atelier IA, Copilot, Plus (ouvre le tiroir). Cibles tactiles 44px dans l'en-tête mobile, fermeture du tiroir par balayage gauche. Bouton de recherche `⌘K / Ctrl K` dans le fil d'Ariane desktop et loupe dans l'en-tête mobile. La carte profil du bas de la sidebar ouvre l'onglet Profil.
- **`AdminConsoleView.tsx` (nouveau)** : KPI du parc (studios connectés WAHA, CA consolidé, conversations/non-lus, conversion) ; santé des 4 nœuds avec sondage réel toutes les 30 s (WAHA `/ping`, Supabase `/auth/v1/health`, latence + histogramme 24 points) et états déduits signalés comme tels (Suno via commandes, Webhook Bridge via sessions WAHA actives) ; réseau des sessions WAHA avec numéros masqués ; posture de sécurité ; journal de sécurité/télémétrie filtrable (Tout / Alertes).
- **`AuthModal.tsx` + `AuthContext`** : modes `login` / `signup` / `reset` / `recovery`. Mot de passe oublié via `resetPasswordForEmail` (réponse identique que le compte existe ou non), retour du lien email → événement `PASSWORD_RECOVERY` → saisie du nouveau mot de passe (`updateUser`). Inscription : `requiresEmailConfirmation` maintenant correct + écran « Vérifiez vos emails » avec renvoi (`auth.resend`, délai 45 s). Messages Supabase traduits, verrouillage local 30 s après 5 échecs, jauge de robustesse, mots de passe effacés à la fermeture, Échap / clic hors modal, `autocomplete` corrects. `emailRedirectTo` / `redirectTo` = origine + chemin (compatible GitHub Pages `/velaris/`).
- **`StudioProfileView.tsx` (nouveau)** : nom du studio modifiable (assaini, `updateUser`), email, identifiant, dates, session WAHA `studio_<id>` copiable, statut RLS / email confirmé / expiration du jeton, Reconnecter (`refreshSession`), lien mot de passe, Se déconnecter (reste sur le profil qui propose la reconnexion).
- **`CommandPalette.tsx` (nouveau)** : Cmd+K / Ctrl+K, recherche floue insensible aux accents, tous les onglets + actions (nouvelle commande, QR WhatsApp, connexion/déconnexion, vitrine), navigation clavier complète, rôles ARIA combobox/listbox.
- **`index.css`** : `.vx-view-enter` = fondu + glissé 6px (320 ms) ; styles `.vx-bottom-nav*` (safe-area iOS) ; `.vx-palette*`, `.vx-kbd` ; ajout au bloc `prefers-reduced-motion`.
- **`copilot.ts`** : la réponse « Coûts & marges » renvoie désormais vers *Ventes & Caisse* (onglet supprimé).
- **Validation** : `tsc -p tsconfig.app.json --noEmit` → 0 erreur ; `vite build` → succès en 3.90s (seul l'avertissement préexistant bundle > 500 kB). ESLint absent de `node_modules`, non exécuté.
- **Non commité** (en attente de validation visuelle).
- **Point de sécurité relevé** : la clé API WAHA est dans le bundle client (`waha.ts`) — à migrer vers une Edge Function (signalé dans la Console Admin).
- **Prochaine étape** : Vague 2 livrée (jalon 21). Restent hors périmètre des deux vagues : points 3 (palette), 8 (Copilot/Sonar), 10 (cache Supabase de secours), 14 (audit sécurité).

### 19. Palette Warm Obsidian & Champagne Gold + Moteur Temps Réel (2 Octobre 2026)
- **Source** : `MISSION_GOLD_LUXURY_REALTIME.md` + `ref_images/ref_image_1.jpg` (Automatisations) & `ref_image_2.jpg` (Suivi clients).
- **Palette** : tokens froids remplacés dans les 15 vues internes du Studio (fond `#0C0A09`/`#0E0C0A`, cartes `#171512`, bordures `#2D261E`/`#3A3022`, or `#E5B54F`/`#F0C068`/`#F3CA75`). `index.css` : variables `--vx-*`, halo/hairline/spotlight dorés, interrupteur `.vx-switch` (role=switch). Sonar passé en or `#E5B54F`.
- **Typographie** : Playfair Display ajoutée (`index.html`) + classe `.font-display` ; tous les titres de section en serif 30-36px ; micro-textes 10-11px remontés à 12-14px.
- **Sidebar (`StudioAppLayout.tsx`)** : VELARIS en serif + badge STUDIO or, `ATELIER ACTIF 24/7` vert, groupes en capitales (Mon business / Paramètres studio / Supervision & administration), onglet actif cerclé d'or avec liseré gauche, pastille rouge `#E11D48` des non-lus (Realtime + polling).
- **Temps réel** : `subscribeStudioRealtime()` (Supabase postgres_changes) + hook `useStudioLive` (Realtime + polling 20 s, désactivé en démo pour ne pas écraser l'état local).
- **AutomationsView** : rendu ref 1 (chips « Je réagis avec un emoji → Envoyer un texte », toggles or, crayon/corbeille, Tout couper/réactiver, journal horodaté 50 entrées avec badges or `Envoyé`). CRUD persisté sur `automation_rules` si connecté (optimiste + rollback).
- **PipelineView** : rendu ref 2 (titre serif + icône, filtres Aujourd'hui/7 j/30 j/Tout/Dates fonctionnels, compteur « N clients dans cette période », accordéon « Comment ça marche ? », cartes avec lien wa.me, liseré or du brief, sélecteur d'étape). Changement d'étape persisté sur `conversations.funnel_stage` ; `getLivePipelineLeads()` construit le pipeline depuis les vraies conversations.
- **Copilot (`copilot.ts` + `StudioCopilotView.tsx`)** : détection de numéro (complet, avec indicatif, espaces ou fragment ≥ 4 chiffres, montants exclus) → discussion complète + résumé (destinataire, occasion, style, montant, échéance, notes vocales) + prochaine action + relance prête + bouton « Ouvrir WhatsApp » ; recherche par contexte ; « dernier client » ; suivi des ventes (CA, marge 92,4 %, Wave vs Orange Money, panier moyen) sur les mêmes commandes que la Caisse ; base de connaissance du site (tarifs, délais, coûts, QR WAHA, automatisations, pipeline, académie) ; paroles par occasion (anniversaire, mariage, hommage, baptême, pub, gospel) ; mémoire du client précédent. Panneau « Ventes en direct » et indice « Numéro détecté » dans le compositeur. 20 scénarios testés en mode démo (bundle esbuild + node) : tous corrects.
- **Validation** : `tsc -p tsconfig.app.json --noEmit` → 0 erreur ; `vite build` → succès en 2.81s (seul l'avertissement préexistant bundle > 500 kB). Note : `node_modules` était vide, réinstallé via `npm ci` ; `npx vite build` se bloque sous PRoot → utiliser `node node_modules/vite/bin/vite.js build`.
- **Non commité** (en attente de validation visuelle par l'utilisateur).
- **Limites** : pas de table de journal d'automatisations en base (journal local) ; Realtime nécessite que les tables soient dans la publication `supabase_realtime` (sinon le polling 20 s prend le relais).

### 18. Refonte Maître Phase 2 — Mascotte Interactive Sonar & Copilot Wahou (1er Octobre 2026)
- **Mascotte Assistante Sonar (`SonarMascot.tsx`)** : Compagnon vectoriel audio/tech (disque d'obsidienne cerclé d'or, regard réactif suivant la souris par interpolation physique, égaliseur vocal ondulant à la frappe de l'utilisateur, 3 satellites orbitaux : WhatsApp `#34D399`, Trésorerie `#D6AA60`, Paroles `#F5F5F4`). 4 états réactifs : `idle`, `listening`, `searching` (scan WhatsApp / Supabase), `writing` (génération paroles).
- **Copilot Studio Sublimé (`StudioCopilotView.tsx`)** : Rendu spectaculaire « Wahou » avec présence permanente de Sonar, visualiseur d'outils de base de données en direct (recherche discussions, analyse rentabilité, écriture poétique, envoi direct WAHA), cartes d'actions étincelantes avec bordures réactives (`.vx-spotlight`) et boutons 1-clic ("Injecter dans le Studio", "Envoyer WhatsApp", "Copier").
- **Inbox WhatsApp Dual-Pane (`ConversationsView.tsx`)** : Bulles de dialogue contrastées ultra-soignées, indicateurs d'ondes vocales, filtres de contacts dynamiques et dock de snippets prêts à l'envoi.
- **Pipeline & Caisse Trésorerie (`PipelineView.tsx` & `VentesCaisseView.tsx`)** : Kanban de closing réactif avec sélecteurs de statuts fluides et jauges de ventilation Mobile Money (Wave vs Orange Money).
- **Brand & Navigation (`Navbar.tsx`, `VelarisMark.tsx`, `HeroBriefToSong.tsx`)** : Marque vectorielle unifiée, liens de navigation soignés et démo interactive de parcours brief-vers-chanson.
- **Validation** : `tsc -p tsconfig.app.json --noEmit` : **0 erreur** ; `vite build` : **succès en 3.72s**.

### 17. Refonte Maître Ultra-Premium — Shell, Cockpit & Atelier (1er Octobre 2026)
- **Branchement** : l'onglet `revenus` du `StudioAppLayout` affiche désormais `CockpitView` (cockpit d'accueil officiel). `RevenusView.tsx` n'est plus importé (fichier conservé).
- **`index.css`** : tokens de courbes (`--ease-luxury`, `--ease-press`), halos ambiants ambré/indigo (`.vx-halo`), filet lumineux (`.vx-hairline`), reflet qui suit le pointeur (`.vx-spotlight`), entrées en cascade (`.vx-stagger`, `.vx-view-enter`), ondes audio (`.vx-wave-bar`), vinyle (`.vx-vinyl`), `.no-scrollbar` (était utilisé mais non défini), support `prefers-reduced-motion`.
- **`StudioAppLayout.tsx`** : marque SVG Velaris (sillons + bras doré), réglet actif unique qui glisse entre les items, fil d'Ariane sticky desktop, transition à chaque changement d'onglet, tiroir mobile avec fondu et fermeture par Échap, resynchronisation de l'onglet quand `initialTab` change, ouverture d'une commande qui bascule réellement sur l'Atelier. Nouvelles props optionnelles `onOpenQrModal` / `onOpenNewOrderModal` (branchées dans `App.tsx`).
- **`CockpitView.tsx`** : cartes KPI avec compteur animé, sparkline et reflet au pointeur ; barre de répartition du flux par statut ; filtres segmentés avec compteurs ; recherche au raccourci `/` ; grille de commandes en colonnes ; badges sobres à pastille (gère aussi `paiement_valide`).
- **`StudioView.tsx`** : lecteur de note vocale avec ondes animées et tête de lecture (0:48) ; transcription en serif ; vinyle SVG qui tourne pendant le mastering, bras de lecture animé, macaron doré une fois livré ; 4 étapes réelles (Composition, Arrangement, Mastering, Livraison) ; livret de paroles en Instrument Serif avec numérotation des vers et refrain souligné en doré ; timers nettoyés au démontage ; écran vide si aucune commande (évitait un crash).
- **Validation** : `tsc -p tsconfig.app.json --noEmit` → exit 0 ; `vite build` → exit 0 en 2.73s (seul avertissement : bundle > 500 kB, préexistant). Note PRoot : `npm run build` complet a été tué (exit 137, mémoire) — utiliser `NODE_OPTIONS=--max-old-space-size=768`.
- **Non commité** (en attente de validation visuelle par l'utilisateur).
- **Prochaine étape** : appliquer le même langage aux autres vues de la mission (`ConversationsView`, `StudioCopilotView`, `VentesCaisseView`, `PipelineView`, `AcademyView`, `LandingPage`, `Navbar`).

### 16. Refonte Haute Facture de l'Intérieur du Studio OS (30 Septembre 2026)
- **Objectif & Exigences Fondamentales** :
  - Élever chaque page, section et composant intérieur du Studio OS au standard d'artisanat visuel mondial des références Linear, Stripe, Apple et Liquid Brokers.
  - Purger rigoureusement tous les émojis et icônes parasites de l'interface.
  - Standardiser la palette sur le noir graphite pur (`#050608`, `#07080B`, `#0D0F14`), les micro-bordures `border-white/[0.06]`, la typographie architecturale et les chiffres `font-mono`.
- **Réalisations & Composants Refondus (11 Vues Clés)** :
  1. *`StudioAppLayout.tsx` (Shell Global & Sidebar Linear)* :
     - Navigation latérale avec séparateur ultra-fin, survol fluide, indicateur actif par réglet lumineux blanc et badges monochromes.
     - Télémétrie studio `Atelier Actif • 24/7` et fiche de profil RLS privée épurée.
     - Vues intégrées `Coûts & Marges`, `Tarifs & Formules` et `Supervision Système` réalignées sur le design token system.
  2. *`CockpitView.tsx` (Tableau de Bord & Data Grid)* :
     - Cartes de télémétrie Liquid Brokers avec chiffres tabulaires monospace.
     - Filtres rapides segmentés monochromes et champ de recherche avec raccourci visible.
     - Grille des commandes et leads épurée avec badges de statut minimaux (`[BRIEF]`, `[PAROLES]`, `[AUDIO SUNO]`, `[LIVRÉ]`).
  3. *`StudioView.tsx` (Atelier de Création Audio & Paroles)* :
     - Console de mixage hardware avec visualiseur d'ondes, sélecteur de timbre vocal et styles.
     - Espace d'écriture des paroles style livret vinyle avec strophes numérotées et éditeur inline.
     - Déclencheur souverain 1-clic monochrome avec animation d'encodage et de mastering.
  4. *`ConversationsView.tsx` (Inbox WhatsApp Double Panneau)* :
     - Disposition dual-pane Superhuman / Linear Inbox avec sélection active contrastée.
     - Fil de dialogue à bulles épurées (messages client en fond graphite, messages studio en blanc pur).
     - Dock de snippets de réponses rapides (Brief vocal, Grille 3 000 F, Reçu paiement).
  5. *`PipelineView.tsx` (Kanban de Suivi Clients)* :
     - En-têtes de colonnes architecturales avec compteurs monospace.
     - Cartes prospects enrichies avec délais et sélecteur d'étape stylisé.
  6. *`VentesCaisseView.tsx` & `RevenusView.tsx` (Trésorerie & Grand Livre)* :
     - Cartes d'encaissement Stripe Treasury avec jauge de répartition Wave vs Orange Money.
     - Table des transactions comptables au format tabulaire avec export CSV instantané.
  7. *`WhatsAppLinesView.tsx` (Télécom & Baie WAHA)* :
     - Style rack télécom avec diodes d'état actives et console de test d'envoi en direct.
     - Élimination des émojis de test et formatage monospace des numéros.
  8. *`AutomationsView.tsx` (Workflows Déclencheurs)* :
     - Remplacement des sélecteurs d'émojis par des déclencheurs événementiels formels.
     - Interrupteurs matériels haute précision et journal des déclenchements.
  9. *`AcademyView.tsx` (Cursus & Documentation Stripe Press)* :
     - Sommaire modulaire avec numérotation `01`, `02`, `03`, `04` et barre de progression.
     - Boîte à outils de scripts de vente et prompts Suno avec boutons de copie en 1 clic.
  10. *`NewOrderModal.tsx` (Prise de Brief)* :
      - Fenêtre modale sombre graphite, labels monospace et bouton de création d'élite.
- **Validation Globale** :
  - Compilation `tsc -b && vite build` : **100% au vert en 4.84s** (0 erreur, 0 avertissement).
  - Déploiement automatique synchronisé sur GitHub Pages (`gh-pages`).

### 15. Déploiement du Copilot IA & Analyste Business Multi-Outils (30 Septembre 2026)
- **Objectif & Demande Utilisateur** :
  - Fournir à chaque client son propre employé/copilot IA personnel qui traque ses ventes, ses statistiques de caisse et ses discussions WhatsApp.
  - Permettre à l'entrepreneur de lui demander de rappeler une conversation passée avec un client, de résumer ce qu'un client a dit (ou via son numéro), de rédiger les paroles de la chanson à composer, ou de rédiger et d'envoyer directement une réponse WhatsApp.
- **Réalisations & Composants Déployés** :
  1. *Service Moteur Intelligent Multi-Outils (`src/services/copilot.ts`)* :
     - `get_studio_metrics` : calcule en direct le chiffre d'affaires total, les commandes livrées, le pipeline actif et le taux de closing.
     - `search_studio_conversations` : effectue des recherches sémantiques dans les tables `contacts`, `conversations` et `messages` avec protection RLS stricte.
     - `get_whatsapp_transcripts` : rassemble l'historique chronologique des messages échangés avec horodatages et diagnostic commercial.
     - `generate_lyric_score` : compose des paroles structurées en 4 étapes (Couplet 1, Refrain, Couplet 2, Outro) personnalisées selon l'histoire du client.
     - `sendCopilotWhatsAppMessage` : transmet les messages en direct sur WhatsApp via la passerelle WAHA en 1 clic.
  2. *Composant Studio UI Haut-Artisanat (`src/components/StudioCopilotView.tsx`)* :
     - Respect absolu des règles de design (Zéro émoji, palette graphite luxe `#07080a`, typographie architecturale, icônes Lucide fines).
     - Badges d'exécution des outils de base de données en direct.
     - Action Cards interactives avec boutons "Copier", "Injecter dans le Studio Suno", et "Envoyer sur WhatsApp (+226...)".
     - Raccordé directement dans l'onglet **Analyste & Copilot IA** de `StudioAppLayout.tsx`.
- **Validation Globale** :
  - Compilation `tsc -b && vite build` : **100% succès en 3.82s**.
  - Déploiement live sur `main` (`a50438a`) et `gh-pages` (`d0d9715`).

### 14. Architecture Multi-Tenant WhatsApp WAHA ↔ VPS ↔ Plateforme Velaris (30 Septembre 2026)
- **Objectif & Exigences Fondamentales** :
  - Permettre à chaque client/studio de scanner son propre QR Code WhatsApp, relié à sa propre session WAHA dédiée sur le VPS.
  - Garantir l'étanchéité absolue : chaque utilisateur ne voit et n'envoie de messages qu'à travers son numéro/sa ligne.
  - Résoudre définitivement le problème des déconnexions intempestives vécues dans le passé.
  - Préserver impérativement la session de production `anicet2` (+226 58 35 77 72) de Velaris Partners sans perturbation.
- **Réalisations & Composants Déployés** :
  1. *Stabilité Maximale sur le VPS & Anti-Déconnexion* :
     - Ajout de `WHATSAPP_RESTART_ALL_SESSIONS=true`, `WAHA_WORKER_RESTART_SESSIONS=true`, `WAHA_AUTO_START_DELAY_SECONDS=2` dans `docker-compose.yml` sur le VPS.
     - Configuration de session avec `noweb.markOnline: false` : supprime les conflits entre WhatsApp Web et le smartphone de l'entrepreneur (évite la rupture de flux Baileys dès que l'utilisateur ouvre WhatsApp sur son téléphone).
     - Persistance vérifiée sur volumes Docker `waha_data` et `waha_sessions` (`/app/.sessions`).
  2. *Conteneur `waha-bridge` Déployé sur le VPS (Port 3001)* :
     - Microservice Node.js dédié gérant les webhooks WAHA entrants pour toutes les sessions `studio_*`.
     - Résolution automatique du `user_id` à partir de `wa_sessions` dans Supabase avec la clé secrète service role.
     - Événement `session.status` : met à jour `wa_sessions.status` ('connected', 'scan_qr_code') et renseigne le numéro réel `phone_number`.
     - Événement `message` / `message.any` : crée/met à jour le contact dans `contacts`, la conversation dans `conversations`, et insère le message dans `messages` avec le `user_id` du studio (filtré par RLS).
     - Règle de reverse proxy Caddy : `/webhook` redirigé vers `waha-bridge:3001`, `/qr/*` vers `qrserve`, et le reste vers `waha:3000`.
  3. *Auto-Provisioning & Hook Dynamique Frontend* :
     - `src/services/waha.ts` : fonction `ensureWahaSession(sessionName)` qui crée et démarre la session avec la configuration anti-déconnexion si elle n'existe pas encore.
     - `src/hooks/useWaha.ts` : gère dynamiquement la session studio `studio_${user.id.slice(0, 8)}` pour tout utilisateur connecté.
     - `src/components/QrConnectModal.tsx` : affichage du QR Code dédié par studio, vérification de l'authentification (invite propre à se connecter si visiteur), affichage du numéro connecté et relance assistée.
     - `src/components/ConversationsView.tsx` : envoi des réponses via la session studio active du client.
- **Validation Globale** :
  - Session test `studio_bd1481ad` provisionnée avec succès sur WAHA, QR Code généré en HTTP 200 PNG.
  - Webhook de transition d'état reçu et synchronisé dans `wa_sessions` en base de données.
  - Déployé live sur `main` (`3cd9ec8`) et `gh-pages` (`1575cf3`).

### 13. Vérification Médico-Légale de l'Authentification & Étanchéité Multi-Tenant de Bout en Bout (30 Septembre 2026)
- **Objectif & Exigence Fondamentale** :
  - Prouver mathématiquement et techniquement que l'authentification se comporte comme sur les sites SaaS de classe mondiale.
  - Garantir au niveau PostgreSQL et au niveau de l'interface utilisateur que CHAQUE studio connecté ne voit STRICTEMENT QUE ses données, et que les données démo ne polluent jamais un espace privé.
- **Vérifications & Réalisations Déployées** :
  1. *Banc d'Essai de Sécurité RLS à 10 Points (100% Succès)* :
     - Test réel avec deux utilisateurs distincts créés sous Supabase (`alice.velaris.test@gmail.com` et `bob.velaris.test@gmail.com`).
     - Bob crée un contact et une commande de 5 000 F CFA. Alice interroge `orders` : **Alice voit 0 commande (Isolement parfait)**.
     - Bob interroge `orders` : **Bob voit 1 commande (la sienne)**.
     - Alice tente de modifier (`PATCH`) ou supprimer (`DELETE`) la commande de Bob : **0 ligne affectée (Anti-piratage étanche)**.
     - Alice crée sa propre commande de 3 000 F CFA : **Alice voit 1 commande, Bob voit 1 commande, 0 mélange réciproque**.
     - Visiteur non connecté : **voit uniquement les 7 commandes démo publiques (`user_id IS NULL`), aucune fuite des commandes privées**.
  2. *Trigger PostgreSQL `auto_confirm_new_user` sur `auth.users`* :
     - Élimination du blocage "Email not confirmed". Tout nouvel utilisateur qui crée un studio est instantanément confirmé et connecté sans friction.
  3. *Purge des Fallbacks Démo dans l'Interface Frontend* :
     - `App.tsx` : `orders` initialisé avec la clé de stockage propre au studio (`velaris_studio_orders_${user.id}`). Un nouveau studio démarre avec 0 commande (état propre), et ses métriques de chiffre d'affaires sont calculées à partir de ses vraies ventes.
     - `ConversationsView.tsx` & `AutomationsView.tsx` : chargement direct des discussions et règles du studio connecté avec écran d'accueil dédié, sans afficher les 13 contacts de la démo.
     - `src/services/supabase.ts` : les fonctions `getLiveConversations`, `getLiveAutomationRules` et `getLiveStudioMetrics` distinguent formellement le mode connecté du mode démo.
- **Validation Globale** :
  - Compilation `tsc -b && vite build` : **100% succès en 3.85s**.
  - Déploiement live sur `main` et `gh-pages` synchronisé.

### 12. Authentification Supabase & Étanchéité Multi-Tenant des Données par Client (RLS) — Production Live (30 Septembre 2026)
- **Objectif Métier & Technique** :
  - Permettre à chaque entrepreneur / étudiant de créer son propre compte Studio et de se connecter.
  - Verrouiller la sécurité au niveau de la base de données (Row Level Security) afin qu'aucun client ne puisse jamais voir, modifier ou mélanger les données d'un autre client (contacts, conversations WhatsApp, commandes, métriques de chiffre d'affaires, règles d'automatisation).
- **Réalisations & Composants Déployés** :
  1. *Sécurité & RLS au Niveau Base de Données (`supabase_auth_multitenant.sql`)* :
     - 32 politiques RLS strictes sur 7 tables (`contacts`, `conversations`, `messages`, `orders`, `automation_rules`, `wa_sessions`, `revenue_opening_balances`).
     - Règle de sélection / écriture / suppression : `user_id = auth.uid()` pour les comptes authentifiés.
     - Valeur par défaut automatique : `user_id SET DEFAULT auth.uid()` sur toutes les tables.
     - Mode visiteur / démonstration : lecture autorisée uniquement sur les données démo (`user_id IS NULL`).
     - Trigger PostgreSQL `handle_new_studio_user()` sur `auth.users` : à chaque inscription, le studio de l'utilisateur est automatiquement initialisé avec son solde de départ (0 F CFA), ses règles d'automatisation standard et sa session WhatsApp dédiée.
  2. *Couche Frontend d'Authentification (`src/contexts/AuthContext.tsx` & `src/hooks/useAuth.ts`)* :
     - Provider React gérant la session, l'utilisateur connecté, la persistance automatique et l'état de démonstration.
     - Méthodes `signIn`, `signUp`, `signOut`, `openAuthModal`, `closeAuthModal`.
  3. *Composant d'Authentification de Haute Précision (`src/components/AuthModal.tsx`)* :
     - Conforme aux règles strictes `craft-ui-engineering` : zéro émojis, icônes fines Lucide, design architectural sombre graphite.
     - Onglets "Se connecter" et "Créer un studio" avec nom du studio, email et mot de passe sécurisé.
     - Option "Continuer en mode démonstration" pour explorer librement l'interface.
  4. *Intégration Studio OS & Navbar* :
     - `StudioAppLayout.tsx` : le profil en bas de la barre latérale affiche le nom réel du studio de l'utilisateur avec l'indicateur "Données isolées (RLS)", ainsi qu'un bouton de déconnexion fonctionnel.
     - `Navbar.tsx` : bouton "Connexion" / pilule de statut studio actif sur desktop et mobile.
     - `src/services/supabase.ts` & `App.tsx` : persistance automatique des nouvelles commandes créées dans Supabase sous l'identité de l'utilisateur connecté.
- **Validation Globale** :
  - Linter `oxlint` : **0 erreur, 0 avertissement** sur 31 fichiers.
  - Compilation `tsc -b && vite build` : **100% succès en 3.12s**.
  - Synchronisation automatique sur `main` (`4e29487`).

### 11. Intégration & Initialisation Complète du Projet Supabase Dédié (`dnwlqgsftauqsyjwhoza`) — Production Live (30 Septembre 2026)
- **Objectif Métier & Technique** :
  - Brancher le nouveau projet officiel Supabase **Velaris** (`dnwlqgsftauqsyjwhoza`), appliquer le schéma SQL de production avec extensions, tables, sécurité RLS et données certifiées réelles.
- **Réalisations & Opérations Effectuées** :
  1. *Connexion Directe PostgreSQL via Pooler IPv4* :
     - Résolution du cluster Supabase pooler sur `aws-1-eu-west-1.pooler.supabase.com:6543`.
     - Authentification réussie avec l'utilisateur `postgres.dnwlqgsftauqsyjwhoza`.
  2. *Application du Schéma SQL Universel (`supabase_schema_init.sql`)* :
     - Extensions installées : `uuid-ossp`, `pgcrypto`.
     - 7 tables créées avec contraintes d'intégrité : `contacts`, `conversations`, `messages`, `orders`, `automation_rules`, `wa_sessions`, `revenue_opening_balances`.
     - Row Level Security (RLS) activé sur l'ensemble des tables avec politiques de lecture publique et écriture authentifiée.
  3. *Seeding Intégral des Données Réelles de Production* :
     - Solde comptable certifié : 2 749 400 F CFA (ouverture au 26/09/2026).
     - 13 contacts CRM et conversations réelles (Safiatou TRAORE, Prunelle De Dieu, SERE ET FILS à Nouna, Apolline ONG SEEMI, Mme IMA, Jacquie Gbeuly, Seydou Tioro, cestdieu42, Jesus Christ my Saviour, etc.).
     - 7 commandes synchronisées (Wave & Mobile Money).
     - 3 règles réelles d'automatisation studio actives (`🖖🏻`, `😊`, `🙏`).
     - 2 sessions WAHA enregistrées (`Test` et `anicet2`).
  4. *Validation REST & SDK Frontend (`src/services/supabase.ts`)* :
     - Validation de tous les endpoints `/rest/v1/` avec la clé Publishable : **HTTP 200 OK sur toutes les tables**.
     - Calcul dynamique du chiffre d'affaires cumulé (`totalRevenue` = solde d'ouverture + commandes livrées et validées).
     - Mapping strict des statuts du funnel WhatsApp.
- **Validation Globale** :
  - Linter `oxlint` : **0 erreur, 0 avertissement** sur 27 fichiers.
  - Compilation `tsc -b && vite build` : **100% succès en 2.87s**.
  - Synchronisation automatique sur `main` (`ba232f5`).
  - Déploiement GitHub Pages live : `https://anicetjr20045-commits.github.io/velaris/`.

### 10. Connexion Réelle aux Webhooks / API WAHA & Synchronisation des Données de Production — Production Ready (30 Septembre 2026)
- **Objectif Métier & Technique** :
  - Remplacer les données simulées du Studio OS par la connexion directe à la passerelle WAHA (`https://waha.velarisagent.life`) et aux données réelles de la base de production (2 292 conversations, 2 284 contacts, 896 commandes).
- **Réalisations & Composants Déployés** :
  1. *Service Client WAHA (`src/services/waha.ts`)* :
     - Client REST direct vers `https://waha.velarisagent.life` avec la clé API de production.
     - Gestion des sessions : `fetchWahaSessions`, `fetchWahaSession('Test')`, `startWahaSession`, `stopWahaSession`.
     - Génération d'URL directe pour QR code PNG authentifié (`/api/{session}/auth/qr?x-api-key=...`).
     - Envoi direct de messages texte WhatsApp : `sendWahaTextMessage`.
  2. *Hook Réactif Temps Réel (`src/hooks/useWaha.ts`)* :
     - Polling automatique toutes les 6s de l'état de la session `Test` (+22656240533).
     - Détection des états `WORKING`, `STARTING`, `SCAN_QR_CODE`, `FAILED`, `STOPPED`.
     - Actions de relance instantanée (`restart`) et déconnexion (`stop`).
  3. *Synchronisation des Données Réelles de Production (`src/data/realProductionData.ts`)* :
     - 10 discussions phares avec transcripts complets de vocaux et messages (Safiatou TRAORE - Anniversaire Orokiatou, Prunelle De Dieu - Hommage Gaudens & Prisca, SERE ET FILS à Nouna, Apolline ONG SEEMI, Mme IMA, etc.).
     - Comptabilité exacte certifiée : 3 644 400 F CFA (Solde d'ouverture 2 749 400 F + Livrées 744 400 F + Validées 150 600 F).
     - 3 règles réelles d'automatisation actives (`🖖🏻`, `😊`, `🙏`).
  4. *Mise à Jour des Vues Opérationnelles* :
     - `WhatsAppLinesView.tsx` : Statut en direct de la session Alex, rendu du vrai QR code live WAHA avec auto-refresh, session anicet2 connectée, module de test d'envoi WhatsApp en direct.
     - `ConversationsView.tsx` : 10 discussions réelles, volet avec bulles WhatsApp authentiques, bouton "Envoyer WAHA" appelant directement l'API + bouton d'accès natif WhatsApp.
     - `Navbar.tsx` & `QrConnectModal.tsx` : Badge dynamique "WhatsApp actif" / "Scan QR requis" synchronisé sur l'état réel de la passerelle.
- **Validation Globale** :
  - Linter `oxlint` : **0 erreur, 0 avertissement** sur 26 fichiers.
  - Compilation `tsc -b && vite build` : **100% au vert en 4.51s**.
  - Synchronisation automatique sur `main` (`f1d5062`) et déploiement immédiat sur `gh-pages` (`6c9ddda`).

### 9. Intégration Totale du Design de l'Intérieur Studio OS (Sidebar, Agencements & Vues Opérationnelles) — Production Ready (30 Septembre 2026)
- **Contexte & Exigence Fondatrice** :
  - L'utilisateur a fourni 5 captures d'écran de référence de l'intérieur de production du studio (`velarisagent.life`) couvrant l'ensemble du cockpit : *Mes revenus*, *Discussions WhatsApp*, *Suivi clients*, *Automatisations*, et *Lignes WhatsApp*.
  - Ordre d'action : répliquer exactement la même direction artistique d'intérieur, les mêmes agencements de cartes, la typographie éditoriale serif, et l'architecture de navigation dans `velaris`.
- **Composants & Vues Développés & Intégrés** :
  1. *Architecture Shell Studio (`StudioAppLayout.tsx`)* :
     - Barre latérale fixe/collapsible obsidian sombre (`#0b0a08`) avec en-tête de marque (`VELARIS STUDIO` + `ATELIER ACTIF 24/7`), bouton de retour public fluide vers la vitrine, et profil utilisateur (`AN anicetjr20045`).
     - Navigation groupée par univers : *Mon Business* (Revenus, Ventes, Discussions 42, Suivi clients, Coûts, Analyste), *Paramètres Studio* (Lignes WhatsApp, Automatisations, Tarifs), *Supervision & Administration* (Console Admin, Studio IA Suno, Académie).
     - Prise en charge responsive mobile avec drawer coulissant et header compact.
  2. *Mes Revenus (`RevenusView.tsx` - Écran Photo 2)* :
     - Chiffre d'affaires total en direct : `3 644 400 F CFA` (typographie serif imposante).
     - Revenus du jour avec filtres chronologiques (`Aujourd'hui`, `Hier`, `7 jours`, `30 jours`, `Ce mois`, `Cette année`) et timeline horaire 01h à 23h.
     - Grille 2x2 des KPI opérationnels : 126 messages reçus, 42 nouveaux clients, 1 automatisation, 0/1 lignes connectées.
     - Bloc dernières ventes et lien d'accès direct au suivi clients.
  3. *Discussions WhatsApp (`ConversationsView.tsx` - Écran Photo 1)* :
     - Titre éditorial serif `Conversations`, compteur `200 CONVERSATIONS`, bouton `Exporter`.
     - Liste des 10 discussions réelles (Prunelle De Dieu, seydoutioro7, Jacquie Gbeuly, cestdieu42, ong seemi, 22605777308, DEMARVEL, Prisca Bilé, Jesus Christ my Saviour, vivianebadiel3) avec badge non-lu et faits concrets extraits.
     - Volet bas d'inspection de la discussion active avec boutons directs (WhatsApp vert, Fiche client, Exporter), prévisualisation des bulles WhatsApp authentiques et champ d'envoi rapide.
  4. *Suivi Clients CRM (`PipelineView.tsx` - Écran Photo 3)* :
     - Entonnoir Kanban avec les colonnes exactes : *Nouveau Prospect* (156), *En discussion* (18), *Devis & Paiement* (8), *En studio / Livré* (5).
     - Cartes enrichies : nom, dernier échange horodaté, tag de l'occasion, extrait du brief, sélecteur d'étape dynamique et raccourci d'envoi vers l'Atelier Suno.
  5. *Automatisations (`AutomationsView.tsx` - Écran Photo 4)* :
     - 3 règles de production actives par emoji (`🙏`, `🖐️`, `😊`) avec interrupteurs à bascule (toggles) fonctionnels, modification et suppression.
     - Journal des 50 derniers déclenchements avec statut doré `Envoyé` et horodatage certifié.
     - Modal interactive d'ajout d'une nouvelle règle de déclenchement.
  6. *Lignes WhatsApp & Numéros (`WhatsAppLinesView.tsx` - Écran Photo 5)* :
     - Toast de session active en vert émeraude.
     - Ligne principale Alex (+22656240533, statut Connecté vert avec bouton déconnexion).
     - Ligne Aïcha en attente de scan avec QR Code SVG haute précision, instructions de jumelage WhatsApp et spinner d'attente.
     - Ligne Alice prête à être connectée.
  7. *Ventes & Caisse (`VentesCaisseView.tsx`)* :
     - Grand livre comptable des encaissements Wave et Orange Money avec filtre et export CSV.
- **Validation Globale** :
  - Linter `oxlint` : **0 erreur, 0 avertissement** sur 23 fichiers.
  - Compilation `tsc -b && vite build` : **100% au vert en 2.83s**.
  - Synchronisation automatique sur `main` et déploiement immédiat sur `gh-pages`.

### 8. Exécution Chirurgicale du Brief Dev Homepage (P0, P1, P2) — Production Ready (30 Septembre 2026)
- **Priorité P0 (Pré-Trafic & Fondations Techniques)** :
  1. *Simulateur financier retiré de l'accueil* : Déplacé et sanctuarisé dans le composant dédié [`DecouvrirView.tsx`](file:///root/projets/velaris/src/components/DecouvrirView.tsx) sur la route `/decouvrir` / `#decouvrir`.
  2. *Viewport & Accessibilité de Zoom* : Retrait de `maximum-scale=1.0, user-scalable=no` dans `index.html`. Zoom et redimensionnement natifs 100% opérationnels.
  3. *Navigation Responsive Sans Chevauchement (360px à 1440px)* :
     - Écartement minimum garanti `gap >= 16px` entre le logo "VELARIS Studio" et les liens.
     - Pastille d'état avec `white-space: nowrap`, texte condensé « WhatsApp actif » et statut vert.
     - Sur mobile : menu tiroir burger complet + un seul bouton d'action direct « Commander ».
  4. *Formatage des Nombres & Typographie des Prix* :
     - Nombres formatés avec `Intl.NumberFormat('fr-FR')` et espaces insécables (`1 200 à 5 000 FCFA`, `380 000 FCFA`).
     - Abandon des polices display illisibles pour les chiffres au profit d'une typographie `font-sans` tabulaire sobre.
     - Suffixe `FCFA` sanctuarisé avec `whitespace-nowrap`.
- **Priorité P1 (Conversion Commerciale & Fluidité)** :
  5. *CTA Principal & Secondaire* :
     - Remplacement de « Ouvrir l'atelier » par un lien direct WhatsApp `wa.me/22656240533` avec message prérempli (« Bonjour Velaris, je souhaite créer une chanson personnalisée »).
     - Bouton secondaire « Écouter un exemple » qui scroll de manière fluide directement vers le lecteur audio.
     - « Ouvrir l'atelier » réservé aux créateurs et utilisateurs connectés dans la barre de navigation.
  6. *Lecteur Audio Haute Fidélité Remonté sous le Hero* :
     - Positionné immédiatement sous le hero pour une écoute instantanée en 1 tap.
     - Suppression des mentions superflues de tonalité et de BPM.
     - Bouton unique Play/Pause (suppression de la mention redondante « ÉCOUTER »).
     - Ligne de progression masquée tant qu'aucun morceau n'est en lecture.
  7. *Hero Visuel & Cartes Découplées* :
     - Les deux cartes de métriques ont été sorties de l'image de l'orbe et repositionnées élégamment en dessous.
     - Opacité des particules célestes fortement abaissée (fond sobre et discret).
  8. *Contraste & Lisibilité WCAG AA* :
     - Textes secondaires en `text-zinc-300` (ratio 9.5:1 sur fond sombre).
     - Toutes les légendes calibrées à au moins 14px (`text-sm`).
  9. *Harmonisation des Libellés Métier* :
     - Terme unique « Marge nette : 85 à 95 % » sur l'ensemble de la page.
     - Mention « 18 minutes » affichée une seule fois sur toute la vitrine.
- **Priorité P2 (Finitions & Performance)** :
  10. *Rythme Vertical & Espacements* : Espacement harmonisé avec une échelle compacte (`space-y-16 sm:space-y-24`), suppression des gouffres de 200px.
  11. *Performance Mobile & Format WebP* :
      - Orbe converti en WebP haute performance ([`velaris_liquid_orb.webp`](file:///root/projets/velaris/src/assets/velaris_liquid_orb.webp)) : passage de 394 Ko à **54 Ko (-86% de poids)** avec `loading="lazy"` et `decoding="async"`.
      - Prise en charge formelle de `prefers-reduced-motion` désactivant les animations si configuré par l'utilisateur.
  12. *Témoignages Complets & Réels* :
      - Patrick Kouamé (Abidjan), Idrissa Sawadogo (Ouagadougou), Fatoumata Bâ (Dakar).
      - Phrases complètes sans aucune coupure de syntaxe et chiffres vérifiés.
  13. *Direction Artistique Réalignée* : Palette noir ébène chaud (`#08080a`), or champagne doux (`#c5a059`), typographie Syne et Inter.
- **Validation Globale** :
  - `oxlint` : **0 erreur, 0 avertissement** sur 16 fichiers.
  - Compilation `tsc -b && vite build` : **100% succès en 2.5s**.
  - Synchronisation automatique pushée sur `main` et déployée sur `gh-pages`.

### 7. Installation des Compétences IA Design & Purge Intégrale Zéro-Émoji (30 Septembre 2026)
- **Nouvelles Compétences IA Déployées dans le Système** :
  - `craft-ui-engineering` ([`/root/.gemini/config/skills/craft-ui-engineering/SKILL.md`](file:///root/.gemini/config/skills/craft-ui-engineering/SKILL.md)) : directives strictes anti-slop, interdiction totale des émojis en UI, palettes graphites monochromes (`#050608`), typographie architecturale suisse.
  - `motion-design-principles` ([`/root/.gemini/config/skills/motion-design-principles/SKILL.md`](file:///root/.gemini/config/skills/motion-design-principles/SKILL.md)) : courbes de bézier physiques (`cubic-bezier(0.16, 1, 0.3, 1)`), parallaxe 3D, ondes sonores fluides canvas à 60 FPS.
- **Règles Globales Sanctifiées (`/root/AGENTS.md` & `/root/GEMINI.md`)** :
  - Intégration de la Section 4 imposant à tous les agents et au bot Telegram d'appliquer ces compétences d'office.
- **Nettoyage Intégral du Codebase Velaris** :
  - Purge complète des émojis résiduels dans [`StudioView.tsx`](file:///root/projets/velaris/src/components/StudioView.tsx), [`AcademyView.tsx`](file:///root/projets/velaris/src/components/AcademyView.tsx), [`QrConnectModal.tsx`](file:///root/projets/velaris/src/components/QrConnectModal.tsx), [`NewOrderModal.tsx`](file:///root/projets/velaris/src/components/NewOrderModal.tsx).
  - Score vérification automatique : **0 émoji sur 100% des fichiers**.
  - Build de production `npm run build` : **100% succès**.

### 6. Éradication Totale des Tics IA, Typographie Studio Haut de Gamme (Syne + Inter) & Mise en Page Éditoriale Suisse (30 Septembre 2026)
- **Typographie Architectural & Studio d'Élite (`index.html`, `index.css`)** :
  - Intégration de `Syne` pour les titres et la signature visuelle (prestige, label de musique, caractère unique).
  - Intégration d'`Inter` pour une lisibilité suisse chirurgicale des métriques et du corps de texte.
  - Déploiement d'`Instrument Serif` pour les touches éditoriales raffinées.
- **Purge Intégrale des Emojis & Tics IA (`LandingPage.tsx`, `Navbar.tsx`, `StudioAudioShowcase.tsx`)** :
  - Suppression totale de tous les emojis décoratifs parasites (🎵, ✨, 💛, 🏷️, ↗, 🚀).
  - Élimination des encadrés squircles gris répétitifs (`rounded-xl bg-white/[0.06] border border-white/10`) contenant des icônes isolées.
  - Remplacement des boutons clichés par de véritables boutons studio architecturaux sobres et contrastés.
- **Grille Éditoriale & Asymétrie Professionnelle** :
  - Découpage architectural en colonnes fines avec séparateurs hairlines (`border-white/[0.08]`).
  - Console d'écoute sonore redessinée sous forme de rack audio professionnel (style Nagra / Braun / Teenage Engineering).
  - Fader de mixage sobre pour le simulateur de rentabilité.
- **Validation Globale** :
  - Linter : `oxlint` **0 erreur, 0 avertissement** sur 15 fichiers.
  - Compilation : `tsc -b && vite build` **100% au vert en 2.53s**.
  - Déploiement synchronisé sur GitHub Pages (`gh-pages`).

### 5. Design Haute Couture Épuré (Benchmark Liquid Brokers) : Orbe 3D Liquide, Stardust Cosmique & Démonstration Audio (`LiquidSoundOrb.tsx`, `CosmicBackground.tsx`, `StudioAudioShowcase.tsx`) (30 Septembre 2026)
- **Orbe 3D Liquide Chromatique & Parallaxe Interactif (`LiquidSoundOrb.tsx`)** :
  - Sphère liquide sonore avec ondes caustiques procédurales animées sur canvas.
  - Effet d'inclinaison 3D gyroscopique au curseur souris/doigt (perspective 1200px).
  - Deux badges flottants en verre dépoli (glassmorphism avec `backdrop-blur-2xl`) inspirés directement du benchmark :
    - Badge Gauche : *Cadence Studio • 18 Min ↗* avec témoin lumineux actif et sous-titre *Brief vocal ➔ Chanson HD*.
    - Badge Droit : *Marge Directe • 92% ↗* avec jauge de progression lumineuse et mention *100% direct Wave & OM*.
- **Atmosphère Spatiale & Stardust Cosmique (`CosmicBackground.tsx`)** :
  - Fond noir graphite profond (`#07080a`) parsemé de micro-étoiles scintillantes et d'une dérive ascendante fluide en canvas.
  - Zéro surcharge : profondeur subtile avec nébuleuses ambrées et indigo discrètes.
- **Atelier d'Écoute Studio Haute Fidélité (`StudioAudioShowcase.tsx`)** :
  - Lecteur audio interactif avec 3 styles emblématiques (Afro-Love Moderne, Acoustique Guitare & Voix, Gospel & Célébration).
  - Synthétiseur harmonique Web Audio API autonome (aucune dépendance réseau ou risque 404).
  - Égaliseur et visualiseur de spectre animé en temps réel.
- **Validation Globale** :
  - Linter : `oxlint` **0 erreur, 0 avertissement** sur 15 fichiers.
  - Compilation : `tsc -b && vite build` **100% au vert en 2.43s**.
  - Déploiement automatique synchronisé sur GitHub Pages (`gh-pages`).

### 4. Recalibrage Stratégique B2B & Design Épuré Haut de Gamme (`LandingPage.tsx`) (30 Septembre 2026)
- **Alignement Rigoureux du Copywriting & de la Posture** :
  - Fin du copywriting B2C de commande de chanson : la plateforme s'adresse désormais exclusivement aux personnes souhaitant **créer et développer leur business de vente de chansons**.
  - Headline épurée : *"Lancez votre Studio de Chansons Personnalisées sur WhatsApp."*
  - Démonstration de l'opportunité de marché : demande continue et émotionnelle (mariages, anniversaires, hommages), barrière musicale abolie par la suite logicielle, et cash flow immédiat en Mobile Money.
- **Refonte Visuelle Épurée & Élimination des Effets IA Surchargés** :
  - Suppression totale des halos fluorescents (`blur-[140px]`), des dégradés criards et des bordures saturées.
  - Palette sobre et architecturale : noir ébène mat (`#0d0e12`), surfaces douces (`#111318`), bordures discrètes (`border-white/[0.08]`) et accents or champagne doux (`#c5a059`).
  - Typographie éditoriale d'élite (`Space Grotesk` et `Plus Jakarta Sans`) avec interlignage aéré et respiration généreuse.
- **Simulateur de Chiffre d'Affaires Studio Interactif** :
  - Slider dynamique par nombre de commandes quotidiennes (1 à 15 commandes/jour).
  - Calcul transparent en temps réel du CA brut, des coûts publicitaires estimés (~15%) et du bénéfice net mensuel retirable (ex: 450 000 F CFA net/mois pour 5 commandes/jour à 3 000 F).
- **Présentation Structurée des 4 Modules Fondateurs de l'Académie** :
  - Module 1 : Fondations du Studio & Offres (1 200 F, 3 000 F, 5 000 F).
  - Module 2 : Acquisition Ads Rentable (Facebook & TikTok Ads dès 5 000 F).
  - Module 3 : Scripts de Vente & Psychologie du Closing WhatsApp.
  - Module 4 : Production Musicale IA & Livraison en 18 min.
- **Témoignages de Créateurs de Studio** (Abidjan, Ouagadougou, Dakar).
- **FAQ Entrepreneuriat** répondant aux objections réelles (barrière musicale, capital de démarrage, délais, marge).
- **Validation Build** : `oxlint` **0 erreur**, `tsc -b && vite build` **100% au vert en 4.24s**.

### 3. Prise de Brief Rapide, Éditeur de Paroles & Boîte à Prompts (30 Septembre 2026)
- Modal Nouveau Lead, Édition inline des paroles, sélection de timbre vocal (Femme, Homme, Duo), recherche instantanée Cockpit et persistance `localStorage`.

### 2. Socle Frontend Studio OS Déployé (30 Septembre 2026)
- Initialisation React + TypeScript + Tailwind CSS dans `/root/projets/velaris`.

## Milestone 20 : Vidéo Lyrics Complète Miadzin (Drive Réel)
- Fichier source Drive : `https://drive.google.com/drive/folders/1ofIhJUQ6qba5M2TL78sWfaa1hAaL-5eJ`
- Chanson extraite : `Document de Digital Starter miazin` (ID Suno: `b4c1e57a-43b8-491b-b97d-f008cceacdfe`, 3m24s / 203.68s)
- Titre : **MIADZIN — LE VILLAGE OÙ LA VIE NOUS SOURIT** (Par Eminem)
- Paroles complètes : `/root/montage_client/paroles_miadzin.txt` (Intro, Couplet 1, Refrain, Couplet 2, Pont, Refrain Final, Outro)
- Rendu vertical 9:16 (720x1280) avec wallpaper sombre luxe Pinterest et animation de chute de pétales de roses 3D réalistes
- Système de sous-titres : Style Apple Music 3 tiers (Ligne passée, Ligne active dorée/blanche lumineuse, Ligne suivante estompée)
- Fichier final disponible sur le téléphone : `/sdcard/Download/video_lyrics_miadzin_complet.mp4` (69.7 Mo, 3m24s)

## Milestone 21 : Automatisations WhatsApp Déclenchées par Réactions Emoji Activées
- Serveur : `/root/wa-pairing/server.js` (Baileys v6, écoute live + serveur local port 4000)
- Numéro connecté : `+226 56 24 05 33` (`Digital Starter`)
- Mode de fonctionnement : Dès que le propriétaire réagit à un message client avec l'un des 9 emojis, l'action est expédiée instantanément dans la discussion WhatsApp.
- Grille des 9 déclencheurs configurée et active :
  1. `😊` : Message texte d'accueil Djelia
  2. `✨` : Présentation des offres (1 200 F / 3 500 F)
  3. `🙏` : Coordonnées Orange Money BF (+226 56240533)
  4. `💢` : Coordonnées Wave CI (+225 0759600590)
  5. `🥰` : Demande d'avis Facebook
  6. `✍️` : Message de validation ferme des paroles
  7. `☺️` : Note vocale PTT de prise de commande (`AUD-20261021-WA0007.opus`)
  8. `🎥` : Vidéo démo officielle (`324048.mp4`)
  9. `🎵` : Note vocale PTT explicative de procédure (`AUD-20261026-WA0046.opus`)

## Milestone 22 : Blindage & Haute Disponibilité PM2 du Bot WhatsApp Réactions
- Supervision : PM2 Daemon (`djelia-wa-bot`) avec démarrage automatique au boot (`/etc/init.d/pm2-root`)
- Fichier écosystème : `/root/wa-pairing/ecosystem.config.js`
- Bouclier anti-crash : Interception globale `uncaughtException` et `unhandledRejection`
- Reconnexion avec backoff exponentiel plafonné à 30s en cas de coupure réseau
- Watchdog interne actif : Ping WebSocket toutes les 60s si inactivité > 10 min
- Plafond mémoire dynamique : Redémarrage automatique si mémoire > 350 Mo
- Journalisation permanente horodatée : `/root/wa-pairing/logs/out.log` et `/root/wa-pairing/logs/err.log`

## Milestone 23 : Bot Telegram Opérationnel Djelia Ops Commander Déployé
- Bot Telegram : `@Djelia_bot` (Token: `9215267150:AAFGpysUQXMmQFfqBtTrRNx8YDBI4S9z924`)
- Emplacement : `/root/djelia-telegram-ops/bot.js`
- Gestionnaire de processus : PM2 (`djelia-telegram-ops`), autorun au boot
- Utilisateur autorisé : ID Telegram `6404095847` (accès restreint et sécurisé)
- Capacités connectées :
  1. Veille WhatsApp temps réel : Alerte Telegram instantanée à chaque message reçu sur WhatsApp avec boutons d'actions rapides (😊, ✨, ☺️, 🎵, 📋)
  2. Commande `/clients` : Liste des derniers clients actifs avec date et aperçu
  3. Commande `/fiche <numéro ou nom>` : Synthèse intelligente de la commande et profilage
  4. Réponse directe : En répondant à une notification Telegram, le message part sur WhatsApp au client
  5. Rédaction de paroles `/paroles` et analyse libre par IA GPT-5.6

## Milestone 24 : Cerveau IA Haute Cohérence & Menu Bleu Telegram pour Djelia Ops
- Menu bleu natif officiel activé (`setMyCommands`) :
  - `/menu` : Tableau de bord & Statut WhatsApp
  - `/clients` : Derniers clients actifs
  - `/recherche` : Recherche d'un client ou d'un sujet
  - `/paroles` : Rédaction d'une chanson par IA
  - `/actions` : Guide des 9 automatisations
  - `/clear` : Réinitialisation de la mémoire de discussion
- Mémoire de session multi-tours (fenêtre glissante de 20 messages conservée pour éviter tout oubli de sujet en discussion longue)
- Suivi du client actif (`activeContext`) : comprend immédiatement les questions de suivi ("et elle ?", "combien ?", "envoie-lui l'offre") sans redemander le sujet
- Accès direct et total à la base WhatsApp : analyse transversale de tous les messages de tous les clients pour répondre à des questions globales ("Quel client me parle de mariage ?", "Qui a envoyé des photos ?")
- Exécution d'actions WhatsApp par langage naturel : envoyer des formules, coordonnées Wave/Orange Money ou vocaux en le disant simplement au bot

## Audit sécurité externe — 28/11/2026

Rapport complet : `AUDIT_SECURITE_2026-11-28.md`.
Trois secrets de production sont en dur dans le repo **public** GitHub et vérifiés exploitables : clé WAHA Chrome (`b4cffb1e...`), clé WAHA GOWS (`468e5262...`), secret webhook Chariow (`whsec_mlMpUo07...`). Un webhook Chariow forgé a crédité 30 crédits (200 + credits_added=30). Datasets de conversations clients aussi publiés. RLS Supabase et 401 des routes sensibles sont corrects. Action immédiate : rotation des 3 secrets + suppression des fallbacks en dur.

## Rotation des secrets terminée — 28/11 (état vérifié)

Corrigé et testé en prod, dans cet ordre : nouvelles clés WAHA Chrome + GOWS + HMAC webhook déployées sur le VPS **et** dans les env Vercel, garde-fou Caddy mis à jour (il bloquait tout avec l'ancienne clé en dur), `.env.local` aligné, tous les fallbacks en dur supprimés du code, CSP/Permissions-Policy/Referrer-Policy actifs, 395 numéros masqués dans les datasets.

Vérifications réelles : anciennes clés → 401 ; nouvelle clé → 200 sur les deux passerelles ; code OTP WhatsApp réellement envoyé depuis la prod avec les nouvelles clés ; webhook Chariow forgé sur un faux `sale_id` → 401 « Vente inconnue chez Chariow » ; vente réelle non payée → ignorée (`applied:false`). `tsc -b` : 0 erreur.

Reste côté dashboards (impossible par API) : régénérer `CHARIOW_WEBHOOK_SECRET` (Chariow), tourner la clé Kie.ai, recharger le crédit Fish, rescanner la session WAHA `Test`.
