<div align="center">

<img width="320" height="72" alt="logo" src="https://github.com/user-attachments/assets/e93cde47-71da-4e8d-828f-579d0d2d357c" /><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 72" width="320" height="72" role="img" aria-label="SMB Back Office">
<defs>
<linearGradient id="tile" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="#4f46e5"/>
<stop offset="1" stop-color="#9333ea"/>
</linearGradient>
</defs>
<rect x="4" y="8" width="56" height="56" rx="14" fill="url(#tile)"/>
<rect x="16" y="38" width="7" height="15" rx="2" fill="#ffffff" opacity="0.95"/>
<rect x="28" y="29" width="7" height="24" rx="2" fill="#ffffff" opacity="0.85"/>
<rect x="40" y="20" width="7" height="33" rx="2" fill="#ffffff" opacity="0.75"/>
<path d="M15 27 L30 18 L45 27" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
</svg>

### Le back-office tout-en-un des freelances & petites entreprises

**CRM** · **Agenda** · **Devis & Factures** · **Comptabilité** · **Assistant IA**

[![Portfolio](https://img.shields.io/badge/Portfolio-mohamedelhaddioui.netlify.app-4f46e5?logo=googlechrome&logoColor=white)](https://mohamedelhaddioui.netlify.app/)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Mohamed%20El%20Haddioui-0A66C2?logo=linkedin&logoColor=white)](https://www.linkedin.com/in/mohamed-el-haddioui-ba8ba8170/)
[![GitHub](https://img.shields.io/badge/GitHub-backoffice-181717?logo=github&logoColor=white)](https://github.com/MOHAMED-EL-HADDIOUI/backoffice)
[![Email](https://img.shields.io/badge/Email-mohamedelhaddiouioffcile%40gmail.com-EA4335?logo=gmail&logoColor=white)](mailto:mohamedelhaddiouioffcile@gmail.com)

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React 19](https://img.shields.io/badge/React_19-61DAFB?logo=react&logoColor=black)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![tRPC](https://img.shields.io/badge/tRPC-2596BE?logo=trpc&logoColor=white)
![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-C5F74F?logo=drizzle&logoColor=black)
![MySQL](https://img.shields.io/badge/MySQL_TiDB-4479A1?logo=mysql&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F43?logo=vitest&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-F69220?logo=pnpm&logoColor=white)

</div>

---

> 💬 *« Gérer une petite entreprise ne devrait pas ressembler à un deuxième métier. »*
>
> **SMB Back Office** réunit dans une seule interface, rapide et moderne, tout ce dont un indépendant a besoin au quotidien — et un assistant IA qui répond à vos questions avec **vos vrais chiffres**, pas des hallucinations.

<div align="center">

| 🧩 | ✅ | 🌍 | 🤖 |
|:---:|:---:|:---:|:---:|
| **8 modules** | **23 tests Vitest** | **3 langues** | **1 assistant IA** |
| intégrés dans un seul shell | au vert, du contrat au parseur | fr · en · ar, avec RTL | ancré sur vos KPI & P&L réels |

</div>

<p align="center">
  <a href="#pourquoi-smb-back-office">Pourquoi</a> ·
  <a href="#fonctionnalités">Fonctionnalités</a> ·
  <a href="#démarrage-rapide">Démarrage</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#sécurité-et-isolation">Sécurité</a> ·
  <a href="#tests-et-qualité">Tests</a> ·
  <a href="#sous-le-capot">Sous le capot</a> ·
  <a href="#limites-connues">Limites</a> ·
  <a href="#contact">Contact</a>
</p>

---

## 💡 Pourquoi SMB Back Office

Parce qu'un indépendant passe trop de temps à jongler entre un tableur pour la compta, un agenda pour les rendez-vous, un mail pour les devis… et sa mémoire pour le reste. Cette plateforme remplace le jonglage par **un seul écran** : vos clients, vos rendez-vous, vos documents, vos transactions bancaires et vos chiffres — avec une IA qui connaît vos données par cœur.

## ✨ Fonctionnalités

| | |
|---|---|
| 📈 **Dashboard** | KPI et résumé P&L sur période, prêts à être interrogés par l'assistant |
| 🗂️ **CRM** | Clients, interactions et suivi commercial, avec recherche et pagination serveur |
| 📅 **Agenda** | Prise de rendez-vous et vue planning intégrée |
| 🧾 **Devis & Factures** | Génération de documents avec analyse IA (schéma JSON strict) |
| 📊 **Comptabilité** | Import CSV bancaire multi-encodages, catégorisation automatique, détection d'anomalies |
| 🤖 **Assistant IA** | Interrogez vos KPI et votre P&L en langage naturel, ancré sur les données réelles |
| 🌍 **Multilingue & RTL** | Interface français-first, avec support fr / en / ar |
| 🔔 **Notifications** | Alertes anomalies, résultats d'analyse et digests hebdomadaires |

## 🚀 Démarrage rapide

**Stack** : Node.js · pnpm · React 19 · Express · tRPC · Drizzle ORM · MySQL/TiDB

```bash
pnpm install        # installer les dépendances
pnpm db:push        # générer et exécuter les migrations (DATABASE_URL requis)
pnpm dev            # lancer le serveur de développement (Express + Vite)
```

Les variables d'environnement (`DATABASE_URL`, `JWT_SECRET`, OAuth, etc.) sont injectées par la plateforme Manus — voir `server/_core/env.ts`.

### Boîte à outils

| Commande | Usage |
|---|---|
| `pnpm dev` | Serveur de développement avec Vite |
| `pnpm test` | Suite de tests Vitest |
| `pnpm exec vitest run <fichier>` | Exécuter un seul fichier de tests |
| `pnpm exec vitest run -t "<nom>"` | Tests dont le nom correspond |
| `pnpm check` | Vérification des types TypeScript (`tsc --noEmit`) |
| `pnpm format` | Formatage du code avec Prettier |
| `pnpm build` | Build de production : `vite build` + bundle serveur esbuild |
| `pnpm start` | Lancer le build de production (`node dist/index.js`) |
| `pnpm db:push` | `drizzle-kit generate && drizzle-kit migrate` |

<details>
<summary>💡 <strong>Notes pratiques</strong> (Windows, lint, drizzle-kit)</summary>

- Il n'y a pas de script lint : le style est assuré uniquement par `pnpm check` (TypeScript) et `pnpm format` (Prettier).
- Les scripts dev/build utilisent la syntaxe d'environnement inline POSIX (`NODE_ENV=development tsx …`). Sous Windows PowerShell, exécutez-les via Git Bash.
- Toute commande drizzle-kit exige `DATABASE_URL` (la config `drizzle.config.ts` lève une erreur sans cette variable). Après modification de `drizzle/schema.ts`, relancer `pnpm drizzle-kit generate`.

</details>

> ⚠️ **Note build** : le build de production a été tenté en sandbox. Il est limité par la mémoire disponible lors de l'optimisation Vite (OOM, exit 143), pas par une erreur TypeScript ou applicative. À rejouer dans un environnement CI disposant d'une heap Node supérieure.

## 🏗️ Architecture

### Frontend — `client/src`
`DashboardLayout` fournit le shell et la navigation persistante ; les routes (`/`, `/settings`, 404) sont définies dans `App.tsx`. `Home.tsx` compose toutes les vues — Dashboard, CRM, Agenda, Documents, Comptabilité et Assistant IA — en composants au sein d'un seul fichier. `LanguageContext` et `ThemeContext` englobent l'application ; les primitives shadcn/ui existantes (`components/ui/`) sont réutilisées pour les contrôles, les états et l'accessibilité.

### Backend — `server`
App Express démarrée depuis `server/_core/index.ts` : tRPC monté sur `/api/trpc`, routes OAuth, proxy de stockage et l'endpoint cron `POST /api/scheduled/weekly-owner-digest`. `routers.ts` est l'unique `appRouter` — namespaces `system`, `auth`, `notifications`, `dashboard`, `clients`, `appointments`, `documents`, `accounting`, `assistant` — avec des procédures protégées par Manus OAuth. `db.ts` centralise tous les helpers Drizzle avec **isolation systématique par `ownerId`** — la frontière de tenant. Les listes clients et documents acceptent une recherche bornée et une pagination serveur. Les imports comptables sont validés, décodés selon l'encodage sélectionné, catégorisés et contrôlés pour détecter les anomalies.

### Données — `drizzle/schema.ts`
Schéma relationnel MySQL/TiDB, migrations dans `drizzle/00NN_*.sql`. Les dates métier sont persistées en **UTC** et converties dans le fuseau local uniquement à l'affichage. Les fichiers importés ne sont jamais stockés en base.

**Le parcours d'un import bancaire, de bout en bout :**

```
📄 CSV bancaire
   ↓  🖥️ parsé côté client (taille limitée, encodage choisi)
📦 Lignes structurées (max 5000)
   ↓  🔐 validées par Zod (accounting.importCsv)
🧮 Catégorisation + détection d'anomalies (batch d'inserts)
   ↓  🔔 propriétaire notifié
📊 Transactions prêtes pour le P&L… et pour l'assistant IA
```

## 🔐 Sécurité et isolation

- ✅ Toutes les procédures métier passent par `protectedProcedure`
- ✅ Chaque requête SQL porte le prédicat `ownerId` (clients, interactions, documents, rendez-vous, transactions, anomalies, audit)
- ✅ Validation Zod systématique : montants, statuts, dates, tailles d'import, périodes IA
- ✅ Rendu React en texte pur — pas d'injection HTML
- ✅ Import CSV borné en taille, formats incomplets rejetés

> 📌 Avant une mise en production à grande échelle : ajouter un traitement transactionnel/idempotent par lot d'import et une revue dédiée de la neutralisation des formules CSV à l'export.

## 🧪 Tests et qualité

La suite compte **23 tests Vitest** couvrant l'authentification, les règles métier, les contrats de route, le parseur bancaire et l'audit CRM. Validations TypeScript et Vitest au vert ; parcours responsive vérifiés en desktop et mobile.

📄 Rapport détaillé : [`docs/production-readiness.md`](docs/production-readiness.md)

**Convention** : Vitest tourne en environnement node sur `server/**/*.test.ts` et `shared/**/*.test.ts` (pas de tests côté client). Les tests de contrat de routeurs invoquent `appRouter.createCaller(fakeContext)` avec un `TrpcContext` construit à la main — sans serveur HTTP ni framework de mocking. À chaque nouvelle procédure, ajouter un test de contrat couvrant sa validation d'entrée.

## 🔍 Sous le capot

- 📦 `pnpm-workspace.yaml` verrouille des overrides de sécurité (`qs`, `path-to-regexp`, `body-parser`, `lodash`…) et des `patchedDependencies` (`exceljs@4.4.0`, `wouter@3.7.1` dans `patches/`) — à ne pas supprimer lors des mises à jour de dépendances
- 📄 `docs/` regroupe les preuves de livraison : `production-readiness.md`, `release-spec-matrix.md`, artefacts d'accessibilité et d'audit ; `scripts/` contient l'outillage CDP qui les a générés ; `todo.md` est la checklist de livraison en français
- 📝 `smb-backoffice-agent-prompt.md` est le brief produit d'origine (agent « Frontdesk » Twilio/Stripe/Plaid) ; l'implémentation s'en écarte volontairement (stack template Manus : Express + tRPC + Drizzle/MySQL + Forge OAuth) — à lire comme l'intention produit, pas comme un guide d'implémentation
- 🔒 `.gitignore` exclut délibérément les fichiers d'agent (`.claude/`, `claude.md`, `agent.md`) et les artefacts de la plateforme Manus — à ne pas forcer dans Git
- 📍 Aliases de chemins : `@` → `client/src`, `@shared` → `shared`, `@assets` → `attached_assets`

## 🚧 Limites connues

En toute transparence :

- Les mutations CRUD clients/documents sont disponibles côté serveur et testées au niveau contractuel, mais les formulaires UI complets (création, modification, suppression) restent à finaliser
- Certains contrôles d'agenda et actions d'export sont **explicitement désactivés** plutôt que simulés
- Index SQL supplémentaires et stratégie transactionnelle d'import : travaux recommandés avant montée en charge

---

## 📬 Contact

<div align="center">

| | |
|---|---|
| 🌐 **Portfolio** | [mohamedelhaddioui.netlify.app](https://mohamedelhaddioui.netlify.app/) |
| 💼 **LinkedIn** | [Mohamed El Haddioui](https://www.linkedin.com/in/mohamed-el-haddioui-ba8ba8170/) |
| 🐙 **GitHub** | [MOHAMED-EL-HADDIOUI/backoffice](https://github.com/MOHAMED-EL-HADDIOUI/backoffice.git) |
| ✉️ **Email** | [mohamedelhaddiouioffcile@gmail.com](mailto:mohamedelhaddiouioffcile@gmail.com) |

Conçu avec ❤️ par **Mohamed El Haddioui** — [⬆️ retour en haut](#readme)

</div>
