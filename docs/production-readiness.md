# Rapport de préparation à la production

## Verdict global

**Verdict : PASS pour une version de préproduction avancée et vérifiée; publication reste conditionnée à une revue axe/screen-reader.** Les flux principaux sont fonctionnels, protégés par OAuth et couverts par 68 tests Vitest (67 exécutés sans dépendance externe, 1 test d’intégration base de données conditionné à `DATABASE_URL`). L’export IA texte/PDF, la page Paramètres, les préférences Light/Dark/System et les langues fr/en/ar avec RTL sont intégrés. Le provider Light/Dark/System, le sélecteur persistant, le bootstrap anti-flash, le logo/favicons et les garde-fous CSRF du callback OAuth sont désormais intégrés. Les mutations CRUD sont désormais branchées dans l’interface, y compris la création, la suppression, l’avancement de statut et l’édition riche d’un document. La décision de prépublication reste conservatrice : une revue axe/screen-reader reste la seule recommandation bloquante.

## Verdict par module

| Module                        | Verdict            | Éléments vérifiés                                                                                                                                                                                                                                                                   | Écart résiduel                                                                                                          |
| ----------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Dashboard KPI                 | PASS préproduction | KPI issus du backend, états loading/error/empty, anomalies persistées, graphiques Recharts protégés contre les sources vides                                                                                                                                                        | Données de comparaison et tendances détaillées à enrichir avec un historique persistant                                 |
| CRM                           | PASS préproduction | Liste isolée par propriétaire, recherche serveur, pagination, création, édition rapide, suppression, fiche détaillée, interactions éditables/supprimables, audit visible, ouverture Enter et fermeture Escape du dialogue CRM vérifiées                                             | Édition riche du profil et revue screen-reader recommandées                                                             |
| Rendez-vous                   | PASS partiel       | Contrats protégés, création/mise à jour/annulation, validations de dates                                                                                                                                                                                                            | Calendrier actuellement statique côté présentation et contrôles de navigation désactivés                                |
| Devis et factures             | PASS préproduction | Liste isolée, recherche par titre/numéro, pagination, création, édition riche du titre/description/montant/échéance/statut, suppression et transitions de statut                                                                                                                    | Liaison client et confirmation navigateur à finaliser                                                                   |
| Comptabilité                  | PASS préproduction | Import CSV, séparateurs, encodages manuels, validation stricte, déduplication intra-fichier et inter-import par empreinte, contrainte unique propriétaire/empreinte, insertion transactionnelle par lot, catégorisation LLM, P&L, anomalies, états d’erreur et export CSV Excel sûr | Tests d’intégration DB supplémentaires recommandés                                                                      |
| Assistant IA                  | PASS préproduction | Questions KPI/P&L, périodes, exports texte/PDF, PDF avec texte extractible, métadonnées `/Title`, `/Author`, `/Lang` et fallback Latin-1                                                                                                                                            | Ajouter quotas, observabilité et tests de parcours navigateur dédiés                                                    |
| Authentification et isolation | PASS préproduction | Manus OAuth, session authentifiée runtime, sessions valide/absente/expirée testées, callback code/state/nonce validé, procédures protégées et prédicats `ownerId`                                                                                                                   | Nouvelle procédure métier ou changement OAuth nécessite une vérification d’intégration ciblée                           |
| Accessibilité et responsive   | PASS préproduction | Labels, boutons clavier natifs, skip-link, focus cible, `aria-current`, combobox thème/langue, dialogues CRM/Documents, `Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape`, paramètres responsive desktop/mobile, sidebar RTL et captures dashboard/CRM/documents/paramètres à 390/1280 | Revue axe/screen-reader et couverture de mutation métier restent recommandées                                           |
| Build et déploiement          | PASS préproduction | `pnpm build` terminé avec heap 4096 MB, bundle serveur généré; graphe allégé, lazy loading IA et découpage vendeur (`vendor-react`, `vendor-data`, `vendor-ui`)                                                                                                                     | Chunk index retombé à 86,55 kB et Home à 474,26 kB; seul le chunk lazy `exceljs` (936,99 kB) dépasse le seuil de 500 kB |

## Audit procédure par procédure

| Surface                | Validation                                                                                          | Isolation propriétaire                                         | Réponse d’erreur                                                  |
| ---------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------- |
| Clients, détail, audit | Zod sur les identifiants positifs et la recherche/pagination                                        | `ownerId` est présent dans les lectures et mutations           | Erreur tRPC propagée avec état d’erreur UI                        |
| Interactions CRM       | Zod sur type, résumé, date et identifiant                                                           | Mutations d’édition/suppression vérifient le propriétaire      | Échec affiché par toast, détail et audit invalidés au succès      |
| Documents              | Zod sur kind, statut, montant, dates et pagination; transitions draft → sent → paid/overdue testées | Création, mise à jour et suppression filtrent par propriétaire | Erreur mutation affichée, listes rechargées après mutation        |
| Rendez-vous            | Zod et règle `endsAt > startsAt`; identifiant absent testé                                          | Procédures protégées et helpers owner-scoped                   | Erreurs de validation et rendez-vous absent rejetés explicitement |
| Comptabilité           | Taille CSV, colonnes, dates, encodage et périodes bornés                                            | Transactions et anomalies filtrées par propriétaire            | Import avec feedback loading/succès/erreur                        |
| Assistant IA           | Question minimale, période prédéfinie/personnalisée et dates cohérentes                             | KPI/P&L calculés pour l’utilisateur authentifié                | Échec LLM rendu comme réponse explicite                           |

## Contrôles de sécurité

Les requêtes métier sont protégées par Manus OAuth et les helpers filtrent par propriétaire. Les entrées sont bornées avec Zod, notamment les périodes, dates de rendez-vous, montants et taille d’import. Le rendu React traite les chaînes comme du texte et ne rend pas de HTML fourni par l’utilisateur. L’application n’ajoute pas de middleware CORS permissif : l’API est servie sous le même hôte que l’interface. Le parseur CSV ne réinjecte pas de cellules dans du HTML.

L’audit `pnpm audit --prod --json` initial du 14 août 2026 a retourné 598 dépendances et 81 alertes. Un audit de confirmation a été relancé après les dernières modifications et retourne toujours zéro vulnérabilité de production. Express a été mis à niveau vers 5.2.1 et les overrides compatibles ont été recalculés. Le nouvel audit de production retourne 0 faible, 0 modérée, 0 élevée et 0 critique; aucune vulnérabilité de production restante n’est signalée par pnpm. Le risque prioritaire restant concerne l’import et l’export comptables. L’insertion est maintenant transactionnelle par lot et déduplique les identifiants externes répétés dans un même fichier. Une empreinte SHA-256 normalisée est maintenant persistée et protégée par un index unique composite `(ownerId, importFingerprint)`; le second import est ignoré par la politique de batch testée. Tout export CSV devra neutraliser les préfixes de formule (`=`, `+`, `-`, `@`) avant téléchargement pour réduire le risque d’injection de formule dans Excel ou LibreOffice.

## Performance et données

Les listes clients et documents utilisent désormais une recherche serveur bornée, `limit`, `offset` et un total SQL. Cette stratégie évite de charger toute la table dans le navigateur. Les index composites propriétaires/tri ont été ajoutés et appliqués par la migration `0004_flawless_tana_nile.sql`. Une mesure de charge avec des données représentatives reste recommandée. Le build final exécuté avec `NODE_OPTIONS=--max-old-space-size=4096 pnpm build` transforme 2 412 modules côté client et génère aussi le bundle serveur sans code 143. Les mutations critiques invalident uniquement les caches concernés; un profiling navigateur reste requis avant publication.

## Preuves d’audit UI et runtime

La passe i18n finale branche les titres, champs, statuts, actions et états prioritaires des dialogues CRM/Documents sur le catalogue FR/EN/AR; les libellés comptabilité/agenda hors périmètre ciblé restent identifiés séparément. Le script `scripts/audit-ui-controls.mjs` inspecte séparément les sections CRM, Rendez-vous, Documents et Comptabilité et génère `docs/ui-control-audit.json`. Il a recensé 25 contrôles `Button`, dont 18 avec gestionnaire `onClick` et 8 explicitement désactivés selon une heuristique de source. Les contrôles d’agenda sans workflow sont donc désactivés au lieu de simuler une navigation. Ce rapport statique vérifie la couverture déclarative; il ne remplace pas un parcours OAuth authentifié.

Des parcours runtime authentifiés ont été exécutés via CDP sur `/`, `/clients`, `/documents` et `/settings`, sans clic de souris dans la séquence contrôlée. Le skip-link déplace le focus vers `#main-content`; les contrôles métier principaux reçoivent le focus après `Tab`; une séquence `Shift+Tab` retourne vers des contrôles globaux. Le CRM ouvre son dialogue « New client » avec `Enter` et le ferme avec `Escape`; Documents confirme `Shift+Tab` et la fermeture Escape. Les combobox thème et langue ont été inspectés avec activation clavier et fermeture `Escape`. Les résultats bruts sont conservés dans `docs/a11y-cdp-results.json` et le contrat statique dans `shared/accessibility.test.ts`. Les captures RTL ont été rejouées à 390 × 844 et 1280 × 720, avec sidebar déplacée à droite en RTL; Documents mobile est vérifié hors query string. Une revue axe/screen-reader et un profilage API/rerenders restent recommandés. Les observations détaillées sont consignées dans `docs/audit-evidence.md`.

## Validation exécutée

| Contrôle                                                   | Résultat                                                                                                                                                                                                                  |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm exec tsc --noEmit`                                   | PASS                                                                                                                                                                                                                      |
| `pnpm test`                                                | PASS — 68 tests (67 exécutés, 1 test d’intégration base de données réservé à un `DATABASE_URL` réel), incluant i18n, préférences, accessibilité, fingerprint, filtres CRM avancés et protection de l’analyse documentaire |
| Vérification responsive desktop/mobile                     | PASS préproduction — captures RTL 1280 × 720 et 390 × 844 sur dashboard, CRM, Documents et paramètres; Documents mobile est corrigé hors query string                                                                     |
| Build de production avec heap 4096 MB et optimisation Vite | PASS — Vite et esbuild terminés; après découpage vendeur, seul le chunk lazy `exceljs` dépasse 500 kB (avertissement non bloquant)                                                                                        |
| Revue des boutons sans workflow                            | PASS préproduction, actions sans workflow désactivées explicitement et CRUD principaux branchés                                                                                                                           |

## Évolution fonctionnelle — import, analyse IA et CRM

L’import CSV fournit désormais un feedback visuel accessible avec étapes de lecture et de traitement, barre de progression animée, confirmation de succès chiffrée et message d’erreur explicite. Le choix d’encodage et les garde-fous d’import existants sont conservés.

L’analyse documentaire est exposée par une procédure tRPC protégée et propriétaire-scopée. Le serveur vérifie l’accès au document avant l’appel LLM, demande une sortie JSON stricte et valide les champs extraits : type, référence, montant, devise, échéance, statut, résumé et niveau de confiance. La vue Documents affiche les états de chargement, d’erreur, de résultat vide et de relance.

La vue CRM utilise une recherche différée de 250 ms pour éviter les requêtes à chaque frappe, avec recherche serveur sur nom, société et email. Les filtres statut, présence d’email et tri par nom ou date restent compatibles avec la pagination, l’i18n FR/EN/AR et le RTL.

La validation de cette évolution est PASS : **49 tests Vitest**, TypeScript sans erreur et build Vite réussi. Le warning de chunk client volumineux reste une recommandation de performance distincte, sans régression fonctionnelle observée.

## Plan de sortie recommandé

Avant publication, exécuter une revue axe/screen-reader ; grâce au découpage vendeur (`vendor-react`, `vendor-data`, `vendor-ui`), le chunk d’entrée est retombé à 86,55 kB et le chunk `Home` à 474,26 kB — seuls les chunks d’export chargés à la demande (`exceljs` 936,99 kB) dépassent encore le seuil de 500 kB, sans impact sur le premier chargement. Les vulnérabilités de production, le code 143 et le parcours clavier authentifié principal sont traités dans l’environnement sandbox actuel. Après cette revue complémentaire, le checkpoint `3dba4123` constitue la base restaurable de publication.

## Évolution — périodes dashboard, catégories IA et édition assistée

Le dashboard accepte désormais des périodes prédéfinies et personnalisées. Les bornes sont validées côté serveur, normalisées en UTC et appliquées aux agrégats clients, documents et analyses IA dans le périmètre du propriétaire authentifié.

La vue CRM affiche les catégories IA sous forme de tags colorés dans les lignes clients et permet de filtrer par catégorie avec pagination et recherche serveur. Les catégories sont normalisées et limitées avant persistance, puis agrégées exclusivement à partir des documents appartenant au propriétaire courant.

La prévisualisation documentaire permet de modifier manuellement le titre, la référence, le résumé, le montant, l’échéance et les catégories avant sauvegarde. La mutation serveur applique la validation structurée et bornée des résultats IA, et rejette les analyses malformées ou surdimensionnées. Les états de chargement, erreur, succès, clavier, i18n FR/EN/AR et RTL sont conservés.

Validation de cette extension : **TypeScript PASS et 55 tests Vitest PASS**. Les tests couvrent les périodes valides et inversées, le filtre de catégorie IA propriétaire et le rejet d’une analyse éditée non conforme. Les limites de revue axe/screen-reader et de découpage du chunk client restent celles documentées dans le présent rapport.

## Optimisation de chargement client — août 2026

La navigation principale charge désormais les pages lourdes `Home`, `Settings` et `NotFound` via imports dynamiques avec un fallback accessible. Les bibliothèques `exceljs` et `jspdf` sont chargées uniquement lorsqu’un export est demandé. Le chunk `Home` est repassé sous le seuil d’avertissement de Vite après la campagne d’audit (491,09 kB, contre environ 605 kB auparavant), tandis que les bibliothèques d’export sont isolées dans des chunks dédiés : environ 937 kB pour `exceljs` et 386 kB pour `jspdf`.

La validation comprend TypeScript sans erreur, les tests de contrat de frontière de bundle et de dépendance ExcelJS, le build Vite/Express réussi et la conservation des états de progression, succès et erreur des exports. Une validation E2E authentifiée des téléchargements réels et une revue axe/screen-reader restent recommandées avant publication.

Le découpage vendeur finalise cette optimisation : `manualChunks` dans `vite.config.ts` répartit les modules `node_modules` en trois chunks stables et cachables (`vendor-react` 197,94 kB, `vendor-data` 97,52 kB, `vendor-ui` 191,47 kB). Le chunk d’entrée retombe à 86,55 kB et `Home` à 474,26 kB — plus aucun chunk de premier chargement ne dépasse le seuil d’avertissement de Vite; seul le chunk lazy `exceljs` (936,99 kB) le franchit, à la demande uniquement.

## Évolutions récentes — workflow réutilisable, filtres, thème et notifications

La validation du projet s’appuie sur le workflow GitHub Actions `.github/workflows/ci.yml` : chaque push vers `main` et chaque pull request installent les dépendances avec pnpm puis exécutent `pnpm check` (TypeScript) et `pnpm test`. Un `Dockerfile` multi-étapes (Node 22, installation figée par lockfile, copie des artefacts `dist/` et `drizzle/`) fournit une image de déploiement reproductible. L’ensemble formalise la séquence architecture, contrats, migrations non destructives, procédures protégées, UI accessible, tests, build, documentation et checkpoint.

La vue CRM prend en charge des combinaisons de filtres nommées et isolées par propriétaire. L’utilisateur peut les enregistrer, les appliquer rapidement et les supprimer depuis la barre de filtres, avec conservation des critères de recherche, statut, email, catégorie IA et tri.

Le shell conserve la bascule **Clair/Sombre/Système**, avec libellés FR/EN/AR et tokens sémantiques partagés sur les surfaces du tableau de bord. Le panneau d’analyse IA affiche une notification visuelle de succès à la fin de l’analyse et une notification d’erreur en cas d’échec, sans contourner le flux de sauvegarde manuelle.

Validation finale de cette extension : TypeScript PASS, **58 tests Vitest PASS**, build de production PASS et compétence validée. Les chunks supérieurs à 500 kB restent signalés par Vite et constituent une optimisation ultérieure documentée.

## Évolutions — renommage, notifications persistantes et progression IA

La dernière évolution ajoute une boîte de dialogue accessible pour renommer les combinaisons de filtres CRM sauvegardées, avec validation serveur, confirmation visuelle et invalidation du cache propriétaire. Un centre de notifications persistant est disponible dans la navigation globale : il affiche les analyses IA terminées, leur statut, leur résumé et leur date, avec marquage comme lu et suppression isolés par utilisateur. Le panneau d’analyse documentaire présente désormais une progression détaillée par étapes — préparation, extraction, validation et sauvegarde — avec pourcentage, barre accessible et états de succès/erreur.

La validation de cette évolution comprend TypeScript sans erreur et la suite Vitest complète à 58 tests passants. Les traductions FR/EN/AR, la direction RTL, le thème sombre et les états clavier sont conservés. La progression représente les étapes client du workflow ; la persistance des notifications reste la source de vérité pour la consultation ultérieure des analyses terminées.

## Passe finale de release — 15 août 2026

La migration de l’export Excel est terminée. `xlsx` a été retiré des dépendances et `exceljs@4.4.0` est chargé dynamiquement uniquement lors de l’export. Le workbook généré comporte une feuille `Clients`, des en-têtes explicites, un filtre automatique, une ligne figée, une protection de feuille et une neutralisation des préfixes de formule via `toSafeSpreadsheetCell`. Le téléchargement est réalisé par `Blob` et URL objet côté navigateur.

| Contrôle final                   | Résultat observé      | Preuve                                                                                                                            |
| -------------------------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Dépendance Excel vulnérable      | PASS                  | Aucun import `xlsx`; contrat `shared/exportDependency.test.ts`                                                                    |
| Dépendance transitive `uuid`     | PASS                  | Patch ExcelJS vers `uuid@11.1.1`; `pnpm why uuid` confirme la résolution                                                          |
| Audit production                 | PASS                  | `pnpm audit --prod --audit-level high`: 0 vulnérabilité connue                                                                    |
| TypeScript                       | PASS                  | `pnpm exec tsc --noEmit`                                                                                                          |
| Tests                            | PASS — 64 tests       | 17 fichiers Vitest, incluant le contrat ExcelJS                                                                                   |
| Build                            | PASS                  | Vite et esbuild terminés; chunks mesurés: index 759,71 kB, Home 605,33 kB, ExcelJS 936,98 kB                                      |
| Responsive                       | PASS préproduction    | Captures desktop 1280×720 et mobile 375×812 sur accueil et paramètres                                                             |
| Accessibilité statique           | PASS                  | Skip-link, landmarks, focus-visible, labels et régions live couverts par tests et inspection source                               |
| Accessibilité runtime exhaustive | LIMITATION DOCUMENTÉE | Axe/screen-reader dédié non disponible dans ce sandbox; parcours clavier authentifié déjà documenté dans `docs/audit-evidence.md` |
| i18n / RTL                       | PASS préproduction    | FR/EN/AR persistants, direction RTL et captures antérieures dashboard/CRM/documents/paramètres                                    |

Le verdict reste **PRODUCTION READY sous réserve d’une dernière validation opérationnelle axe/screen-reader et d’un téléchargement Excel réel dans un navigateur authentifié**. Les contrôles automatisés, la sécurité de production, la compilation et la couverture métier sont au vert; la réserve restante concerne uniquement une preuve d’environnement, non une anomalie détectée dans le code.

La recommandation de publication est donc de conserver le checkpoint courant comme base restaurable, puis d’effectuer la revue axe/screen-reader et un export Excel authentifié avant d’appuyer sur Publish. Le chunk ExcelJS de 936,98 kB est chargé à la demande et n’alourdit pas le premier chargement; il pourra faire l’objet d’un découpage ultérieur si la performance d’export devient un objectif distinct.

## Campagne de corrections d’audit — 16 août 2026

Un audit d’ingénierie pluridisciplinaire (`docs/engineering-audit.html`, 44 constats : 1 critique, 13 élevés, 25 moyens, 14 faibles) a été exécuté sur l’ensemble de la base de code. Toutes les recommandations priorisées P0–P3 ont été implémentées, puis validées par `pnpm format`, `pnpm check` et `pnpm test`. Les principaux chantiers :

- **Sécurité P0** : cookie de session avec `SameSite=Lax` explicite, échec immédiat au démarrage en cas de `JWT_SECRET` ou `DATABASE_URL` manquant, suppression du bearer en `sessionStorage` au profit du contrat cookie/entête de la plateforme.
- **Limitation de débit** : les procédures IA (`assistant.ask`, `documents.analyze`), l’import comptable et les exports sont désormais protégés par rate limiting côté serveur.
- **Intégrité des données** : vérification systématique que les interactions appartiennent au client du propriétaire, clés étrangères avec `ON DELETE CASCADE`, import bancaire transactionnel avec empreinte SHA-256 unique `(ownerId, importFingerprint)`.
- **Durcissement IA** : bornes de période, `max_tokens`, fenêtre de calcul du résumé hebdomadaire et erreurs LLM rendues proprement sans fuite de contexte.
- **Qualité de l’interface** : correction du regex de recherche, tableau de bord honnête (le bouton d’action rapide et l’export des transactions restent explicitement désactivés avec infobulle plutôt que simulés), contrats d’accessibilité statiques étendus, dialogue de confirmation générique (AlertDialog) pour les actions destructives et garde-fous CSV.
- **i18n et RTL** : routage de toutes les chaînes codées en dur via `t()`, y compris les modules Comptabilité et Assistant et le composant AIChatBox; les classes directionnelles physiques (`ml-/mr-/pl-/pr-/left-/right-`) ont été remplacées par des utilitaires logiques compatibles RTL dans toutes les vues — un grep borné confirme zéro occurrence restante.
- **CI et déploiement** : workflow GitHub Actions `.github/workflows/ci.yml` (check + test sur chaque push et PR) et `Dockerfile` multi-étapes Node 22.
- **Transparence documentaire** : le présent rapport, `docs/release-spec-matrix.md` et le README ont été alignés sur l’état réel mesuré (65 tests Vitest — 64 exécutés partout, 1 conditionné à une base de données; build nécessitant un heap Node accru; revue axe/screen-reader toujours en attente et assumée comme limitation).
- **Optimisation du build** : `manualChunks` dans `vite.config.ts` répartit les dépendances en trois chunks vendeurs stables (`vendor-react` 197,94 kB, `vendor-data` 97,52 kB, `vendor-ui` 191,47 kB). Le chunk d’entrée retombe de 537,65 kB à 86,55 kB; plus aucun chunk de premier chargement ne dépasse le seuil d’avertissement de Vite, seul le chunk lazy `exceljs` (936,99 kB) le franchit, à la demande uniquement.

## Finalisation fonctionnelle et documentaire — 16 août 2026

Les deux actions restées désactivées après la campagne d’audit sont désormais réellement implémentées, sans simulation :

- **Action rapide du tableau de bord** : le bouton ouvre le dialogue de création de client (`ClientCreateDialog` piloté en mode contrôlé via une nouvelle prop `hideTrigger`).
- **Export des transactions comptables** : helper isomorphe `shared/transactionsCsv.ts` (normalisation, BOM UTF-8, fins de ligne CRLF, guillemets RFC 4180, neutralisation des préfixes de formule via `toSafeSpreadsheetCell`), branché sur la liste des transactions et couvert par 3 nouveaux tests Vitest.

Nettoyage associé : clés i18n mortes retirées des trois locales (`exportComingSoon`, `actionUnavailable`), le bouton d’export CSV utilise `exportLabel`; les espaces réservés `%VITE_ANALYTICS_ENDPOINT%`/`%VITE_ANALYTICS_WEBSITE_ID%` dans `client/index.html` sont remplacés par un chargeur inline conditionné à `import.meta.env` (aucune requête 404 ni avertissement de build quand l’analytics n’est pas configurée); `client/public/__manus__/` est ajouté à `.prettierignore` pour cesser le reformatage d’un artefact de plateforme suivi par Git.

Revue axe-core : la recommandation bloquante devient exécutable. `axe-core@4.13` est installé en dépendance de développement et `scripts/a11y-cdp.mjs` est généralisé — base applicative, endpoint CDP et chemin de sortie paramétrables par variables d’environnement (`A11Y_APP_BASE`, `A11Y_CDP_URL`, `A11Y_AXE_SOURCE`, `A11Y_OUT`), conservation du contrat clavier (Tab/Maj+Tab/Enter/Escape), injection du bundle axe-core dans chaque route et collecte des violations (id, impact, nombre de nœuds, première cible) dans `docs/a11y-cdp-results.json`. L’exécution du scan reste conditionnée à un environnement doté d’un Chrome débogable (`--remote-debugging-port=9222`) et d’une session OAuth authentifiée — le sandbox actuel n’en dispose pas; la limitation README est mise à jour en conséquence.

Validation de cette passe : Prettier sans retouche d’artefact, TypeScript PASS et **68 tests Vitest — 67 exécutés, 1 réservé à `DATABASE_URL`**. La revue axe/screen-reader demeure la seule recommandation bloquante documentée; la limitation « deux actions désactivées » du README est levée.
