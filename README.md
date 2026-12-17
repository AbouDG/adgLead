# adgLead

**adgLead** est un SaaS de génération et de prospection de leads B2B conçu pour le marché africain.  
Saisissez une activité et une ville (par exemple *« restaurants, Dakar »*) : l'application extrait les fiches Google Maps via **Apify**, normalise les numéros au format international **E.164**, génère des messages personnalisés (**WhatsApp**, **SMS ≤ 160 caractères**, **Facebook Messenger**) par **IA**, et permet l'export **CSV** prêt pour Excel ainsi que la recharge de crédits via paiement mobile (**PayDunya** : Wave, Orange Money, Free Money, carte).

---

## Stack technique

- **Frontend & API** : Next.js 14 (App Router, TypeScript), Tailwind CSS, TanStack Table, Lucide Icons
- **Base de données & Auth** : Supabase (Postgres, Auth Magic Link + Google OAuth, Row-Level Security, Realtime)
- **Scraping Google Maps** : Apify (`compass/crawler-google-places`) en asynchrone avec webhook sécurisé + route de secours `/sync`
- **Génération IA** : Anthropic Claude (`@anthropic-ai/sdk`, modèle par défaut `claude-haiku-4-5-20251001`) avec fallback OpenAI (`openai`)
- **Télécoms & Export** : `libphonenumber-js` (normalisation E.164), `papaparse` (CSV UTF-8 avec BOM et séparateur `;`)
- **Paiements mobiles** : PayDunya (Wave, Orange Money, Free Money, carte bancaire)
- **Tests** : Vitest (`tests/`)

---

## Prérequis

- **Node.js** 20+ et **npm**
- Un projet **Supabase**
- Un compte **Apify** (`APIFY_TOKEN`)
- Une clé API **Anthropic** (`ANTHROPIC_API_KEY`) ou **OpenAI** (`OPENAI_API_KEY`)
- *(Optionnel pour les paiements)* Un compte **PayDunya** (mode `test` ou `live`)

---

## Installation en local

### 1. Cloner le dépôt et installer les dépendances

```bash
git clone https://github.com/AbouDG/adgLead.git
cd adgLead
npm install
```

### 2. Configurer les variables d'environnement

Copiez `.env.example` vers `.env.local` :

```bash
cp .env.example .env.local
```

Renseignez ensuite vos clés dans `.env.local` :

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL de votre projet Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clé publique (`anon` ou `publishable`) Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Clé secrète `service_role` (serveur uniquement) |
| `APIFY_TOKEN` | Token API Apify |
| `APIFY_ACTOR_ID` | Acteur Apify (`compass/crawler-google-places`) |
| `APIFY_WEBHOOK_SECRET` | Chaîne secrète aléatoire pour sécuriser `/api/webhooks/apify` |
| `ANTHROPIC_API_KEY` | Clé API Anthropic (prioritaire si renseignée) |
| `ANTHROPIC_MODEL` | Modèle Claude (ex. `claude-haiku-4-5-20251001`) |
| `OPENAI_API_KEY` | Clé API OpenAI (utilisée en secours si Anthropic absent) |
| `OPENAI_MODEL` | Modèle OpenAI (ex. `gpt-4o-mini`) |
| `PAYDUNYA_MASTER_KEY` | Master Key PayDunya |
| `PAYDUNYA_PRIVATE_KEY` | Private Key PayDunya |
| `PAYDUNYA_TOKEN` | Token PayDunya |
| `PAYDUNYA_MODE` | `test` ou `live` |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` en local (ou URL ngrok / domaine Vercel) |

Pour générer un secret aléatoire pour `APIFY_WEBHOOK_SECRET` :

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Initialiser la base de données Supabase

1. Exécutez dans l'ordre les migrations situées dans `supabase/migrations/` :
   - `supabase/migrations/0001_init.sql` (tables, RLS, trigger de bienvenue avec 20 crédits offerts, RPC atomiques, Realtime)
   - `supabase/migrations/0002_security_hardening.sql` (restrictions d'exécution et index)
2. Dans **Supabase Dashboard → Authentication → URL Configuration** :
   - Définissez **Site URL** sur `http://localhost:3000`
   - Ajoutez `http://localhost:3000/auth/callback` dans **Redirect URLs**
3. *(Optionnel)* Pour activer **Continuer avec Google**, activez le provider Google dans **Authentication → Providers** avec votre Client ID / Secret Google Cloud et l'URI de redirection `https://<votre-ref>.supabase.co/auth/v1/callback`.

### 4. Lancer l'application

```bash
npm run dev
```

Ouvrez [http://localhost:3000](http://localhost:3000).

> **Note locale sur le webhook Apify** : lorsque `NEXT_PUBLIC_APP_URL` pointe sur `localhost`, l'application n'envoie pas de webhook à Apify et utilise automatiquement la route de synchronisation `/api/searches/[id]/sync` (toutes les 6 secondes + bouton **Synchroniser**). Pour tester le webhook réel en local, exposez votre port 3000 avec `ngrok http 3000` et reportez l'URL HTTPS dans `NEXT_PUBLIC_APP_URL`.

---

## Commandes disponibles

| Commande | Action |
| --- | --- |
| `npm run dev` | Démarre le serveur de développement Next.js |
| `npm run build` | Compile l'application pour la production |
| `npm run start` | Lance le serveur de production |
| `npm run typecheck` | Vérifie le typage TypeScript (`tsc --noEmit`) |
| `npm run lint` | Lance ESLint (`next lint`) |
| `npm test` | Exécute les tests unitaires Vitest |

---

## Structure du projet

```text
src/
  app/
    (marketing)/page.tsx              Landing page
    (auth)/login/page.tsx             Connexion (Magic Link & Google OAuth)
    auth/callback/route.ts            Callback OAuth / Magic Link Supabase
    (app)/
      layout.tsx                      Garde d'auth, sidebar & barre mobile
      dashboard/page.tsx              Historique et KPI des recherches
      search/new/page.tsx             Nouvelle campagne de scraping
      search/[id]/page.tsx            Résultats temps réel, génération IA & export
      settings/page.tsx               Profil vendeur (offre, ton, signature)
      credits/page.tsx                Packs XOF (PayDunya) & historique
    api/
      profile/route.ts                Mise à jour du profil vendeur
      searches/route.ts               Création de recherche & réservation crédits
      searches/[id]/route.ts          Suppression d'une recherche (cascade)
      searches/[id]/sync/route.ts     Synchronisation manuelle / fallback Apify
      searches/[id]/generate/route.ts Génération IA par lots de 10 leads
      searches/[id]/export/route.ts   Export CSV UTF-8 (BOM + ; ou ,)
      messages/[id]/route.ts          Édition et statut « envoyé »
      payments/checkout/route.ts      Création de facture PayDunya
      webhooks/apify/route.ts         Webhook Apify sécurisé par secret
      webhooks/paydunya/route.ts      IPN PayDunya avec vérification SHA-512
  components/                         Composants UI, table TanStack, tiroir lead
  lib/                                Clients Supabase, Apify, IA, PayDunya, CSV, phone
  middleware.ts                       Rafraîchissement de session & routes protégées
supabase/migrations/                  Schéma SQL, RLS, RPC atomiques & Realtime
tests/                                Tests unitaires Vitest + fixtures Apify
```

---

## Déploiement sur Vercel

1. Importez le dépôt GitHub dans **Vercel**.
2. Ajoutez toutes les variables de `.env.example` dans **Project Settings → Environment Variables** en définissant `NEXT_PUBLIC_APP_URL` sur votre domaine final (ex. `https://adglead.com`).
3. Dans **Supabase → Authentication → URL Configuration**, ajoutez `https://votre-domaine.com/auth/callback` dans **Redirect URLs**.

---

## Sécurité & conformité

- Les clés `SUPABASE_SERVICE_ROLE_KEY`, `APIFY_TOKEN`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` et `PAYDUNYA_*` ne sont utilisées que côté serveur.
- Toutes les tables Supabase appliquent la **Row-Level Security (RLS)** sur `auth.uid()`.
- L'application collecte uniquement des fiches publiques d'entreprises issues de Google Maps et permet la suppression complète d'une recherche et de ses leads associés (`on delete cascade`). L'usage doit respecter les réglementations locales applicables (CDP Sénégal, ARTCI Côte d'Ivoire, NDPA Nigéria, etc.).
