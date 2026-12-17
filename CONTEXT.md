# CONTEXT.md — Mémoire Technique & Contexte Complet pour IA (`adgLead`)

> Ce document permet à n'importe quelle IA ou développeur reprenant ce dépôt de comprendre immédiatement l'architecture, les choix techniques, les contrats d'API, le schéma Supabase, les invariants de sécurité et l'état actuel du projet.

---

## 1. Vision produit

**adgLead** est un SaaS B2B de génération et de prospection de leads pour le marché africain.  
Parcours utilisateur principal :
1. L'utilisateur saisit une **activité** et une **ville / pays africain** (ex. `restaurants`, `Dakar`, `SN`).
2. Le serveur réserve `max_results` crédits de manière atomique et lance un scraping **Google Maps** asynchrone via **Apify** (`compass/crawler-google-places`).
3. À la fin du scraping (via webhook Apify ou route de synchronisation `/sync`), les leads sont normalisés (`phone_e164` avec `libphonenumber-js`), dédoublonnés par `(search_id, place_id)`, enregistrés dans Postgres, et le surplus de crédits non utilisés est remboursé.
4. L'utilisateur sélectionne des leads (par lots de 10) et déclenche la génération de messages personnalisés (**WhatsApp**, **SMS ≤ 160 car.**, **Facebook Messenger**) via **Anthropic Claude** (ou OpenAI en fallback).
5. L'utilisateur édite/envoie directement depuis son téléphone ou navigateur (`wa.me`, `sms:`, copie Facebook) et exporte ses campagnes au format **CSV UTF-8 (BOM + `;`)**.
6. Les crédits se rechargent en FCFA (XOF) via **PayDunya** (Wave, Orange Money, Free Money, carte).

---

## 2. Stack technique et choix structurants

- **Framework** : Next.js `14.2.x` (App Router, `src/`), React 18, TypeScript strict (`strict: true`).
- **Styling & UI** : Tailwind CSS, primitives style shadcn dans `src/components/ui/`, `lucide-react`, `@tanstack/react-table` v8.
  - *Important sur les polices* : `Plus Jakarta Sans` et `JetBrains Mono` sont chargées via `@import` CSS dans `src/app/globals.css` (et non `next/font/google`) afin d'éviter des erreurs réseau du chargeur de polices lors des builds.
- **Base de données & Auth** : Supabase (`@supabase/ssr` pour cookies App Router, `@supabase/supabase-js` pour `admin` service_role).
- **IA générative** :
  - `src/lib/ai.ts` utilise **Anthropic (`@anthropic-ai/sdk`) en priorité** si `ANTHROPIC_API_KEY` est défini (via `tool_choice` forcé sur `submit_outreach_messages` pour garantir un JSON strict), sinon bascule sur **OpenAI (`openai`)** si `OPENAI_API_KEY` est défini.
  - `src/lib/openai.ts` réexporte `generateMessagesForLead` depuis `./ai` pour préserver la compatibilité d'import.
  - Note SDK Anthropic : dans la version installée de `@anthropic-ai/sdk`, `temperature` n'est pas passé sur `messages.create` (`MessageCreateParamsNonStreaming` ne l'accepte pas dans ce typage).
- **Scraping** : `apify-client` (configuré dans `next.config.mjs` via `serverComponentsExternalPackages: ["apify-client"]`).
- **Validation** : `zod` sur toutes les routes API et formulaires (`src/lib/validation.ts`).
- **Tests** : Vitest (`vitest.config.ts`, dossier `tests/`).

---

## 3. Base de données Supabase & Sécurité

### Projet Supabase connecté
- **Nom** : `Adglead`
- **Référence / Project ID** : `czczdjghekcjwfgraoah`
- **Région** : `eu-west-1`
- **URL API** : `https://czczdjghekcjwfgraoah.supabase.co`
- **Migrations** (dans `supabase/migrations/`, déjà appliquées sur le projet distant) :
  1. `0001_init.sql`
  2. `0002_security_hardening.sql`

### Tables (`public`)
| Table | Rôle | Contraintes / Index clés |
| --- | --- | --- |
| `profiles` | Profil vendeur + solde `credits` (`default 20`, `check >= 0`) | `id` = `auth.users.id` (`on delete cascade`). Colonne `credits` non modifiable par `authenticated` (`revoke update` + `grant update (colonnes non financières)`). |
| `searches` | Campagnes de scraping | `status in ('pending','running','succeeded','failed')`, `max_results <= 200`, index `(user_id, created_at desc)` et index partiel sur `apify_run_id`. |
| `leads` | Fiches extraites | `unique(search_id, place_id)`, `search_id` et `user_id` en cascade, index `search_id`, `user_id`. |
| `messages` | Messages IA par canal | `channel in ('whatsapp','sms','facebook')`, `status in ('generated','edited','sent')`, `unique(lead_id, channel)`, index `lead_id`, `user_id`. |
| `credit_transactions` | Journal immuable des crédits | `type in ('bonus','purchase','scrape_reserve','scrape_refund','generation')`, index `(user_id, created_at desc)`. |
| `payments` | Factures PayDunya | `provider_token unique`, `status in ('pending','completed','failed','cancelled')`, index `(user_id, created_at desc)`. |

### RLS, Triggers, RPC et Realtime
- **RLS activée sur toutes les 6 tables** : politiques `TO authenticated` avec `(select auth.uid()) = user_id` (ou `id`).
- **Trigger `on_auth_user_created` (`public.handle_new_user`)** : crée automatiquement le profil avec `20` crédits et insère une ligne `bonus` dans `credit_transactions`. Exécution publique révoquée dans `0002_security_hardening.sql`.
- **RPC atomiques (`SECURITY DEFINER SET search_path = ''`)** :
  - `reserve_credits(p_user_id, p_amount, p_reference)` (lève `INSUFFICIENT_CREDITS` si `credits < p_amount`)
  - `refund_credits(p_user_id, p_amount, p_reference)`
  - `consume_credits(p_user_id, p_amount, p_reference)`
  - `add_credits(p_user_id, p_amount, p_reference)`
  - **Sécurité critique** : ces 4 RPC sont révoquées de `public`, `anon` et `authenticated`, et uniquement accordées à `service_role`. Elles sont appelées exclusivement côté serveur via `createAdminClient()` (`src/lib/credits.ts`).
- **Realtime** : activé sur `public.searches` et `public.leads` via `supabase_realtime`.

---

## 4. Architecture du code (`src/`)

### Bibliothèques métier (`src/lib/`)
- `supabase/client.ts` : client navigateur (`createBrowserClient`).
- `supabase/server.ts` : client serveur SSR (`createServerClient` avec `cookies()` de Next 14).
- `supabase/admin.ts` : client `service_role` (**serveur uniquement**, ne jamais importer côté client).
- `countries.ts` : liste de 20 pays africains (`SN`, `CI`, `CM`, `MA`, `NG`, `ML`, `BF`, `BJ`, `TG`, `GN`, `GA`, `CD`, `CG`, `TN`, `GH`, `KE`, `RW`, `AO`, `CV`, `MZ`) avec indicatif, langue par défaut et villes suggérées.
- `pricing.ts` : packs en XOF (`starter-100` à 5 000 FCFA, `growth-500` à 20 000 FCFA, `scale-2000` à 65 000 FCFA).
- `phone.ts` : `normalizePhoneToE164(phoneRaw, defaultCountryCode)` (gère le préfixe `00` et les formats locaux africains).
- `normalize.ts` : `normalizeApifyItems(items, context)` — mappe les champs Apify, écarte les établissements fermés (`permanentlyClosed`), les doublons `placeId` et les fiches sans aucun vecteur de contact.
- `apify.ts` : `startGooglePlacesRun`, `getApifyRun`, `getApifyDatasetItems`.
- `search-settlement.ts` : `settleSearchFromApify(search)` — logique **partagée et idempotente** entre le webhook Apify et la route `/sync` (vérifie le statut réel via `getApifyRun`, upsert par lots de 500, rembourse le surplus ou la totalité en cas d'échec).
- `prompts.ts` : `buildSystemPrompt`, `buildUserPrompt`, `buildMessageJsonSchema`, `enforceSmsLimit` (troncature propre sur frontière de mot à ≤ 160 car.).
- `ai.ts` : `generateMessagesForLead` (Anthropic prioritaire + OpenAI fallback, régénération SMS si > 160 car. puis `enforceSmsLimit`).
- `csv.ts` : `buildLeadsCsv` (18 colonnes, BOM UTF-8 `\uFEFF`, `;` par défaut pour Excel FR ou `,` optionnel).
- `paydunya.ts` : interface `PaymentProvider` + `PayDunyaProvider` (`createInvoice`, `confirmInvoice`, `verifyWebhookHash` en temps constant SHA-512 sur `PAYDUNYA_MASTER_KEY`).
- `rate-limit.ts` : limitation par utilisateur basée sur la base (`checkSearchRateLimit`, `checkGenerationRateLimit`).
- `credits.ts` : wrappers typés des RPC atomiques + `InsufficientCreditsError`.
- `validation.ts` : schémas Zod (`createSearchSchema`, `generateMessagesSchema`, `updateMessageSchema`, `updateProfileSchema`, `checkoutSchema`).

### Routes API (`src/app/api/` & `src/app/auth/`)
- `GET /auth/callback` : échange le `code` OAuth/Magic Link contre une session Supabase.
- `PATCH /api/profile` : met à jour `full_name`, `company_name`, `offer_description`, `sender_name`, `tone`, `default_language`.
- `POST /api/searches` : valide, rate-limite, crée la ligne `searches`, réserve `max_results` crédits, lance Apify (avec webhook si `NEXT_PUBLIC_APP_URL` n'est pas `localhost` et `APIFY_WEBHOOK_SECRET` défini). Rembourse si le démarrage Apify échoue.
- `DELETE /api/searches/[id]` : supprime la recherche et ses leads en cascade.
- `POST /api/searches/[id]/sync` : filet de sécurité (et polling local) interrogeant Apify et exécutant `settleSearchFromApify`.
- `POST /api/searches/[id]/generate` : traite jusqu'à 10 leads par requête avec `p-limit(5)`, consomme 1 crédit/lead avant l'appel IA, rembourse les échecs éventuels.
- `GET /api/searches/[id]/export` : export CSV (accepte `?sep=comma`).
- `PATCH /api/messages/[id]` : sauvegarde le contenu modifié et/ou passe le statut à `'sent'`.
- `POST /api/payments/checkout` : crée une facture PayDunya et insère un paiement `pending`.
- `POST /api/webhooks/apify` : `maxDuration = 60`, compare `?secret=` via `crypto.timingSafeEqual`, appelle `settleSearchFromApify`.
- `POST /api/webhooks/paydunya` : IPN (JSON ou form-urlencoded), vérifie `hash`, re-confirme la facture via API PayDunya, crédite l'utilisateur de manière idempotente.

### Pages & Composants UI
- `src/middleware.ts` : rafraîchit la session Supabase et protège `/dashboard`, `/search/*`, `/settings`, `/credits`.
- `src/app/(marketing)/page.tsx` + `src/components/landing/hero-showcase.tsx` : landing page inspirée de l'esthétique claire/azur/menthe (`Outreach.ai`) avec aperçu interactif par onglets, courbe de taux de réponse et carte flottante `+24%`.
- `src/app/(auth)/login/page.tsx` : écran de connexion split (Google OAuth + Magic Link).
- `src/app/(app)/layout.tsx` + `src/components/app-shell.tsx` : sidebar desktop + barre de navigation basse mobile.
- `src/app/(app)/dashboard/page.tsx` : KPI + historique des campagnes.
- `src/app/(app)/search/new/page.tsx` + `src/components/search-form.tsx` : formulaire + aperçu campagne en direct.
- `src/app/(app)/search/[id]/page.tsx` + `src/components/search-results-client.tsx` + `leads-table.tsx` + `lead-drawer.tsx` : suivi Realtime + polling `/sync` toutes les 6 s, table TanStack desktop + vue cartes mobile (`md:hidden`), génération par lots avec barre de progression, tiroir latéral avec liens `wa.me` / `sms:` / copie Facebook.
- `src/app/(app)/settings/page.tsx` + `src/components/settings-form.tsx` : réglages vendeur + aperçu en direct.
- `src/app/(app)/credits/page.tsx` + `src/components/credits-packs.tsx` : packs PayDunya XOF + historique `credit_transactions`.

---

## 5. Design System (`GEMINI.md`)

Consulter `GEMINI.md` avant toute modification UI :
- Surfaces claires (`#FFFFFF`, `#F8FAFC`), halo `.hero-aura` et `.glass-panel` définis dans `src/app/globals.css`.
- Accents : cobalt → cyan (`#2563EB` → `#0EA5E9`), émeraude (`#10B981`, WhatsApp / succès), ambre (`#F59E0B`, signaux commerciaux), indigo (`#4F46E5`, Facebook).
- Approche mobile-first obligatoire (`md:hidden` vue cartes sur les leads, barre d'onglets basse sur mobile).

---

## 6. État actuel de vérification & points restants

### Vérifié et fonctionnel
- **Tests unitaires Vitest (`npm test`)** : 4 fichiers / 10 tests passent (`csv`, `normalize` sur fixture réelle, `phone` SN/CI/NG/MA, `prompts` limite 160 car.).
- **Typecheck / Lint / Build** : `npm run typecheck`, `npm run lint` et `npm run build` passent sans erreur ni warning.
- **Supabase distant (`Adglead`)** : testé en conditions réelles (création utilisateurs, trigger 20 crédits, toutes les RPC, isolation RLS inter-utilisateurs, blocage modification `credits` côté client).
- **Apify** : `APIFY_TOKEN` et `APIFY_WEBHOOK_SECRET` validés ; mini-scraping réel sur Dakar réussi (`compass/crawler-google-places`).
- **Anthropic Claude** : `ANTHROPIC_API_KEY` validé avec `claude-haiku-4-5-20251001` sur un vrai lead extrait de Dakar (`whatsapp`, `sms`, `facebook` générés conformément au schéma).

### Ce qu'il reste à finaliser par l'utilisateur
1. **Google OAuth sur Supabase** : activer le provider Google dans `Authentication → Providers` sur le projet `Adglead` (`czczdjghekcjwfgraoah`) avec l'URI de redirection `https://czczdjghekcjwfgraoah.supabase.co/auth/v1/callback`, et ajouter `http://localhost:3000/auth/callback` dans `URL Configuration`. *(Actuellement, seul le Magic Link email fonctionne tant que Google n'est pas activé.)*
2. **PayDunya** : renseigner `PAYDUNYA_MASTER_KEY`, `PAYDUNYA_PRIVATE_KEY`, `PAYDUNYA_TOKEN` dans `.env.local` pour tester l'achat de packs en FCFA.
3. **OpenAI (optionnel)** : `OPENAI_API_KEY` avait un solde épuisé (`credit_balance_exhausted`), d'où l'utilisation d'Anthropic par défaut.
4. **Déploiement Vercel** : configurer les variables d'environnement et ajouter l'URL de production dans Supabase Auth + `NEXT_PUBLIC_APP_URL`.

---

## 7. Règles strictes pour les prochaines interventions

1. **Ne jamais exposer de secrets** : ne jamais afficher ou commiter `.env.local`. Vérifier `.gitignore` avant tout `git push`.
2. **Sécurité Supabase** : ne jamais importer `src/lib/supabase/admin.ts` dans un composant client (`"use client"`). Conserver toutes les mutations de crédits derrière `service_role` et les vérifications `auth.getUser()`.
3. **Idempotence** : les webhooks `/api/webhooks/apify` et `/api/webhooks/paydunya` peuvent être appelés plusieurs fois ; préserver les transitions conditionnelles atomiques avant tout crédit ou remboursement.
4. **Validation après chaque modification** : toujours relancer `npm run typecheck`, `npm run lint`, `npm test` et `npm run build`.
