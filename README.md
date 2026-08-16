<p align="center">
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
  <text x="72" y="36" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="23" font-weight="700" fill="#1e293b">SMB Back Office</text>
  <text x="72" y="56" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="11" letter-spacing="0.6" fill="#64748b">CRM · AGENDA · FACTURES · COMPTABILITÉ · IA</text>
</svg>



</p>

<p align="center">
  <a href="https://mohamedelhaddioui.netlify.app/"><img src="https://img.shields.io/badge/Portfolio-mohamedelhaddioui.netlify.app-4f46e5?logo=googlechrome&logoColor=white" alt="Portfolio" /></a>
  <a href="https://www.linkedin.com/in/mohamed-el-haddioui-ba8ba8170/"><img src="https://img.shields.io/badge/LinkedIn-Mohamed%20El%20Haddioui-0A66C2?logo=linkedin&logoColor=white" alt="LinkedIn" /></a>
  <a href="https://github.com/MOHAMED-EL-HADDIOUI/backoffice"><img src="https://img.shields.io/badge/GitHub-backoffice-181717?logo=github&logoColor=white" alt="GitHub" /></a>
  <a href="mailto:mohamedelhaddiouioffcile@gmail.com"><img src="https://img.shields.io/badge/Email-mohamedelhaddiouioffcile%40gmail.com-EA4335?logo=gmail&logoColor=white" alt="Email" /></a>
</p>

# SMB Back Office

SMB Back Office est une plateforme de gestion pour freelances et petites entreprises. Elle centralise le CRM, les rendez-vous, les devis et factures, le suivi comptable et un assistant IA capable d’interroger les KPI et le résumé P&L sur une période donnée.

## Démarrage rapide

Le projet utilise Node.js, pnpm, React, Express, tRPC, Drizzle ORM et MySQL/TiDB. Après installation des dépendances et configuration des variables d’environnement injectées par Manus, démarrez le serveur avec `pnpm dev`.

| Commande | Usage |
|---|---|
| `pnpm dev` | Démarrer le serveur de développement avec Vite |
| `pnpm test` | Exécuter les tests Vitest |
| `pnpm exec tsc --noEmit` | Vérifier les contrats TypeScript |
| `pnpm build` | Tenter le build de production |
| `pnpm drizzle-kit generate` | Générer une migration après modification du schéma |

Le build de production a été tenté dans la sandbox. Il reste limité par la mémoire disponible lors de l’optimisation Vite, et non par une erreur TypeScript ou applicative. Il doit être rejoué dans un environnement CI ou de publication disposant d’une heap Node supérieure.

## Architecture

Le frontend se trouve sous `client/src`. `DashboardLayout` fournit la navigation persistante et le shell de l’application. `Home.tsx` compose les vues Dashboard, CRM, Agenda, Documents, Comptabilité et Assistant IA. Les composants shadcn/ui existants sont réutilisés pour les contrôles, les états et les primitives d’accessibilité.

Le backend se trouve sous `server`. `routers.ts` expose les contrats tRPC protégés par Manus OAuth. `db.ts` contient les helpers Drizzle avec isolation systématique par `ownerId`. Les listes clients et documents acceptent désormais une recherche bornée et une pagination serveur. Les imports comptables sont validés, décodés selon l’encodage sélectionné, catégorisés et contrôlés pour détecter les anomalies.

Le schéma relationnel est défini dans `drizzle/schema.ts`. Les dates métier sont persistées en UTC et converties dans le fuseau local uniquement lors de l’affichage. Les fichiers importés ne sont pas conservés en base : le flux actuel traite les octets côté client puis transmet des lignes structurées au serveur.

## Sécurité et isolation

Toutes les procédures métier sont protégées par `protectedProcedure`. Les helpers de lecture et de mutation ajoutent le propriétaire dans leurs prédicats SQL, y compris pour les clients, interactions, documents, rendez-vous, transactions, anomalies et journaux d’audit. Les entrées sont validées avec Zod : montants, statuts, dates, tailles d’import et périodes IA disposent de limites explicites.

Les données saisies par l’utilisateur sont affichées comme texte React, sans injection HTML arbitraire. L’import CSV est limité en taille et rejette les formats incomplets. Avant une mise en production à grande échelle, il reste recommandé d’ajouter un traitement transactionnel ou idempotent par lot et une revue dédiée de la neutralisation des formules CSV à l’export.

## Tests et critères de livraison

La suite actuelle contient 23 tests Vitest couvrant l’authentification, les règles métier, les contrats de route, le parseur bancaire et l’audit CRM. Les validations TypeScript et Vitest passent. Les parcours responsive ont été vérifiés en desktop et mobile. Le rapport détaillé se trouve dans `docs/production-readiness.md`.

## Limites connues

Les mutations CRUD clients et documents sont disponibles côté serveur et testées au niveau contractuel, mais les formulaires UI complets de création, modification et suppression restent à finaliser. Les contrôles d’agenda et certaines actions d’export ou de création sont explicitement désactivés plutôt que de simuler un workflow incomplet. Les index SQL supplémentaires et la stratégie transactionnelle d’import restent des travaux recommandés avant une montée en charge importante.

## Contact

- **Portfolio** : [mohamedelhaddioui.netlify.app](https://mohamedelhaddioui.netlify.app/)
- **LinkedIn** : [Mohamed El Haddioui](https://www.linkedin.com/in/mohamed-el-haddioui-ba8ba8170/)
- **GitHub** : [MOHAMED-EL-HADDIOUI/backoffice](https://github.com/MOHAMED-EL-HADDIOUI/backoffice.git)
- **Email** : [mohamedelhaddiouioffcile@gmail.com](mailto:mohamedelhaddiouioffcile@gmail.com)
