/* Pages « Machines » de la documentation Devsky. */

export default [
  {
    slug: 'machines/specs',
    group: 'Machines',
    title: 'Caractéristiques',
    desc: 'Deux tailles de VM Devsky : 30 vCPU / 15 Go ou 4 vCPU / 8 Go, avec 200 Go de disque SSD.',
    keywords: 'specs caracteristiques cpu ram disque 8 vcpu 3 go 200 go',
    blocks: [
      {
        t: 'p',
        text: "Chaque VM Devsky a l'une des deux tailles choisies au démarrage : `large` (30 vCPU, 15 Go) ou `small` (4 vCPU, 8 Go). Le matériel est alloué par l'hyperviseur KVM de l'hôte ; vous voyez une machine complète, pas un conteneur.",
      },
      {
        t: 'table',
        head: ['Ressource', 'Valeur'],
        rows: [
          ['Processeurs', '30 vCPU (large) ou 4 vCPU (small)'],
          ['Mémoire', '15 Go (large) ou 8 Go (small)'],
          ['Disque', '200 Go SSD, dans les deux tailles'],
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
        text: "Le prix ne dépend pas de la taille : 0,02 $ de l'heure, par blocs de 30 minutes, pour tous les comptes.",
      },
      { t: 'h2', text: 'Ce que chaque taille implique' },
      {
        t: 'p',
        text: "15 Go conviennent à un service web, une base de données légère, un environnement de développement ou un agent de code. 8 Go suffisent pour les mêmes usages avec une compilation plus légère ; pour de la compilation lourde ou plusieurs conteneurs, préférez `large` et surveillez `free -h` dans la VM.",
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
        text: "200 Go utilisables, formatés pour le système. Une snapshot copie l'état du disque à un instant donné ; les données écrites après la snapshot ne sont pas dedans.",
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
            text: "Une Debian et une Alpine sont démarrées et suspendues, prêtes à être réveillées. Elles ne sont facturées à personne.",
          },
          {
            title: 'La réclamation',
            text: "`devsky start` réveille une VM (virsh resume), applique un mot de passe neuf et crée le bail. Le premier bloc de 30 minutes est débité.",
          },
          {
            title: 'La VM tourne',
            text: "Vous avez root, SSH, le terminal web et 200 Go de disque. Toutes les 30 minutes, un nouveau bloc est débité si le solde le permet.",
          },
          {
            title: 'L’arrêt',
            text: "`devsky stop` éteint la VM et rend la machine au pool. Le disque est effacé : rien ne survit sans snapshot.",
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
          ['Fichiers du disque', 'Perdus', 'Conservés dans la snapshot'],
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
          ['Node.js', 'À installer', '`apt install nodejs npm` (Debian) ou `apk add nodejs npm`.'],
          ['Python', 'À installer', '`apt install python3 python3-pip` (Debian).'],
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
          ['Taille d’une VM', 'Large 30 vCPU / 15 Go ou small 4 vCPU / 8 Go ; 200 Go de disque ; taille non modifiable après le démarrage'],
          ['VM simultanées', 'Selon les deux slots et la mémoire libre du pool'],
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
        text: "Un solde inférieur à 0,01 $ ne permet plus de démarrer. Si le solde tombe à zéro pendant qu'une VM tourne, elle est arrêtée à la fin du bloc en cours. Rechargez le compte pour repartir.",
      },
      { t: 'h2', text: 'Ce qu’il n’y a pas' },
      {
        t: 'ul',
        items: [
          "Pas de redimensionnement à chaud : la taille est choisie au démarrage, puis reste fixe pour ce bail.",
          "Pas d'adresse IP publique dédiée : l'accès passe par SSH et le terminal web.",
          "Pas de snapshots automatiques : elles sont explicites.",
          "Pas de remboursement du bloc entamé.",
        ],
      },
    ],
  },
];
