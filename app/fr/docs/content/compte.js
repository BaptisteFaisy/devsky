/* Pages « Compte et facturation » de la documentation Devsky. */

export default [
  {
    slug: 'compte/creer',
    group: 'Compte et facturation',
    title: 'Créer un compte',
    desc: 'Une adresse e-mail, un mot de passe de huit caractères, et c’est tout.',
    keywords: 'compte creer inscription register email mot de passe',
    blocks: [
      {
        t: 'p',
        text: "Un compte Devsky se crée en ligne ou depuis la CLI. Il sert à identifier vos VM, votre solde et vos snapshots.",
      },
      {
        t: 'cards',
        items: [
          { title: 'Sur le site', desc: 'Page /fr/inscription : e-mail, mot de passe, formulaire.', href: '/fr/inscription' },
          { title: 'En CLI', desc: 'devsky register crée le compte et ouvre la session.', href: '/fr/docs/cli/connexion' },
        ],
      },
      { t: 'h2', text: 'Les règles' },
      {
        t: 'ul',
        items: [
          "Adresse e-mail valide, unique sur la plateforme.",
          "Mot de passe d'au moins 8 caractères.",
          "Aucune carte bancaire n'est demandée à l'inscription.",
          "Le compte démarre avec 0 $. Pendant l'offre de lancement (comptes créés avant le 19 décembre 2026), les démarrages et les blocs ne sont pas débités ; après l'offre, créditez le compte pour démarrer.",
        ],
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Créer depuis le terminal',
        code: `devsky register`,
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Un compte, plusieurs VM',
        text: "Toutes les VM et toutes les snapshots sont rattachées au même compte. La page `/fr/compte` les montre ensemble.",
      },
    ],
  },

  {
    slug: 'compte/connexion',
    group: 'Compte et facturation',
    title: 'Se connecter au site',
    desc: 'Session de 30 jours, prolongée à chaque visite, et protection contre les tentatives répétées.',
    keywords: 'connexion login session cookie 30 jours mot de passe oublie',
    blocks: [
      {
        t: 'p',
        text: "La connexion se fait avec l'e-mail et le mot de passe du compte. Une session ouverte reste valable 30 jours et se prolonge automatiquement quand vous revenez.",
      },
      {
        t: 'code',
        lang: 'text',
        title: 'Adresse',
        code: `https://devsky-eta.vercel.app/fr/connexion`,
      },
      { t: 'h2', text: 'Après la connexion' },
      {
        t: 'ul',
        items: [
          "Vous arrivez sur `/fr/compte` : solde, heures restantes, VM en cours.",
          "Si vous veniez d'une page protégée, vous y retournez.",
          "Si un code de terminal est en attente, la page propose de l'autoriser.",
        ],
      },
      { t: 'h2', text: 'Tentatives et sécurité' },
      {
        t: 'p',
        text: "Les essais sont limités par e-mail et par adresse IP. Après trop d'échecs, le compte est temporairement bloqué pendant un quart d'heure. Attendez, puis réessayez avec le bon mot de passe.",
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Mot de passe oublié',
        text: "La réinitialisation par e-mail n'est pas encore disponible. Écrivez à l'équipe depuis le formulaire de contact en précisant l'adresse du compte.",
      },
      { t: 'h2', text: 'Se déconnecter' },
      {
        t: 'p',
        text: "Le lien « Se déconnecter » en bas de la page du compte ferme la session sur cet appareil. La CLI a sa propre session : `devsky logout` pour la fermer.",
      },
    ],
  },

  {
    slug: 'compte/depot',
    group: 'Compte et facturation',
    title: 'Déposer du crédit',
    desc: 'USDC ou SOL via Solana Pay, dès 0,02 $, crédité dès la confirmation du paiement.',
    keywords: 'depot credit usdc sol solana pay phantom recharge',
    blocks: [
      {
        t: 'p',
        text: "Hors offre de lancement, le compte fonctionne au crédit prépayé. Vous déposez le montant que vous voulez, en USDC ou en SOL, et le solde sert à payer les blocs de 30 minutes. Un compte de l'offre n'a pas besoin de crédit.",
      },
      { t: 'h2', text: 'Déposer depuis le site' },
      {
        t: 'steps',
        items: [
          { title: 'Ouvrez le compte', text: 'Connectez-vous, puis cliquez sur « Déposer du crédit ».' },
          { title: 'Choisissez le montant', text: '0,02 $, 1 $, 10 $, 30 $, ou un montant libre entre 0,02 $ et 1 000 $.' },
          { title: 'Choisissez la devise', text: 'USDC (montant stable) ou SOL (converti au cours du jour).' },
          { title: 'Scannez le QR code', text: 'Avec Phantom ou un portefeuille compatible Solana Pay, puis validez.' },
          { title: 'Attendez la confirmation', text: 'Le site vérifie le paiement toutes les quatre secondes et crédite le compte.' },
        ],
      },
      {
        t: 'table',
        head: ['Paramètre', 'Valeur'],
        rows: [
          ['Devises', 'USDC, SOL'],
          ['Dépôt minimum', '0,02 $'],
          ['Dépôt maximum', '1 000 $ par opération'],
          ['Moyen de paiement', 'Solana Pay (QR code ou lien Phantom)'],
          ['Crédit', 'Immédiat après confirmation on-chain'],
        ],
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Le solde ne périme pas',
        text: "Le crédit reste sur le compte tant qu'il n'est pas consommé par des blocs de VM. Il n'est ni transférable ni remboursable. Pendant l'offre de lancement, aucun bloc n'est débité : le solde reste intact.",
      },
      { t: 'h2', text: 'Payer en SOL' },
      {
        t: 'p',
        text: "Le montant en SOL est calculé au cours du moment. Si le cours est indisponible, le site le signale : réessayez, ou payez en USDC pour un montant fixe.",
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Envoyez le montant exact',
        text: "Un paiement d'un autre montant ou vers une autre adresse n'est pas crédité automatiquement. En cas de doute, vérifiez le récapitulatif avant de valider dans le portefeuille.",
      },
      { t: 'h2', text: 'Vérifier son solde' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Terminal',
        code: `devsky status`,
      },
      {
        t: 'p',
        text: "Le site affiche le solde en dollars et les heures restantes au tarif de 0,02 $/h. `devsky status` donne la même information.",
      },
    ],
  },

  {
    slug: 'facturation/blocs',
    group: 'Compte et facturation',
    title: 'Blocs de 30 minutes',
    desc: '0,01 $ par bloc, prépayé au démarrage, débité à chaque demi-heure, arrêt automatique sans crédit.',
    keywords: 'facturation bloc 30 minutes debit credit arret automatique',
    blocks: [
      {
        t: 'p',
        text: "Hors offre de lancement, Devsky ne facture pas à la seconde : la plus petite unité est un bloc de 30 minutes à 0,01 $, soit 0,02 $ de l'heure. Le bloc est prépayé, puis renouvelé tant que la VM tourne. Les comptes créés avant le 19 décembre 2026 ne sont pas débités.",
      },
      { t: 'h2', text: 'Le déroulement' },
      {
        t: 'steps',
        items: [
          { title: 'Au démarrage', text: 'Un bloc de 0,01 $ est débité et l’échéance est fixée à 30 minutes.' },
          { title: 'À chaque échéance', text: 'Un nouveau bloc est débité si le solde le permet.' },
          { title: 'À l’arrêt', text: 'Le bail se termine ; le bloc en cours reste dû, aucun suivant n’est débité.' },
          { title: 'Sans crédit (compte facturé)', text: 'La VM est arrêtée à la fin du bloc couvert.' },
        ],
      },
      {
        t: 'table',
        head: ['Situation', 'Débit'],
        rows: [
          ['Démarrage', '0,01 $ immédiatement'],
          ['30 minutes écoulées', '0,01 $ de plus'],
          ['Arrêt après 10 minutes', '0,01 $ (bloc entamé, non remboursé)'],
          ['Arrêt après 31 minutes', '0,02 $'],
          ['Restaurer une snapshot', '0,01 $ pour le premier bloc'],
          ['Compte de l’offre de lancement', '0 $ — démarrages et blocs offerts'],
        ],
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Offre de lancement',
        text: "Un compte créé avant le 19 décembre 2026 ne paie aucun bloc : le tableau ci-dessus décrit le tarif des comptes créés après cette date.",
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Une VM arrêtée ne coûte rien',
        text: "Aucun abonnement, aucun frais fixe : le solde ne bouge que lorsqu'une VM tourne. Une snapshot au repos est gratuite.",
      },
      { t: 'h2', text: 'Suivre le prochain débit' },
      {
        t: 'p',
        text: "La page `/fr/compte` affiche un compte à rebours avant le prochain bloc et le solde restant. La CLI le donne avec `devsky status`. Le décompte est recalculé toutes les cinq secondes.",
      },
      {
        t: 'p',
        text: "Pour éviter les blocs inutiles : arrêtez la VM dès que vous avez fini, et prenez une snapshot si vous voulez garder le disque.",
      },
    ],
  },

  {
    slug: 'facturation/credit',
    group: 'Compte et facturation',
    title: 'Solde, heures et arrêt',
    desc: 'Comment le crédit est calculé, ce que veut dire « heures restantes » et quand la VM s’arrête.',
    keywords: 'credit solde heures restantes arret funds remboursement',
    blocks: [
      {
        t: 'p',
        text: "Le solde est la somme des dépôts moins la somme des blocs facturés. Il est arrondi au centime et ne peut pas devenir négatif.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Formule',
        code: `solde = dépôts - blocs facturés
heures restantes ≈ solde / 0,02`,
      },
      { t: 'h2', text: 'Lire les heures restantes' },
      {
        t: 'p',
        text: "Le site affiche le nombre d'heures de VM que le solde couvre, arrondi à la demi-heure. C'est une estimation : chaque VM en cours consomme un bloc par demi-heure.",
      },
      {
        t: 'table',
        head: ['Solde', 'Heures affichées', 'Durée réelle avec une VM'],
        rows: [
          ['0,02 $', '1 h', '1 h'],
          ['0,10 $', '5 h', '5 h'],
          ['1,00 $', '50 h', '50 h'],
          ['14,40 $', '720 h', '30 jours'],
        ],
      },
      { t: 'h2', text: 'Arrêt automatique' },
      {
        t: 'p',
        text: "Hors offre de lancement, quand le solde ne couvre plus un bloc, la VM est marquée arrêtée et rendue au pool. Le site l'indique dans la liste des machines ; `devsky status` montre un solde insuffisant. Un compte de l'offre n'est jamais arrêté pour crédit.",
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Prévenez l’arrêt',
        text: "Il n'y a pas d'alerte avant la dernière échéance. Si votre VM doit tourner longtemps, déposez plusieurs jours de crédit d'avance.",
      },
      { t: 'h2', text: 'Remboursements' },
      {
        t: 'p',
        text: "Le crédit n'est pas remboursable et n'est pas transférable à un autre compte. Un bloc entamé n'est jamais remboursé, même si vous arrêtez la VM dans la minute.",
      },
      { t: 'h2', text: 'Un solde qui ne bouge pas' },
      {
        t: 'ul',
        items: [
          "Aucune VM en cours : c'est normal.",
          "Une VM sauvegardée en snapshot : elle ne consomme pas de bloc tant qu'elle n'est pas restaurée.",
          "Un débit vient d'avoir lieu : le solde baisse de 0,01 $ par VM et par demi-heure.",
        ],
      },
    ],
  },
];
