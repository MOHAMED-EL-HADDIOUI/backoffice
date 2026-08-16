# Matrice de comparaison de la spécification de release

## Sources

- `pasted_content.txt` : spécification technique de release finale, avec exigences notifications, accessibilité, i18n/RTL, thème, performance, sécurité, tests, build et verdict.
- `pasted_content_2.txt` : consignes opératoires imposant la comparaison avec le repository, l’implémentation réelle, les tests disponibles et un verdict limité à `PRODUCTION READY`, `CONDITIONALLY PRODUCTION READY` ou `NOT PRODUCTION READY`.

## État comparé

| Exigence | Surface concernée | État actuel après cette passe | Preuve ou limite |
|---|---|---|---|
| Notifications persistantes owner-scoped | `server/db.ts`, `server/routers.ts`, `DashboardLayout.tsx`, `drizzle/schema.ts` | Implémenté | Table persistante, lecture/suppression et mutations de lecture avec propriétaire |
| Filtres Toutes/Lues/Non lues | Centre de notifications | Implémenté | Contrat tRPC borné, filtre serveur, UI avec onglets accessibles |
| Tout marquer comme lu | Backend + centre UI | Implémenté | Mutation persistante `markAllRead`, invalidation des listes |
| Polling contrôlé | Centre de notifications | Partiellement implémenté | Intervalle de 10 s, 12 cycles maximum, cleanup React; le backend d’analyse reste une mutation synchrone |
| Statuts pending/running/completed/failed | Analyse documentaire | Partiellement implémenté | Progression locale par étapes et statuts persistés completed/failed; pending/running ne sont pas une machine d’état backend dédiée |
| Isolation utilisateur | DB et procédures protégées | Implémenté dans les contrats existants | Toutes les opérations notifications ajoutent `ownerId` |
| Accessibilité clavier/screen-reader/axe | Toutes surfaces | Partiellement vérifiée | Tests statiques et capture runtime existants; revue axe/screen-reader exhaustive à exécuter |
| FR/EN/AR et RTL | `shared/i18n.ts`, shell | Implémenté | Nouvelles clés de notifications ajoutées dans les trois locales |
| Light/Dark/System | Theme context et shell | Implémenté | Préférence existante, sélecteur global conservé |
| Code splitting | `App.tsx`, imports export | Implémenté avec limite | Routes et exports différés; chunks fournisseur et Home restent > 500 kB |
| Validation repository | scripts package | Partielle | TypeScript, Vitest et build exécutés; lint/audit/E2E dédiés absents des scripts vérifiés |

## Verdict de travail

Le statut recommandé avant audit final complémentaire est **CONDITIONALLY PRODUCTION READY**. Les raisons sont limitées aux preuves encore manquantes (axe/screen-reader complet, audit hardcoded/RTL et validation E2E) et à la limite documentée de la progression backend pending/running. Aucun résultat de validation absent ne doit être présenté comme réussi.
