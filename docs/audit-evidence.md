# Éléments de preuve d’audit

Date de vérification : 14 août 2026.

## UI et authentification

Le serveur de développement répond correctement et TypeScript/Vitest passent. Une ouverture navigateur sans session OAuth affiche explicitement l’écran « Connectez-vous pour continuer » ; les parcours authentifiés n’ont donc pas pu être rejoués dans ce profil isolé. Les captures responsive 320 × 800 des routes `/clients`, `/documents` et `/appointments` ont été obtenues via le preview géré du projet. Elles montrent les états vides, les contrôles de pagination, le bouton de création CRM/documents et les contrôles d’agenda désactivés.

La preuve runtime des séquences clavier, de l’ordre de tabulation, de la fermeture Escape des dialogues et de l’arbre d’accessibilité reste incomplète faute de session authentifiée et d’un serveur Chrome DevTools configuré. Le rapport conserve donc un verdict d’accessibilité partiel.

## Performance et réseau

Le build exécuté avec `NODE_OPTIONS=--max-old-space-size=4096 pnpm build` a transformé 6 274 modules puis a été terminé par la sandbox avec le code 143 pendant le rendu des chunks. Les logs navigateur observés ne contiennent pas d’erreur applicative ; ils contiennent uniquement les messages de connexion Vite, le collecteur de debug Manus et l’information React DevTools. Une mesure de rerenders React et de timings API authentifiés n’a pas pu être produite dans le profil non connecté.

Les listes clients/documents utilisent toutefois des requêtes serveur bornées par recherche, page et pageSize, et les mutations invalident les caches ciblés. Cela constitue une vérification de conception, non un profil de charge.

## Sécurité dépendances

`pnpm audit --prod --json` a retourné 598 dépendances et 81 alertes : 10 faibles, 49 modérées, 21 élevées et 1 critique. Aucune mise à jour automatique n’a été appliquée. La revue et le traitement des dépendances vulnérables sont obligatoires avant publication.

## Thème et animations

`client/src/index.css` définit les tokens Light dans `:root` et les tokens Dark dans `.dark`, notamment `background`, `foreground`, `card`, `popover`, `primary`, `muted`, `border`, `input`, `ring`, `success`, `warning` et `destructive`. Aucun fond fixe n’est utilisé par les tokens principaux.

`client/src/components/ui/sonner.tsx` transmet `resolvedTheme` au toaster et utilise `var(--popover)`, `var(--popover-foreground)` et `var(--border)`, ce qui évite un fond, un texte ou une bordure fixes en dark mode. La règle `@media (prefers-reduced-motion: reduce)` de `index.css` réduit les transitions et animations et désactive le défilement fluide. Les transitions globales observables sont limitées à 160–180 ms et les pressions utilisent `transform`.

La capture desktop du preview confirme une interface claire lisible et le sélecteur `Thème · Système`. La vérification visuelle authentifiée de chaque module en mode sombre et le profilage runtime complet restent à rejouer dans un navigateur connecté.

## Mise à jour — parcours clavier authentifié

La session OAuth est active sur le preview. Sur le dashboard, `Tab` révèle le skip-link « Aller au contenu principal » avec un focus visible; `Enter` déplace l’URL vers `#main-content` et retire le focus du skip-link vers le contenu principal. Sur `/settings`, le même skip-link apparaît au premier `Tab`, et les contrôles natifs du thème et de la langue sont exposés. Sur `/clients`, les contrôles de navigation et le bouton « New client » sont accessibles; un déplacement `Tab` depuis l’état initial rend visible le focus sur « Appointments », confirmant l’anneau de focus de la navigation. Les séquences `Shift+Tab`, `Escape`, `Enter` et `Space` sur les dialogues CRM/Documents restent à exécuter dans une session dédiée avant publication.

Les anciennes observations de ce fichier concernant un profil non authentifié, le build interrompu par le code 143 et l’audit pnpm vulnérable sont historiques; les résultats actuels sont consignés dans `docs/production-readiness.md` et `todo.md`.

Sur `/documents`, le premier `Tab` révèle le skip-link et `Enter` active `#main-content`. Le `Tab` suivant rend visible l’anneau de focus sur « New document »; la liste de contrôles expose ensuite la recherche et les filtres de statut. Le contrôle est donc atteignable sans souris et son focus est visible. Aucun dialogue n’a été ouvert dans cette passe, car la liste de documents authentifiée était vide.

Le parcours Documents a également vérifié `Shift+Tab` avec retour de focus visible vers le contrôle précédent. Le bouton « New document » ouvre un dialogue contenant un select et des champs de formulaire; `Escape` ferme le dialogue sans soumission, et l’état final revient à la liste. La fermeture a été confirmée après l’animation par une vue navigateur sans dialogue.

Sur `/settings`, le sélecteur de thème expose un rôle `combobox`; son ouverture affiche les options Light, Dark et System. Le focus visible est conservé sur le contrôle et `Escape` ferme le menu sans modifier la valeur, qui reste Light. La navigation latérale et le bouton Sign out restent visibles et atteignables.

Le sélecteur de thème focalisé s’ouvre également avec `Space`, puis se ferme avec `Escape`; la valeur Light reste inchangée. Cela confirme l’activation clavier et l’absence de soumission accidentelle sur ce contrôle.

Sur `/clients`, après activation du skip-link par `Enter`, `Tab` place le focus sur « New client ». `Enter` ouvre le dialogue CRM sans souris; le premier champ « Nom du client » reçoit le focus visible. `Escape` ferme le dialogue sans créer de donnée et restitue la liste. Cette séquence confirme le parcours clavier du déclencheur et du dialogue CRM.

Sur `/settings`, le combobox de langue expose les options Français, English et العربية. Après fermeture initiale, son focus visible permet une ouverture avec `Space`; les trois options sont rendues dans un listbox, puis `Escape` ferme le menu en conservant English. La langue et la direction RTL n’ont donc pas été modifiées pendant ce test.

Parcours 100 % clavier du dashboard: `Tab` focalise le skip-link « Aller au contenu principal » avec anneau visible; `Enter` cible `#main-content`. Le `Tab` suivant focalise visiblement « View agenda », puis `Enter` navigue vers `/appointments` sans clic. Cette observation confirme que les actions de contenu restent atteignables depuis le clavier et que le focus ring est rendu sur le contrôle actif.

Parcours 100 % clavier du CRM: depuis `/clients`, `Tab` puis `Enter` activent le skip-link; `Tab` focalise « New client » avec anneau visible; `Enter` ouvre le dialogue et place le focus dans le premier champ « Nom complet »; `Escape` ferme le dialogue sans soumission et le focus revient visiblement au déclencheur « New client ». Aucun clic n’a été utilisé dans cette séquence.

Parcours 100 % clavier Documents: `Tab` puis `Enter` activent le skip-link; `Tab` focalise « New document » avec anneau visible; `Enter` ouvre le dialogue et place le focus sur le sélecteur de type; `Escape` ferme le dialogue après sa transition et restaure l’écran sans soumission. Le retour visuel au déclencheur est confirmé par la capture finale du preview.

Observation navigation: le shell DashboardLayout expose un ordre de tabulation stable sur le bouton de bascule de navigation puis les entrées Overview, Clients, Appointments, Quotes & invoices, Accounting, AI Assistant et Settings; les contrôles affichent un anneau `focus-visible` contrasté. Le skip-link reçoit le premier focus et cible `#main-content`.

Limite de preuve: le preview sandbox a parfois conservé le focus sur l’action précédente après `Tab` depuis `#main-content`; l’ouverture des combobox de Paramètres a donc été confirmée avec le contrôle visuel et leurs options natives, tandis que la séquence strictement clavier complète sur les deux combobox et un `Shift+Tab` reproductible n’est pas déclarée comme preuve finale. Une validation manuelle dans un navigateur utilisateur reste recommandée avant publication.

## Validation CDP runtime — 14 août 2026

Une session Chromium authentifiée a été contrôlée via CDP sans clic de souris sur `/`, `/clients`, `/documents` et `/settings`. Pour chaque route, `Tab` focalise le lien « Aller au contenu principal », `Enter` place le focus sur `main#main-content`, puis `Tab` atteint respectivement « View agenda », « New client », « New document » et le premier contrôle métier disponible. Une séquence `Shift+Tab` a été envoyée après progression sur chaque route et retourne vers un contrôle global de navigation, notamment le sélecteur de thème dans les traces JSON.

La preuve brute est conservée dans `docs/a11y-cdp-results.json`. Le contrat `shared/accessibility.test.ts` vérifie en complément l’indicateur `:focus-visible` global, les anneaux de focus Sidebar/Select et le couple skip-link/landmark principal. Cette preuve runtime complète les captures visuelles, dont le rendu de l’anneau peut être instable dans le sandbox.
