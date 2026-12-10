/* Pages « Équipes » de la documentation Devsky.
   Structure adaptée de la page Boat « Teams and organizations » et de ses
   quatre sous-pages, réécrite pour le modèle Devsky réel : un compte
   personnel, un solde prépayé, des VM rattachées au compte. Il n'y a ni
   organisation, ni sièges, ni portefeuille partagé — chaque page le dit. */

export default [
  {
    slug: 'equipes',
    group: 'Équipes',
    title: 'Équipes et organisations',
    desc: 'Un compte Devsky est personnel : pas de membres ni de rôles, un seul solde qui facture vos VM. Travailler à plusieurs, mode d’emploi actuel.',
    keywords: 'equipe equipes organisation organizations team membres invitations roles partager compte commun',
    blocks: [
      {
        t: 'p',
        text: "Sur Boat, une **organisation** regroupe des membres autour d’un plan et d’un portefeuille communs. Sur Devsky, l’unité de base est le **compte personnel** : une adresse e-mail, un mot de passe, un solde en dollars, et les VM et snapshots rattachées à ce compte. Il n’y a ni organisation, ni membres, ni rôles (propriétaire, administrateur, membre), ni invitations par e-mail.",
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Pas d’équipes sur Devsky (encore)',
        text: "Aucune commande `devsky org …`, aucun siège payant, aucun portefeuille partagé. Si un guide montre `boat org switch`, un sélecteur d’organisation ou des sièges, il décrit Boat, pas Devsky. Cette section répond aux mêmes questions — qui paie, qui voit quoi, comment partager, comment plafonner — avec le modèle Devsky actuel.",
      },
      { t: 'h2', text: 'Ce que contient un compte' },
      {
        t: 'table',
        head: ['Élément', 'Sur Devsky'],
        rows: [
          ['Identité', 'Une adresse e-mail unique, un mot de passe de 8 caractères minimum.'],
          ['Solde', 'Dépôts USDC ou SOL, moins les blocs de VM à 0,01 $. Jamais négatif.'],
          ['VM', 'Plusieurs par compte ; chacune coûte un bloc toutes les 30 minutes.'],
          ['Snapshots', 'Rattachées au compte, gratuites au repos, restaurables par lui seul.'],
          ['Sessions', 'Site : 30 jours, prolongée à chaque visite. CLI : jeton de 30 jours.'],
        ],
      },
      { t: 'h2', text: 'Qui voit quoi, qui paie quoi' },
      {
        t: 'table',
        head: ['Élément', 'Qui le voit', 'Qui le paie'],
        rows: [
          ['VM en cours', 'Le compte propriétaire, sur `/fr/compte` et avec `devsky status`.', 'Le solde du compte propriétaire, bloc après bloc.'],
          ['Snapshot', 'Le compte propriétaire uniquement.', 'La restauration débite un bloc sur ce compte.'],
          ['Accès SSH ou terminal', 'Qui détient le mot de passe du bail, une clé déposée dans la VM ou le lien du terminal.', 'Personne à part : les blocs restent sur le compte propriétaire.'],
        ],
      },
      { t: 'h2', text: 'Travailler à plusieurs aujourd’hui' },
      {
        t: 'ul',
        items: [
          "**Chacun son compte, chacun ses VM** : c’est le mode recommandé. Le travail commun vit dans un dépôt Git cloné dans chaque VM ; les secrets sont des variables d’environnement propres à chaque machine.",
          "**Partager une VM** : donner à un coéquipier un accès SSH à la machine (une clé par personne, déposée dans la VM). Cet accès est complet : ce n’est pas une consultation en lecture seule. Voir `/fr/docs/equipes/vm-partagees`.",
          "**Ne partagez pas le mot de passe du compte** : il donne accès au solde, à toutes les VM et à toutes les snapshots, pas seulement à une machine. Le mot de passe d’une VM, lui, ne donne accès qu’à cette VM.",
          "**Aucune facture d’équipe consolidée** : chaque compte dépose et paie séparément, et le crédit n’est transférable ni d’un compte à l’autre, ni remboursable.",
        ],
      },
      { t: 'h2', text: 'Où faire quoi' },
      {
        t: 'table',
        head: ['Tâche', 'CLI', 'Site'],
        rows: [
          ['Voir solde et VM', '`devsky status`', 'Page `/fr/compte`'],
          ['Démarrer une VM', '`devsky start`', 'Depuis le panneau machine du compte'],
          ['Arrêter, sauvegarder', '`devsky stop`, `devsky snapshot`', 'Page `/fr/compte`'],
          ['Déposer du crédit', '—', '`/fr/compte`, « Déposer du crédit » (USDC ou SOL)'],
          ['Changer de compte', '`devsky logout` puis `devsky login`', 'Déconnexion, puis `/fr/connexion`'],
        ],
      },
      {
        t: 'p',
        text: "Les quatre questions qui structurent la documentation Boat sur ce sujet ont chacune leur page Devsky ci-dessous.",
      },
      {
        t: 'cards',
        items: [
          { title: 'VM partagées', desc: 'Partager une machine : accès SSH, clés, utilisateurs Unix, limites.', href: '/fr/docs/equipes/vm-partagees' },
          { title: 'Quel solde facture une VM', desc: 'Le compte de la session paie tout ; pas de portefeuille à basculer.', href: '/fr/docs/equipes/quel-solde-facture' },
          { title: 'Sièges, limites et plafonds', desc: 'Ni sièges ni plan : un tarif à l’usage, et un solde prépayé comme plafond.', href: '/fr/docs/equipes/sieges-limites-plafonds' },
          { title: 'Déplacer un plan personnel', desc: 'Pas de plan à migrer : changer de compte, récupérer les fichiers.', href: '/fr/docs/equipes/deplacer-un-plan-personnel' },
        ],
      },
    ],
  },

  {
    slug: 'equipes/vm-partagees',
    group: 'Équipes',
    title: 'VM partagées',
    desc: 'Devsky n’a ni visibilité partagée ni accès en lecture seule : le partage se joue dans la VM, par clés SSH et utilisateurs Unix.',
    keywords: 'vm partagees shared sandbox visibilite acces ssh root terminal lecture seule view unshare',
    blocks: [
      {
        t: 'p',
        text: "Boat distingue les sandboxes `shared` et `private`, avec des accès `owner`, `use` et `view`. Devsky n’a rien de tout cela côté plateforme : une VM appartient au compte qui l’a démarrée. Un autre compte ne la voit ni avec `devsky status` ni sur `/fr/compte`, et ne peut ni la démarrer, ni l’arrêter, ni restaurer ses snapshots. Il n’existe donc pas de « consulter sans toucher » : tout accès à la machine passe par un accès dans la machine.",
      },
      { t: 'h2', text: 'Ce qui tient lieu de partage' },
      {
        t: 'ul',
        items: [
          "**Le mot de passe root du bail** : tiré au hasard à chaque bail, il donne un accès root complet. Nouveau bail, nouveau mot de passe.",
          "**Une clé SSH par personne** : déposez la clé publique de chaque coéquipier dans `/root/.ssh/authorized_keys`. Chacun s’identifie avec sa clé ; le mot de passe reste votre secours.",
          "**Des utilisateurs Unix distincts** : créez un compte par personne dans la VM (`useradd`), avec ses droits sur ses fichiers. C’est le seul cloisonnement par personne — il est à l’intérieur de la machine, pas dans Devsky.",
          "**Le lien du terminal web** : il ouvre un shell root dans le navigateur. Comme le mot de passe, c’est un secret complet, pas un accès limité.",
        ],
      },
      {
        t: 'table',
        head: ['Besoin', 'Mécanisme Devsky', 'Limite'],
        rows: [
          ['Un coéquipier travaille sur ma VM', 'Clé SSH déposée dans la VM, ou mot de passe du bail.', 'Accès complet à la machine : fichiers, secrets, services.'],
          ['Il ne doit que regarder', 'Aucun équivalent plateforme. Au mieux un utilisateur Unix sans droits d’administration.', 'Devsky ne fournit pas de vue en lecture seule.'],
          ['Lui retirer l’accès', 'Rendre la VM (`devsky stop` ou snapshot) : le bail suivant reçoit un mot de passe neuf.', 'Changer le mot de passe dans la VM ne suffit pas durablement : le prochain bail réapplique le sien.'],
          ['Plusieurs sur le même projet', 'Un dépôt Git commun, cloné dans la VM de chacun.', 'Chaque VM est facturée à son compte ; les snapshots ne se partagent pas.'],
        ],
      },
      { t: 'h2', text: 'Les secrets personnels dans une VM partagée' },
      {
        t: 'p',
        text: "Boat rend privée une sandbox qui contient les identifiants de son créateur — dépôt Git, connexions IA, secrets d’environnement — parce qu’un shell y permet d’agir à sa place. Devsky ne détecte rien de tel : si vous avez installé vos jetons dans `/root`, toute personne avec un shell lit les mêmes fichiers que vous. Sur une machine partagée, cloisonnez vous-même : un utilisateur Unix par personne, fichiers sensibles en `0600`, et de préférence les clés de l’équipe plutôt que les vôtres.",
      },
      { t: 'h2', text: 'Qui arrête la machine' },
      {
        t: 'p',
        text: "Le bail appartient au compte propriétaire : `devsky stop` et `devsky snapshot` se commandent depuis sa session, en CLI ou sur le site. Un coéquipier présent dans la VM peut arrêter un service, mais pas rendre le bail. Prévenez-le avant une snapshot : la commande éteint la VM. Voir `/fr/docs/snapshots/creer`.",
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Partager le mot de passe du bail, c’est partager root',
        text: "Préférez une clé SSH par personne : elle se retire en supprimant la clé de `/root/.ssh/authorized_keys`, sans toucher aux autres accès. Et ne confondez pas avec le mot de passe du compte, qui donne aussi le solde et les snapshots.",
      },
      {
        t: 'cards',
        items: [
          { title: 'Se connecter en SSH', desc: 'La commande du bail, le saut Tailscale, VS Code.', href: '/fr/docs/acces/ssh' },
          { title: 'Mots de passe et accès root', desc: 'Un mot de passe aléatoire par bail, la rotation à chaque restauration.', href: '/fr/docs/acces/mots-de-passe' },
          { title: 'Le terminal web', desc: 'Un shell complet dans le navigateur, et pourquoi le lien est un secret.', href: '/fr/docs/acces/terminal-web' },
        ],
      },
    ],
  },

  {
    slug: 'equipes/quel-solde-facture',
    group: 'Équipes',
    title: 'Quel solde facture une VM',
    desc: 'Pas de portefeuille actif à choisir : la VM est facturée au compte de la session qui la démarre, du premier bloc au dernier.',
    keywords: 'wallet portefeuille solde facture compte session active org switch basculer autopay',
    blocks: [
      {
        t: 'p',
        text: "Sur Boat, chaque sandbox facture un **portefeuille** — compte personnel ou organisation — et l’on peut basculer le portefeuille actif ou en nommer un pour une seule création. Sur Devsky, il n’y a qu’un seul solde par compte, et la VM est rattachée à son compte dès `devsky start` : tous ses blocs sont débités sur ce solde-là, sans exception et sans option pour en désigner un autre.",
      },
      { t: 'h2', text: 'Les règles' },
      {
        t: 'ul',
        items: [
          "`devsky start` facture le **compte de la session CLI**. `devsky status` affiche l’e-mail de ce compte : c’est lui qui paie. Il n’y a ni `--org`, ni compte à désigner au démarrage.",
          "`devsky logout` ne change rien à la facture : la VM continue de tourner et d’être débitée sur le même compte, jusqu’à l’arrêt ou l’épuisement du solde.",
          "Un autre poste connecté à un autre compte facture cet autre solde. Aucun des deux « bascule » : ce sont deux comptes indépendants.",
          "Le dépôt de crédit crédite le **compte connecté sur le site** au moment du paiement. Ensuite, le crédit n’est ni transférable à un autre compte, ni remboursable : vérifiez l’e-mail affiché avant de valider un dépôt.",
          "Une VM restaurée depuis une snapshot facture le compte propriétaire de la snapshot : la restauration débite un bloc sur ce compte.",
        ],
      },
      { t: 'h2', text: '« Changer de portefeuille » aujourd’hui' },
      {
        t: 'table',
        head: ['Objectif Boat', 'Réalité Devsky'],
        rows: [
          ['Basculer la CLI et les clés sur l’organisation', 'Changer de session : `devsky logout`, puis `devsky login` avec l’autre compte. Tout le poste change de compte ; les VM de l’ancien continuent.'],
          ['Facturer une seule sandbox à l’organisation', 'Impossible en une option : démarrez depuis une session du compte visé (autre terminal ou autre poste connecté à ce compte).'],
          ['Choisir l’organisation dans le tableau de bord', 'Pas d’équivalent : `/fr/compte` montre le compte connecté, son solde et ses VM.'],
        ],
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Vérifier quel compte paie',
        code: `devsky status
# affiche l'e-mail du compte de session : c'est son solde qui sera débité`,
      },
      { t: 'h2', text: 'Un coéquipier ne voit pas ma VM' },
      {
        t: 'table',
        head: ['Cause', 'Explication et solution'],
        rows: [
          ['La VM est sur votre compte', 'C’est le comportement normal de Devsky : un compte ne voit que ses VM. Donnez-lui un accès SSH à la machine, ou recréez la VM sur son compte.'],
          ['Il regarde son propre compte', 'Son `devsky status` et son `/fr/compte` listent ses VM à lui. Il n’y a pas de vue « équipe » à sélectionner.'],
          ['Il a le lien mais pas l’accès', 'Le lien du terminal et le mot de passe sont ceux du bail courant. Un nouveau bail en émet de nouveaux : redonnez-lui les accès actuels.'],
        ],
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Le solde, seul « portefeuille »',
        text: "Solde = dépôts − blocs facturés ; les heures restantes affichées sont ce solde divisé par 0,02 $. Le détail est sur `/fr/docs/facturation/credit`.",
      },
    ],
  },

  {
    slug: 'equipes/sieges-limites-plafonds',
    group: 'Équipes',
    title: 'Sièges, limites et plafonds',
    desc: 'Ni sièges ni plan mensuel : 0,02 $/h à l’usage pour tous. Le plafond d’un compte, c’est son solde prépayé.',
    keywords: 'sieges seats limites plafonds caps plan pricing quota pool budget plafond depense',
    blocks: [
      {
        t: 'p',
        text: "Sur Boat, on paie un **siège par membre** au prix du plan, et chaque siège ajoute du temps inclus et des limites. Sur Devsky, il n’y a ni plan, ni siège, ni prix par personne : un seul tarif à l’usage, **0,02 $ de l’heure** en blocs de 30 minutes à 0,01 $, identique pour tous les comptes. Un compte sans VM en cours ne paie rien, et le nombre de personnes derrière un projet ne change pas le prix unitaire — chaque VM coûte ses blocs à son compte.",
      },
      { t: 'h2', text: 'Les limites réelles' },
      {
        t: 'table',
        head: ['Limite', 'Valeur ou mécanisme'],
        rows: [
          ['Taille d’une VM', 'Fixe : 8 vCPU, 3 Go de RAM, 40 Go de disque. Aucun palier ne la change.'],
          ['VM simultanées', 'Selon les slots libres du pool : au moins trois Debian et trois Alpine suspendues, partagées entre tous les clients.'],
          ['Durée d’une VM', 'Illimitée tant que le solde couvre les blocs.'],
          ['Démarrage', 'Hors offre de lancement, impossible sous 0,01 $ de solde ; un start échoue proprement si le pool du système choisi est plein.'],
          ['Dépôt', 'De 0,02 $ à 1 000 $ par opération, en USDC ou SOL.'],
        ],
      },
      { t: 'h2', text: 'Le plafond, c’est le solde' },
      {
        t: 'p',
        text: "Boat plafonne chaque membre en usage et en VM simultanées, parce qu’un portefeuille partagé peut être vidé par une seule personne. Sur Devsky, le solde prépayé joue ce rôle pour chaque compte : il ne peut pas devenir négatif, donc un compte ne peut jamais dépenser plus que ce qu’il a déposé. Pour plafonner un poste ou une VM, ne déposez que le budget voulu — à épuisement, la VM s’arrête à la fin du bloc couvert. Attention, il n’y a pas d’alerte avant la dernière échéance : gardez une marge si la machine doit tenir.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Formule',
        code: `dépense maximale d'un compte = son solde
heures de VM ≈ solde / 0,02`,
      },
      { t: 'h2', text: 'Exemples chiffrés' },
      {
        t: 'table',
        head: ['Usage', 'Coût au tarif de 0,02 $/h'],
        rows: [
          ['1 VM pendant 24 h', '0,48 $'],
          ['1 VM en continu pendant 30 jours', '14,40 $'],
          ['1 VM partagée en continu, facturée au compte propriétaire', '14,40 $ par mois'],
          ['5 personnes, 1 VM en continu chacune, sur leurs comptes', '72,00 $ par mois au total, sans remise ni siège'],
        ],
      },
      {
        t: 'p',
        text: "Ces montants sont calculés au tarif public, en blocs entiers de 30 minutes. Il n’existe pas de prix d’équipe : cinq personnes paient l’usage réel de cinq comptes, ou l’usage réel d’une seule VM partagée par le compte propriétaire — avec les limites d’accès décrites sur la page `/fr/docs/equipes/vm-partagees`.",
      },
      { t: 'h2', text: 'La seule ressource partagée : le pool' },
      {
        t: 'p',
        text: "Quand toutes les machines du système choisi sont prises, un démarrage échoue : réessayez quelques instants plus tard, ou démarrez l’autre système. Il n’y a ni quota de démarrages par minute, ni plafond de concurrence par compte au-delà des slots disponibles. Le détail est sur `/fr/docs/machines/limites`.",
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Ce qu’il n’y a pas',
        text: "Pas d’abonnement à résilier, pas de sièges à acheter ou à libérer, pas de plafonds par membre, pas de codes d’erreur de type `team_member_cap_reached`. Pour un compte facturé, le solde atteint zéro est le seul garde-fou — et il suffit à borner la dépense. Les comptes de l'offre de lancement, eux, ne sont pas débités.",
      },
    ],
  },

  {
    slug: 'equipes/deplacer-un-plan-personnel',
    group: 'Équipes',
    title: 'Déplacer un plan personnel',
    desc: 'Pas de plan à migrer sur Devsky : ni abonnement, ni organisation cible. Changer de compte et récupérer vos fichiers, pas à pas.',
    keywords: 'deplacer migrer plan personnel organisation transfert compte remboursement changer compte',
    blocks: [
      {
        t: 'p',
        text: "Sur Boat, on peut déplacer son plan personnel et ses sandboxes vers une organisation : le plan se termine, la part inutilisée du mois est remboursée, le portefeuille personnel reste en place. Sur Devsky, rien de tout cela n’existe : **pas de plan** (aucun abonnement, rien à résilier), **pas d’organisation** vers laquelle migrer, et un crédit **ni transférable ni remboursable**. Cette page décrit ce qui se passe réellement quand on change de compte.",
      },
      { t: 'h2', text: 'Ce qui ne se déplace pas' },
      {
        t: 'table',
        head: ['Élément', 'Aujourd’hui sur Devsky'],
        rows: [
          ['Plan ou abonnement', 'Inexistant : la facturation s’arrête quand la VM s’arrête, bloc entamé dû.'],
          ['Solde', 'Attaché au compte. Il ne périme pas, mais ne se transfère pas et ne se rembourse pas.'],
          ['VM en cours', 'Rattachée à son compte jusqu’à l’arrêt. Aucun transfert vers un autre compte.'],
          ['Snapshot', 'Attachée au compte, restaurable par lui seul. Aucun transfert entre comptes.'],
        ],
      },
      { t: 'h2', text: 'Changer de compte en pratique' },
      {
        t: 'steps',
        items: [
          { title: 'Gardez l’ancien compte ouvert', text: 'Ses VM continuent de tourner — et d’être facturées à son solde — même si la CLI de votre poste passe à l’autre compte. Arrêtez-les quand vous êtes prêt.' },
          { title: 'Créez ou connectez le nouveau compte', text: 'Déposez du crédit sur `/fr/compte`, puis `devsky login` sur le poste concerné.' },
          { title: 'Démarrez une VM neuve', text: '`devsky start` crée un nouveau bail : nouveau mot de passe, nouveau bloc débité sur le nouveau compte.' },
          { title: 'Récupérez les fichiers', text: 'Par votre dépôt Git (poussez avant de changer), ou en copiant de VM à VM en SSH pendant que les deux tournent. Une snapshot ne se restaure que sur le compte propriétaire.' },
          { title: 'Éteignez l’ancien côté', text: '`devsky snapshot` si vous voulez conserver le disque sur l’ancien compte, sinon `devsky stop`. Le bloc en cours reste dû.' },
        ],
      },
      { t: 'h2', text: 'Vous venez de Boat avec un plan d’organisation ?' },
      {
        t: 'p',
        text: "Il n’y a ni outil de migration ni import de sandbox : chaque personne crée son compte, y dépose du crédit et recrée son environnement — dépôt cloné dans la VM, agent installé, secrets en variables d’environnement. La table de correspondance des commandes est sur `/fr/docs/guides/venir-de-boat`.",
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Ne « résiliez » rien',
        text: "Il n’y a aucun abonnement à annuler, donc aucune date limite de ce type. En revanche, un bloc entamé n’est jamais remboursé et un solde restant ne se récupère pas : laissez-le sur le compte, il ne périme pas, et le compte pourra toujours servir.",
      },
      {
        t: 'cards',
        items: [
          { title: 'Venir de Boat', desc: 'Les différences de modèle et la correspondance des commandes.', href: '/fr/docs/guides/venir-de-boat' },
          { title: 'Quel solde facture une VM', desc: 'Chaque VM paie sur le compte de sa session, sans bascule.', href: '/fr/docs/equipes/quel-solde-facture' },
          { title: 'Créer une snapshot', desc: 'Conserver le disque avant de rendre la machine.', href: '/fr/docs/snapshots/creer' },
        ],
      },
    ],
  },
];
