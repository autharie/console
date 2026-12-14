import type { NotesGroup } from '../types'

export const NOTES: NotesGroup[] = [
  {
    title: 'Navigation',
    items: [
      {
        title: "L'adresse sert de navigation",
        why: 'Acme Santé / acme-prod / customers. Le chevron de chaque niveau ouvre un sélecteur avec recherche.',
      },
      {
        title: 'Un déploiement a deux espaces',
        why: 'La bascule Infrastructure | Identity, à gauche des onglets, reprend celle de la console actuelle. Infrastructure pour opérer l’instance : Overview, Observability, Backups, Security, Settings. Identity pour gérer les identités : Overview, Applications, Users, Organisations, Roles, Branding, Agents, Webhooks. Le realm n’apparaît dans le fil d’Ariane que côté Identity.',
      },
      {
        title: 'Platform pour l’équipe Autharie',
        why: 'Menu du compte (NB, en haut à droite) › Platform (staff). Onglets de la console actuelle : Overview, Deployments, Organisations, Data planes, Upgrades, Releases, Features, Trail.',
      },
      {
        title: 'Sous-menus à gauche',
        why: 'Settings (organisation et déploiement), Observability (Logs, Traces, Usage), Branding (login, domaines, emails, téléphone).',
      },
    ],
  },
  {
    title: 'Ergonomie',
    items: [
      {
        title: 'Détails dans un panneau latéral',
        why: 'Application, utilisateur, webhook, restauration, data plane, release : la liste reste derrière, Échap ferme.',
      },
      {
        title: 'Barre d’enregistrement en bas des formulaires',
        why: 'Déploiement › Settings › General.',
      },
      {
        title: 'Aperçu en direct de la page de connexion',
        why: 'Identity › Branding : couleur, fond, mise en page, méthodes de connexion.',
      },
      {
        title: 'Les erreurs mènent à la solution',
        why: 'acme-eu en échec → Platform › de-fra-1 → « Map to standard ». Trace lente → Email provider. Webhook en échec → ses livraisons.',
      },
      {
        title: 'Suppression confirmée en tapant le nom',
        why: 'Déploiement › Settings › Danger zone.',
      },
    ],
  },
  {
    title: 'Éditeur d’emails',
    items: [
      {
        title: 'Éditeur visuel par blocs',
        why: 'Identity › Branding › Email templates : une ligne ouvre l’éditeur plein écran. À gauche les blocs, les modèles et l’arbre ; au centre l’email (desktop, tablette, mobile) ; à droite les réglages du bloc sélectionné.',
      },
      {
        title: 'Format FerrisKey',
        why: 'L’éditeur lit et écrit la structure du modèle telle que FerrisKey la stocke (mj-section, mj-column, mj-text…). Enregistrer l’envoie à FerrisKey ; un bloc que l’éditeur ne connaît pas (hero, wrapper, raw…) reste intact, verrouillé, et peut être déplacé ou supprimé.',
      },
      {
        title: 'Glisser-déposer',
        why: 'Un bloc se glisse depuis la liste, ou se déplace par sa poignée ou depuis l’arbre. Structure : Section › Colonne › Contenu. Un bloc lâché entre deux sections crée sa propre section.',
      },
      {
        title: 'Variables et aperçu',
        why: 'Les variables du type d’email viennent de FerrisKey et s’insèrent depuis le panneau de droite. Preview les remplace par des valeurs d’exemple. Il n’y a ni objet ni preheader dans la structure, et pas d’envoi de test.',
      },
    ],
  },
  {
    title: 'Authentication',
    items: [
      {
        title: 'Pages d’authentification',
        why: 'Identity › Branding › Authentication › Pages : 14 écrans (login, register, TOTP, mot de passe oublié, magic link, consentement…) construits avec un builder par blocs. Cliquer une carte ouvre l’éditeur plein écran.',
      },
      {
        title: 'Blocs et cartes',
        why: 'Layout (container, carte, en-tête, contenu, pied), contenu, champs de formulaire, actions, blocs propres à une page. Les champs ne se déposent que dans un contenu de carte ou un container.',
      },
      {
        title: 'Blocs requis',
        why: 'Chaque page doit contenir ses blocs obligatoires (email et mot de passe pour Login…). Tant que ce n’est pas le cas, Publish est désactivé. Ces listes sont une hypothèse de maquette.',
      },
      {
        title: 'Theme',
        why: 'Couleurs, rayon et police communs à toutes les pages, avec aperçu de Login. Universal login reste en place.',
      },
    ],
  },
  {
    title: 'Support',
    items: [
      {
        title: 'Deux types de demande',
        why: 'Organisation (facturation, membres, plan, sécurité…) ou Déploiement. Le bouton Support de la barre du haut ouvre la demande ; depuis un déploiement, un bandeau d’erreur, la page Logs ou une exécution de webhook, le type et le déploiement sont déjà remplis.',
      },
      {
        title: 'Contexte joint automatiquement',
        why: 'À droite du formulaire : ce qui part avec la demande (version, offre, région, data plane, état, changements récents, webhooks en échec, logs et traces masqués). Les logs sont joints par défaut et se décochent. Le JSON est visible et copiable.',
      },
      {
        title: 'Suivi au niveau de l’organisation',
        why: 'Tous les tickets se suivent dans Organisation › Support, jamais dans un déploiement. Chaque ticket garde le contexte figé à l’envoi, un message d’analyse automatique et la conversation.',
      },
      {
        title: 'Vue interne',
        why: 'Platform › Support : file de tous les tickets avec échéance de première réponse, contexte structuré, diagnostics et notes internes.',
      },
    ],
  },
  {
    title: 'Style',
    items: [
      {
        title: 'Tokens de Qovery',
        why: 'Neutres teintés violet, Roboto, en-têtes de tableau en monospace, onglet actif souligné.',
      },
      {
        title: 'Logo lisible dans les deux thèmes',
        why: 'Il prend la couleur de marque du thème : violet #5B3CE6 en clair, lilas #A893FF en sombre.',
      },
    ],
  },
]
