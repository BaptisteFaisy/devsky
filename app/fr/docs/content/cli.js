/* Pages « CLI » de la documentation Devsky. */

export default [
  {
    slug: 'cli',
    group: 'CLI',
    title: 'La CLI devsky',
    desc: 'Toutes les commandes : compte, démarrage, terminal, snapshots, statut et mise à jour.',
    keywords: 'cli commandes devsky reference terminal start stop snapshot',
    blocks: [
      {
        t: 'p',
        text: "La CLI `devsky` est le moyen le plus direct de piloter vos machines. Elle garde votre session localement, parle à l'API du site et affiche les informations du bail : nom, IP, mot de passe, lien du terminal.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Installer puis se connecter',
        code: `curl -fsSL https://devsky-eta.vercel.app/install | sh
devsky login`,
      },
      { t: 'h2', text: 'Les commandes' },
      {
        t: 'table',
        head: ['Commande', 'Rôle'],
        rows: [
          ['devsky register', 'Crée un compte depuis le terminal et ouvre la session.'],
          ['devsky login', 'Ouvre la page du site et attend l’autorisation du terminal.'],
          ['devsky login --password', 'Connexion directe par e-mail et mot de passe, sans navigateur.'],
          ['devsky logout', 'Ferme la session locale.'],
          ['devsky settings [os]', 'Affiche ou choisit le système par défaut (debian, alpine).'],
          ['devsky start [--os alpine]', 'Démarre une VM ; le premier bloc de 30 min est débité.'],
          ['devsky status', 'Compte, bail en cours, solde et prochain débit.'],
          ['devsky terminal 1', 'Se connecte en SSH à la VM warm-1 déjà démarrée.'],
          ['devsky connect', 'Ouvre le terminal web et rappelle IP et mot de passe.'],
          ['devsky connect "cmd"', 'Exécute une commande dans la VM.'],
          ['devsky stop', 'Arrête la VM et remet son disque à zéro ; le bloc en cours reste dû.'],
          ['devsky snapshot', 'Sauvegarde le disque, éteint la VM et libère la machine.'],
          ['devsky snapshots', 'Liste les snapshots du compte.'],
          ['devsky restore [id]', 'Restaure une snapshot dans une VM neuve (un bloc).'],
          ['devsky update', 'Met à jour la CLI depuis le serveur.'],
        ],
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Aide intégrée',
        text: "`devsky help` affiche le rappel des commandes et `devsky <commande> --help` le détail des options disponibles.",
      },
      { t: 'h2', text: 'Ce que la CLI garde en local' },
      {
        t: 'p',
        text: "La CLI stocke votre jeton de session et le bail courant dans votre répertoire personnel. Elle ne conserve jamais votre mot de passe de site. Le jeton expire au bout de 30 jours ; `devsky login` en redemande un.",
      },
      {
        t: 'cards',
        items: [
          { title: 'Connexion et terminal', desc: 'Le flux de code, la session, l’autorisation.', href: '/fr/docs/cli/connexion' },
          { title: 'Démarrer et arrêter', desc: 'start, stop, status, choix du système.', href: '/fr/docs/cli/start' },
          { title: 'Snapshots', desc: 'Sauvegarder, lister, restaurer.', href: '/fr/docs/cli/snapshots' },
        ],
      },
    ],
  },

  {
    slug: 'cli/connexion',
    group: 'CLI',
    title: 'Connexion et terminal',
    desc: 'Créer un compte, autoriser un terminal avec un code, se connecter sans navigateur, se déconnecter.',
    keywords: 'login register logout connexion terminal code device authorization',
    blocks: [
      {
        t: 'p',
        text: "La CLI n'envoie jamais votre mot de passe : elle ouvre une session par code d'appareil, que vous validez depuis le site. Le jeton obtenu dure 30 jours.",
      },
      { t: 'h2', text: 'Créer un compte depuis le terminal' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky register`,
      },
      {
        t: 'p',
        text: "La commande demande une adresse e-mail et un mot de passe d'au moins 8 caractères, crée le compte, puis ouvre la session dans la foulée. Vous pouvez aussi passer par la page `/fr/inscription`.",
      },
      { t: 'h2', text: 'Autoriser un terminal' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky login`,
      },
      {
        t: 'steps',
        items: [
          { title: 'Un code s’affiche', text: 'Du type ABCD-EFGH, avec l’URL du compte dans le navigateur.' },
          { title: 'Vous vous connectez au site', text: 'Avec votre e-mail et votre mot de passe, ou en créant un compte.' },
          { title: 'Vous approuvez', text: 'La page du compte affiche le code et un bouton « Autoriser ce terminal ».' },
          { title: 'La CLI reçoit un jeton', text: 'La session est enregistrée localement pour 30 jours ; la commande se termine.' },
        ],
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Code invalide',
        text: "Un code se compose de huit caractères, présentés par groupes de quatre. S'il a expiré, relancez `devsky login` : un nouveau code est créé.",
      },
      { t: 'h2', text: 'Sans navigateur' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Connexion directe',
        code: `devsky login --password`,
      },
      {
        t: 'p',
        text: "Utile sur un serveur sans interface graphique : la CLI demande l'e-mail et le mot de passe dans le terminal. Pour simplement imprimer l'URL sans tenter d'ouvrir un navigateur, utilisez `DEVSKY_OPEN=0 devsky login`.",
      },
      {
        t: 'note',
        kind: 'tip',
        title: 'CLI trop ancienne',
        text: "Si `devsky login` demande un nom d'utilisateur au lieu d'afficher un code, la CLI installée précède le flux d'appareil. Relancez l'installeur.",
      },
      { t: 'h2', text: 'Se déconnecter' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky logout`,
      },
      {
        t: 'p',
        text: "La commande efface le jeton local. Les VM déjà démarrées continuent de tourner et restent facturées : arrêtez-les avant, ou depuis la page du compte.",
      },
    ],
  },

  {
    slug: 'cli/start',
    group: 'CLI',
    title: 'Démarrer, arrêter, suivre',
    desc: 'start et stop, choix Debian ou Alpine, statut du compte et de la facturation.',
    keywords: 'start stop status demarrer arreter os debian alpine settings',
    blocks: [
      {
        t: 'p',
        text: "`devsky start` réserve une VM du pool chaud, débite le premier bloc et affiche tout ce qu'il faut pour s'y connecter. `devsky stop` rend la machine.",
      },
      { t: 'h2', text: 'Démarrer' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky start
devsky start --os alpine`,
      },
      {
        t: 'p',
        text: "Sans option, la CLI utilise le système mémorisé par `devsky settings`, Debian 13 par défaut. Chaque démarrage crée un nouveau bail avec un nouveau mot de passe.",
      },
      {
        t: 'table',
        head: ['Option', 'Effet'],
        rows: [
          ['--os debian', 'Démarre une Debian 13.'],
          ['--os alpine', 'Démarre une Alpine 3.25.'],
          ['--open', 'Ouvre le terminal web une fois la VM prête.'],
        ],
      },
      { t: 'h2', text: 'Choisir le système par défaut' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky settings            # affiche le choix courant
devsky settings alpine     # mémorise Alpine pour les prochains start`,
      },
      { t: 'h2', text: 'Arrêter' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky stop`,
      },
      {
        t: 'p',
        text: "La VM est arrêtée, son disque remis à l'image de base, et le bail rendu au pool. Le bloc de 30 minutes en cours reste dû ; aucun bloc suivant n'est débité. Pour garder le disque, faites `devsky snapshot` avant d'arrêter.",
      },
      { t: 'h2', text: 'Suivre' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky status`,
      },
      {
        t: 'p',
        text: "Affiche l'adresse du compte, le solde, les heures restantes, le bail en cours et le temps avant le prochain débit. La même information est visible sur `/fr/compte`, actualisée toutes les cinq secondes.",
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Plusieurs VM',
        text: "Chaque `devsky start` réserve une machine supplémentaire et son propre bloc. Le pool maintient au moins trois Debian et trois Alpine suspendues (souvent cinq) ; une VM sans slot libre attend ou échoue proprement.",
      },
    ],
  },

  {
    slug: 'cli/terminal',
    group: 'CLI',
    title: 'Terminal et SSH',
    desc: 'devsky terminal ouvre un shell dans la VM déjà démarrée, sans nouveau débit.',
    keywords: 'terminal ssh shell warm-1 alpine-warm-1 mot de passe connexion',
    blocks: [
      {
        t: 'p',
        text: "`devsky terminal` se connecte à une VM déjà démarrée. Elle ne démarre rien et ne débite rien : elle retrouve le bail, applique un mot de passe si besoin, puis ouvre SSH.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky terminal 1              # VM warm-1 (Debian)
devsky terminal alpine-warm-1  # VM Alpine précise`,
      },
      {
        t: 'p',
        text: "L'argument est le nom complet de la VM, ou son numéro pour les machines Debian (`1` pour `warm-1`). La commande affiche le mot de passe, le lien du terminal web et la commande SSH publique.",
      },
      { t: 'h2', text: 'Comment la connexion se fait' },
      {
        t: 'ul',
        items: [
          "La CLI lit le bail local, ou interroge le compte si le bail a été créé ailleurs.",
          "Si le mot de passe n'est plus valide, elle en applique un nouveau dans la VM.",
          "SSH passe par le tailnet Devsky ; la CLI installe Tailscale et joint l'appareil au réseau si nécessaire.",
          "Le mot de passe change à chaque nouveau bail : un ancien mot de passe est refusé.",
        ],
      },
      { t: 'h2', text: 'Terminal web à la place' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky connect`,
      },
      {
        t: 'p',
        text: "`connect` ouvre le shell dans le navigateur, sans client SSH. Le lien est de la forme `https://r630-debian.tail3a8bdf.ts.net:8443/?arg=warm-1`. Voir `/fr/docs/acces/terminal-web`.",
      },
      {
        t: 'note',
        kind: 'tip',
        title: 'VS Code',
        text: "Remote-SSH fonctionne avec la commande affichée par `devsky terminal`. Choisissez « Add New SSH Host », collez la ligne, puis saisissez le mot de passe du bail.",
      },
    ],
  },

  {
    slug: 'cli/commandes',
    group: 'CLI',
    title: 'Exécuter une commande',
    desc: 'devsky connect "cmd" et le script up pour lancer une commande immédiatement, sans session interactive.',
    keywords: 'exec commande connect up script one-shot automatisation',
    blocks: [
      {
        t: 'p',
        text: "Deux chemins pour lancer une commande sans ouvrir de shell : la CLI sur une VM existante, ou le script `up` pour réserver, exécuter et rendre la machine dans la même opération.",
      },
      { t: 'h2', text: 'Sur une VM démarrée' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky connect "uname -a"
devsky connect "cd /srv/app && git pull"`,
      },
      {
        t: 'p',
        text: "La commande s'exécute dans la VM et sa sortie revient dans votre terminal. Le bail et la facturation ne changent pas : la VM doit déjà tourner.",
      },
      { t: 'h2', text: 'En une seule ligne, sans compte CLI' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Réserver, exécuter, rendre',
        code: `curl -fsSL https://r630-debian.tail3a8bdf.ts.net:8443/devsky/up | sh -s -- 'devsky-tools'`,
      },
      {
        t: 'p',
        text: "Le script réclame une VM du pool, exécute la commande passée après `--`, affiche la sortie puis rend la machine. Sans argument, il ouvre une session prête à l'emploi et affiche les accès.",
      },
      {
        t: 'table',
        head: ['Argument', 'Effet'],
        rows: [
          ['(aucun)', 'Réserve une VM et affiche IP, mot de passe, SSH et terminal.'],
          ["'commande'", 'Exécute la commande dans la VM, puis rend la machine.'],
          ['--open', 'Ouvre le terminal web dans le navigateur.'],
          ['--agents 8', 'Accepté pour compatibilité ; sans effet mécanique.'],
        ],
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Durée du bail de démonstration',
        text: "Le bail créé par `up` est rendu au pool après 30 minutes, ou immédiatement par la commande `Fin` affichée. Le produit lancé avec `devsky start` n'a pas de durée maximale.",
      },
    ],
  },

  {
    slug: 'cli/snapshots',
    group: 'CLI',
    title: 'Snapshots en CLI',
    desc: 'devsky snapshot, snapshots et restore : sauvegarder un disque et le remettre dans une VM neuve.',
    keywords: 'snapshot snapshots restore sauvegarde disque restaurer',
    blocks: [
      {
        t: 'p',
        text: "Une snapshot fige le disque de la VM. Elle vous permet de rendre la machine, puis de repartir plus tard sur exactement le même contenu, dans une VM neuve du pool.",
      },
      { t: 'h2', text: 'Sauvegarder' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky snapshot`,
      },
      {
        t: 'p',
        text: "La commande sauvegarde le disque, éteint la VM et libère la machine. Le bloc de 30 minutes en cours reste dû ; la snapshot elle-même ne lance pas de nouveau bail.",
      },
      { t: 'h2', text: 'Lister' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky snapshots`,
      },
      {
        t: 'p',
        text: "Chaque ligne indique l'identifiant de la snapshot, son système et sa date. Gardez l'identifiant pour la restauration.",
      },
      { t: 'h2', text: 'Restaurer' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky restore            # la plus récente
devsky restore 42         # une snapshot précise`,
      },
      {
        t: 'p',
        text: "La restauration crée une VM neuve à partir du disque sauvegardé et débite un bloc de 0,01 $. Vous recevez un nouveau nom, un nouveau mot de passe et un nouveau lien de terminal.",
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Un nouveau bail',
        text: "Le mot de passe de la VM restaurée n'est pas celui de la snapshot : il est tiré au hasard comme pour tout démarrage. Les services qui écoutaient sur un port restent installés, mais doivent être relancés.",
      },
      {
        t: 'cards',
        items: [
          { title: 'Sauvegarder un disque', desc: 'Quand et comment prendre une snapshot.', href: '/fr/docs/snapshots/creer' },
          { title: 'Restaurer', desc: 'Ce qui revient, ce qui change.', href: '/fr/docs/snapshots/restaurer' },
        ],
      },
    ],
  },

  {
    slug: 'cli/compte',
    group: 'CLI',
    title: 'Compte et maintenance',
    desc: 'devsky status, update et help : vérifier la session, mettre à jour la CLI, retrouver une commande.',
    keywords: 'status compte update mise a jour help aide session',
    blocks: [
      { t: 'h2', text: 'Vérifier la session' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky status`,
      },
      {
        t: 'p',
        text: "La commande affiche l'e-mail du compte, le solde, les heures restantes, le nombre de VM actives et le prochain débit. Si elle répond que le jeton est invalide, relancez `devsky login`.",
      },
      { t: 'h2', text: 'Mettre à jour' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky update`,
      },
      {
        t: 'p',
        text: "La CLI se retélécharge depuis le serveur et remplace le binaire dans `~/.local/bin`. La session et les baux locaux sont conservés.",
      },
      { t: 'h2', text: 'Aide' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky help
devsky start --help`,
      },
      { t: 'h2', text: 'Se déconnecter' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky logout`,
      },
      {
        t: 'p',
        text: "Efface le jeton local. Pensez à arrêter vos VM avant : elles continuent d'être facturées tant qu'elles tournent, même sans session sur votre poste.",
      },
      {
        t: 'note',
        kind: 'tip',
        title: 'Scripts et cron',
        text: "`devsky status` et `devsky start` écrivent des messages lisibles sur la sortie standard et renvoient un code de sortie non nul en cas d'échec ; ils peuvent être enchaînés dans un script.",
      },
    ],
  },
];
