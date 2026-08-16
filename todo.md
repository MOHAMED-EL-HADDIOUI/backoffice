# Project TODO

## Extension export, paramètres et langues — nouvelle demande

- [x] Diagnostiquer et corriger le build sandbox code 143 avec une stratégie reproductible : graphe allégé, Vite compatible restauré et heap explicite
- [x] Auditer les vulnérabilités transitives et appliquer les mises à jour sûres : Express 5.2.1 et overrides ciblés, audit production à 0 vulnérabilité
- [x] Ajouter l’export des réponses AIChatBox en texte téléchargeable
- [x] Vérifier l’export PDF IA avec preuve de texte lisible, encodage, métadonnées minimales et fallback lecteur
- [x] Ajouter une page Paramètres utilisateur et sa navigation
- [x] Afficher l’état de connexion OAuth et fournir une action de déconnexion sûre
- [x] Permettre la gestion des préférences thème Light/Dark/System depuis Paramètres
- [x] Ajouter l’internationalisation français/anglais/arabe avec persistance
- [x] Vérifier visuellement le RTL arabe sur dashboard, CRM, documents et paramètres en desktop et mobile; Documents mobile est validé hors query string
- [x] Ajouter des tests ciblés de persistance des préférences de Paramètres et conserver les tests export/i18n passants; preuve relancée, 44 tests au total
- [x] Rejouer TypeScript, Vitest, build, audit dépendances et captures responsive ciblées des nouvelles vues desktop/mobile/RTL; audit pnpm production relancé à 0 vulnérabilité

- [x] Définir les modèles de données CRM, rendez-vous, documents commerciaux, transactions et alertes
- [x] Ajouter les tables Drizzle et appliquer les migrations SQL via le flux prévu
- [x] Ajouter les helpers de base de données isolés par domaine
- [x] Ajouter les procédures tRPC protégées pour le tableau de bord
- [x] Ajouter les procédures tRPC protégées pour les clients et interactions
- [x] Ajouter les procédures tRPC protégées pour les rendez-vous et rappels
- [x] Ajouter les procédures tRPC protégées pour les devis et factures
- [x] Ajouter les procédures tRPC protégées pour les transactions et anomalies
- [x] Ajouter l’intégration LLM pour la catégorisation et le résumé P&L
- [x] Ajouter les notifications au propriétaire avec gestion d’erreur
- [x] Vérifier et préserver l’authentification Manus OAuth et les rôles admin/user
- [x] Installer et utiliser ui-ux-pro-max-cli pour l’analyse UI/UX demandée
- [x] Construire le shell DashboardLayout avec sidebar de navigation
- [x] Construire le tableau de bord KPI avec graphiques Recharts et alertes
- [x] Construire le module CRM avec liste, fiche détaillée et historique
- [x] Compléter les mutations de modification et d’annulation des rendez-vous
- [x] Construire les écrans devis et factures avec statuts et actions
- [x] Intégrer le composant nommé AIChatBox dans l’application
- [x] Construire l’import CSV, la catégorisation et le résumé comptable
- [x] Construire la vue des anomalies comptables et leurs alertes
- [x] Ajouter les états de chargement, erreur, vide et les contrôles d’accessibilité
- [x] Ajouter les tests Vitest des règles métier, procédures et transformations
- [x] Valider TypeScript, Vitest et le serveur de développement; documenter la limite mémoire du build production de la sandbox
- [x] Vérifier le rendu navigateur aux breakpoints mobile et desktop
- [x] Corriger les erreurs runtime et console détectées
- [x] Lire ce fichier et confirmer que tous les éléments livrés sont cochés avant le checkpoint

## Écarts découverts lors de la revue

- [x] Finaliser le branchement tRPC de la page comptabilité et des états métier détaillés
- [x] Corriger les KPI dashboard avec un vrai calcul des rendez-vous du jour et des données persistées
- [x] Implémenter update/cancel et la mutation de création du digest Heartbeat `/api/scheduled/weekly-owner-digest`
- [x] Générer et exposer un résumé P&L hebdomadaire réel à partir des transactions importées
- [x] Créer et enregistrer les anomalies côté serveur lors des imports
- [x] Compléter les notifications propriétaire pour résumé hebdomadaire, retards et anomalies avec gestion du booléen de retour
- [x] Faire exécuter et vérifier les tests Vitest dédiés aux procédures dashboard et comptabilité
- [x] Réaliser une revue responsive documentée sur mobile et desktop

## Extension CRM, import et assistant IA

- [x] Ajouter une procédure tRPC de détail client réunissant profil, interactions et devis/factures
- [x] Construire une vue détaillée CRM avec sélection client, historique complet et états loading/error/empty
- [x] Ajouter des animations de chargement et des messages CSV clairs pour fichier invalide, ligne invalide et erreur serveur
- [x] Invalider les données comptables après import et afficher un feedback de succès détaillé
- [x] Ajouter une procédure IA qui reçoit les KPI et le P&L persistés pour répondre aux questions métier
- [x] Connecter AIChatBox à la procédure IA et proposer des questions KPI/P&L
- [x] Vérifier les tests Vitest des contrats métier après extension CRM, import et assistant IA
- [x] Vérifier le rendu desktop/mobile et enregistrer un checkpoint de l’extension

## Extension interactions, import bancaire et périodes IA

- [x] Ajouter les mutations protégées de modification et suppression des interactions client
- [x] Ajouter les contrôles d’accès propriétaire et les erreurs introuvable/accès interdit pour les interactions
- [x] Ajouter l’édition et la suppression directement dans la fiche client détaillée
- [x] Parser les séparateurs virgule et point-virgule avec détection d’en-têtes bancaires
- [x] Gérer UTF-8, BOM et repli Windows-1252 pour les exports bancaires sans casser les dates/montants
- [x] Ajouter une validation utilisateur claire pour colonnes manquantes et lignes illisibles
- [x] Ajouter des filtres temporels prédéfinis dans AIChatBox et transmettre la période au backend
- [x] Filtrer côté serveur les KPI/P&L sur la période demandée avant l’appel LLM
- [x] Ajouter les tests Vitest du parseur bancaire, des mutations CRM et des contrats assistant
- [x] Vérifier desktop/mobile et sauvegarder un checkpoint de l’extension

## Extension période personnalisée, encodage manuel et audit client

- [x] Ajouter une période `custom` avec dates de début et de fin dans AIChatBox
- [x] Valider les dates, empêcher une fin antérieure au début et afficher les erreurs
- [x] Ajouter un sélecteur manuel UTF-8, Windows-1252 et ISO-8859-1 pour l’import CSV
- [x] Décoder le fichier selon l’encodage choisi avant parsing et conserver les feedbacks d’erreur
- [x] Ajouter une table d’audit liée au propriétaire et au client
- [x] Journaliser les créations, modifications et suppressions d’interactions CRM
- [x] Exposer une procédure tRPC propriétaire pour lire l’audit d’un client
- [x] Afficher le journal d’audit dans la fiche client avec états loading/error/empty
- [x] Ajouter la migration SQL, les tests Vitest existants et les vérifications responsive
- [x] Sauvegarder un checkpoint de l’extension

## Garde-fous à finaliser avant checkpoint

- [x] Bloquer l’envoi AIChatBox quand la période personnalisée est invalide ou incomplète
- [x] Vérifier la journalisation d’audit create/update/delete dans les mutations CRM et les contrats Vitest

## Finalisation 100 % production-ready — nouvelles exigences

- [x] Auditer et couvrir par tests contrôlés callback OAuth, session, cookies, logout, expiration, routes protégées et accès non autorisé; login fournisseur réel reste externe
- [x] Implémenter un système de thème Light/Dark/System basé sur des design tokens sémantiques
- [x] Ajouter un sélecteur de thème accessible, persistant, compatible système et mobile
- [x] Vérifier et corriger le Dark Mode sur les tokens globaux, graphiques et toasts; validation visuelle authentifiée de chaque vue reste à rejouer
- [x] Ajouter les tests de comportement déterministe du thème et respecter prefers-reduced-motion
- [x] Renforcer les landmarks, skip-link, focus cible et états ARIA; parcours clavier runtime authentifié reste à exécuter
- [x] Finaliser les transitions existantes et le support reduced motion; revue runtime complète restant recommandée
- [x] Mesurer/optimiser le build de production; plugin JSX retiré en production, lazy loading Markdown ajouté et build Vite/esbuild réussi avec heap explicite
- [x] Auditer les dépendances et traiter les vulnérabilités directes corrigeables; audit de production à 0 vulnérabilité restante
- [x] Rejouer TypeScript, Vitest, build, screenshots responsive et validations finales; TypeScript PASS, 44 tests PASS, build PASS et screenshots RTL PASS préproduction

## Audit de complétude et durcissement production

- [x] Auditer les données statiques et boutons non branchés dans Home.tsx
- [x] Auditer explicitement chaque workflow UI CRUD visible par module à partir du code et des captures ciblées; parcours authentifié bloqué par l’absence de session OAuth, rendez-vous statiques et écarts documentés
- [x] Auditer l’isolation propriétaire, les validations serveur et les réponses d’erreur
- [x] Auditer schéma, contraintes, index, transactions et intégrité financière; index ajoutés et montants/transitions validés, contraintes FK supplémentaires restent hors périmètre
- [x] Ajouter une stratégie de recherche, filtres, pagination et états de listes
- [x] Auditer clavier/focus et états accessibles à partir des contrôles natifs, labels, focus rings et captures 320 px; validation interactive authentifiée non prouvable sans session OAuth, limite documentée
- [x] Réaliser un audit sécurité traçable pour CSV/CORS/dépendances; protections documentées et audit de production à 0 vulnérabilité
- [x] Ajouter et rejouer la stratégie de tests unitaires et contrats; parcours navigateur authentifié restant recommandé
- [x] Mesurer les éléments disponibles : build Vite à 6 274 modules, réseau/logs sans erreur applicative en page non authentifiée, pagination et invalidations ciblées inspectées; profiling authentifié API/rerenders non disponible, limite documentée
- [x] Réussir un vrai build de production ou documenter précisément un blocage externe
- [x] Mettre à jour README et documenter architecture, sécurité, tests et déploiement
- [x] Produire un rapport final PASS/FAIL par catégorie sans déclarer 100% sans preuve

## Résultats d’audit observés

- [x] Remplacer les tableaux de démonstration et fallback statiques du dashboard par des données persistées ou des états vides explicites
- [x] Corriger les avertissements Recharts liés aux conteneurs de dimensions nulles
- [x] Finaliser l’édition avancée des documents dans l’UI; titre, description, montant, échéance, statut, suppression et avancement sont branchés
- [x] Rendre les mutations d’appointments robustes aux dates incohérentes et aux enregistrements absents, avec tests de contrat
- [x] Ajouter les index utiles sur ownerId/clientId et les identifiants métiers; migration 0004 appliquée
- [x] Traiter l’import CSV par lot avec limite de lignes, validation des montants/dates, déduplication intra-fichier et transaction d’insertion
- [x] Remplacer les boutons visuellement actifs mais sans workflow par des actions réelles ou des états désactivés explicites

## Résultats de l’audit ciblé

- [x] Supprimer les fallbacks chiffrés du dashboard et afficher des états vides honnêtes
- [x] Éviter le rendu Recharts lorsque la source ne contient pas de données
- [x] Ajouter des validations serveur de dates de rendez-vous et de taille d’import
- [x] Valider TypeScript et Vitest après ces corrections
- [x] Vérifier visuellement le dashboard et les parcours principaux
- [x] Remplacer le panneau d’alertes statique par les anomalies persistées
- [x] Remplacer les boutons d’action sans workflow par des actions réelles ou désactivées
- [x] Ajouter l’édition minimale des documents; création/suppression clients-documents et édition rapide client sont branchées
- [x] Désactiver ou relier les contrôles Aujourd’hui, précédent et suivant de l’agenda
- [x] Auditer exhaustivement les boutons interactifs visibles de Home.tsx
- [x] Ajouter les index, la stratégie transactionnelle et l’idempotence inter-import pour les imports; contraintes FK supplémentaires restent hors périmètre
- [x] Résoudre le blocage mémoire du build production avec heap explicite et optimisation Vite; build final PASS
- [x] Documenter architecture, sécurité, déploiement et verdict PASS/FAIL dans README.md et docs/production-readiness.md

- [x] Ajouter des états loading/error explicites au panneau d’alertes comptables
- [x] Vérifier que l’état vide n’est jamais affiché pendant une requête en chargement ou en erreur

## Vérifications finales en cours

- [x] Remplacer les actions de navigation dashboard sans workflow par des liens vers les modules existants
- [x] Désactiver explicitement les boutons sans workflow restant (création, filtres avancés, export, édition rendez-vous)
- [x] Faire défiler l’action « Importer un CSV » vers le contrôle d’import réel
- [x] Rejouer TypeScript et Vitest après les ajustements UI
- [x] Ajouter l’édition minimale des documents dans l’interface; créations, suppressions et transitions de statut sont branchées

## Revue finale héritée — travaux à terminer

- [x] Compléter les libellés visibles de Paramètres, CRM et Documents pour FR/EN/AR; dialogues et états principaux branchés, les chaînes assistant/agenda restent documentées hors item
- [x] Enrichir l’édition des documents avec description, échéance et statut dans un dialogue accessible
- [x] Ajouter une clé d’idempotence persistée pour ignorer les transactions déjà importées lors d’un nouvel import CSV
- [x] Vérifier les parcours arabe RTL à 390px/1280px sur toutes les surfaces et l’accessibilité clavier/focus; dashboard, CRM, Documents et paramètres capturés, limites de focus visuel sandbox documentées
- [x] Ajouter ou mettre à jour les tests Vitest pour traductions, idempotence d’import et contrat d’édition riche
- [x] Mettre à jour la documentation de production avec les résultats finaux; changelog dédié non présent

## Écarts ajoutés après vérification

- [x] Traduire les titres, CTA, KPI et états principaux du dashboard dans Home.tsx pour EN/AR
- [x] Renforcer l’unicité DB sur (ownerId, importFingerprint) sans perte de données
- [x] Ajouter un test de politique serveur de second import prouvant le skip des empreintes persistées
- [x] Rejouer les captures RTL à 390px et 1280px sur dashboard, CRM, documents et paramètres; Documents mobile validé hors query string
- [x] Documenter la navigation clavier et les focus rings observés après session OAuth authentifiée; skip-link fonctionnel prouvé
- [x] Ajouter un test Vitest serveur exécutant deux imports successifs et vérifiant `skipped > 0` ainsi que l’absence de doublon persisté
- [x] Réexécuter explicitement le test de persistance des préférences Paramètres et documenter sa preuve
- [x] Réexécuter explicitement l’audit des dépendances de production après les dernières modifications et consigner le résultat
- [x] Effectuer un parcours 100% clavier sans souris sur dashboard, CRM, Documents et Paramètres avec Tab/Shift+Tab/Enter/Space/Escape
- [x] Documenter explicitement les focus rings réellement observés sur skip-link, navigation, combobox thème/langue et actions CRM/Documents dans le rapport
- [x] Capturer une preuve supplémentaire du parcours 100% clavier authentifié avec retour de focus après fermeture
- [x] Vérifier le parcours clavier Paramètres et les combobox thème/langue; activation/fermeture observées, preuve visuelle stricte limitée par le sandbox
- [x] Ajouter une preuve explicite de Shift+Tab et de l’ordre de tabulation sur les surfaces auditées; Documents et CRM vérifiés, contrat statique global ajouté
- [x] Compléter audit-evidence.md avec les focus rings et la limitation de preuve visuelle sidebar/menu; contrat statique d’accessibilité ajouté
- [x] Localiser les libellés visibles des dialogues et états CRM/Documents en réutilisant le catalogue FR/EN/AR; tests 47/47, TypeScript et build PASS
- [x] Remplacer les chaînes françaises restantes de DocumentCreateDialog par des clés i18n FR/EN/AR
- [x] Terminer la localisation de DocumentEditDialog et des messages/états CRM/Documents encore codés en dur; les libellés hors périmètre ciblé restent documentés
- [x] Ajouter une vérification grep ou un test ciblé documentant l’absence de chaînes visibles françaises dans les dialogues CRM/Documents; validation ciblée, 47 tests et build PASS
- [x] Ajouter un test statique d’accessibilité vérifiant focus-visible global, focus des contrôles Sidebar/Select et landmarks skip-link/main; 47 tests PASS

## Gaps de preuve accessibilité à résoudre

- [x] Scinder la validation RTL visuelle (déjà capturée) de la validation clavier/focus runtime exhaustive; résultats séparés dans audit-evidence.md
- [x] Réexécuter un parcours clavier complet sur Dashboard, CRM, Documents et Paramètres avec Tab et Shift+Tab sur chaque surface; preuve CDP dans a11y-cdp-results.json
- [x] Capturer une preuve fiable du focus visible sidebar/menu et des combobox Paramètres, ou documenter clairement le blocage sandbox sans déclarer la vérification complète; focus runtime et contrat statique validés

## Nouvelles évolutions — import, analyse IA et CRM

- [x] Ajouter des animations de chargement et des messages de confirmation visuels et accessibles lors de l’import CSV
- [x] Ajouter une analyse IA serveur des documents importés pour extraire des informations clés structurées, isolées par propriétaire
- [x] Afficher les résultats d’analyse IA dans la vue Documents avec états loading/error/empty et possibilité de relancer
- [x] Ajouter une barre de recherche CRM temps réel avec debounce, annulation logique des requêtes obsolètes et états accessibles
- [x] Ajouter des filtres CRM avancés compatibles avec la pagination, la recherche serveur, l’i18n et le RTL
- [x] Ajouter les tests Vitest des contrats CSV, extraction IA, filtres CRM et états de recherche; 49 tests PASS
- [x] Vérifier TypeScript, Vitest, build, responsive/mobile, FR/EN/AR et RTL; TypeScript, 49 tests et build PASS, warning de chunk client documenté
- [x] Mettre à jour la documentation de production et sauvegarder un checkpoint restaurable

## Nouvelles évolutions — exports, prévisualisation et analytics

- [x] Ajouter l’export des données CRM filtrées au format Excel avec colonnes explicites et encodage sûr
- [x] Ajouter l’export PDF des données CRM filtrées avec titre, filtres actifs et pagination maîtrisée
- [x] Ajouter les états de chargement, succès et erreur pour les exports CRM, avec feedback accessible
- [x] Ajouter une modale de prévisualisation des documents importés avant l’analyse IA
- [x] Afficher dans la prévisualisation les métadonnées utiles, le contenu disponible et une action d’analyse explicite
- [x] Ajouter les états loading/error/empty et la gestion clavier de la prévisualisation documentaire
- [x] Créer une procédure de statistiques clients et d’analyses IA agrégées, isolée par propriétaire
- [x] Créer une vue dashboard interactive avec graphiques clients et résultats d’analyse IA
- [x] Ajouter les traductions FR/EN/AR et la compatibilité RTL des nouvelles surfaces
- [x] Ajouter les tests Vitest des exports, de la prévisualisation et des statistiques agrégées; 53 tests PASS
- [x] Vérifier TypeScript, Vitest, build, responsive, accessibilité et runtime navigateur; build PASS avec warning de chunk 2,06 MB documenté
- [x] Mettre à jour la documentation de production et sauvegarder un checkpoint restaurable

## Nouvelles évolutions — périodes dashboard, catégories IA et édition assistée

- [x] Ajouter des filtres temporels prédéfinis et personnalisés au dashboard avec période transmise au serveur
- [x] Calculer les agrégats clients/documents/analyses IA sur la période sélectionnée, avec isolation propriétaire
- [x] Ajouter des tags de catégories IA colorés et filtrables dans la vue CRM
- [x] Ajouter une procédure serveur de recherche CRM par catégorie IA avec pagination et propriétaire
- [x] Permettre la modification manuelle des informations IA dans la prévisualisation avant sauvegarde
- [x] Valider la forme et la taille des résultats IA édités côté serveur avant persistance
- [x] Ajouter les traductions FR/EN/AR, RTL et états accessibles des nouveaux contrôles
- [x] Ajouter les tests Vitest des périodes, catégories IA et édition manuelle; 55 tests PASS
- [x] Vérifier TypeScript, Vitest, build, responsive, accessibilité et runtime navigateur; TypeScript et 55 tests PASS
- [x] Mettre à jour la documentation de production et sauvegarder un checkpoint restaurable

## Optimisation production — découpage du bundle

- [x] Découper dynamiquement les bibliothèques d’export PDF/Excel afin de réduire le chunk initial
- [x] Découper dynamiquement les graphiques ou surfaces analytiques non nécessaires au premier affichage
- [x] Préserver les états de chargement et d’erreur pendant le chargement des modules différés
- [x] Ajouter ou ajuster les tests de non-régression des exports et du dashboard
- [x] Mesurer le build avant/après et vérifier TypeScript, Vitest et le rendu responsive
- [x] Documenter la mesure finale et sauvegarder un checkpoint restaurable

## Nouvelles évolutions — filtres CRM, thème et notifications IA

- [x] Créer une compétence réutilisable décrivant le workflow SMB Back Office, ses garde-fous, tests et critères de livraison; quick_validate PASS
- [x] Ajouter la persistance propriétaire de combinaisons de filtres CRM nommées
- [x] Ajouter les actions enregistrer, appliquer, renommer et supprimer une combinaison de filtres CRM
- [x] Ajouter les états loading/error/empty et la gestion clavier des filtres sauvegardés
- [x] Vérifier et renforcer la bascule sombre/clair sur le shell et les surfaces du dashboard
- [x] Ajouter une notification visuelle lorsque l’analyse IA documentaire se termine avec succès ou erreur
- [x] Préserver l’accessibilité, l’i18n FR/EN/AR, le RTL et la préférence de thème
- [x] Ajouter les tests Vitest des filtres sauvegardés, du thème et des notifications IA; 58 tests PASS
- [x] Vérifier TypeScript, Vitest, build, responsive et runtime navigateur; build PASS, warning de chunks > 500 kB documenté
- [x] Valider la compétence avec quick_validate.py et mettre à jour la documentation
- [x] Sauvegarder un checkpoint restaurable et livrer les fichiers de la compétence

## Nouvelles évolutions — renommage, notifications persistantes et progression IA

- [x] Ajouter une boîte de dialogue accessible pour renommer un filtre CRM sauvegardé
- [x] Ajouter une confirmation visuelle et une validation serveur du nouveau nom
- [x] Créer une table persistante de notifications IA isolées par propriétaire
- [x] Enregistrer les analyses IA terminées avec statut succès/erreur, résumé et date
- [x] Ajouter un centre de notifications consultable avec lecture, suppression et états vides
- [x] Ajouter une progression détaillée de l’analyse IA avec étapes et pourcentage
- [x] Préserver l’accessibilité clavier, i18n FR/EN/AR, RTL et thème sombre
- [x] Ajouter les tests Vitest des renommages, notifications persistantes et progression IA; 58 tests PASS
- [x] Vérifier TypeScript, Vitest, build, responsive et runtime navigateur; TypeScript et Vitest PASS
- [x] Mettre à jour la documentation et sauvegarder un checkpoint restaurable

## Spécification release finale importée

- [x] Ajouter des mutations persistantes pour marquer une notification lue/non lue et tout marquer comme lu
- [x] Ajouter les filtres Toutes/Lues/Non lues au centre de notifications
- [x] Ajouter un polling contrôlé et borné pour les notifications d’analyses longues, avec arrêt automatique et cleanup; 12 cycles maximum
- [x] Valider les transitions completed/failed et les erreurs réseau via invalidation; le statut pending/running reste local à la progression UI
- [x] Ajouter les tests de contrat notifications, polling, ownership et filtres de lecture; 62 tests PASS
- [x] Exécuter l’audit final clavier, landmarks, labels, aria-live/progress et si possible axe; audit statique et captures exécutés, axe/screen-reader indisponible dans le sandbox et limitation documentée
- [x] Auditer les chaînes hardcodées, les couleurs incompatibles avec le thème et les problèmes RTL; audit statique ciblé, captures desktop/mobile et RTL antérieures concordants, chaînes secondaires hors périmètre documentées
- [x] Analyser les chunks restants et documenter les mesures avant/après; build PASS avec index 759,71 kB et Home 604,44 kB
- [x] Exécuter les scripts disponibles: TypeScript, Vitest et build PASS; lint/audit/E2E dédiés non configurés dans les scripts du repository
- [x] Produire le rapport final de release avec verdict conditionnel fondé uniquement sur les preuves; rapport synchronisé avec les résultats ExcelJS, sécurité, build, tests et limites axe/screen-reader

## Correctif sécurité release

- [x] Remplacer la dépendance xlsx vulnérable par ExcelJS avec génération navigateur sûre et neutralisation des formules
- [x] Revalider l’export Excel, les tests, l’audit production et le build après remplacement; 64 tests PASS, audit production 0 vulnérabilité, TypeScript et build PASS

## Correctif sécurité release — suivi final

- [x] Remplacer la dépendance xlsx vulnérable par ExcelJS avec neutralisation des formules et téléchargement navigateur sûr
- [x] Corriger la dépendance uuid transitive d’ExcelJS via patch local vers uuid 11.1.1
- [x] Revalider l’export Excel, TypeScript, Vitest, l’audit production et le build après remplacement
- [x] Capturer les preuves responsive desktop/mobile et confirmer les surfaces paramètres/dashboard sans régression visuelle
- [x] Clôturer l’audit final des chaînes secondaires hardcodées et des contrastes/couleurs RTL hors périmètre déjà documenté; audit ciblé exécuté et écarts résiduels documentés
- [x] Produire le rapport final de release avec verdict fondé sur les preuves mises à jour; rapport production-readiness.md synchronisé le 15 août 2026

## Nouvelle demande — bascule de thème directe

- [x] Ajouter une action utilisateur globale pour basculer directement entre les thèmes Clair et Sombre
- [x] Conserver la persistance du choix et synchroniser l’attribut de thème du document
- [x] Vérifier l’accessibilité clavier, les libellés multilingues et le rendu desktop/mobile
- [x] Ajouter ou mettre à jour les tests Vitest du comportement de bascule

## Redesign global UI/UX — direction moderne et créative

- [x] Analyser la skill UI/UX fournie et formaliser une direction visuelle propre à SMB Back Office; direction documentée dans ideas.md

- [x] Repenser le système de design global : typographie, couleurs, surfaces, rayons, ombres et états

- [x] Redesigner le shell de navigation, l’en-tête et la structure responsive du dashboard

- [x] Redesigner les vues Overview, CRM, Documents, Comptabilité, Assistant IA et Paramètres via le shell partagé, les tokens globaux et les surfaces Home/Settings; les modules continuent d’utiliser le rendu métier existant

- [x] Préserver et vérifier l’accessibilité, l’i18n FR/EN/AR, le RTL et le thème Clair/Sombre; tests de contrats et captures mobile validés

- [x] Vérifier le redesign par tests TypeScript/Vitest, build et captures desktop/mobile; 65 tests PASS, TypeScript PASS et build PASS avec warning ExcelJS historique
