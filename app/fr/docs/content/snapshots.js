/* Pages « Snapshots » de la documentation Devsky.
   Adapté des pages Boat « Stop, resume and snapshots » au fonctionnement
   réel de Devsky : pas de sauvegarde automatique, copie intégrale du disque,
   trois snapshots conservées par compte. */

export default [
  {
    slug: 'snapshots',
    group: 'Snapshots',
    title: 'Snapshots : comment ça marche',
    desc: 'Une snapshot est une copie complète du disque, prise sur commande. Arrêt, session conservée, snapshot et restauration : les quatre façons de garder une VM.',
    keywords: 'snapshots fonctionnement disque sauvegarde arret restauration session conservee',
    blocks: [
      {
        t: 'p',
        text: "Une snapshot Devsky est une **copie complète du disque** de la VM (les 200 Go, système compris), gardée sur le serveur. Elle ne se crée pas toute seule : c'est vous qui la prenez avec `devsky snapshot`, quand vous voulez figer un état.",
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Pas de sauvegarde automatique',
        text: "Devsky ne copie **pas** votre disque à l'arrêt. Un simple `devsky stop` rend la machine au pool, et son disque peut être réattribué : sans snapshot ni session conservée, considérez vos fichiers perdus. Voir [Arrêter une VM](/fr/docs/snapshots/arreter).",
      },
      { t: 'h2', text: 'Les quatre façons de s’arrêter' },
      {
        t: 'table',
        head: ['Action', 'Ce qui est gardé', 'Reprise'],
        rows: [
          ['`devsky stop`', 'Rien de garanti : VM suspendue, rendue au pool', 'Une VM neuve du pool, disque propre'],
          ['Session conservée (page Compte)', 'La VM en pause, réservée à votre compte : disque, mémoire et processus', 'La même VM repart, par « Démarrer une VM » ou `devsky start`'],
          ['`devsky snapshot`', 'Une copie du disque, attachée à votre compte', '`devsky restore` copie le disque dans une VM neuve'],
          ['Crédit épuisé', 'Comme un `devsky stop`', 'Rechargez, puis `devsky start` sur une VM neuve'],
        ],
      },
      {
        t: 'p',
        text: "La session conservée et la snapshot ne sont pas interchangeables. La première **met la machine de côté telle quelle**, mémoire comprise, mais elle garde une VM du pool occupée. La seconde **libère la machine** et ne garde que le disque, mais elle peut être restaurée autant de fois que vous voulez, dans n’importe quelle VM libre du même système.",
      },
      { t: 'h2', text: 'Ce qui revient' },
      {
        t: 'ul',
        items: [
          "Vos fichiers, vos paquets installés et vos réglages système reviennent à l'identique : c'est le disque entier qui est copié.",
          "Les services activés au démarrage repartent seuls au boot. Les programmes lancés à la main, non.",
          "La mémoire et les processus ne reviennent pas d'une snapshot : la restauration est un **redémarrage**, pas une reprise gelée.",
          "Le nom de VM, l'adresse IP et le mot de passe sont neufs à chaque restauration.",
        ],
      },
      {
        t: 'p',
        text: "Le détail du contenu est sur [Ce qu’une snapshot contient](/fr/docs/snapshots/contenu).",
      },
      { t: 'h2', text: 'Coût et conservation' },
      {
        t: 'ul',
        items: [
          "Prendre et garder une snapshot ne coûte rien : seul le temps de VM qui tourne est facturé, par blocs de 30 minutes.",
          "Vous gardez **trois snapshots par compte**. En prendre une quatrième supprime la plus ancienne, définitivement.",
          "Une snapshot n'a pas de date d'expiration : elle reste tant que vous ne la dépassez pas avec une plus récente.",
          "Restaurer débite un premier bloc de 0,01 $, comme tout démarrage. La snapshot elle-même n'est pas consommée.",
        ],
      },
      {
        t: 'cards',
        items: [
          { title: 'Arrêter une VM', desc: 'Stop, session conservée, crédit épuisé : ce que chaque arrêt garde.', href: '/fr/docs/snapshots/arreter' },
          { title: 'Créer une snapshot', desc: 'Figer le disque, éteindre la VM et libérer la machine.', href: '/fr/docs/snapshots/creer' },
          { title: 'Reprendre et restaurer', desc: 'Reprendre une session, restaurer une snapshot, forker un état.', href: '/fr/docs/snapshots/restaurer' },
          { title: 'Rapidité de reprise', desc: 'Pool chaud, reprise de session, restauration : les délais réels.', href: '/fr/docs/snapshots/rapidite' },
          { title: 'Ce qu’une snapshot contient', desc: 'Tout le disque, sans exception — et ce qui ne suit pas.', href: '/fr/docs/snapshots/contenu' },
          { title: 'Snapshots modèles', desc: 'Un état de référence, restauré en plusieurs exemplaires.', href: '/fr/docs/snapshots/modeles' },
          { title: 'Récupérer des fichiers', desc: 'Pas de téléchargement direct : restaurer, copier, arrêter.', href: '/fr/docs/snapshots/telecharger' },
        ],
      },
    ],
  },

  {
    slug: 'snapshots/arreter',
    group: 'Snapshots',
    title: 'Arrêter une VM',
    desc: 'devsky stop, session conservée et arrêt pour crédit épuisé : ce qui survit à chaque arrêt, et comment préparer vos applications.',
    keywords: 'arreter stop session conservee pause credited epuise applications memoire etat',
    blocks: [
      {
        t: 'p',
        text: "Arrêter une VM chez Devsky peut vouloir dire trois choses différentes. La commande est la même (`devsky stop`), mais ce qui est gardé dépend de la façon d'arrêter.",
      },
      { t: 'h2', text: 'devsky stop : rendre la machine' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky stop          # la dernière VM démarrée
devsky stop 1        # warm-1
devsky stop warm-2   # par son nom`,
      },
      {
        t: 'p',
        text: "La VM est **suspendue** (mise en pause, mémoire comprise) puis son bail se termine : elle retourne dans le pool, sans réservation à votre nom. La commande se termine quand la VM est arrêtée — rien à attendre ensuite, ni à surveiller dans un script. Le bloc de 30 minutes en cours reste dû ; aucun nouveau bloc n'est ensuite débité.",
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Le disque n’est pas gardé',
        text: "Une VM rendue au pool peut être réattribuée à quelqu'un d'autre, puis réinitialisée. Si vous tenez à vos fichiers, prenez une [snapshot](/fr/docs/snapshots/creer) avant, ou conservez la session (ci-dessous).",
      },
      { t: 'h2', text: 'Conserver la session : la VM vous attend' },
      {
        t: 'p',
        text: "Sur la page Compte, l’action d’arrêt propose « **Conserver les données de la session** ». Cochez-la avant d'arrêter : la VM est mise en pause **et réservée à votre compte**. Elle est exclue des attributions du pool tant qu'elle n'est pas redémarrée, et aucun autre client ne peut la recevoir.",
      },
      {
        t: 'p',
        text: "Au prochain démarrage — « Démarrer une VM » sur le site, ou `devsky start` — c'est **cette même VM** qui repart : même disque, même mémoire, mêmes processus encore en place. Seul le mot de passe du bail est renouvelé. Un nouveau bloc est débité, comme pour tout démarrage.",
      },
      {
        t: 'note',
        kind: 'info',
        title: 'CLI ou site',
        text: "La session conservée se choisit sur le site, dans la page Compte ; `devsky stop` seul rend la machine au pool. Si la page Compte affiche une machine en état « session sauvegardée », `devsky start` la reprend en priorité.",
      },
      { t: 'h2', text: 'Crédit épuisé : l’arrêt automatique' },
      {
        t: 'p',
        text: "Quand le solde ne couvre plus un bloc, la VM est arrêtée automatiquement, comme par `devsky stop` : la machine retourne au pool sans garantie sur son disque. Rechargez votre compte puis `devsky start` pour repartir sur une VM du pool. Si votre travail doit survivre, prenez une snapshot **avant** que le crédit ne s'épuise, ou conservez la session.",
      },
      { t: 'h2', text: 'Préparer vos applications avant l’arrêt' },
      {
        t: 'p',
        text: "Certaines applications gardent leurs changements en mémoire et ne les écrivent que plus tard — un navigateur, une base de données, un éditeur. Un arrêt brutal peut alors restaurer des fichiers plus vieux que le reste. Avant un `devsky stop`, un `devsky snapshot` ou un arrêt pour crédit épuisé :",
      },
      {
        t: 'ul',
        items: [
          "Arrêtez proprement la base de données et les services qui écrivent (la snapshot les éteint, mais sans leur laisser le temps de vider leurs tampons).",
          "Fermez les applications qui cachent des changements en mémoire, ou forcez leur écriture sur disque.",
          "Poussez votre code dans git : la snapshot garde le disque, le dépôt garde l'historique.",
        ],
      },
      {
        t: 'p',
        text: "Il n'y a pas de commande « pré-stop » automatique chez Devsky : c'est à vous de lancer ces fermetures avant l'arrêt. Pour aller plus loin : [Bonnes pratiques](/fr/docs/snapshots/bonnes-pratiques).",
      },
      { t: 'h2', text: 'Dans un script' },
      {
        t: 'p',
        text: "`devsky stop` et `devsky snapshot` sont synchrones : quand la commande revient, la VM est arrêtée et le bail clos. Vous pouvez enchaîner directement. Pour vérifier l'état d'un compte depuis un script, `devsky status` liste les VM en cours et la prochaine échéance de facturation.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky snapshot 1     # fige warm-1 et libère la machine
devsky status         # plus aucune VM en cours`,
      },
    ],
  },

  {
    slug: 'snapshots/creer',
    group: 'Snapshots',
    title: 'Créer une snapshot',
    desc: 'devsky snapshot éteint proprement la VM, copie tout son disque, remet la machine à neuf dans le pool et garde la copie sur votre compte.',
    keywords: 'snapshot creer sauvegarder disque sauvegarde figer identifiant snap',
    blocks: [
      {
        t: 'p',
        text: "Une snapshot est une copie du disque de la VM à un instant donné. Elle vous permet de rendre la machine sans perdre votre travail, puis de le retrouver plus tard dans une VM neuve.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky snapshot          # la dernière VM démarrée
devsky snapshot 1        # warm-1`,
      },
      {
        t: 'p',
        text: "La commande affiche l'identifiant de la snapshot créée, au format `snap-xxxxxxxx`, et la taille du disque copié. Le bail se termine ; le bloc de 30 minutes en cours reste dû, mais aucun nouveau bloc n'est débité, et la snapshot au repos ne coûte rien.",
      },
      { t: 'h2', text: 'Ce que fait la commande, dans l’ordre' },
      {
        t: 'steps',
        items: [
          {
            title: 'Arrêt propre de la VM',
            text: "Devsky demande à la VM de s'éteindre (`poweroff`). Si elle ne s'éteint pas au bout d'environ 30 secondes, elle est arrêtée de force : les écritures en cours peuvent alors être incohérentes.",
          },
          {
            title: 'Copie intégrale du disque',
            text: "Le disque de 200 Go est copié tel quel dans le stockage des snapshots du serveur, sous l'identifiant `snap-xxxxxxxx`.",
          },
          {
            title: 'Machine rendue au pool, à neuf',
            text: "Le disque d'origine de la VM est remplacé par l'image de base propre : la machine redevient une VM neuve du pool, et vos données ne vivent plus que dans la snapshot.",
          },
          {
            title: 'Bail terminé',
            text: "La VM n'est plus la vôtre. Pour la retrouver : `devsky restore`. Pour la liste de vos snapshots : `devsky snapshots`.",
          },
        ],
      },
      { t: 'h2', text: 'Quand en prendre une' },
      {
        t: 'ul',
        items: [
          "Avant d'arrêter une VM dont vous voulez garder les fichiers.",
          "Après avoir installé et configuré un environnement de travail — c'est votre futur modèle.",
          "Avant une opération risquée (mise à jour majeure, migration).",
          "Pour garder un état de référence et repartir plusieurs fois du même disque.",
        ],
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'La VM s’éteint, sans avertissement',
        text: "Pas de snapshot à chaud : la commande éteint la VM. Arrêtez vos services et vos bases de données avant — une snapshot prise pendant une écriture peut contenir un état incohérent. Voir [Bonnes pratiques](/fr/docs/snapshots/bonnes-pratiques).",
      },
      { t: 'h2', text: 'Limite : trois snapshots par compte' },
      {
        t: 'p',
        text: "Vous gardez au maximum **trois snapshots**. En prendre une quatrième supprime la plus ancienne — son disque est effacé du serveur, sans confirmation. Si un vieil état doit survivre, restaurez-le ou reclassez-le avant de prendre la snapshot suivante. La liste complète est sur [Lister et retrouver](/fr/docs/snapshots/lister).",
      },
      { t: 'h2', text: 'Ce qu’elle contient, en résumé' },
      {
        t: 'table',
        head: ['Contenu', 'Conservé'],
        rows: [
          ['Fichiers, répertoires, `/tmp`, caches', 'Oui — tout le disque'],
          ['Paquets installés, réglages système', 'Oui'],
          ['Utilisateurs, clés SSH, `~/.ssh`', 'Oui'],
          ['Base de données', 'Oui, si arrêtée proprement avant'],
          ['Contenu de la RAM, processus en cours', 'Non — voir la session conservée'],
          ['Adresse IP et mot de passe du bail', 'Non, renouvelés à la restauration'],
        ],
      },
      {
        t: 'p',
        text: "Le détail est sur [Ce qu’une snapshot contient](/fr/docs/snapshots/contenu). Pour relire la snapshot plus tard : [Reprendre et restaurer](/fr/docs/snapshots/restaurer).",
      },
    ],
  },

  {
    slug: 'snapshots/restaurer',
    group: 'Snapshots',
    title: 'Reprendre et restaurer',
    desc: 'Session conservée reprise telle quelle, snapshot restaurée dans une VM neuve, copies multiples et retour à un ancien état : les trois reprises.',
    keywords: 'reprendre resume restaurer restore fork copie ancienne snapshot retour arriere',
    blocks: [
      {
        t: 'p',
        text: "Il y a deux façons de revenir travailler après un arrêt : la **session conservée** repart telle quelle, la **snapshot** repart dans une VM neuve. Et une snapshot peut être restaurée plusieurs fois : chaque restauration est une copie indépendante.",
      },
      { t: 'h2', text: 'Reprendre une session conservée' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky start     # reprend la session conservée en priorité`,
      },
      {
        t: 'p',
        text: "Si votre compte a une session conservée (voir [Arrêter une VM](/fr/docs/snapshots/arreter)), `devsky start` — ou « Démarrer une VM » sur la page Compte — redémarre **cette VM-là** : même disque, mémoire et processus toujours en place, comme si la pause venait de se terminer. Le mot de passe du bail est renouvelé et un bloc est débité. La réservation disparaît au profit du nouveau bail.",
      },
      { t: 'h2', text: 'Restaurer une snapshot' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky restore                 # la snapshot la plus récente
devsky restore snap-a1b2c3d4   # une snapshot précise, par son identifiant`,
      },
      {
        t: 'p',
        text: "Sans identifiant, la CLI prend la snapshot **la plus récente** du compte. Avec un identifiant, elle restaure celle-là — c'est le moyen de revenir à un état plus ancien, tant qu'il fait partie de vos trois snapshots conservées.",
      },
      {
        t: 'steps',
        items: [
          {
            title: 'Une VM du pool est choisie',
            text: "Même système que la snapshot (Debian ou Alpine). Si la VM d'origine est libre, elle est préférée ; sinon, une autre VM du pool de ce système est prise.",
          },
          {
            title: 'Le disque est copié, puis la VM démarre',
            text: "La copie de la snapshot remplace le disque de la VM choisie, qui démarre dessus. La commande ne revient que lorsque SSH répond.",
          },
          {
            title: 'Nouveau bail',
            text: "Nom, adresse IP et mot de passe root sont neufs. Le premier bloc de 30 minutes (0,01 $) est débité et la commande affiche le nouvel accès.",
          },
        ],
      },
      {
        t: 'table',
        head: ['Élément', 'Après restauration'],
        rows: [
          ['Disque', 'Celui de la snapshot, à l’identique'],
          ['Nom de la VM', 'Celui de la VM du pool choisie (souvent l’originale si elle est libre)'],
          ['Adresse IP', 'Nouvelle si la VM n’est pas celle d’origine'],
          ['Mot de passe root', 'Nouveau, tiré au hasard'],
          ['Facturation', 'Un bloc de 0,01 $ débité'],
          ['Services', 'Ceux activés au démarrage repartent seuls ; les autres sont à relancer'],
        ],
      },
      {
        t: 'note',
        kind: 'info',
        title: 'La snapshot reste disponible',
        text: "Restaurer ne consomme pas la snapshot : elle n'est ni déplacée ni effacée. Vous pouvez repartir plusieurs fois du même état — c'est aussi la façon de « forker » chez Devsky (ci-dessous).",
      },
      { t: 'h2', text: 'Forker : plusieurs copies du même état' },
      {
        t: 'p',
        text: "Chez Devsky, il n'y a pas de commande `fork` séparée : **chaque restauration est une copie**. Restaurez la même snapshot une deuxième fois et vous obtenez une deuxième VM indépendante, avec le même disque — idéal pour donner le même exercice à plusieurs agents, ou essayer une variante sans toucher à l'original.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky snapshots
devsky restore snap-a1b2c3d4   # première copie
devsky restore snap-a1b2c3d4   # deuxième copie, indépendante`,
      },
      {
        t: 'ul',
        items: [
          "La VM source n'est pas modifiée : une restauration ne touche ni la snapshot ni les copies déjà démarrées.",
          "Chaque restauration débite son propre premier bloc, et chaque copie facture ensuite ses blocs comme une VM normale.",
          "Pour copier une VM **en cours d'exécution**, prenez d'abord sa snapshot — elle l'éteint au passage — puis restaurez-la en autant d'exemplaires que voulu.",
        ],
      },
      {
        t: 'p',
        text: "Pour un usage « modèle » répété, voir [Snapshots modèles](/fr/docs/snapshots/modeles). Pour les délais, voir [Rapidité de reprise](/fr/docs/snapshots/rapidite).",
      },
      { t: 'h2', text: 'Relancer vos services' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Debian, dans la VM restaurée',
        code: `systemctl start nginx
systemctl status nginx`,
      },
      {
        t: 'p',
        text: "Sur Alpine, utilisez `rc-service`. Les services activés au démarrage (`systemctl enable`, `rc-update add`) repartent seuls au boot de la restauration ; les programmes lancés à la main doivent être relancés.",
      },
    ],
  },

  {
    slug: 'snapshots/rapidite',
    group: 'Snapshots',
    title: 'Rapidité de reprise',
    desc: 'Pool chaud en une fraction de seconde, session conservée immédiate, restauration proportionnelle à la taille du disque : ce qui est prêt, et quand.',
    keywords: 'rapidite vitesse ready attente ssh demarrage pool chaud restauration delai',
    blocks: [
      {
        t: 'p',
        text: "Chez Devsky, il n'y a pas d'état « ready » à interroger : les commandes (`devsky start`, `devsky restore`, `devsky snapshot`) sont **synchrones**. Quand elles reviennent, SSH a déjà répondu une fois — la VM est joignable, et vous pouvez enchaîner.",
      },
      { t: 'h2', text: 'Les trois délais' },
      {
        t: 'table',
        head: ['Reprise', 'Ce qui se passe', 'Délai'],
        rows: [
          ['VM neuve du pool', '`virsh resume` d’une VM déjà démarrée et suspendue, mot de passe appliqué', 'Une fraction de seconde à ~0,4 s (ex. « prête en 0.36s »)'],
          ['Session conservée', '`virsh resume` de la VM réservée : mémoire et processus intacts', 'Immédiat, le temps que SSH réponde'],
          ['Restauration de snapshot', 'Copie du disque dans une VM du pool, démarrage, attente SSH', 'La copie domine : proportionnelle à la taille allouée du disque'],
        ],
      },
      {
        t: 'p',
        text: "La restauration copie **tout le disque avant de démarrer** la VM : quand SSH répond, tous vos fichiers sont déjà en place. Il n'y a pas de téléchargement en arrière-plan ni d'état « partiellement restauré » — en échange, une snapshot volumineuse prend plus longtemps à restaurer qu'une petite.",
      },
      { t: 'h2', text: 'Ce qui est prêt quand SSH répond' },
      {
        t: 'ul',
        items: [
          "Tout le disque : fichiers, paquets, réglages, services installés.",
          "Les services activés au démarrage, qui partent pendant le boot de la VM restaurée.",
          "Le nouveau mot de passe, déjà appliqué dans la VM avant que la commande ne revienne.",
        ],
      },
      {
        t: 'p',
        text: "Ce qui peut arriver quelques secondes après : un service lent à démarrer, un conteneur Docker (si vous en avez installé) qui repart selon sa politique de redémarrage. Attendez le service dans la VM plutôt que la commande de restauration.",
      },
      { t: 'h2', text: 'Attendre un service dans un script' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Dans la VM, après la restauration',
        code: `until systemctl is-active --quiet nginx; do sleep 1; done
echo "nginx est prêt"`,
      },
      {
        t: 'p',
        text: "Sur Alpine, remplacez par `rc-service nginx status`. Le principe est le même qu'avec un provisioning classique : la restauration garantit la machine et son disque, pas le premier plan de votre application.",
      },
      { t: 'h2', text: 'Rendre une snapshot plus rapide à restaurer' },
      {
        t: 'ul',
        items: [
          "Allégez le disque avant de prendre la snapshot : caches de build, dépendances volumineuses et artefacts se recréent vite, et chaque gigaoctet alloué allonge la copie.",
          "La taille affichée par `devsky snapshots` est l'espace réellement alloué du disque : c'est elle qui donne l'ordre de grandeur du temps de copie.",
          "Pour repartir souvent du même état, gardez-le en snapshot et restaurez : c'est plus rapide que de réinstaller, même avec la copie du disque.",
        ],
      },
    ],
  },

  {
    slug: 'snapshots/contenu',
    group: 'Snapshots',
    title: 'Ce qu’une snapshot contient',
    desc: 'La copie intégrale du disque de 200 Go : système, fichiers, /tmp et caches compris — et ce qui ne suit pas : mémoire, IP et mot de passe du bail.',
    keywords: 'contenu snapshot disque fichiers tmp cache docker services dossier conserve',
    blocks: [
      {
        t: 'p',
        text: "Une snapshot Devsky est une **copie du disque entier** de la VM, prise machine éteinte. Contrairement à une sauvegarde sélective, rien n'est filtré : tout ce qui est sur les 200 Go suit, tout ce qui n'y est pas est perdu.",
      },
      { t: 'h2', text: 'Conservé et non conservé' },
      {
        t: 'table',
        head: ['Élément', 'Dans la snapshot'],
        rows: [
          ['`/home`, les dossiers du compte, vos fichiers', 'Oui'],
          ['`/root`, `/etc`, `/usr`, `/opt`, `/var`, `/srv`, vos dossiers à la racine', 'Oui — paquets et réglages compris'],
          ['`/tmp` et les caches (`~/.cache`, caches de build)', 'Oui — c’est le disque complet'],
          ['Utilisateurs, mots de passe *internes*, clés SSH, clés d’hôte SSH', 'Oui'],
          ['Volumes, images et conteneurs Docker (si Docker est installé)', 'Oui — tout est sur le disque'],
          ['Journal système, fichiers temporaires', 'Oui, jusqu’à saturation du disque'],
          ['Mémoire vive, processus en cours, connexions ouvertes', 'Non — éteints avant la copie'],
          ['Adresse IP, nom de VM, terminal web', 'Non — ceux de la VM restaurée'],
          ['Mot de passe root du bail d’origine', 'Non — un nouveau est tiré à la restauration'],
          ['État de facturation, échéance du bloc', 'Non — nouveau bail, nouveau premier bloc'],
        ],
      },
      {
        t: 'note',
        kind: 'info',
        title: 'La seule exception : la session conservée',
        text: "La mémoire ne survit qu'à la session conservée (VM en pause réservée, voir [Arrêter une VM](/fr/docs/snapshots/arreter)). Une snapshot, elle, repart toujours d'un démarrage à froid : les services activés se relancent, les processus lancés à la main non.",
      },
      { t: 'h2', text: 'Une restauration est un redémarrage' },
      {
        t: 'ul',
        items: [
          "Le système démarre comme après un vrai redémarrage : services activés au boot, files d'attente système, etc.",
          "Les conteneurs Docker redémarrent selon leur politique (`restart`), ou se relancent avec `docker start` / `docker compose up`.",
          "Les programmes ouverts à la main (serveur lancé dans un terminal, agent en cours) sont à relancer — un agent tué avant la snapshot repart de son dernier état sur disque, pas de sa conversation en mémoire.",
          "Le nom d'hôte *dans* la VM fait partie du disque : il revient tel quel. C'est le nom de VM du pool (et donc son IP) qui peut changer.",
        ],
      },
      { t: 'h2', text: 'Les suppressions restent supprimées' },
      {
        t: 'p',
        text: "La copie est fidèle, y compris pour les absences : un paquet désinstallé, un outil de base supprimé ou un fichier effacé avant la snapshot ne réapparaissent pas à la restauration. C'est le comportement inverse d'une restauration depuis l'image de base, qui ramènerait tout.",
      },
      { t: 'h2', text: 'Pas de fichier à exclure' },
      {
        t: 'p',
        text: "Il n'existe pas d'équivalent de `.gitignore` pour les snapshots : la copie ne saute rien. Si un dossier volumineux ralentit vos restaurations (voir [Rapidité de reprise](/fr/docs/snapshots/rapidite)), supprimez-le ou videz-le **dans la VM avant** de prendre la snapshot — par exemple les `node_modules` et caches de build, que vous réinstallerez après coup si besoin.",
      },
      { t: 'h2', text: 'Taille de la snapshot' },
      {
        t: 'p',
        text: "Chaque snapshot occupe l'espace réellement alloué de son disque, affiché par `devsky snapshots` : un disque presque vide ne prend pas 200 Go sur le serveur. C'est aussi cette taille qui donne une idée du temps de restauration.",
      },
    ],
  },

  {
    slug: 'snapshots/modeles',
    group: 'Snapshots',
    title: 'Snapshots modèles',
    desc: 'Une snapshot comme terrain de départ : installez une fois, restaurez en plusieurs exemplaires. Identifiant, indépendance, limites et secrets à connaître.',
    keywords: 'modele template demarrer depuis snapshot plusieurs copies identifiant partage limite',
    blocks: [
      {
        t: 'p',
        text: "Une snapshot Devsky fait naturellement office de **modèle** : vous installez et configurez une VM une fois, vous la figez, puis chaque `devsky restore` démarre une copie neuve de cet état. C'est la façon la plus rapide de lancer un agent ou un exercice avec l'environnement déjà prêt.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky start
devsky terminal 1        # installez votre stack dans la VM
devsky snapshot 1         # fige l'état, libère la machine
devsky restore            # première copie (la plus récente)
devsky restore            # deuxième copie, indépendante`,
      },
      { t: 'h2', text: 'Ce qu’est un modèle chez Devsky' },
      {
        t: 'table',
        head: ['Question', 'Réponse'],
        rows: [
          ['Nom ?', 'Pas de nom libre : la snapshot s’identifie par son `snap-xxxxxxxx`. Gardez la correspondance identifiant → contenu dans vos notes.'],
          ['Dépend de la VM source ?', 'Non. La snapshot est une copie autonome ; la VM source est remise à neuf dans le pool juste après la prise.'],
          ['Combien de copies ?', 'Autant que vous voulez, une restauration à la fois. Chaque copie est une VM indépendante, facturée ses propres blocs.'],
          ['Mise à jour ?', 'Prenez une nouvelle snapshot (nouvel identifiant). Les copies déjà démarrées ne changent pas.'],
          ['Partage avec un autre compte ?', 'Non : une snapshot appartient à votre compte et ne se partage pas.'],
          ['Suppression ?', 'Pas de commande de suppression : une snapshot disparaît quand une quatrième la dépasse (trois conservées).'],
          ['Expiration ?', 'Aucune date d’expiration ; la seule limite est le nombre (trois).'],
        ],
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Trois modèles maximum',
        text: "Le plafond de trois snapshots par compte s'applique aussi aux modèles : prendre une quatrième snapshot **efface la plus ancienne**, même si vous la restauriez souvent. Si vous avez plus d'états de référence que cela, gardez le script d'installation dans git et reconstruisez le modèle manquant.",
      },
      { t: 'h2', text: 'Plusieurs copies en une fois' },
      {
        t: 'p',
        text: "Il n'y a pas de création par lot (`--count`) : lancez les restaurations en boucle depuis votre terminal ou un script. Chaque appel attend que SSH réponde avant de rendre la main, donc la boucle est naturellement cadencée :",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `for i in 1 2 3; do
  devsky restore snap-a1b2c3d4
done`,
      },
      {
        t: 'p',
        text: "Chaque restauration débite un bloc de 0,01 $ pour la VM créée. Les copies ne partagent ensuite rien : ce qu'une copie modifie ne touche ni la snapshot ni les autres copies.",
      },
      { t: 'h2', text: 'Secrets : ce que le modèle embarque' },
      {
        t: 'p',
        text: "La snapshot copie le disque **tel quel**, secrets compris : jetons et clés présents dans la VM (`.env`, `~/.ssh`, configurations d'agents…) sont dans chaque copie restaurée. Seul le mot de passe root du bail est renouvelé. Deux conséquences :",
      },
      {
        t: 'ul',
        items: [
          "Ne mettez dans une VM modèle que des secrets que vous acceptez de voir dans chaque copie — et ne restaurez un modèle qu'avec votre propre compte.",
          "Si un modèle a servi à plusieurs tâches, considérez ses secrets comme partagés entre les copies : régénérez les jetons sensibles entre deux usages.",
        ],
      },
    ],
  },

  {
    slug: 'snapshots/lister',
    group: 'Snapshots',
    title: 'Lister et retrouver',
    desc: 'devsky snapshots affiche les sauvegardes du compte, leur identifiant, leur système, leur VM d’origine, leur taille et leur date.',
    keywords: 'snapshots lister liste identifiant id date taille origine',
    blocks: [
      {
        t: 'p',
        text: "La liste des snapshots est attachée au compte, pas à la VM. Vous les retrouvez donc après un arrêt, une déconnexion ou un redémarrage de votre poste.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky snapshots`,
      },
      {
        t: 'p',
        text: "Chaque ligne affiche une snapshot du compte :",
      },
      {
        t: 'table',
        head: ['Colonne', 'Signification'],
        rows: [
          ['SNAPSHOT', 'Identifiant à passer à `devsky restore <id>`, au format `snap-xxxxxxxx`.'],
          ['OS', 'Debian ou Alpine au moment de la sauvegarde.'],
          ['VM', 'Nom de la VM d’origine, celle qui a été figée.'],
          ['SIZE', 'Espace réellement alloué par le disque copié, en Go — un ordre de grandeur du temps de restauration.'],
          ['CREATED', 'Date et heure de la création.'],
        ],
      },
      {
        t: 'p',
        text: "La liste est triée par identifiant, pas par date : pour la plus récente, c'est aussi celle que `devsky restore` sans argument prendra. Comparez les dates pour retrouver un état précis — et notez le contenu de chaque identifiant dans vos propres notes, la liste ne montre pas de nom libre.",
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Trois snapshots conservées',
        text: "Au-delà de trois snapshots sur un compte, la plus ancienne est supprimée définitivement lors de la prise de la suivante. Vérifiez cette liste avant de figer un nouvel état dont vous n'avez plus besoin de l'ancien.",
      },
      { t: 'h2', text: 'Retrouver une snapshot précise' },
      {
        t: 'ul',
        items: [
          "Par sa date et son système dans la liste ci-dessus.",
          "Par l'identifiant affiché à la création : `devsky snapshot` le termine, gardez-le dans vos notes ou vos scripts.",
          "Sans identifiant, `devsky restore` prend toujours la plus récente.",
        ],
      },
    ],
  },

  {
    slug: 'snapshots/telecharger',
    group: 'Snapshots',
    title: 'Récupérer des fichiers',
    desc: 'Pas de téléchargement direct d’une snapshot : restaurez-la, copiez vos fichiers depuis la VM restaurée, puis arrêtez-la.',
    keywords: 'telecharger download recuperer fichiers copier scp snapshot sans demarrer',
    blocks: [
      {
        t: 'p',
        text: "Une snapshot Devsky ne se télécharge pas : elle reste sur le serveur, et il n'existe ni commande de téléchargement, ni arborescence consultable sans démarrer la VM. Pour récupérer des fichiers, on passe par une restauration.",
      },
      { t: 'h2', text: 'Le parcours recommandé' },
      {
        t: 'steps',
        items: [
          {
            title: 'Restaurez la snapshot',
            text: "`devsky restore <id>` (ou sans identifiant pour la plus récente). Un bloc de 0,01 $ est débité pour cette VM temporaire.",
          },
          {
            title: 'Copiez les fichiers depuis la VM',
            text: "Avec la commande SSH affichée par la restauration (ou `devsky terminal N` pour un shell), copiez depuis votre machine : le même saut SSH sert au `scp`.",
          },
          {
            title: 'Arrêtez la VM',
            text: "`devsky stop` met fin au bail : aucun bloc supplémentaire n'est débité après l'arrêt.",
          },
        ],
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky restore snap-a1b2c3d4
scp -J r630-debian.tail3a8bdf.ts.net devsky@192.168.122.201:/home/devsky/projet/rapport.pdf ./`,
      },
      {
        t: 'p',
        text: "L'adresse IP et le saut exact sont ceux affichés par `devsky restore` au démarrage de la VM : réutilisez sa ligne SSH en y ajoutant le chemin du fichier.",
      },
      { t: 'h2', text: 'Si la VM tourne encore' },
      {
        t: 'ul',
        items: [
          "VM en cours : copiez directement, sans snapshot ni restauration — `scp` avec la commande SSH de `devsky terminal N`.",
          "Session conservée : reprenez-la par `devsky start`, copiez, puis arrêtez à nouveau comme vous voulez.",
        ],
      },
      {
        t: 'note',
        kind: 'tip',
        title: 'Un seul fichier coûte un bloc',
        text: "Récupérer un fichier dans une snapshot coûte donc au minimum un bloc de 0,01 $ (30 minutes) pour la VM de restauration. Si vous prévoyez des récupérations fréquentes, gardez le code dans git et les artefacts importants dans un dépôt ou un stockage externe plutôt que sur le seul disque de la VM.",
      },
      { t: 'h2', text: 'Ce qu’on ne peut pas faire' },
      {
        t: 'ul',
        items: [
          "Lister les fichiers d'une snapshot sans la restaurer.",
          "Télécharger un fichier ou un dossier précis directement depuis la snapshot.",
          "Télécharger le disque complet (le fichier de snapshot n'est pas exposé).",
        ],
      },
    ],
  },

  {
    slug: 'snapshots/bonnes-pratiques',
    group: 'Snapshots',
    title: 'Bonnes pratiques',
    desc: 'Arrêter les services, garder le code dans git, vérifier la restauration : trois habitudes qui sauvent.',
    keywords: 'snapshots bonnes pratiques git sauvegarde restauration verifier',
    blocks: [
      {
        t: 'p',
        text: "Une snapshot n'est pas une sauvegarde éternelle : c'est un état du disque. Quelques habitudes rendent la reprise simple et prévisible.",
      },
      { t: 'h2', text: 'Mettez le code dans git' },
      {
        t: 'p',
        text: "La snapshot garde le disque, mais un dépôt distant garde l'historique — et il survit à la limite de trois snapshots. Poussez avant de sauvegarder : vous pourrez repartir d'un clone propre sur n'importe quelle VM.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Dans la VM',
        code: `cd /srv/app
git add -A
git commit -m "état avant snapshot"
git push`,
      },
      { t: 'h2', text: 'Arrêtez ce qui écrit, avant la snapshot' },
      {
        t: 'ul',
        items: [
          "Arrêtez la base de données proprement : la commande éteint la VM, avec un arrêt forcé au bout d'environ 30 secondes si elle ne s'éteint pas toute seule.",
          "Videz les files d'attente et terminez les traitements en cours.",
          "Ne prenez pas de snapshot pendant une migration de base.",
          "Fermez les applications qui gardent des changements en mémoire (navigateur, éditeur) pour qu'ils soient écrits sur le disque copié.",
        ],
      },
      { t: 'h2', text: 'Vérifiez la restauration' },
      {
        t: 'p',
        text: "Une snapshot jamais restaurée est une hypothèse. Restaurez-la une fois sur une VM de test, vérifiez que les fichiers et les services sont là, arrêtez-la : cela coûte un bloc de 0,01 $ et valide toute la chaîne.",
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Le mot de passe ne revient pas',
        text: "Ne stockez pas le mot de passe de la VM dans la VM en comptant le retrouver après restauration : il change à chaque bail. Gardez-le dans votre gestionnaire de mots de passe.",
      },
      { t: 'h2', text: 'Une snapshot par état — en gardant un œil sur le compteur' },
      {
        t: 'p',
        text: "Prenez une snapshot avant et après une grosse installation : vous pourrez repartir de l'état propre ou de l'état équipé. Mais vous n'en gardez que trois par compte — avant d'en prendre une nouvelle, vérifiez la liste avec `devsky snapshots` pour ne pas effacer celle qui compte.",
      },
      { t: 'h2', text: 'Allégez avant de figer' },
      {
        t: 'p',
        text: "La copie est intégrale, `/tmp` et les caches compris. Vider les artefacts volumineux avant la snapshot raccourcit la prise, la restauration et le stockage : `node_modules`, caches de build et journaux anciens se regénèrent ou se réinstallent.",
      },
    ],
  },
];
