/* Pages « API » de la documentation Devsky. */

export default [
  {
    slug: 'api/introduction',
    group: 'API',
    title: 'API du site',
    desc: 'Les routes HTTP utilisées par le site et la CLI. Elles ne sont pas encore un contrat public stable.',
    keywords: 'api http routes json rest site cli',
    blocks: [
      {
        t: 'note',
        kind: 'warn',
        title: 'Pas encore d’API publique',
        text: "Devsky n'expose pas d'API versionnée avec clés et quotas. Cette page décrit les routes que le site et la CLI utilisent aujourd'hui, pour l'automatisation et le diagnostic. Elles peuvent changer sans préavis.",
      },
      {
        t: 'p',
        text: "Toutes les routes répondent en JSON et vivent sous `https://devsky-eta.vercel.app`. Les erreurs utilisent la forme `{ \"error\": \"…\" }` avec un code HTTP explicite.",
      },
      {
        t: 'table',
        head: ['Famille', 'Préfixe', 'Rôle'],
        rows: [
          ['Compte', '/api/auth/*', 'Inscription, connexion, session, déconnexion.'],
          ['Espace client', '/api/account', 'Solde, heures, VM, choix du système.'],
          ['Paiement', '/api/checkout*', 'Commande Solana Pay et vérification du paiement.'],
          ['CLI', '/api/cli/*', 'Démarrage, arrêt, mot de passe, statut, snapshots.'],
          ['Appareil', '/api/device/approve', 'Autorisation d’un terminal par code.'],
          ['Contact', '/api/contact', 'Formulaire du site.'],
        ],
      },
      { t: 'h2', text: 'Exemple' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Lire son compte avec le cookie de session',
        code: `curl -s https://devsky-eta.vercel.app/api/account \\
  -H "Cookie: devsky_session=<votre-jeton>" | jq`,
      },
      {
        t: 'code',
        lang: 'json',
        title: 'Réponse',
        code: `{
  "email": "vous@exemple.fr",
  "balanceUsd": 1.24,
  "hours": 62,
  "blockUsd": 0.01,
  "blockMinutes": 30,
  "os": "debian",
  "vms": [
    {
      "name": "warm-1",
      "os": "debian",
      "status": "en cours",
      "billedUntil": "2026-12-10T16:20:00.000Z",
      "nextChargeIn": 1420
    }
  ]
}`,
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Langue des messages',
        text: "Ajoutez `?lang=en` à une route (ou `\"lang\": \"en\"` dans le corps) pour recevoir les messages en anglais. Sans paramètre, la réponse est en français.",
      },
    ],
  },

  {
    slug: 'api/authentification',
    group: 'API',
    title: 'Authentification',
    desc: 'Cookie de session pour le site, jeton Bearer HMAC pour la CLI, code d’appareil pour l’autorisation.',
    keywords: 'authentification cookie session bearer token device code hmac',
    blocks: [
      {
        t: 'p',
        text: "Deux mécanismes coexistent : le cookie de session du site et le jeton signé de la CLI. Les routes du compte acceptent le premier ; les routes `/api/cli/*` attendent le second.",
      },
      { t: 'h2', text: 'Session du site' },
      {
        t: 'table',
        head: ['Propriété', 'Valeur'],
        rows: [
          ['Cookie', 'devsky_session'],
          ['Durée', '30 jours'],
          ['Renouvellement', 'Prolongé à chaque visite authentifiée'],
          ['Attributs', 'HttpOnly, SameSite, Secure en production'],
          ['Création', 'POST /api/auth/login'],
          ['Destruction', 'POST /api/auth/logout'],
        ],
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Connexion',
        code: `curl -s -c jar.txt -X POST https://devsky-eta.vercel.app/api/auth/login \\
  -H "Content-Type: application/json" \\
  -d '{"email":"vous@exemple.fr","password":"…"}'`,
      },
      { t: 'h2', text: 'Jeton de la CLI' },
      {
        t: 'p',
        text: "Le jeton est délivré après l'autorisation d'un terminal. Il est signé en HMAC et contient l'e-mail du compte avec une expiration à 30 jours. La CLI l'envoie en en-tête `Authorization`.",
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Appel authentifié',
        code: `curl -s https://devsky-eta.vercel.app/api/cli/status \\
  -H "Authorization: Bearer <jeton-cli>"`,
      },
      {
        t: 'note',
        kind: 'warn',
        title: 'Ne partagez pas le jeton',
        text: "Un jeton CLI donne accès au démarrage et à l'arrêt des VM, donc au crédit du compte. Il est stocké localement par la CLI ; ne le mettez ni dans un dépôt ni dans un message.",
      },
      { t: 'h2', text: 'Flux d’appareil' },
      {
        t: 'steps',
        items: [
          { title: 'La CLI demande un code', text: 'Elle obtient une paire code / identifiant auprès de l’API du pool.' },
          { title: 'Le site approuve', text: 'POST /api/device/approve avec le code, après vérification de la session.' },
          { title: 'La CLI échange le code', text: 'Elle récupère le jeton signé, valable 30 jours.' },
        ],
      },
    ],
  },

  {
    slug: 'api/references',
    group: 'API',
    title: 'Routes disponibles',
    desc: 'Méthode, chemin, authentification et rôle de chaque route du site et de la CLI.',
    keywords: 'routes endpoints reference methodes get post api',
    blocks: [
      {
        t: 'p',
        text: "Toutes les routes sont sous le domaine du site. « Session » désigne le cookie `devsky_session`, « CLI » le jeton Bearer décrit dans `/fr/docs/api/authentification`.",
      },
      {
        t: 'table',
        head: ['Méthode', 'Chemin', 'Auth', 'Rôle'],
        rows: [
          ['POST', '/api/auth/signup', 'Public', 'Créer un compte (e-mail, mot de passe).'],
          ['POST', '/api/auth/login', 'Public', 'Ouvrir une session, poser le cookie.'],
          ['POST', '/api/auth/logout', 'Session', 'Fermer la session.'],
          ['GET', '/api/auth/me', 'Session', 'Utilisateur courant.'],
          ['GET', '/api/account', 'Session', 'Solde, heures, système, VM du compte.'],
          ['POST', '/api/account', 'Session', 'Changer le système par défaut.'],
          ['POST', '/api/checkout', 'Session', 'Créer une commande Solana Pay.'],
          ['GET', '/api/checkout/status', 'Session', 'État d’une commande (`?order=`).'],
          ['POST', '/api/cli/start', 'CLI', 'Démarrer une VM (restaure une snapshot sauvegardée en priorité).'],
          ['POST', '/api/cli/stop', 'CLI', 'Arrêter la VM du compte.'],
          ['POST', '/api/cli/password', 'CLI', 'Mot de passe root de la VM.'],
          ['GET', '/api/cli/status', 'CLI', 'Solde et nombre de VM.'],
          ['POST', '/api/cli/snapshot', 'CLI', 'Sauvegarder le disque, éteindre la VM et libérer la machine.'],
          ['GET', '/api/cli/snapshots', 'CLI', 'Lister les snapshots du compte.'],
          ['POST', '/api/cli/restore', 'CLI', 'Restaurer une snapshot dans une VM neuve.'],
          ['POST', '/api/device/approve', 'Session', 'Autoriser un code de terminal.'],
          ['POST', '/api/contact', 'Public', 'Envoyer un message à l’équipe.'],
        ],
      },
      {
        t: 'note',
        kind: 'info',
        title: 'Ce qui n’existe pas',
        text: "Pas de route de suppression de VM, de redimensionnement, de domaine public ni de suppression ou téléchargement direct de snapshot : les snapshots se prennent, se listent et se restaurent via la CLI et l'API du pool, et la plus ancienne est purgée automatiquement au-delà de trois.",
      },
      { t: 'h2', text: 'Réponse du compte' },
      {
        t: 'table',
        head: ['Champ', 'Type', 'Sens'],
        rows: [
          ['balanceUsd', 'nombre', 'Solde en dollars, arrondi au centime.'],
          ['hours', 'nombre', 'Heures restantes au tarif de 0,02 $/h.'],
          ['blockUsd', 'nombre', 'Prix d’un bloc de 30 minutes (0,01 $).'],
          ['blockMinutes', 'nombre', 'Durée d’un bloc (30).'],
          ['os', 'chaîne', 'Système par défaut : debian ou alpine.'],
          ['vms', 'tableau', 'Nom, système, état, échéance de facturation.'],
        ],
      },
    ],
  },

  {
    slug: 'api/erreurs',
    group: 'API',
    title: 'Erreurs',
    desc: 'Forme des réponses d’erreur, codes HTTP et messages courants en français et en anglais.',
    keywords: 'erreurs codes http json message 401 429 503',
    blocks: [
      {
        t: 'p',
        text: "Une erreur renvoie toujours un objet JSON avec une clé `error`, et un code HTTP qui décrit la catégorie. Le message est destiné à l'utilisateur, pas au parsing : ne testez pas sa valeur exacte.",
      },
      {
        t: 'code',
        lang: 'json',
        title: 'Forme générale',
        code: `{
  "error": "Connectez-vous pour voir votre compte."
}`,
      },
      {
        t: 'table',
        head: ['Code', 'Sens', 'Exemple'],
        rows: [
          ['400', 'Requête invalide', 'E-mail invalide, montant hors bornes, message vide.'],
          ['401', 'Non authentifié', 'Session absente ou expirée, jeton CLI manquant.'],
          ['403', 'Non autorisé', 'Action refusée pour ce compte.'],
          ['404', 'Inconnu', 'Commande de paiement introuvable.'],
          ['409', 'Conflit', 'Un compte existe déjà avec cette adresse.'],
          ['429', 'Trop de tentatives', 'Connexions répétées ; réessayez dans un quart d’heure.'],
          ['500', 'Erreur interne', 'Échec inattendu côté serveur.'],
          ['503', 'Indisponible', 'API du pool ou paiement momentanément indisponible.'],
        ],
      },
      { t: 'h2', text: 'Exemples' },
      {
        t: 'code',
        lang: 'bash',
        title: 'Sans session',
        code: `curl -s -o /dev/null -w "%{http_code}\\n" \\
  https://devsky-eta.vercel.app/api/account
# 401`,
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'Sans jeton CLI',
        code: `curl -s https://devsky-eta.vercel.app/api/cli/status
# {"error":"Jeton CLI manquant."}`,
      },
      {
        t: 'code',
        lang: 'bash',
        title: 'En anglais',
        code: `curl -s "https://devsky-eta.vercel.app/api/account?lang=en"
# {"error":"Please log in to see your account."}`,
      },
      {
        t: 'note',
        kind: 'tip',
        title: 'Diagnostiquer',
        text: "Un 401 sur le site vient presque toujours d'une session expirée : reconnectez-vous. Un 503 sur `/api/account` signifie que l'API du pool ne répond pas ; réessayez dans un instant.",
      },
    ],
  },
];
