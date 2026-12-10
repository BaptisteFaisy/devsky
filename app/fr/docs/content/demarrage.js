/* Pages « Démarrage » de la documentation Devsky. */

export default [
  {
    slug: '',
    group: 'Démarrage',
    title: 'Devsky en une commande',
    desc: "Une VM Linux complète avec root, prête en moins d'une seconde, facturée 0,02 $ de l'heure.",
    keywords: 'quickstart demarrage installer vm linux root debut',
    blocks: [
      {
        t: 'p',
        text: "Devsky loue des machines virtuelles KVM : Debian 13 ou Alpine 3.25, 8 vCPU, 3 Go de RAM et 40 Go de disque. La VM est déjà démarrée dans un pool chaud ; votre commande la réserve en quelques centièmes de seconde, sans boot à attendre.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `curl -fsSL https://devsky-eta.vercel.app/install | sh
devsky login
devsky start`,
      },
      {
        t: 'p',
        text: "L'installeur place la CLI dans `~/.local/bin` et rend le chemin permanent. Ouvrez un nouveau terminal, connectez-vous, puis démarrez une VM : la commande affiche son IP, son mot de passe root et le lien du terminal web.",
      },
      { t: 'h2', text: 'Ce que vous obtenez' },
      {
        t: 'kv',
        items: [
          ['Type', 'Machine virtuelle KVM dédiée, accès root'],
          ['Taille', '8 vCPU · 3 Go de RAM · 40 Go de disque SSD'],
          ['Systèmes', 'Debian 13 (défaut) ou Alpine 3.25'],
          ['Tarif', '0,02 $/h, facturé par blocs de 30 min (0,01 $) — gratuit pendant l’offre de lancement'],
          ['Accès', 'SSH avec mot de passe, ou terminal dans le navigateur'],
          ['Durée', "Illimitée tant qu'il reste du crédit ; vous arrêtez quand vous voulez"],
        ],
      },
      { t: 'h2', text: 'Trois façons de travailler' },
      {
        t: 'cards',
        items: [
          {
            title: 'Terminal web',
            desc: 'Un shell complet dans le navigateur, sans rien installer.',
            href: '/fr/docs/acces/terminal-web',
          },
          {
            title: 'SSH',
            desc: 'Connectez-vous avec le mot de passe du bail, depuis votre client habituel.',
            href: '/fr/docs/acces/ssh',
          },
          {
            title: 'CLI devsky',
            desc: 'Démarrez, arrêtez, sauvegardez et restaurez vos machines depuis le terminal.',
            href: '/fr/docs/cli',
          },
          {
            title: 'Agents de code',
            desc: 'Clonez un dépôt dans la VM et laissez Claude Code ou Codex travailler dessus.',
            href: '/fr/docs/guides/agents',
          },
        ],
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Pas d’abonnement',
        text: "Vous créditez votre compte du montant que vous voulez, dès 0,02 $. Le crédit ne se périme pas et rien n'est débité quand aucune VM ne tourne. Les comptes de l'offre de lancement n'ont pas besoin de crédit.",
      },
      { t: 'h2', text: 'La suite' },
      {
        t: 'ul',
        items: [
          '`/fr/docs/installation` — installer et vérifier la CLI.',
          '`/fr/docs/premiere-vm` — démarrer, ouvrir, arrêter.',
          '`/fr/docs/tarifs` — ce que coûte une heure, une journée, un mois.',
          '`/fr/docs/cli` — toutes les commandes en un tableau.',
        ],
      },
    ],
  },

  {
    slug: 'installation',
    group: 'Démarrage',
    title: 'Installer la CLI',
    desc: 'Une commande installe devsky sur macOS, Linux ou Windows, puis vérifie que la CLI répond.',
    keywords: 'installer installation cli curl powershell path macos linux windows',
    blocks: [
      {
        t: 'p',
        text: "La CLI `devsky` est un script autonome : shell POSIX sur macOS et Linux, PowerShell sur Windows. L'installeur la télécharge depuis le site, la rend exécutable et l'ajoute au PATH, une seule fois.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'macOS et Linux',
        code: `curl -fsSL https://devsky-eta.vercel.app/install | sh`,
      },
      {
        t: 'code',
        lang: 'powershell',
        title: 'Windows (PowerShell)',
        code: `powershell -ExecutionPolicy Bypass -Command "irm https://devsky-eta.vercel.app/install.ps1 | iex"`,
      },
      {
        t: 'p',
        text: "Sous Windows, l'installeur PowerShell installe la même CLI et l'ajoute au profil ; ouvrez un nouveau terminal PowerShell. WSL reste possible si vous préférez un shell POSIX.",
      },
      { t: 'h2', text: 'Ce que fait l’installeur' },
      {
        t: 'steps',
        items: [
          {
            title: 'Télécharge le binaire',
            text: 'La CLI est récupérée depuis le serveur Devsky et écrite dans ~/.local/bin/devsky.',
          },
          {
            title: 'Vérifie la réponse',
            text: "Le script contrôle que le fichier commence bien par un shebang sh avant de le rendre exécutable : une page d'erreur HTML n'écrase jamais votre installation.",
          },
          {
            title: 'Rend le PATH permanent',
            text: 'Selon votre shell (.zshrc, .bashrc, .bash_profile, config.fish ou .profile), la ligne de PATH est ajoutée sans doublon.',
          },
        ],
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Ouvrez un nouveau terminal',
        text: "Le PATH n'est chargé qu'au démarrage du shell. Si `devsky` reste introuvable, ouvrez un nouveau terminal ou lancez `export PATH=\"$HOME/.local/bin:$PATH\"`.",
      },
      { t: 'h2', text: 'Installation manuelle' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Sans passer par l’installeur',
        code: `mkdir -p ~/.local/bin
curl -fsSL https://r630-debian.tail3a8bdf.ts.net:8443/devsky/cli -o ~/.local/bin/devsky
chmod +x ~/.local/bin/devsky
export PATH="$HOME/.local/bin:$PATH"`,
      },
      { t: 'h2', text: 'Vérifier' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `command -v devsky
devsky status`,
      },
      {
        t: 'p',
        text: "`devsky status` affiche le compte connecté, le bail en cours et le prochain débit. S'il répond « non connecté », passez à `/fr/docs/cli/connexion`.",
      },
      { t: 'h2', text: 'Mettre à jour, désinstaller' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky update            # réinstalle la dernière CLI depuis le serveur
rm ~/.local/bin/devsky   # désinstallation`,
      },
      {
        t: 'p',
        text: "La mise à jour ne touche ni votre session ni vos VM. Si vous avez ajouté la ligne de PATH vous-même, retirez-la aussi du fichier de votre shell.",
      },
    ],
  },

  {
    slug: 'premiere-vm',
    group: 'Démarrage',
    title: 'Démarrer votre première VM',
    desc: 'Connexion, démarrage, terminal, arrêt : le parcours complet avec la sortie réelle de la CLI.',
    keywords: 'premiere vm demarrer start login terminal stop debut',
    blocks: [
      {
        t: 'p',
        text: "Une VM se démarre en une commande. Le premier bloc de 30 minutes est débité au démarrage ; ensuite, la VM tourne tant que votre crédit suffit.",
      },
      { t: 'h2', text: '1. Se connecter' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky login`,
      },
      {
        t: 'p',
        text: "La commande affiche un code du type `ABCD-EFGH` et ouvre la page du compte dans votre navigateur. Une fois connecté au site, cliquez sur « Autoriser ce terminal » : la CLI reçoit un jeton de session valable 30 jours.",
      },
      { t: 'h2', text: '2. Démarrer' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky start`,
      },
      {
        t: 'p',
        text: "Par défaut la VM est en Debian 13. Pour Alpine : `devsky start --os alpine`. Le choix est mémorisé par `devsky settings`.",
      },
      {
        t: 'code',
        lang: 'text',
        title: 'Sortie type',
        code: `VM warm-1 prête en 0.36s — Debian 13, libération auto dans 1799s
IP           192.168.122.201
Mot de passe 240792248acf2128
SSH          ssh -J r630-debian.tail3a8bdf.ts.net devsky@192.168.122.201
Specs        8 vCPU, 3 Go RAM, 40 Go disque
Outils       git
Terminal     https://r630-debian.tail3a8bdf.ts.net:8443/?arg=warm-1`,
      },
      {
        t: 'table',
        head: ['Champ', 'À quoi il sert'],
        rows: [
          ['Nom', 'Identifiant de la VM dans votre compte, par exemple warm-1.'],
          ['IP', 'Adresse de la VM sur le réseau du pool.'],
          ['Mot de passe', 'Mot de passe root, tiré au hasard pour ce bail.'],
          ['SSH', 'Commande de connexion, avec le saut Tailscale si nécessaire.'],
          ['Terminal', 'Lien du shell dans le navigateur, sans installation.'],
          ['Specs', '8 vCPU, 3 Go de RAM, 40 Go de disque.'],
        ],
      },
      { t: 'h2', text: '3. Ouvrir un shell' },
      {
        t: 'p',
        text: "Cliquez sur le lien Terminal, ou lancez `devsky terminal 1` pour vous connecter en SSH à `warm-1`. La commande réutilise le mot de passe du bail et ne démarre rien de plus.",
      },
      {
        t: 'note',
        kind: 'tip',
        title: 'Le mot de passe change à chaque bail',
        text: "Il est appliqué dans la VM par chpasswd. Si vous vous connectez avec l'ancien, l'authentification échoue : `devsky terminal` affiche le mot de passe courant.",
      },
      { t: 'h2', text: '4. Arrêter' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky stop`,
      },
      {
        t: 'p',
        text: "Le bloc de 30 minutes en cours reste dû, mais aucun nouveau bloc n'est débité après l'arrêt. Pour conserver le disque et reprendre plus tard, utilisez `devsky snapshot` : voir `/fr/docs/snapshots/creer`.",
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Crédit épuisé',
        text: "Quand le solde ne couvre plus un bloc, la VM est arrêtée automatiquement. Rechargez votre compte puis `devsky start` : vous repartez sur une VM du pool.",
      },
    ],
  },

  {
    slug: 'concepts',
    group: 'Démarrage',
    title: 'Concepts',
    desc: 'VM, pool chaud, bail, bloc de facturation, crédit, snapshot : le vocabulaire de Devsky.',
    keywords: 'concepts vocabulaire pool bail bloc credit snapshot kvm',
    blocks: [
      {
        t: 'p',
        text: "Cinq mots suffisent pour comprendre Devsky. Ils reviennent partout dans la CLI et dans cette documentation.",
      },
      { t: 'h2', text: 'La VM' },
      {
        t: 'p',
        text: "C'est une machine virtuelle KVM complète : noyau Linux, root, 8 vCPU, 3 Go de RAM et 40 Go de disque. Vous y installez ce que vous voulez ; rien n'est partagé avec les autres clients en dehors du matériel de l'hôte.",
      },
      { t: 'h2', text: 'Le pool chaud' },
      {
        t: 'p',
        text: "Des Debian et des Alpine sont déjà démarrées et suspendues sur le serveur ; le pool en maintient au moins trois par système (souvent cinq). Réserver une VM est un `virsh resume`, pas un boot : la machine répond à SSH en moins d'une seconde, et une commande complète prend environ deux secondes.",
      },
      { t: 'h2', text: 'Le bail' },
      {
        t: 'p',
        text: "Un bail est la réservation d'une VM du pool pour votre compte. Il porte un nom (`warm-1`, `alpine-warm-1`…), une IP, un mot de passe tiré au hasard et une échéance de facturation. Le bail est rendu à l'arrêt.",
      },
      { t: 'h2', text: 'Le bloc de 30 minutes' },
      {
        t: 'p',
        text: "La facturation avance par blocs de 30 minutes à 0,01 $, soit 0,02 $ de l'heure. Le premier bloc est prépayé au démarrage, puis un bloc est débité à chaque demi-heure. Un arrêt en cours de bloc ne rembourse pas la fraction restante.",
      },
      { t: 'h2', text: 'Le crédit' },
      {
        t: 'p',
        text: "Votre compte contient un solde en dollars, alimenté par dépôt USDC ou SOL. Le solde ne s'expire pas, ne se rembourse pas et sert uniquement à payer des blocs de VM. Le site affiche le solde et les heures restantes.",
      },
      { t: 'h2', text: 'La snapshot' },
      {
        t: 'p',
        text: "Une snapshot est une copie du disque de la VM, gardée sur le serveur. Elle permet de rendre la machine, puis de restaurer exactement cet état dans une VM neuve. La restauration débite un bloc.",
      },
      {
        t: 'cards',
        items: [
          { title: 'Machines et cycle de vie', desc: 'Ce qui se passe entre le démarrage et l’arrêt.', href: '/fr/docs/machines/cycle-de-vie' },
          { title: 'Facturation', desc: 'Blocs, crédit, arrêt automatique.', href: '/fr/docs/facturation/blocs' },
          { title: 'Snapshots', desc: 'Sauvegarder et restaurer un disque.', href: '/fr/docs/snapshots/creer' },
        ],
      },
    ],
  },

  {
    slug: 'tarifs',
    group: 'Démarrage',
    title: 'Tarifs',
    desc: '8 vCPU, 3 Go de RAM, 40 Go de SSD pour 0,02 $/h. Le détail par bloc, par jour et par mois.',
    keywords: 'tarifs prix tarif cout facturation 0.02 heure mois bloc',
    blocks: [
      {
        t: 'p',
        text: "Hors offre de lancement, un seul tarif, sans palier ni abonnement : **0,02 $ de l'heure**, facturé en blocs de 30 minutes à 0,01 $. Toutes les VM ont la même taille.",
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Offre de lancement',
        text: "Les comptes créés **avant le 19 décembre 2026** (0 h, heure de Paris) ne sont pas débités : démarrages et blocs sont gratuits. Le tarif de 0,02 $/h s'applique aux comptes créés après cette date.",
      },
      {
        t: 'table',
        head: ['Durée', 'Blocs de 30 min', 'Prix'],
        rows: [
          ['30 minutes', '1', '0,01 $'],
          ['1 heure', '2', '0,02 $'],
          ['1 jour', '48', '0,48 $'],
          ['1 semaine', '336', '3,36 $'],
          ['30 jours', '1 440', '14,40 $'],
        ],
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Ce qui est facturé',
        text: "Seul le temps où une VM tourne est facturé. Une VM arrêtée, une snapshot au repos et un compte sans machine ne coûtent rien.",
      },
      { t: 'h2', text: 'Comment le débit fonctionne' },
      {
        t: 'p',
        text: "Au démarrage, Devsky débite un premier bloc de 0,01 $ et fixe l'échéance à 30 minutes. À chaque échéance, un nouveau bloc est débité si le solde le permet. Sinon la machine est arrêtée et le bail est clos.",
      },
      {
        t: 'ul',
        items: [
          "Un arrêt volontaire ne rembourse pas le bloc en cours.",
          "Un redémarrage après arrêt repart sur un nouveau bloc.",
          "Une restauration de snapshot est facturée un bloc, même si la VM est arrêtée ensuite.",
          "Le solde est arrondi au centime ; le prix d'un bloc ne descend jamais sous 0,01 $.",
        ],
      },
      { t: 'h2', text: 'Créditer le compte' },
      {
        t: 'p',
        text: "Le dépôt se fait en USDC ou en SOL, via Solana Pay et un portefeuille comme Phantom. Minimum 0,02 $ (une heure), maximum 1 000 $ par dépôt. Le crédit apparaît sur le compte dès la confirmation du paiement.",
      },
      {
        t: 'table',
        head: ['Dépôt', 'Heures de VM'],
        rows: [
          ['0,02 $', '1 h'],
          ['1 $', '50 h'],
          ['10 $', '500 h (environ 20 jours)'],
          ['30 $', '1 500 h (environ 62 jours)'],
        ],
      },
      {
        t: 'cards',
        items: [
          { title: 'Déposer du crédit', desc: 'USDC ou SOL, dès 0,02 $.', href: '/fr/docs/compte/depot' },
          { title: 'Blocs et crédit', desc: 'Le détail du débit et de l’arrêt automatique.', href: '/fr/docs/facturation/blocs' },
        ],
      },
    ],
  },
];
