/* Pages « Accès » de la documentation Devsky. */

export default [
  {
    slug: 'acces/terminal-web',
    group: 'Accès',
    title: 'Le terminal web',
    desc: 'Un shell complet dans le navigateur : aucun client SSH à installer, rien à configurer.',
    keywords: 'terminal web navigateur ttyd shell lien https',
    blocks: [
      {
        t: 'p',
        text: "Chaque bail fournit un lien de terminal web. Il ouvre un shell complet dans la VM, dans un nouvel onglet : c'est la façon la plus rapide de travailler si vous n'avez pas de client SSH sous la main.",
      },
      {
        t: 'code',
        lang: 'text',
        title: 'Forme du lien',
        code: `https://r630-debian.tail3a8bdf.ts.net:8443/?arg=warm-1`,
      },
      {
        t: 'p',
        text: "Le paramètre `arg` est le nom de la VM. Le terminal se connecte en SSH à la machine avec le compte root ; vous arrivez directement dans un shell, sans mot de passe à saisir dans l'interface.",
      },
      { t: 'h2', text: 'Où trouver le lien' },
      {
        t: 'ul',
        items: [
          "Dans la sortie de `devsky start`, à la ligne Terminal.",
          "Dans la page du compte, bouton « Terminal » du panneau de la machine.",
          "Avec `devsky connect`, qui l'ouvre dans le navigateur.",
          "Dans la sortie de `devsky terminal`, qui le rappelle avec le mot de passe.",
        ],
      },
      { t: 'h2', text: 'Ce que vous pouvez y faire' },
      {
        t: 'p',
        text: "Tout ce que permet un shell : éditer des fichiers, lancer un serveur, cloner un dépôt, installer des paquets, surveiller les processus. Le terminal reste ouvert tant que l'onglet l'est ; fermer l'onglet ne stoppe pas la VM.",
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Le lien est un secret',
        text: "Le lien porte le nom de la VM et ouvre un shell root. Ne le partagez pas plus que le mot de passe. Il cesse d'être utile quand le bail est rendu.",
      },
      {
        t: 'p',
        text: "Pour un usage régulier, SSH reste plus confortable : voir `/fr/docs/acces/ssh`.",
      },
    ],
  },

  {
    slug: 'acces/ssh',
    group: 'Accès',
    title: 'Se connecter en SSH',
    desc: 'La commande SSH du bail, l’utilisateur, le mot de passe et le saut Tailscale.',
    keywords: 'ssh connexion root mot de passe tailscale port 22',
    blocks: [
      {
        t: 'p',
        text: "SSH est disponible sur chaque VM avec le compte root et le mot de passe du bail. La CLI affiche la commande exacte ; vous pouvez aussi la reconstruire.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Depuis votre poste',
        code: `ssh root@192.168.122.201
# ou, avec le tailnet Devsky :
ssh devsky@warm-1.tail283478.ts.net`,
      },
      {
        t: 'p',
        text: "Le nom d'utilisateur affiché par la CLI (`devsky`) et `root` désignent le même accès privilégié selon la route utilisée. Utilisez la commande affichée par `devsky terminal` pour éviter toute ambiguïté.",
      },
      { t: 'h2', text: 'Le saut Tailscale' },
      {
        t: 'p',
        text: "Les adresses `192.168.122.x` appartiennent au réseau interne du pool. Depuis l'extérieur, la CLI installe Tailscale sur votre poste et joint l'appareil au tailnet Devsky ; l'ACL n'ouvre que le port 22 entre votre appareil et les VM.",
      },
      {
        t: 'code',
        lang: 'text',
        title: 'Sortie type',
        code: `SSH  ssh -J r630-debian.tail3a8bdf.ts.net devsky@192.168.122.201`,
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Le saut public n’est pas ouvert aux clients',
        text: "Le R630 est sur le tailnet personnel de l'exploitant, les VM et les clients sur le tailnet Devsky. Un client Devsky ne peut pas utiliser `ssh -J` vers l'hôte ; passez par le nom tailnet de la VM ou par le terminal web.",
      },
      { t: 'h2', text: 'VS Code et Remote-SSH' },
      {
        t: 'steps',
        items: [
          { title: 'Ouvrez la palette', text: 'Remote-SSH : Add New SSH Host.' },
          { title: 'Collez la commande', text: 'Celle affichée par `devsky terminal`, avec le nom tailnet de la VM.' },
          { title: 'Saisissez le mot de passe', text: 'Celui du bail courant, affiché par la CLI ou sur la page du compte.' },
        ],
      },
      {
        t: 'p',
        text: "Si la connexion est refusée, le mot de passe a probablement changé : un nouveau bail en applique toujours un nouveau. Voir `/fr/docs/acces/mots-de-passe`.",
      },
    ],
  },

  {
    slug: 'acces/mots-de-passe',
    group: 'Accès',
    title: 'Mots de passe et accès root',
    desc: 'Un mot de passe tiré au hasard à chaque bail, appliqué dans la VM, jamais réutilisé.',
    keywords: 'mot de passe root password bail securite chpasswd',
    blocks: [
      {
        t: 'p',
        text: "Chaque bail crée un mot de passe root aléatoire. Il est appliqué dans la VM au démarrage et affiché une seule fois, dans la sortie de la commande et sur la page du compte.",
      },
      {
        t: 'table',
        head: ['Propriété', 'Valeur'],
        rows: [
          ['Génération', 'Aléatoire, à chaque nouveau bail'],
          ['Application', 'Dans la VM, par chpasswd, avant l’ouverture de l’accès'],
          ['Réutilisation', 'Aucune : un bail suivant a un autre mot de passe'],
          ['Authentification SSH', 'Par mot de passe, activée par un drop-in dédié'],
          ['Affichage', 'Sortie de la CLI, page du compte'],
        ],
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Après une restauration',
        text: "Une VM restaurée depuis une snapshot reçoit un mot de passe neuf. L'ancien mot de passe de la snapshot ne fonctionne plus.",
      },
      { t: 'h2', text: 'Retrouver le mot de passe' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky terminal 1`,
      },
      {
        t: 'p',
        text: "La commande réaffiche le bail, applique un mot de passe si nécessaire et affiche la commande SSH. Sur le site, le panneau de la machine propose « Afficher le mot de passe ».",
      },
      { t: 'h2', text: 'Changer le mot de passe vous-même' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Dans la VM',
        code: `passwd`,
      },
      {
        t: 'p',
        text: "Vous pouvez le faire, mais la CLI et la page du compte continueront d'afficher le mot de passe du bail. Au prochain bail, un nouveau mot de passe sera de toute façon appliqué.",
      },
      {
        t: 'note',
        kind: 'tip',
        title: 'Clés SSH',
        text: "Pour un usage durable, déposez votre clé publique dans `/root/.ssh/authorized_keys` et gardez le mot de passe comme secours. La clé survit tant que le disque vit, ou dans une snapshot.",
      },
    ],
  },

  {
    slug: 'acces/tailscale',
    group: 'Accès',
    title: 'Tailscale et réseau',
    desc: 'Comment la CLI rejoint les VM, le rôle des deux tailnets et la limite au port 22.',
    keywords: 'tailscale tailnet reseau acl port 22 ip prive',
    blocks: [
      {
        t: 'p',
        text: "SSH direct passe par un tailnet Tailscale. La CLI installe le client si besoin, joint votre appareil avec un tag client, puis se connecte à la VM avec un autre tag. L'ACL n'autorise que le port 22 entre les deux.",
      },
      {
        t: 'table',
        head: ['Élément', 'Réseau'],
        rows: [
          ['Hôte R630 (API, Funnel)', 'tail3a8bdf.ts.net'],
          ['VM et clients Devsky', 'tail283478.ts.net'],
          ['Port ouvert entre client et VM', '22 (SSH)'],
        ],
      },
      { t: 'h2', text: 'Ce que cela change pour vous' },
      {
        t: 'ul',
        items: [
          "Vous n'ouvrez aucun port sur votre box : Tailscale établit la connexion sortante.",
          "Les VM ne sont pas joignables depuis Internet en SSH, seulement depuis le tailnet.",
          "Le nom de la VM (`warm-1.tail283478.ts.net`) est stable pendant le bail.",
          "Le terminal web passe par le Funnel public du R630, pas par votre tailnet.",
        ],
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Rien à faire avec la CLI',
        text: "`devsky terminal` et `devsky start` gèrent l'adhésion au tailnet. Vous n'avez pas à installer Tailscale vous-même, sauf si vous voulez utiliser un autre client SSH.",
      },
      { t: 'h2', text: 'Réseau de la VM' },
      {
        t: 'p',
        text: "La VM reçoit une adresse `192.168.122.x` sur le réseau du pool. Elle sort vers Internet normalement ; aucun port entrant n'est exposé publiquement en dehors de SSH sur le tailnet.",
      },
      {
        t: 'p',
        text: "Pour servir une application web, lancez-la dans la VM et utilisez le terminal web, ou exposez-la vous-même. Devsky ne fournit pas encore de domaine public par port.",
      },
    ],
  },
];
