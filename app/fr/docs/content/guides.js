/* Pages « Guides » de la documentation Devsky. */

export default [
  {
    slug: 'guides/agents',
    group: 'Guides',
    title: 'Faire travailler un agent sur un dépôt',
    desc: "Étape par étape : cloner un dépôt dans la VM, installer Claude Code ou Codex, et laisser l'agent coder.",
    keywords: 'agent claude code codex depot git ia coder cli',
    blocks: [
      {
        t: 'p',
        text: "Une VM Devsky est une Debian (ou Alpine) complète avec git : vous pouvez y cloner un dépôt et y lancer un agent de code, exactement comme sur votre machine. Voici le parcours complet.",
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Avant de commencer',
        text: "Il vous faut la CLI installée et une session ouverte. Sinon : `/fr/docs/installation` puis `/fr/docs/cli/connexion`.",
      },
      { t: 'h2', text: '1. Démarrer une VM' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky start
devsky terminal 1`,
      },
      {
        t: 'p',
        text: "Le premier bloc de 30 minutes est débité au démarrage. `devsky terminal 1` vous ouvre un shell root dans `warm-1` sans nouveau débit.",
      },
      { t: 'h2', text: '2. Cloner le dépôt' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Dans la VM',
        code: `mkdir -p /srv
cd /srv
git clone https://github.com/votre-compte/votre-depot.git
cd votre-depot`,
      },
      {
        t: 'p',
        text: "Pour un dépôt privé, un jeton d'accès GitHub suffit : `git clone https://<jeton>@github.com/...`. Ne laissez pas le jeton dans l'URL après le clone : `git remote set-url origin …` le retire.",
      },
      { t: 'h2', text: '3. Installer l’agent' },
      {
        t: 'p',
        text: "Les images ne contiennent pas d'agent par défaut. Installez celui que vous utilisez, avec votre propre compte ou votre clé API.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Claude Code (Debian)',
        code: `apt update
apt install -y curl
curl -fsSL https://claude.ai/install.sh | bash`,
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Codex CLI (Debian)',
        code: `apt install -y nodejs npm
npm install -g @openai/codex`,
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Authentification',
        text: "L'agent a besoin d'une clé ou d'un abonnement à vous. Exportez la clé dans le shell de la VM, ou suivez la connexion interactive de l'outil. Ne commitez jamais la clé.",
      },
      { t: 'h2', text: '4. Donner la consigne' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Dans la VM, à la racine du dépôt',
        code: `claude "Corrige les tests qui échouent, puis commit sur une branche fix/tests"
# ou
codex "Ajoute les tests manquants sur la couche paiement"`,
      },
      {
        t: 'p',
        text: "L'agent travaille dans le dépôt cloné. Quand il a fini, vérifiez le diff (`git diff`), poussez la branche et ouvrez une pull request.",
      },
      { t: 'h2', text: '5. Garder le travail' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Dans la VM',
        code: `git add -A
git commit -m "travail de l'agent"
git push origin fix/tests

# puis, côté poste :
devsky snapshot`,
      },
      {
        t: 'p',
        text: "La snapshot conserve l'environnement installé (agent, dépendances, caches). Le dépôt poussé conserve le code. Les deux ensemble vous permettent de reprendre sans tout refaire.",
      },
      {
        t: 'note',
        kind: 'tip',
        title: 'Un dépôt par VM',
        text: "Pour lancer plusieurs agents en parallèle, démarrez plusieurs VM : chacune a son disque et son mot de passe. Voir `/fr/docs/guides/agents-paralleles`.",
      },
    ],
  },

  {
    slug: 'guides/agents-paralleles',
    group: 'Guides',
    title: 'Plusieurs agents en parallèle',
    desc: 'Une VM par agent, un dépôt par VM, et la mémoire de vos snapshots pour repartir vite.',
    keywords: 'parallele agents plusieurs vm clone travail simultane',
    blocks: [
      {
        t: 'p',
        text: "Pour faire avancer plusieurs tâches en même temps, séparez-les par VM plutôt que par processus : chaque agent a son disque, son mot de passe et son environnement, sans se marcher dessus.",
      },
      { t: 'h2', text: 'Le principe' },
      {
        t: 'steps',
        items: [
          { title: 'Démarrez plusieurs VM', text: 'Un `devsky start` par tâche. Chacune est facturée son propre bloc.' },
          { title: 'Clonez le dépôt dans chacune', text: 'Le même dépôt, sur des branches différentes.' },
          { title: 'Donnez une consigne par VM', text: 'Une tâche, un agent, une branche.' },
          { title: 'Poussez et comparez', text: 'Vous relisez chaque branche séparément, sans conflit local.' },
        ],
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Trois VM, trois tâches',
        code: `devsky start   # warm-1
devsky start   # warm-2
devsky start   # warm-3

devsky terminal 1
devsky terminal 2
devsky terminal 3`,
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Coût',
        text: "Chaque VM démarre un bloc de 0,01 $. Trois VM pendant une heure coûtent 0,06 $, pas 0,02 $. Surveillez le solde avant de lancer une longue série.",
      },
      { t: 'h2', text: 'Partir d’une snapshot commune' },
      {
        t: 'p',
        text: "Installez une fois les outils de votre agent, puis `devsky snapshot`. Chaque `devsky restore` crée une VM neuve avec cet environnement déjà prêt, pour un bloc. C'est plus rapide que de réinstaller à chaque fois.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky snapshots
devsky restore 42
devsky restore 42`,
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Une snapshot, plusieurs copies',
        text: "Chaque restauration est indépendante : ce que fait un agent ne touche pas les autres. En revanche, les VM restaurées ont des mots de passe différents ; redemandez-les avec `devsky terminal`.",
      },
    ],
  },

  {
    slug: 'guides/remote-ssh',
    group: 'Guides',
    title: 'Travailler depuis VS Code',
    desc: 'Remote-SSH sur la VM Devsky : éditer, lancer les tests et déboguer comme en local.',
    keywords: 'vscode remote ssh editeur developpement ide',
    blocks: [
      {
        t: 'p',
        text: "La VM est une machine Linux ordinaire : Remote-SSH de VS Code s'y connecte sans configuration particulière, à condition d'avoir la commande SSH et le mot de passe du bail.",
      },
      { t: 'h2', text: 'Se connecter' },
      {
        t: 'steps',
        items: [
          { title: 'Lancez devsky terminal 1', text: 'La commande affiche la ligne SSH, le mot de passe et le lien du terminal.' },
          { title: 'Ouvrez la palette VS Code', text: 'Remote-SSH : Add New SSH Host, puis collez la ligne.' },
          { title: 'Choisissez le fichier de configuration', text: '~/.ssh/config sur votre poste.' },
          { title: 'Connectez-vous', text: 'Saisissez le mot de passe du bail quand il est demandé.' },
          { title: 'Ouvrez le dossier', text: 'File > Open Folder, par exemple /srv/votre-depot.' },
        ],
      },
      {
        t: 'note',
        kind: 'tip',
        title: 'Éviter de retaper le mot de passe',
        text: "Ajoutez votre clé publique dans `/root/.ssh/authorized_keys` de la VM. Vous pourrez vous connecter sans mot de passe, et la clé sera conservée si vous prenez une snapshot.",
      },
      { t: 'h2', text: 'Extensions et terminal' },
      {
        t: 'p',
        text: "Les extensions s'installent côté VM (Python, ESLint, etc.). Le terminal intégré est un shell dans la VM : `npm test`, `pytest` ou `go test` s'exécutent sur la machine, pas sur votre poste.",
      },
      {
        t: 'p',
        text: "Si la connexion échoue après un redémarrage de la VM, le mot de passe a changé : relancez `devsky terminal 1` et reconnectez-vous.",
      },
    ],
  },

  {
    slug: 'guides/service-permanent',
    group: 'Guides',
    title: 'Faire tourner un service',
    desc: 'Une VM sans durée maximale, un service qui redémarre, et un crédit à surveiller.',
    keywords: 'service permanent toujours actif daemon systemd nginx bot',
    blocks: [
      {
        t: 'p',
        text: "Une VM Devsky n'a pas de durée maximale : elle tourne tant que le crédit couvre les blocs. C'est suffisant pour un petit service, un bot ou un environnement de démonstration.",
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Ce n’est pas un hébergement géré',
        text: "Vous gérez le système, les mises à jour et les redémarrages. Devsky fournit la machine et l'accès, pas de domaine public ni de certificat automatique.",
      },
      { t: 'h2', text: 'Un service systemd (Debian)' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Dans la VM',
        code: `# /etc/systemd/system/monapp.service
[Unit]
Description=Mon application
After=network.target

[Service]
WorkingDirectory=/srv/monapp
ExecStart=/usr/bin/node server.js
Restart=always
User=root

[Install]
WantedBy=multi-user.target`,
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Activer',
        code: `systemctl daemon-reload
systemctl enable --now monapp
systemctl status monapp`,
      },
      { t: 'h2', text: 'Un service OpenRC (Alpine)' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Dans la VM',
        code: `rc-service monapp start
rc-update add monapp default`,
      },
      { t: 'h2', text: 'Garder le service après un arrêt' },
      {
        t: 'p',
        text: "Le disque ne survit pas à un arrêt sans snapshot. Prenez `devsky snapshot` après avoir activé le service : à la restauration, il redémarrera tout seul si vous l'avez activé au boot.",
      },
      { t: 'h2', text: 'Surveiller le crédit' },
      {
        t: 'p',
        text: "Un service permanent consomme 0,48 $ par jour. Déposez plusieurs jours d'avance et vérifiez le solde avec `devsky status`. Quand le crédit tombe à zéro, la VM est arrêtée et le service avec elle.",
      },
    ],
  },

  {
    slug: 'guides/commandes-longues',
    group: 'Guides',
    title: 'Commandes longues et arrière-plan',
    desc: 'Garder une commande après la fermeture du terminal, suivre sa sortie et la retrouver après une reconnexion SSH.',
    keywords: 'longue duree arriere plan background screen nohup tmux processus detach',
    blocks: [
      {
        t: 'p',
        text: "Une commande lancée dans un terminal SSH s'arrête quand la connexion se ferme. Pour un build, un entraînement ou un serveur, détachez-la de la session : elle continue dans la VM, même si votre poste se déconnecte.",
      },
      { t: 'h2', text: 'screen, déjà installé' },
      {
        t: 'p',
        text: "L'image Debian fournit `screen`. Créez une session nommée, lancez la commande, puis détachez-vous avec `Ctrl-A` puis `D`.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Dans la VM',
        code: `screen -S build
make -j8
# Ctrl-A puis D pour détacher
screen -ls
screen -r build`,
      },
      {
        t: 'p',
        text: "La commande continue quand vous fermez le terminal. Reconnectez-vous avec `devsky terminal 1`, puis `screen -r build` pour retrouver la sortie et le processus.",
      },
      { t: 'h2', text: 'nohup et un fichier de log' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Sans session interactive',
        code: `nohup ./train.sh > train.log 2>&1 &
echo $! > train.pid
tail -f train.log`,
      },
      {
        t: 'p',
        text: "`nohup` ignore la déconnexion ; `&` rend la main ; le PID permet de suivre ou d'arrêter la commande. C'est utile dans un script, ou quand vous n'avez pas besoin de revenir dans un terminal interactif.",
      },
      { t: 'h2', text: 'Ce qui survit à un arrêt de VM' },
      {
        t: 'ul',
        items: [
          "Une commande détachée survit à la fermeture de votre terminal, pas à l'arrêt de la VM.",
          "`devsky stop` ou un crédit épuisé arrête la machine : le processus disparaît avec elle.",
          "Pour retrouver l'environnement, prenez une snapshot après l'installation ; les processus, eux, ne reviennent pas.",
        ],
      },
      {
        t: 'note',
        kind: 'tip',
        title: 'Un service plutôt qu’une commande',
        text: "Si la commande doit repartir seule après un redémarrage, faites-en un service systemd (Debian) ou OpenRC (Alpine) : voir [Faire tourner un service](/fr/docs/guides/service-permanent).",
      },
    ],
  },

  {
    slug: 'guides/venir-de-boat',
    group: 'Guides',
    title: 'Venir de Boat',
    desc: 'Les différences de modèle et la table de correspondance des commandes Boat vers Devsky.',
    keywords: 'boat migration venir changer commandes equivalence',
    blocks: [
      {
        t: 'p',
        text: "Boat et Devsky louent tous deux des machines Linux à l'heure, mais le modèle n'est pas le même : Devsky fournit une VM à taille fixe avec un accès root et un terminal, sans API publique ni agents intégrés.",
      },
      {
        t: 'table',
        head: ['Boat', 'Devsky'],
        rows: [
          ['Sandbox de 2 à 16 vCPU', 'Une seule taille : 8 vCPU, 3 Go, 40 Go'],
          ['Ubuntu', 'Debian 13 ou Alpine 3.25'],
          ['Facturation à la seconde', 'Blocs de 30 minutes à 0,01 $'],
          ['API REST et SDK', 'CLI et site, pas d’API publique'],
          ['Agents intégrés', 'Vous installez l’agent dans la VM'],
          ['Snapshots et forks', 'Snapshot et restauration'],
          ['Nom de sandbox', 'Nom de VM (warm-1, alpine-warm-1…)'],
          ['Organisations, sièges, portefeuilles', 'Compte personnel et solde unique — voir [Équipes](/fr/docs/equipes)'],
        ],
      },
      { t: 'h2', text: 'Correspondance des commandes' },
      {
        t: 'table',
        head: ['Boat', 'Devsky'],
        rows: [
          ['boat new', 'devsky start'],
          ['boat list', 'devsky status'],
          ['boat ssh <id>', 'devsky terminal 1'],
          ['boat exec <id> "cmd"', 'devsky connect "cmd"'],
          ['boat stop <id>', 'devsky stop'],
          ['boat snapshot <id>', 'devsky snapshot'],
          ['boat resume <id>', 'devsky restore'],
          ['boat delete <id>', 'devsky stop (la machine retourne au pool ; pas d’effacement garanti)'],
        ],
      },
      { t: 'h2', text: 'Ce qu’il faut prévoir' },
      {
        t: 'ul',
        items: [
          "Vos scripts qui appellent l'API Boat doivent être réécrits : Devsky n'expose pas d'API publique.",
          "Le dépôt doit être cloné dans la VM, ou monté depuis votre poste.",
          "Les secrets passent par des variables d'environnement dans la VM, pas par un tableau de bord.",
          "Un service qui doit rester en ligne exige un crédit d'avance et une snapshot à jour.",
        ],
      },
      {
        t: 'note',
        kind: 'tip',
        title: 'Le parcours le plus proche',
        text: "Installez la CLI, démarrez une VM Debian, clonez le dépôt et lancez votre agent : c'est l'équivalent du guide « Run a coding agent on your repo » de Boat, avec une étape d'installation de l'agent en plus.",
      },
      {
        t: 'cards',
        items: [
          { title: 'Agent sur un dépôt', desc: 'Le guide complet, adapté à Devsky.', href: '/fr/docs/guides/agents' },
          { title: 'La CLI', desc: 'Toutes les commandes et leurs options.', href: '/fr/docs/cli' },
        ],
      },
    ],
  },
];
