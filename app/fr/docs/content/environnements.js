/* Environnements de démarrage : ce qu'une nouvelle VM reçoit.
   Adapté à Devsky depuis l'ensemble de fonctionnalités
   docs.boat.dev/environments. */

const G = 'Environnements';

export default [
  {
    slug: 'environments',
    group: G,
    title: 'Environnements',
    desc: 'Réglez ce qu’une nouvelle VM reçoit : dépôts GitHub, variables, fichiers secrets, scripts de setup, credentials et politique réseau.',
    keywords: 'environnement sandbox demarrage depots secrets setup credentials reseau base',
    blocks: [
      {
        t: 'p',
        text: 'Un environnement est l’ensemble des réglages qu’une nouvelle VM reçoit à son démarrage. Il contient six choses :',
      },
      {
        t: 'table',
        head: ['Élément', 'Ce que la VM reçoit', 'Page'],
        rows: [
          ['Dépôts', 'Dépôts GitHub clonés dans $HOME', 'Dépôts'],
          ['Secrets', 'Variables d’environnement et fichiers secrets', 'Secrets'],
          ['Scripts de setup', 'Un script par dépôt, à chaque démarrage', 'Scripts de setup'],
          ['Credentials', 'Votre token GitHub, un fichier de credentials Devsky, les logins agents', 'Accès et credentials'],
          ['Profil de credentials IA', 'Les clés IA utilisées par les agents de la VM', 'Accès et credentials'],
          ['Politique réseau', 'Ce à quoi la VM peut se connecter', 'Gérer les environnements'],
        ],
      },
      {
        t: 'p',
        text: 'Tout compte démarre avec un environnement `base` (réglé pour votre usage propre). Vous pouvez en ajouter — `staging`, `prod` — chacun est un environnement complet. Nommez l’environnement au démarrage : `devsky start --environment staging`, ou choisissez-le sur `/compte`. Gérez-les dans l’espace client ou avec `devsky env …`.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky env list
devsky env add-repo base acme/web-app
devsky env set-var base DATABASE_URL=postgres://db.example.com/app
devsky start --environment base`,
      },
      { t: 'h2', text: 'Safe for third parties' },
      {
        t: 'table',
        head: ['Bascule', 'Pour', 'Ce que la VM reçoit'],
        rows: [
          ['Activée', 'Des VMs utilisées par d’autres personnes', 'Rien de vous : ni variables, ni fichiers secrets, ni GitHub, ni credentials, ni scripts'],
          ['Désactivée', 'Des VMs pour vous seul', 'Ce que permettent les sections activées'],
        ],
      },
      {
        t: 'note',
        text: '« Safe for third parties » ne limite pas le réseau. Pour cela, définissez une politique réseau sur l’environnement (voir Gérer les environnements).',
      },
      { t: 'h2', text: 'Quand vous enregistrez un changement' },
      {
        t: 'ul',
        items: [
          'Devsky crée une nouvelle version de l’environnement.',
          'Les nouvelles VMs reçoivent la nouvelle version.',
          'Les VMs en marche gardent la leur jusqu’à l’upgrade (`devsky env upgrade`).',
        ],
      },
    ],
  },
  {
    slug: 'environments/choose',
    group: G,
    title: 'Environnement, script de setup ou snapshot ?',
    desc: 'Choisissez le bon outil : réglages et secrets, commandes à chaque démarrage, ou un disque avec vos outils déjà installés.',
    keywords: 'choisir environnement setup script snapshot lequel',
    blocks: [
      {
        t: 'table',
        head: ['Vous voulez', 'Utilisez', 'Contient', 'Quand'],
        rows: [
          ['Les mêmes secrets, dépôts et credentials dans chaque VM', 'Environnement', 'Des réglages, pas de disque', 'À chaque démarrage'],
          ['Des outils déjà installés', 'Snapshot', 'Une copie complète du disque', 'À la restauration'],
          ['Des commandes à chaque démarrage (git pull, npm install)', 'Script de setup de dépôt', 'Un script sur un dépôt', 'À chaque démarrage'],
          ['Des commandes pour une seule VM', '--setup-file', 'Un script donné au démarrage', 'Une fois'],
        ],
      },
      {
        t: 'ul',
        items: [
          'Mettez les installs lents dans un snapshot : un script de setup les répète à chaque démarrage.',
          'Mettez les secrets dans un environnement, jamais dans un snapshot (il conserve tous les fichiers du disque).',
          'Devsky ne construit pas d’image sur mesure : le snapshot fait ce travail — installez vos outils dans une VM, sauvegardez, restaurez.',
        ],
      },
    ],
  },
  {
    slug: 'environments/repositories',
    group: G,
    title: 'Dépôts',
    desc: 'Clonez des dépôts GitHub publics ou privés dans chaque nouvelle VM, et trouvez où ils atterrissent.',
    keywords: 'github depot clone branche add-repo prive token',
    blocks: [
      {
        t: 'p',
        text: 'Ajoutez un dépôt à un environnement : chaque nouvelle VM le clone dans `$HOME/<nom du dépôt>` (l’utilisateur de la VM est `devsky`, donc en général `/home/devsky/<nom>`).',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky env add-repo base octocat/hello-world --branch develop
devsky env rm-repo base octocat/hello-world`,
      },
      {
        t: 'note',
        text: 'Dépôts privés : définissez une variable GITHUB_TOKEN dans l’environnement. Devsky clone avec, puis retire le token de l’URL distante ; il est aussi écrit dans ~/.config/gh/hosts.yml pour que `gh` fonctionne. Il n’y a pas de connexion OAuth GitHub sur Devsky : le token est à vous de créer et de renouveler.',
      },
      {
        t: 'ul',
        items: [
          'La branche de base est clonée telle quelle (défaut `main`). Devsky ne crée jamais de branche pour vous.',
          'Sur une VM reprise, le dépôt est mis à jour (`git pull --ff-only`) plutôt que re-cloné.',
          'Aucun clone — et aucun script — si l’environnement est « safe for third parties », si vous démarrez avec `--no-env`, ou si la section GitHub est désactivée.',
        ],
      },
      {
        t: 'table',
        head: ['Dépôt GitHub', 'Chemin dans la VM'],
        rows: [
          ['acme/web-app', '/home/devsky/web-app'],
          ['octocat/hello-world', '/home/devsky/hello-world'],
        ],
      },
    ],
  },
  {
    slug: 'environments/secrets',
    group: G,
    title: 'Secrets, variables et fichiers .env',
    desc: 'Donnez aux VMs des variables d’environnement et des fichiers secrets comme .env — pour tout un environnement, ou pour une seule VM.',
    keywords: 'secrets variables env dotenv .env fichiers secrets chiffrement',
    blocks: [
      {
        t: 'p',
        text: 'Deux types de secrets sont injectés au démarrage : les variables d’environnement (exports du shell inclus) et les fichiers secrets (écrits sous `$HOME` au chemin relatif donné). Les valeurs sont chiffrées au repos (AES-256-GCM) et l’API ne les renvoie jamais — seulement les clés.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky env set-var base STRIPE_KEY=sk_live_123
devsky env rm-var base STRIPE_KEY
devsky env set-file base backend/.env --from ./local.env
devsky env rm-file base backend/.env
devsky start
devsky connect 'echo "[$STRIPE_KEY]"'`,
      },
      {
        t: 'note',
        text: 'Une VM ne reçoit ni variables ni fichiers secrets si l’environnement est « safe for third parties », si vous démarrez avec --no-env, si la section Secrets est désactivée, ou si elle a démarré avant l’enregistrement (faites un upgrade).',
      },
      { t: 'h2', text: 'Fichiers .env' },
      {
        t: 'p',
        text: 'Le chemin d’un fichier secret est relatif à `$HOME`. Pour placer un fichier dans un clone, commencez par le dossier du dépôt : `web-app/backend/.env` écrit dans `/home/devsky/web-app/backend/.env`. Les chemins absolus et les échappées `..` sont rejetés.',
      },
      { t: 'h2', text: 'Variables pour une seule VM' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky start --env DATABASE_URL=postgres://... --env FEATURE_FLAG=1`,
      },
      {
        t: 'p',
        text: 'Les valeurs par VM se fusionnent par-dessus celles de l’environnement (même clé : la valeur par VM gagne) et atteignent même une VM `--no-env`. Limites : clé `[A-Za-z_][A-Za-z0-9_]*`, 128 caractères, 100 variables et 64 Ko au total par VM. Les noms internes réservés sont rejetés.',
      },
      {
        t: 'note',
        text: 'Ne mettez jamais de secrets dans les prompts, les URL, les arguments de CLI journalisés, les arguments de build Docker ou des fichiers commités.',
      },
    ],
  },
  {
    slug: 'environments/private-registries',
    group: G,
    title: 'Registres privés',
    desc: 'Connectez-vous aux registres privés npm, pip, uv et Docker dans chaque VM, avec des variables et des fichiers secrets.',
    keywords: 'npm pnpm pip uv docker registre prive token NPM_TOKEN',
    blocks: [
      {
        t: 'table',
        head: ['Registre', 'À définir', 'Chemin dans la VM'],
        rows: [
          ['npm, pnpm', 'Variable NPM_TOKEN + fichier .npmrc', '/home/devsky/.npmrc'],
          ['pip', 'Fichier .config/pip/pip.conf, ou PIP_INDEX_URL', '/home/devsky/.config/pip/pip.conf'],
          ['uv', 'UV_DEFAULT_INDEX, ou UV_INDEX_<NOM>_USERNAME/PASSWORD', 'Environnement seulement'],
          ['Docker', 'Fichier .docker/config.json, ou docker login dans un script', '/home/devsky/.docker/config.json'],
        ],
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky env registry base npm --token npm_xxxxxxxx --registry https://npm.pkg.github.com
devsky env set-var base PIP_INDEX_URL=https://user:token@pypi.example.com/simple
devsky env registry base uv --index-url https://pypi.example.com/simple --index-name ACME --username user --password token`,
      },
      {
        t: 'p',
        text: 'npm développe `${NPM_TOKEN}` dans `.npmrc` : le fichier ne contient donc pas le secret. Dans `/compte`, les mêmes préréglages existent sous Environnements → Registres privés.',
      },
      {
        t: 'note',
        text: 'Un snapshot conserve .docker/config.json comme tout autre fichier : ne snapshottez pas une VM qui détient un login que d’autres ne doivent pas utiliser.',
      },
    ],
  },
  {
    slug: 'environments/access',
    group: G,
    title: 'Accès et credentials',
    desc: 'Choisissez ce que la VM reçoit de vous : accès GitHub, secrets, scripts de setup, credentials Devsky et logins agents.',
    keywords: 'safe for third parties no-env credentials sections token github profil IA proxy',
    blocks: [
      { t: 'h2', text: 'Safe for third parties' },
      {
        t: 'p',
        text: 'Une bascule. Activée : Devsky ne passe rien de vous — ni variables, ni fichiers secrets, ni accès GitHub, ni credentials, ni scripts de setup — quelles que soient les sections. Désactivée : les quatre sections s’appliquent.',
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky env set base --safe-for-third-parties true
devsky env info base`,
      },
      {
        t: 'note',
        text: 'Quand la bascule est activée, les sections gardent leurs valeurs stockées ; le champ `effective` de l’API montre ce que les VMs reçoivent vraiment, et l’environnement porte un avertissement.',
      },
      { t: 'h2', text: 'Le drapeau --no-env' },
      {
        t: 'p',
        text: '`devsky start --no-env` donne la même protection à une seule VM, définitivement. Les valeurs `--env` passées à ce même démarrage l’atteignent quand même.',
      },
      { t: 'h2', text: 'Les quatre sections' },
      {
        t: 'table',
        head: ['Section', 'Ce que la VM reçoit', 'Si désactivée'],
        rows: [
          ['Dépôts GitHub', 'Clones, token GitHub, scripts de setup', 'Aucun clone, aucun script'],
          ['Secrets', 'Variables et fichiers secrets', 'Retirés au prochain démarrage (valeurs conservées)'],
          ['Credentials Devsky', 'Le fichier de credentials de la VM', 'Pas de fichier d’auto-gestion'],
          ['Credentials agents', 'Clés IA du profil', 'Les agents n’ont pas de login Devsky'],
        ],
      },
      { t: 'h2', text: 'Credentials IA, profils et proxy' },
      {
        t: 'p',
        text: 'Les profils de credentials sont des jeux nommés de variables sur votre compte (`/compte` → Environnements → Profils IA, ou `devsky profile …`). Un environnement pointe vers un profil, ou vers votre profil par défaut. Devsky n’a pas de proxy de credentials IA : `proxyAiCredentials` est stocké mais signalé inactif — une VM protégée ne reçoit aucune clé IA.',
      },
      {
        t: 'note',
        text: 'Protéger une VM existante : démarrez/reprenez/upgradez-la avec --no-env (ou un environnement « safe »). Devsky retire alors le bloc managé de ~/.bashrc, les credentials gh/git, les logins agents et les fichiers secrets des versions précédentes. Il ne fouille pas tout le disque.',
      },
    ],
  },
  {
    slug: 'setup',
    group: G,
    title: 'Scripts de setup',
    desc: 'Lancez des commandes au démarrage : scripts de dépôt à chaque démarrage, ou script propre à une VM, une seule fois.',
    keywords: 'script setup demarrage npm install bloquant par VM setup-file',
    blocks: [
      {
        t: 'table',
        head: ['Type', 'Où le définir', 'Quand il tourne', 'Pour'],
        rows: [
          ['Script de setup de dépôt', 'Sur un dépôt d’un environnement', 'À chaque démarrage', 'npm install, git pull, migrations'],
          ['Script propre à une VM', 'devsky start --setup-file', 'Une fois, en arrière-plan', 'Un travail différent par VM'],
        ],
      },
      {
        t: 'ul',
        items: [
          'Il tourne dans le dossier du dépôt, en bash login, avec `set -e` ajouté en tête.',
          'Vos variables et fichiers secrets sont déjà en place.',
          'Il ne tourne pas si l’environnement est « safe », en --no-env, ou si GitHub est désactivé.',
          'Bloquant : le démarrage attend (plafonné par la limite d’exécution de l’hôte, ~60 s). Non bloquant : en parallèle. Les installs longs vont dans un snapshot.',
          'Sortie dans ~/.config/devsky/setup/<dépôt>.log, statut dans le .status correspondant.',
        ],
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky env add-repo base acme/web-app --setup-file ./setup.sh --blocking
devsky start
devsky status   # setup_status par VM : pending / running / done / failed`,
      },
      {
        t: 'p',
        text: 'Le script propre à une VM tourne une fois, en arrière-plan, comme l’utilisateur de la VM. Une reprise ne le rejoue pas. Limite 64 Ko. Devsky ne supprime jamais une VM parce que le setup a échoué : vérifiez `devsky status`, corrigez, arrêtez vous-même si besoin.',
      },
    ],
  },
  {
    slug: 'environments/versions',
    group: G,
    title: 'Versions et upgrades',
    desc: 'Chaque enregistrement crée une nouvelle version. Une VM n’y passe que par un upgrade explicite.',
    keywords: 'version upgrade epinglee en retard retour',
    blocks: [
      {
        t: 'ul',
        items: [
          'Une VM prend la dernière version au moment où elle démarre, et la garde toute sa vie.',
          'Un enregistrement ne change jamais une VM en marche. Aucun upgrade automatique.',
          'Une VM bouge uniquement avec `devsky env upgrade` (ou le bouton dans `/compte`).',
        ],
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky status        # par VM : environnement, version, upgrade_available
devsky env list      # dernière version de chaque environnement`,
      },
      {
        t: 'p',
        text: 'C’est la réponse habituelle à « j’ai ajouté ce secret, pourquoi ma VM ne l’a pas ? ». Si les versions correspondent, vérifiez « safe for third parties » et la section Secrets.',
      },
      {
        t: 'table',
        head: ['État de la VM', 'Quand l’upgrade s’applique'],
        rows: [
          ['En marche', 'Immédiatement : les secrets retirés par la nouvelle version sont supprimés de la VM'],
          ['Arrêtée / sauvegardée', 'À son prochain démarrage (ré-épinglée dès maintenant)'],
        ],
      },
      {
        t: 'note',
        text: 'Un upgrade ne se défait pas sur le disque de la VM : un fichier secret retiré est supprimé, pas masqué. Le panneau Versions de /compte liste chaque version et le nombre de VMs dessus.',
      },
    ],
  },
  {
    slug: 'environments/manage',
    group: G,
    title: 'Gérer les environnements',
    desc: 'Créez, renommez, upgradez et supprimez des environnements, choisissez-en un pour une VM, et définissez sa politique réseau.',
    keywords: 'gerer creer renommer supprimer defaut upgrade reseau politique organisation',
    blocks: [
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky env list
devsky env info staging
devsky env new staging --safe-for-third-parties false
devsky env rename staging prod
devsky env default prod
devsky env upgrade prod
devsky start --environment prod
devsky env rm staging`,
      },
      {
        t: 'ul',
        items: [
          'Un seul environnement est par défaut ; une VM sans nom l’utilise.',
          'Un nouvel environnement démarre « safe for third parties » sauf --safe-for-third-parties false.',
          'Un nom inconnu est rejeté avant tout démarrage ou débit. Devsky ne crée jamais un environnement tout seul.',
          'La suppression est douce : les VMs épinglées continuent ; aucune nouvelle VM ne peut l’utiliser. Le défaut ne se supprime pas.',
          '`--environment staging` choisit l’environnement ; `--env CLÉ=valeur` pose une variable sur cette VM. Ce sont deux drapeaux différents.',
        ],
      },
      { t: 'h2', text: 'Politique réseau' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky env set base --network deny
devsky env set base --network allow --allow github.com --allow registry.npmjs.org`,
      },
      {
        t: 'p',
        text: 'open (défaut), deny, ou liste de domaines autorisés. Les règles sortantes s’appliquent dans la VM (chaîne iptables DEVSKY-ENV, trafic établi et loopback toujours admis) au démarrage et à l’upgrade. Le réglage entrant est enregistré et rapporté ; sur Devsky, l’accès entrant passe déjà uniquement par l’hôte (Tailscale/jump), il n’est donc pas ré-appliqué dans l’invité.',
      },
      { t: 'h2', text: 'Organisations' },
      {
        t: 'note',
        text: 'Les comptes Devsky sont individuels : pas d’environnements d’organisation, de portefeuille partagé ni de rôles. Les environnements sont par compte. Pour vos propres utilisateurs finaux, utilisez des environnements « safe for third parties » (plus des --env par VM) — c’est l’équivalent Devsky de la configuration organisation de Boat.',
      },
      { t: 'h2', text: 'API HTTP' },
      {
        t: 'code',
        lang: 'bash',
        title: 'API',
        code: `GET    /api/environments
POST   /api/environments                    {name, safeForThirdParties}
GET    /api/environments/{ref}
PUT    /api/environments/{ref}              réglages, isDefault, network, repositories[]
PUT    /api/environments/{ref}/vars/{key}   {value}
PUT    /api/environments/{ref}/secret-files {path, contents}
POST   /api/environments/{ref}/repos
POST   /api/environments/{ref}/registries/{npm|pip|uv|docker}
POST   /api/environments/{ref}/upgrade      {vmNames?}
DELETE /api/environments/{ref}              (douce)`,
      },
    ],
  },
];
