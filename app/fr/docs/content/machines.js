/* Pages « Machines » de la documentation Devsky. */

export default [
  {
    slug: 'machines/specs',
    group: 'Machines',
    title: 'Caractéristiques',
    desc: '8 vCPU, 3 Go de RAM, 40 Go de disque SSD : la fiche technique de chaque VM Devsky.',
    keywords: 'specs caracteristiques cpu ram disque 8 vcpu 3 go 40 go',
    blocks: [
      {
        t: 'p',
        text: "Toutes les VM Devsky ont la même taille. Le matériel est alloué par l'hyperviseur KVM de l'hôte ; vous voyez une machine complète, pas un conteneur.",
      },
      {
        t: 'table',
        head: ['Ressource', 'Valeur'],
        rows: [
          ['Processeurs', '8 vCPU'],
          ['Mémoire', '3 Go de RAM'],
          ['Disque', '40 Go SSD (image qcow2 de 41 Go)'],
          ['Système', 'Debian 13 ou Alpine 3.25, au choix'],
          ['Accès', 'root, mot de passe par bail'],
          ['Réseau', 'IPv4 sur le pool, SSH et terminal web'],
          ['Virtualisation', 'KVM, machine virtuelle dédiée'],
        ],
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Un seul tarif',
        text: "Ces caractéristiques sont identiques pour toutes les VM et pour tous les comptes : 0,02 $ de l'heure, par blocs de 30 minutes, et gratuites pour les comptes de l'offre de lancement.",
      },
      { t: 'h2', text: 'Ce que 3 Go impliquent' },
      {
        t: 'p',
        text: "C'est assez pour un service web, une base de données légère, un environnement de développement ou un agent de code. Pour de la compilation lourde ou plusieurs conteneurs, surveillez la mémoire : `free -h` dans la VM.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Dans la VM',
        code: `nproc
free -h
df -h /`,
      },
      { t: 'h2', text: 'Le disque' },
      {
        t: 'p',
        text: "40 Go utilisables, formatés pour le système. Une snapshot copie l'état du disque à un instant donné ; les données écrites après la snapshot ne sont pas dedans.",
      },
    ],
  },

  {
    slug: 'machines/os',
    group: 'Machines',
    title: 'Debian 13 et Alpine 3.25',
    desc: 'Deux images maintenues, un choix par VM, mémorisé par compte et modifiable à tout moment.',
    keywords: 'debian 13 alpine 3.25 os systeme image apt apk',
    blocks: [
      {
        t: 'p',
        text: "Chaque VM tourne sur l'une des deux images du pool. Le choix se fait au démarrage et peut changer d'une VM à l'autre.",
      },
      {
        t: 'table',
        head: ['Image', 'Version', 'Gestionnaire de paquets', 'Usage conseillé'],
        rows: [
          ['Debian', '13', 'apt', 'Le défaut : outillage complet, agents de code, services.'],
          ['Alpine', '3.25', 'apk', 'Image légère, démarrage minimal, conteneurs simples.'],
        ],
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Choisir à la CLI',
        code: `devsky start --os debian
devsky start --os alpine
devsky settings alpine`,
      },
      {
        t: 'p',
        text: "Le choix fait avec `devsky settings` devient le défaut des prochains `devsky start`. Sur le site, le sélecteur « Système » de la page du compte joue le même rôle.",
      },
      { t: 'h2', text: 'Debian 13' },
      {
        t: 'ul',
        items: [
          "Dépôts Debian standard, `apt update && apt install …`.",
          "Compatible avec la plupart des paquets et des agents (Node, Python, etc. s'installent normalement).",
          "Système d'init systemd : `systemctl` fonctionne pour les services permanents.",
        ],
      },
      { t: 'h2', text: 'Alpine 3.25' },
      {
        t: 'ul',
        items: [
          "Très léger, `apk add …` pour installer.",
          "OpenRC à la place de systemd : `rc-service`, `rc-update`.",
          "Musl libc : certains binaires précompilés pour glibc ne fonctionnent pas tels quels.",
        ],
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Le système ne change pas après le démarrage',
        text: "Une VM démarre sur l'image choisie et la garde jusqu'à l'arrêt. Pour passer de Debian à Alpine, démarrez une nouvelle VM.",
      },
    ],
  },

  {
    slug: 'machines/cycle-de-vie',
    group: 'Machines',
    title: 'Cycle de vie d’une VM',
    desc: 'Du pool chaud à l’arrêt : démarrage, bail, arrêt, snapshot et restauration.',
    keywords: 'cycle vie demarrage bail arret snapshot restauration pool',
    blocks: [
      {
        t: 'p',
        text: "Une VM Devsky suit toujours le même parcours. Comprendre ces états aide à savoir ce qui est facturé et ce qui survit à un arrêt.",
      },
      {
        t: 'steps',
        items: [
          {
            title: 'Le pool chaud',
            text: "Des Debian et des Alpine sont démarrées et suspendues, prêtes à être réveillées ; le pool en maintient au moins trois par système. Elles ne sont facturées à personne.",
          },
          {
            title: 'La réclamation',
            text: "`devsky start` réveille une VM (virsh resume), applique un mot de passe neuf et crée le bail. Le premier bloc de 30 minutes est débité.",
          },
          {
            title: 'La VM tourne',
            text: "Vous avez root, SSH, le terminal web et 40 Go de disque. Toutes les 30 minutes, un nouveau bloc est débité si le solde le permet.",
          },
          {
            title: 'L’arrêt',
            text: "`devsky stop` suspend la VM et rend la machine au pool. Le disque n'est pas garanti effacé avant sa réutilisation : ne comptez pas sur un arrêt pour effacer des données sensibles. Prenez une snapshot si vous voulez conserver vos fichiers.",
          },
          {
            title: 'La snapshot',
            text: "`devsky snapshot` sauvegarde le disque puis éteint la VM. La snapshot reste attachée au compte, sans facturation de VM.",
          },
          {
            title: 'La restauration',
            text: "`devsky restore` crée une VM neuve à partir de la snapshot, avec un nouveau bail et un nouveau mot de passe. Un bloc est débité.",
          },
        ],
      },
      { t: 'h2', text: 'Ce qui survit à un arrêt' },
      {
        t: 'table',
        head: ['Élément', 'Après devsky stop', 'Après devsky snapshot'],
        rows: [
          ['Fichiers du disque', 'Non garantis (disque du pool réutilisé)', 'Conservés dans la snapshot'],
          ['Adresse IP', 'Perdue', 'Nouvelle IP à la restauration'],
          ['Mot de passe', 'Perdu', 'Nouveau mot de passe à la restauration'],
          ['Bail et nom', 'Rendus au pool', 'Nouveau nom à la restauration'],
          ['Facturation', 'Stoppée', 'Stoppée'],
        ],
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Pas de sauvegarde automatique',
        text: "Devsky ne sauvegarde pas votre disque à l'arrêt. Prenez une snapshot avant tout arrêt dont vous voulez garder le contenu.",
      },
    ],
  },

  {
    slug: 'machines/outils',
    group: 'Machines',
    title: 'Outils installés',
    desc: 'git, sshd, terminal web : ce que vous trouvez dans la VM en arrivant, et ce qu’il faut installer.',
    keywords: 'outils git ssh sshd ttyd paquets installer logiciels',
    blocks: [
      {
        t: 'p',
        text: "Les images sont volontairement sobres : un système à jour, git et le nécessaire pour se connecter. Vous installez le reste selon votre usage.",
      },
      {
        t: 'table',
        head: ['Outil', 'Présent', 'Remarque'],
        rows: [
          ['git', 'Oui', 'Clonez et poussez vos dépôts.'],
          ['sshd', 'Oui', 'Connexion root par mot de passe, propre au bail.'],
          ['Terminal web (ttyd)', 'Oui', 'Un shell dans le navigateur, sans installation.'],
          ['screen', 'Oui', 'Sessions détachées : voir [Commandes longues](/fr/docs/guides/commandes-longues).'],
          ['Node.js', 'À installer', '`apt install nodejs npm` (Debian) ou `apk add nodejs npm`.'],
          ['Python 3', 'Oui', '`python3` est présent ; `pip` s’installe avec `apt install python3-pip` ou `apk add py3-pip`.'],
          ['Docker', 'À installer', 'Possible, à condition de disposer des droits root.'],
        ],
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Debian 13',
        code: `apt update
apt install -y git curl build-essential`,
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Alpine 3.25',
        code: `apk update
apk add git curl build-base`,
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Tout est éphémère',
        text: "Les paquets installés vivent dans la VM. Pour les retrouver, prenez une snapshot après l'installation, ou écrivez un script d'installation dans votre dépôt.",
      },
      {
        t: 'p',
        text: "Pour un agent de code, voir `/fr/docs/guides/agents` : installation de Claude Code ou Codex, authentification et lancement dans un dépôt cloné.",
      },
    ],
  },

  {
    slug: 'machines/limites',
    group: 'Machines',
    title: 'Limites et quotas',
    desc: 'Taille du pool, durée des VM, dépôts et tentatives de connexion : les limites à connaître.',
    keywords: 'limites quotas pool duree depot tentatives maximum',
    blocks: [
      {
        t: 'p',
        text: "Devsky est volontairement simple, mais quelques limites physiques et de sécurité s'appliquent.",
      },
      {
        t: 'table',
        head: ['Limite', 'Valeur'],
        rows: [
          ['Taille d’une VM', '8 vCPU, 3 Go de RAM, 40 Go de disque, non modifiable'],
          ['VM simultanées', 'Selon les slots libres du pool : au moins trois Debian et trois Alpine suspendues, capacité variable'],
          ['Durée d’une VM', "Illimitée tant que le crédit couvre les blocs"],
          ['Dépôt minimum', '0,02 $ (une heure)'],
          ['Dépôt maximum', '1 000 $ par opération'],
          ['Bloc de facturation', '30 minutes, non fractionnable'],
          ['Tentatives de connexion', 'Limitées par e-mail et par IP ; réessayez après un quart d’heure'],
        ],
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Pool saturé',
        text: "Quand toutes les machines d'un système sont prises, un démarrage peut échouer. Réessayez quelques instants plus tard, ou choisissez l'autre système.",
      },
      { t: 'h2', text: 'Crédit et arrêt automatique' },
      {
        t: 'p',
        text: "Hors compte de l'offre de lancement, un solde inférieur à 0,01 $ ne permet plus de démarrer. Si le solde tombe à zéro pendant qu'une VM tourne, elle est arrêtée à la fin du bloc en cours. Rechargez le compte pour repartir.",
      },
      { t: 'h2', text: 'Ce qu’il n’y a pas' },
      {
        t: 'ul',
        items: [
          "Pas de redimensionnement à chaud : la taille est fixe.",
          "Pas d'adresse IP publique dédiée : l'accès passe par SSH et le terminal web.",
          "Pas de snapshots automatiques : elles sont explicites.",
          "Pas de remboursement du bloc entamé.",
        ],
      },
    ],
  },
];
