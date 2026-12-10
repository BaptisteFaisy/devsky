/* Pages « Aide » de la documentation Devsky. */

export default [
  {
    slug: 'aide/depannage',
    group: 'Aide',
    title: 'Dépannage',
    desc: 'Les problèmes les plus fréquents et leur solution : PATH, session, crédit, pool, SSH, snapshots.',
    keywords: 'depannage erreur probleme path login credit pool ssh snapshot',
    blocks: [
      {
        t: 'p',
        text: "La plupart des blocages viennent de quatre causes : une CLI absente du PATH, une session expirée, un crédit insuffisant ou un pool saturé. Voici comment les reconnaître et les corriger.",
      },
      { t: 'h2', text: '« devsky: command not found »' },
      {
        t: 'p',
        text: "Le binaire est installé dans `~/.local/bin`, mais votre shell n'a pas rechargé le PATH.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Corriger',
        code: `export PATH="$HOME/.local/bin:$PATH"
# ou ouvrez un nouveau terminal
command -v devsky`,
      },
      {
        t: 'p',
        text: "Si le fichier n'existe pas, relancez l'installeur : `/fr/docs/installation`.",
      },
      { t: 'h2', text: 'La CLI redemande une connexion' },
      {
        t: 'p',
        text: "Le jeton dure 30 jours. Passé ce délai, ou après `devsky logout`, il faut réautoriser le terminal.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky login`,
      },
      {
        t: 'p',
        text: "Si la commande demande un nom d'utilisateur au lieu d'afficher un code, la CLI est ancienne : `devsky update`.",
      },
      { t: 'h2', text: 'Le démarrage échoue' },
      {
        t: 'table',
        head: ['Message ou symptôme', 'Cause probable', 'Solution'],
        rows: [
          ['Crédit insuffisant', 'Solde inférieur à 0,01 $ (hors offre de lancement)', 'Déposer du crédit sur /fr/compte.'],
          ['Aucune VM disponible', 'Pool saturé pour ce système', 'Réessayer, ou choisir l’autre système.'],
          ['Compte indisponible', 'API du pool injoignable', 'Réessayer dans un instant.'],
          ['Code de terminal invalide', 'Code expiré ou mal recopié', 'Relancer `devsky login`.'],
        ],
      },
      { t: 'h2', text: 'SSH refuse le mot de passe' },
      {
        t: 'p',
        text: "Le mot de passe change à chaque bail. Un ancien mot de passe ne fonctionne plus, et une VM restaurée en reçoit un neuf.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Réafficher les accès',
        code: `devsky terminal 1`,
      },
      { t: 'h2', text: 'Le site affiche « Compte indisponible »' },
      {
        t: 'p',
        text: "Le site n'arrive pas à joindre l'API du pool. Vos VM continuent de tourner ; réessayez dans quelques instants. Si le message persiste, utilisez le formulaire de contact.",
      },
      { t: 'h2', text: 'Une snapshot ne contient pas mes derniers fichiers' },
      {
        t: 'p',
        text: "La snapshot fige le disque au moment où elle est prise. Les écritures postérieures ne sont pas dedans, et une base de données non arrêtée peut laisser un état incohérent. Voir `/fr/docs/snapshots/bonnes-pratiques`.",
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Toujours bloqué ?',
        text: "Écrivez à l'équipe depuis `/fr#contact` avec l'heure, le nom de la VM et le message exact. N'envoyez jamais de mot de passe ni de jeton.",
      },
    ],
  },

  {
    slug: 'aide/faq',
    group: 'Aide',
    title: 'Questions fréquentes',
    desc: 'Durée, prix, sauvegardes, accès root, langues, remboursements : les réponses courtes.',
    keywords: 'faq questions frequentes prix duree sauvegarde root remboursement',
    blocks: [
      { t: 'h2', text: 'Combien coûte une VM ?' },
      {
        t: 'p',
        text: "0,02 $ de l'heure, soit 0,01 $ par bloc de 30 minutes. Une journée continue coûte 0,48 $, un mois 14,40 $. Les comptes créés avant le 19 décembre 2026 ne sont pas débités (offre de lancement).",
      },
      { t: 'h2', text: 'Et l’offre de lancement ?' },
      {
        t: 'p',
        text: "Les comptes créés avant le 19 décembre 2026 à 0 h (heure de Paris) ne paient rien : démarrages et blocs sont gratuits, sans dépôt. Le tarif de 0,02 $/h s'applique aux comptes créés après cette date.",
      },
      { t: 'h2', text: 'Y a-t-il un abonnement ?' },
      {
        t: 'p',
        text: "Non. Hors offre de lancement, vous créditez le compte et le solde sert à payer les blocs. Aucune VM qui tourne, aucun débit.",
      },
      { t: 'h2', text: 'Combien de temps peut vivre une VM ?' },
      {
        t: 'p',
        text: "Sans limite, tant que le crédit couvre les blocs. Le premier bloc est prépayé et renouvelé toutes les 30 minutes.",
      },
      { t: 'h2', text: 'Puis-je garder mes fichiers après un arrêt ?' },
      {
        t: 'p',
        text: "Oui, avec une snapshot : `devsky snapshot` sauvegarde le disque avant d'éteindre la VM. Un simple `devsky stop` rend la machine ; le disque n'est pas garanti effacé avant sa réutilisation.",
      },
      { t: 'h2', text: 'Ai-je root ?' },
      {
        t: 'p',
        text: "Oui. Chaque VM est une machine KVM complète avec le compte root et un mot de passe propre au bail.",
      },
      { t: 'h2', text: 'Quel système choisir ?' },
      {
        t: 'p',
        text: "Debian 13 par défaut, avec apt et systemd. Alpine 3.25 si vous voulez une image légère avec apk et OpenRC.",
      },
      { t: 'h2', text: 'Comment se connecter sans client SSH ?' },
      {
        t: 'p',
        text: "Avec le terminal web : le lien affiché par `devsky start` ouvre un shell dans le navigateur, sans rien installer.",
      },
      { t: 'h2', text: 'Puis-je payer avec autre chose que de la crypto ?' },
      {
        t: 'p',
        text: "Pas pour le moment : les dépôts se font en USDC ou SOL via Solana Pay, depuis un portefeuille compatible.",
      },
      { t: 'h2', text: 'Le crédit est-il remboursable ?' },
      {
        t: 'p',
        text: "Non. Il n'est ni remboursable ni transférable, et un bloc entamé reste dû.",
      },
      { t: 'h2', text: 'La documentation existe-t-elle en anglais ?' },
      {
        t: 'p',
        text: "Le site et l'espace client ont une version anglaise. Cette documentation est en français ; les messages de l'API peuvent être demandés en anglais avec `?lang=en`.",
      },
      { t: 'h2', text: 'Y a-t-il une API publique ?' },
      {
        t: 'p',
        text: "Pas encore de contrat public stable. Les routes utilisées par le site et la CLI sont décrites dans `/fr/docs/api/introduction`.",
      },
    ],
  },

  {
    slug: 'aide/statut',
    group: 'Aide',
    title: 'Disponibilité',
    desc: 'Où vérifier que le site, le pool et votre VM répondent, et que faire en cas d’indisponibilité.',
    keywords: 'statut disponibilite panne pool api health incident',
    blocks: [
      {
        t: 'p',
        text: "Devsky n'a pas encore de page de statut publique. Trois points de contrôle suffisent à savoir ce qui répond.",
      },
      {
        t: 'table',
        head: ['Point de contrôle', 'Ce qu’il montre'],
        rows: [
          ['/fr/compte', 'Le site et l’API du compte répondent ; le solde et les VM s’affichent.'],
          ['devsky status', 'La session CLI, le solde et le nombre de VM.'],
          ['Le terminal web', 'La VM est joignable et le shell s’ouvre.'],
        ],
      },
      { t: 'h2', text: 'Reconnaître une panne' },
      {
        t: 'ul',
        items: [
          "« Compte indisponible » sur le site : l'API du pool ne répond pas.",
          "`devsky start` échoue alors que le solde suffit : pool saturé ou API indisponible.",
          "Le terminal web ne s'ouvre pas : la VM est peut-être arrêtée, ou le lien a expiré avec le bail.",
        ],
      },
      { t: 'h2', text: 'Pendant une indisponibilité' },
      {
        t: 'steps',
        items: [
          { title: 'Vérifiez votre crédit', text: 'Un solde insuffisant arrête la VM et ressemble à une panne.' },
          { title: 'Réessayez', text: 'Une indisponibilité du pool dure souvent quelques instants.' },
          { title: 'Regardez la VM', text: '`devsky status` indique si elle tourne encore.' },
          { title: 'Signalez', text: 'Si le problème dure, écrivez à l’équipe avec l’heure et le message exact.' },
        ],
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Vos données',
        text: "Une indisponibilité du site ne supprime pas les VM en cours. En revanche, une VM dont le crédit s'épuise est arrêtée : gardez une marge de quelques blocs.",
      },
    ],
  },

  {
    slug: 'aide/contact',
    group: 'Aide',
    title: 'Contacter l’équipe',
    desc: 'Le formulaire du site, ce qu’il faut préciser et les délais de réponse habituels.',
    keywords: 'contact support aide email formulaire question',
    blocks: [
      {
        t: 'p',
        text: "L'équipe répond depuis le formulaire de contact du site. Il n'y a pas de numéro de téléphone ni de chat en direct.",
      },
      {
        t: 'cards',
        items: [
          { title: 'Formulaire de contact', desc: 'En bas de la page d’accueil française.', href: '/fr#contact' },
          { title: 'Espace client', desc: 'Solde, VM, snapshots, autorisation de terminal.', href: '/fr/compte' },
        ],
      },
      { t: 'h2', text: 'Ce qu’il faut préciser' },
      {
        t: 'ul',
        items: [
          "L'adresse e-mail du compte (jamais le mot de passe).",
          "Le nom de la VM concernée et son système.",
          "L'heure approximative et le message d'erreur exact.",
          "Ce que vous faisiez : démarrage, arrêt, snapshot, paiement.",
        ],
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Jamais de secret',
        text: "N'envoyez ni mot de passe, ni jeton de session, ni clé privée, ni phrase de récupération de portefeuille. L'équipe n'en a pas besoin pour diagnostiquer.",
      },
      { t: 'h2', text: 'Paiements' },
      {
        t: 'p',
        text: "Pour un dépôt non crédité, indiquez l'heure, le montant, la devise et la référence de commande affichée par le site. La transaction reste vérifiable sur la blockchain.",
      },
      { t: 'h2', text: 'Sécurité' },
      {
        t: 'p',
        text: "Pour une vulnérabilité, précisez-le dans le message et n'en publiez pas les détails avant la correction. Voir `/fr/docs/securite/signaler`.",
      },
    ],
  },
];
