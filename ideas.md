# SMB Back Office — direction UI/UX 2026

## Positionnement

SMB Back Office est un cockpit opérationnel calme, dense et fiable pour piloter clients, documents, trésorerie et décisions. La personnalité doit évoquer la maîtrise et la clarté, pas un template administratif générique.

## Direction visuelle

Le système adopte une esthétique **Editorial Operations / Quiet Utility** : fond ivoire froid, encre bleu pétrole, accent jade signature, surfaces légèrement teintées, bordures fines, ombres courtes et hiérarchie typographique nette. Le design est plus éditorial dans les titres et plus utilitaire dans les tableaux et contrôles.

Le principe de composition est une navigation latérale compacte, un en-tête contextuel avec fil d’état, des zones de contenu asymétriques et des cartes KPI plus expressives. Les graphiques et états vides doivent porter une intention métier claire, avec un prochain geste visible.

## Palette

| Token   | Clair   | Sombre  | Usage                            |
| ------- | ------- | ------- | -------------------------------- |
| Ink     | #102A43 | #E6F1F5 | Titres et texte principal        |
| Canvas  | #F4F7F6 | #0B1720 | Fond global                      |
| Surface | #FFFFFF | #12232D | Cartes et panneaux               |
| Jade    | #0E9F8E | #58D6C5 | Action, focus, navigation active |
| Signal  | #F59E0B | #FBBF4A | Attention et échéances           |
| Coral   | #E35D6A | #FF8B96 | Erreurs et alertes               |

Les gradients décoratifs sont évités. Les accents sont utilisés comme repères fonctionnels et non comme remplissage omniprésent.

## Typographie

Utiliser une sans-serif de produit lisible avec une hiérarchie forte : titre de page 32–40 px, sections 18–20 px, KPI 28–36 px, libellés 11–12 px en capitales espacées. Les longues chaînes FR/AR doivent pouvoir se replier sans clipping.

## Interaction

Les transitions sont courtes et interruptibles, principalement sur transform, opacity et couleurs. Les boutons ont un retour tactile discret. Les zones de focus restent très visibles. Les mouvements non essentiels respectent prefers-reduced-motion.

## Anti-patterns

Éviter les gradients violets/roses, l’empilement de cartes identiques, les ombres lourdes, les surfaces excessivement arrondies, les icônes sans libellé accessible, les états vides silencieux et les contrastes insuffisants en RTL ou en sombre.

## Surfaces à traiter

Le shell, la sidebar, l’en-tête mobile, les KPI du dashboard, les graphiques, les listes CRM, les tableaux de documents, l’Assistant IA, les formulaires de paramètres et les états import/analyse doivent partager les mêmes tokens et la même logique de hiérarchie.

## Critères de sortie

Le redesign doit rester fonctionnel aux largeurs 375, 768, 1024 et 1440 px, en clair/sombre, en FR/EN/AR, et conserver les interactions clavier, les landmarks, les annonces d’état et les surfaces de données existantes.

Source de direction : [UI/UX Pro Max skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill).
