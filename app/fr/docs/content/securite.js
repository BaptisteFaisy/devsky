/* Pages « Sécurité » de la documentation Devsky. */

export default [
  {
    slug: 'securite/isolation',
    group: 'Sécurité',
    title: 'Isolation des machines',
    desc: 'Chaque bail est une VM KVM distincte, avec son noyau, son disque et son mot de passe.',
    keywords: 'securite isolation kvm vm dediee noyau disque',
    blocks: [
      {
        t: 'p',
        text: "Devsky n'utilise pas de conteneurs partagés : chaque client reçoit une machine virtuelle KVM, avec son propre noyau et un disque virtuel dédié à la VM, réutilisé entre les baux. Les invités ne partagent que le matériel de l'hôte.",
      },
      {
        t: 'table',
        head: ['Élément', 'Isolation'],
        rows: [
          ['Noyau', 'Un noyau par VM'],
          ['Disque', 'Image qcow2 du pool, réutilisée entre les baux ; effacement non garanti'],
          ['Mémoire', 'Allouée à la VM par l’hyperviseur'],
          ['Réseau', 'Adresse du pool, SSH via tailnet'],
          ['Mot de passe', 'Unique par bail'],
          ['Compte', 'Les VM d’un compte ne voient pas celles d’un autre'],
        ],
      },
      { t: 'h2', text: 'Ce que cela protège' },
      {
        t: 'p',
        text: "Une faille dans une application de votre VM ne donne pas accès aux autres clients : elle reste dans l'invité. La surface partagée est l'hyperviseur et le réseau, maintenus par l'exploitant.",
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Vous êtes root',
        text: "Dans votre VM, vous avez tous les droits. Une mauvaise configuration (mot de passe faible, service exposé, script téléchargé) peut compromettre votre machine et vos données. Devsky ne filtre pas ce que vous y installez.",
      },
      { t: 'h2', text: 'Bonnes pratiques' },
      {
        t: 'ul',
        items: [
          "Ne réutilisez pas un mot de passe important dans la VM.",
          "Déposez une clé SSH plutôt que d'ouvrir l'authentification par mot de passe à tous.",
          "Mettez à jour le système : `apt update && apt upgrade` ou `apk upgrade`.",
          "Ne stockez pas de secrets durables dans une VM sans snapshot ni dépôt privé.",
        ],
      },
    ],
  },

  {
    slug: 'securite/donnees',
    group: 'Sécurité',
    title: 'Vos données',
    desc: 'Ce que Devsky stocke côté site, ce qui reste dans la VM et ce qui disparaît à l’arrêt.',
    keywords: 'donnees stockage confidentialite rgpd disque suppression',
    blocks: [
      {
        t: 'p',
        text: "Le site et les VM stockent deux ensembles de données différents. Savoir lesquels aide à décider quoi sauvegarder et quoi supprimer.",
      },
      { t: 'h2', text: 'Côté site' },
      {
        t: 'table',
        head: ['Donnée', 'Conservation'],
        rows: [
          ['Adresse e-mail', 'Tant que le compte existe'],
          ['Mot de passe', 'Empreinte bcrypt, jamais en clair'],
          ['Sessions', '30 jours, prolongées à chaque visite'],
          ['Dépôts et blocs facturés', 'Pour le solde et l’historique'],
          ['Noms et états des VM', 'Tant que la VM ou la snapshot existe'],
        ],
      },
      { t: 'h2', text: 'Dans la VM' },
      {
        t: 'p',
        text: "Tout ce que vous écrivez sur le disque reste dans la VM pendant le bail. À l'arrêt, le disque est rendu avec la machine : sans snapshot, le contenu n'est pas conservé pour vous, et il n'est pas garanti effacé avant sa réutilisation.",
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Le disque n’est pas effacé à l’arrêt',
        text: "Devsky ne garantit pas l'effacement du disque d'une VM rendue au pool : ne comptez pas sur `devsky stop` pour supprimer des données sensibles. Effacez-les dans la VM avant l'arrêt, ou gardez-les dans une snapshot.",
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Ne stockez pas de secrets durables',
        text: "Une VM est un environnement de travail, pas un coffre-fort. Les mots de passe, clés privées et jetons doivent vivre dans un gestionnaire de secrets ou un dépôt privé, pas seulement sur le disque de la VM.",
      },
      { t: 'h2', text: 'Paiements' },
      {
        t: 'p',
        text: "Les dépôts se font en USDC ou SOL via Solana Pay. Devsky ne voit ni votre carte ni vos identifiants de portefeuille : la blockchain ne transmet que l'adresse d'envoi, le montant et la référence de la commande.",
      },
      { t: 'h2', text: 'Suppression' },
      {
        t: 'p',
        text: "Pour supprimer un compte et ses données, écrivez à l'équipe depuis le formulaire de contact en précisant l'adresse e-mail du compte. Les snapshots attachées sont supprimées avec le compte.",
      },
    ],
  },

  {
    slug: 'securite/signaler',
    group: 'Sécurité',
    title: 'Signaler une vulnérabilité',
    desc: 'Comment joindre l’équipe, ce qu’il faut inclure et ce que vous pouvez attendre en retour.',
    keywords: 'securite vulnerabilite signaler bug contact divulgation',
    blocks: [
      {
        t: 'p',
        text: "Si vous pensez avoir trouvé une faille dans le site, l'API ou l'infrastructure Devsky, contactez l'équipe avant toute divulgation publique.",
      },
      { t: 'h2', text: 'Ce qu’il faut envoyer' },
      {
        t: 'ul',
        items: [
          "Une description du problème et de son impact possible.",
          "Les étapes pour le reproduire, avec la commande ou l'URL exacte.",
          "La date et l'heure, si le comportement dépend du moment.",
          "Un moyen de vous répondre, sans joindre de secret.",
        ],
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Ne testez pas la production des autres',
        text: "N'accédez pas aux VM, comptes ou données d'un autre client, et n'utilisez pas une faille pour lire, modifier ou supprimer des données. Un test qui sort de votre propre compte n'est pas autorisé.",
      },
      { t: 'h2', text: 'Ce que vous pouvez attendre' },
      {
        t: 'p',
        text: "Un accusé de réception, une analyse du problème et une correction si elle est confirmée. Les délais dépendent de la gravité ; une faille critique est traitée en priorité.",
      },
      { t: 'h2', text: 'Contacter l’équipe' },
      {
        t: 'p',
        text: "Utilisez le formulaire de contact du site. Décrivez le problème en français ou en anglais, sans publier les détails avant la correction.",
      },
    ],
  },
];
