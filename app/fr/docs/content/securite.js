/* Pages « Sécurité » de la documentation Devsky. */

export default [
  {
    slug: 'securite',
    group: 'Sécurité',
    title: "Vue d'ensemble de la sécurité",
    desc: 'Le modèle Devsky en une page : isolation KVM, accès, données et limites.',
    keywords: 'securite vue ensemble isolation kvm acces donnees snapshots limites',
    blocks: [
      {
        t: 'p',
        text: "Chaque bail est une VM KVM sur l'hôte R630. Vos données traversent quatre frontières : votre poste, le plan de contrôle Devsky, l'hôte et la VM. Cette page résume ce que Devsky protège, ce qu'il voit et ce qu'il ne promet pas.",
      },
      { t: 'h2', text: 'Les quatre frontières' },
      {
        t: 'steps',
        items: [
          {
            title: '1. Votre côté',
            text: "Navigateur, CLI, terminal web, mot de passe et session. Les secrets que vous gardez ici ne sont pas gérés par Devsky.",
          },
          {
            title: '2. Plan de contrôle Devsky',
            text: "Site, API et PostgreSQL : comptes, sessions, dépôts, noms et états des VM. Les disques des VM ne sont pas dans cette base.",
          },
          {
            title: "3. L'hôte R630",
            text: "Hyperviseur KVM, réseau du pool et snapshots qcow2. Root sur l'hôte peut lire les disques des VM et les snapshots.",
          },
          {
            title: '4. Votre VM',
            text: "Debian ou Alpine, noyau et disque propres, compte root et mot de passe du bail. Une autre VM ne peut pas voir ce disque.",
          },
        ],
      },
      { t: 'h2', text: 'Ce qui protège quoi' },
      {
        t: 'cards',
        items: [
          {
            title: 'Isolation KVM',
            desc: 'Une VM KVM par bail, avec son noyau, son disque et son mot de passe.',
            href: '/fr/docs/securite/isolation',
          },
          {
            title: 'Terminal et SSH',
            desc: 'Terminal web, SSH root, mot de passe du bail et tailnet Tailscale.',
            href: '/fr/docs/acces/ssh',
          },
          {
            title: 'Mots de passe et clés',
            desc: 'Un mot de passe root par bail ; clés SSH à déposer vous-même.',
            href: '/fr/docs/acces/mots-de-passe',
          },
          {
            title: 'Vos données',
            desc: "Ce que le site stocke, ce qui reste dans la VM et ce qui disparaît à l'arrêt.",
            href: '/fr/docs/securite/donnees',
          },
          {
            title: 'Snapshots',
            desc: "Une copie qcow2 du disque sur l'hôte, restaurée dans une VM neuve.",
            href: '/fr/docs/snapshots/creer',
          },
          {
            title: 'Compte et partage',
            desc: "Un compte personnel, pas d'organisation. Partager le mot de passe, c'est partager root.",
            href: '/fr/docs/equipes',
          },
          {
            title: 'Signaler une vulnérabilité',
            desc: "Contacter l'équipe avant toute divulgation publique.",
            href: '/fr/docs/securite/signaler',
          },
          {
            title: 'Disponibilité',
            desc: "Les points de contrôle et quoi faire en cas d'indisponibilité.",
            href: '/fr/docs/aide/statut',
          },
        ],
      },
      { t: 'h2', text: 'Qui peut lire vos données' },
      {
        t: 'table',
        head: ['Qui', "Ce qu'il peut voir", 'Quand'],
        rows: [
          [
            'Vous',
            'Votre compte, vos VM et vos snapshots.',
            'Tant que vous avez la session ou le mot de passe du bail.',
          ],
          [
            "L'exploitant de l'hôte R630",
            "Les disques des VM et les snapshots au niveau de l'hyperviseur, ainsi que les données du site (e-mail, empreinte, sessions, dépôts, noms et états).",
            "Pendant le bail ou tant que la snapshot existe. Devsky ne propose pas de clé client qui l'en empêcherait.",
          ],
          [
            'Une autre VM',
            'Rien de votre VM : noyau, disque et mot de passe distincts.',
            "Jamais, sauf faille dans l'hyperviseur ou le réseau.",
          ],
          [
            'Une copie de PostgreSQL ou des sauvegardes du site',
            "Les données du site, pas les disques des VM ni les snapshots, qui restent sur l'hôte.",
            "Si une telle copie existe. Les mots de passe sont des empreintes bcrypt.",
          ],
        ],
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Pas de clé client',
        text: "Devsky ne propose pas de clé détenue par le client ni de chiffrement de bout en bout. L'exploitant de l'hôte peut lire les disques et les snapshots. Ne stockez pas de secret durable dans une VM : utilisez un gestionnaire de secrets ou un dépôt privé.",
      },
      { t: 'h2', text: 'Réponses rapides' },
      {
        t: 'table',
        head: ['Question', 'Réponse courte'],
        rows: [
          [
            'Une VM peut-elle voir une autre VM ?',
            'Non. Chaque bail est une VM KVM avec son noyau et son disque.',
          ],
          [
            'Qui peut ouvrir ma VM ?',
            "Vous, avec le terminal web, SSH ou le mot de passe du bail. L'exploitant de l'hôte a root sur l'hyperviseur.",
          ],
          [
            'Mes secrets sont-ils dans la VM ?',
            "Seulement ce que vous y mettez. Devsky ne gère pas vos clés ; ne stockez pas de secret durable dans la VM.",
          ],
          [
            'La VM a-t-elle Internet ?',
            "Oui, elle sort vers Internet. SSH n'est joignable que via le tailnet ; le terminal web passe par le Funnel.",
          ],
          [
            'Les snapshots sont-ils chiffrés ?',
            "Devsky ne propose pas de chiffrement côté client. Une snapshot est une copie qcow2 sur l'hôte, accessible à l'exploitant.",
          ],
          [
            'Combien de temps mes données sont-elles conservées ?',
            "Le compte tant qu'il existe ; le disque de la VM pendant le bail ; les snapshots jusqu'à leur suppression. À l'arrêt, le disque est rendu.",
          ],
          [
            'Puis-je supprimer mes données ?',
            "Oui, en contactant l'équipe. Les snapshots du compte sont supprimées avec le compte.",
          ],
          [
            'SOC 2 ? Disponibilité ?',
            "Pas de certification SOC 2 annoncée à ce jour. Voir [Disponibilité](/fr/docs/aide/statut).",
          ],
        ],
      },
      { t: 'h2', text: 'Données et conformité' },
      {
        t: 'table',
        head: ['Sujet', 'Ce que fait Devsky'],
        rows: [
          [
            'Compte et site',
            "E-mail, empreinte bcrypt, sessions de 30 jours, dépôts et blocs facturés, noms et états des VM. Voir [Vos données](/fr/docs/securite/donnees).",
          ],
          [
            'Disque de la VM',
            "Pendant le bail. À l'arrêt, le disque est rendu avec la machine ; sans snapshot, le contenu n'est pas conservé.",
          ],
          [
            'Snapshots',
            "Copie qcow2 du disque sur l'hôte, rattachée au compte. Restaurer ne la consomme pas. Supprimées avec le compte.",
          ],
          [
            'Paiements',
            "USDC ou SOL via Solana Pay. Devsky ne voit ni carte ni identifiants de portefeuille : la blockchain ne transmet que l'adresse d'envoi, le montant et la référence de la commande.",
          ],
          [
            'Suppression',
            "Par le formulaire de contact, avec l'adresse du compte. Les snapshots attachées sont supprimées avec le compte.",
          ],
          [
            'Où',
            "Les données du site sont dans PostgreSQL ; les disques et snapshots sur l'hôte R630.",
          ],
        ],
      },
      { t: 'h2', text: 'Limites' },
      {
        t: 'p',
        text: "Ce modèle est plus simple que celui de Boat : pas de clé détenue par le client, pas de chiffrement contrôlé par le client, pas de SOC 2 annoncé. L'exploitant de l'hôte peut lire les disques et les snapshots. Pour un secret durable, utilisez un gestionnaire de secrets hors de la VM.",
      },
      {
        t: 'p',
        text: "Structure et plan inspirés de la page [Security overview](https://docs.boat.dev/security) de Boat, adaptés au modèle Devsky. Les promesses de Boat (clés client, SOC 2, disponibilité mesurée) ne sont pas reprises.",
      },
    ],
  },

  {
    slug: 'securite/isolation',
    group: 'Sécurité',
    title: 'Isolation des machines',
    desc: 'Chaque bail est une VM KVM distincte, avec son noyau, son disque et son mot de passe.',
    keywords: 'securite isolation kvm vm dediee noyau disque',
    blocks: [
      {
        t: 'p',
        text: "Devsky n'utilise pas de conteneurs partagés : chaque client reçoit une machine virtuelle KVM, avec son propre noyau et son propre disque virtuel. Les invitités ne partagent que le matériel de l'hôte.",
      },
      {
        t: 'table',
        head: ['Élément', 'Isolation'],
        rows: [
          ['Noyau', 'Un noyau par VM'],
          ['Disque', 'Image qcow2 propre au bail'],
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
        text: "Tout ce que vous écrivez sur le disque reste dans la VM pendant le bail. À l'arrêt, le disque est rendu avec la machine : sans snapshot, le contenu n'est pas conservé pour vous.",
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
