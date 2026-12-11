# Devsky

Site de Devsky : le VPS le moins cher pour faire tourner des agents IA (SKY-8, 8 vCPU, 3 Go de RAM et 200 Go de disque à Paris, 0,02 $/h).

## Ce que contient le projet

- `public/landing.html` : la page du site, design « Silence » (haut de page, offre, comparatif, technique, contact).
  Elle est générée à partir de la maquette validée avec `npm run landing`. Ne pas la modifier à la main.
- `public/landing-en.html` : la même page en anglais, servie sur `/en`. Régénérée avec `node scripts/build-landing-en.mjs`.
  Toute retouche de `landing.html` doit être répercutée dans la génération anglaise (le script échoue si un texte source a changé).
- `public/cloud.webp`, `public/cloud.png`, `public/favicon.png` : le nuage de verre, pré-rendu en 3D.
- `app/api/contact` : le formulaire « Nous contacter » ; les messages partent par e-mail à l'équipe (Resend) et restent dans les journaux Vercel.
- `app/api/checkout` : crée une demande de paiement **Solana Pay** (USDC ou SOL) vers votre wallet Phantom, avec QR code.
- `app/api/checkout/status` : vérifie sur la blockchain que le paiement est bien arrivé, avec le bon montant.
- `lib/payment.js` : prix à l'heure, durées proposées, signature des commandes.

## Variables d'environnement (Vercel → Project → Settings → Environment Variables)

| Nom | Obligatoire | Contenu |
|---|---|---|
| `SOLANA_RECIPIENT` | oui | Adresse **publique** de votre wallet Phantom (Phantom → Recevoir → Solana → copier). Jamais la phrase de récupération. |
| `ORDER_SECRET` | oui | 64 caractères aléatoires, par exemple le résultat de `openssl rand -hex 32`. |
| `SOLANA_RPC_URL` | conseillé | Un nœud RPC Solana dédié (Helius, QuickNode…). Le nœud public par défaut est limité. |
| `USDC_MINT` | non | Par défaut : l'USDC officiel de Circle sur Solana. |
| `DATABASE_URL` | oui pour les comptes | URL Postgres de Neon (Vercel → Marketplace → Neon), avec `sslmode=require`. |
| `RESEND_API_KEY` | conseillé | Clé Resend (resend.com) pour recevoir les messages du formulaire par e-mail. Sans elle, les messages sont seulement dans les journaux Vercel. |
| `CONTACT_FROM` | non | Expéditeur vérifié chez Resend, par exemple `Devsky <contact@devsky.io>`. |
| `CONTACT_TO` | non | Destinataires, séparés par des virgules (par défaut : les deux adresses de l'équipe). |

Voir `.env.example`. Si l'intégration Neon a créé `POSTGRES_URL` ou `NEON_DATABASE_URL` au lieu de `DATABASE_URL`, le code les accepte aussi (`lib/db.js`).

## Comptes clients

- `/inscription` : e-mail, mot de passe (8 caractères minimum), puis ouverture directe de l'espace client. Le crédit s'ajoute depuis `/compte` (USDC ou SOL).
- `/connexion` : e-mail, mot de passe, puis espace client.
- `/compte` : solde, heures restantes à 0,02 $/h, VMs en cours.
- `devsky start` débite 0,01 $ pour le premier bloc de 30 min, puis un bloc toutes les 30 min tant que la VM tourne (aucune durée maximale) ; `devsky stop` arrête la VM sans rembourser le bloc en cours. Quand le crédit est épuisé, la VM est remise en pause. Les débits sont dans `charges`, les VMs actives dans `vms` avec `billed_until` (prochaine échéance).
- Un compte peut lancer plusieurs VMs : chaque `devsky start` en ajoute une et la facture séparément. `devsky status` affiche le solde et les liste ; `devsky stop 2` (ou `devsky stop warm-2`) arrête une VM précise.
- Sur `/compte`, l'option « Conserver les données de la session » met la VM en pause et la réserve au compte : le prochain démarrage reprend la même VM et son disque. Une session sauvegardée ne coûte rien tant qu'elle reste en pause, mais occupe un emplacement du pool.
- Mots de passe hachés avec bcrypt (12 tours), jamais stockés ni journalisés en clair.
- Session : jeton aléatoire dans un cookie `httpOnly`, `SameSite=Lax`, `Secure` en production ; seule son empreinte SHA-256 est en base, et elle expire au bout de 30 jours.
- Retour sur le site : `GET /api/auth/me` lit ce cookie (réponse `private, no-store`) ; la page d'accueil affiche alors l'e-mail dans le bandeau et envoie vers `/compte`, `/connexion` et `/inscription` redirigent vers `/compte` quand la session est valide, et une session à moins de 15 jours de l'expiration est prolongée de 30 jours (renouvellement glissant). On reste donc connecté d'une visite à l'autre, sans ressaisir son mot de passe.
- Connexion limitée à 8 essais par e-mail et 30 par IP sur 15 minutes.
- Le solde est crédité **uniquement** quand `/api/checkout/status` confirme le paiement sur la blockchain, une seule fois par référence (clé primaire `topups.reference`).
- Le schéma est créé automatiquement au premier appel (`lib/db.js`, repris dans `db/schema.sql`).

## Environnements de démarrage

Chaque compte a des environnements (« ce qu’une nouvelle VM reçoit »), l’équivalent des `environments` de Boat (docs.boat.dev/environments), adaptés à Devsky : pas d’organisations ni de proxy IA.

- `base` est créé au premier accès (usage propre) ; d’autres environnements (`staging`, `prod`…) démarrent « safe for third parties » sauf demande contraire. Exactement un est par défaut.
- Un environnement contient : dépôts GitHub clonés dans `$HOME` (branche de base, script de setup bloquant ou non), variables d’environnement et fichiers secrets (chemins relatifs à `$HOME`), profil de credentials IA, politique réseau sortante (`open`/`deny`/`allow` + domaines, appliquée dans la VM via iptables).
- **Chaque sauvegarde crée une nouvelle version** (instantané complet) ; une VM garde la version de son démarrage jusqu’à `devsky env upgrade` (les secrets retirés sont alors supprimés de la VM).
- Secrets chiffrés au repos (AES-256-GCM, clé `DEVSKY_ENV_SECRET` ou `ORDER_SECRET`) ; l’API ne renvoie jamais les valeurs, seulement les clés/chemins.
- « Safe for third parties » ou `--no-env` : rien du compte ne passe dans la VM (variables propres à la VM via `--env`/`env` acceptées quand même). Les quatre sections (GitHub, Secrets, credentials Devsky, credentials agents) ont chacune leur bascule ; le champ `effective` montre ce qui passe vraiment.
- API/CLI (le panneau `/compte` a été retiré) : créer/renommer/supprimer/défaut/upgrade, variables, fichiers, dépôts, préréglages registres npm/pip/uv/Docker, profils IA, versions ; sélecteur d’environnement et variables/script propres à la VM dans le panneau machine.
- CLI : `devsky env list|info|new|set|rename|default|rm|upgrade|set-var|rm-var|set-file|rm-file|add-repo|rm-repo|registry`, `devsky profile list|new|rm|set-default|set-var|rm-var`, `devsky start --environment NAME|--no-env|--env K=V|--setup-file F`. `devsky status` affiche environnement, version, upgrade disponible et l’état du setup par VM.
- API : `/api/environments…` et `/api/credential-profiles…` (session site ou jeton CLI), mêmes formes que Boat (`PUT /vars/{key}`, `PUT /secret-files`, `POST /repos`, `POST /{ref}/upgrade`).
- Dépôts privés : variable `GITHUB_TOKEN` dans l’environnement (pas d’OAuth GitHub sur Devsky) ; `proxyAiCredentials` est stocké mais inactif (pas de proxy sur Devsky).

## Version anglaise

- `/en` : page d'accueil en anglais (`public/landing-en.html`, servie par réécriture comme `/` pour le français). Le globe du bandeau bascule FR ↔ EN sur les deux pages ; les deux fichiers partagent le même HTML/CSS/JS, seuls les textes et le format des nombres changent.
- `/en/inscription`, `/en/connexion`, `/en/compte` : mêmes écrans que les routes françaises, avec la propriété `lang="en"` sur les formulaires partagés (le français reste le défaut) et un en-tête propre (`app/en/layout.js`). Les boutons de la page anglaise mènent vers ces routes.
- API : les routes acceptent `lang: 'en'` dans le corps JSON (POST) ou `?lang=en` (GET) pour renvoyer leurs messages en anglais. Sans ce paramètre, les messages français sont inchangés (`lib/messages.js`).

## CI, PR et Mergify

- `.github/workflows/ci.yml` : le job `Build` (Node 20, `npm ci`, `npm run build`) tourne sur `ubuntu-latest` pour les pushes et les PR. Il ne dépend pas du runner auto-hébergé : le check requis reste disponible même si `baptiste-MS-7D18` est hors ligne, et le code d'une PR ne s'exécute pas sur la machine qui détient les identifiants du dépôt.
- Le job `Main provenance` vérifie après merge que le commit de `main` est bien associé à une PR : un push direct sur `main` échoue.
- Une PR part en file de merge quand elle porte le label `merge-queue` et que `Build` est vert (`.mergify.yml`). Le check `Mergify Merge Protections` est requis par la protection de `main` : il échoue tant que la PR n'a pas le label et un `Build` vert, donc un merge manuel (bouton GitHub, `gh pr merge`, API) ne peut pas court-circuiter la file.
- `main` est protégée, y compris pour les administrateurs : PR obligatoire, checks `Build` et `Mergify Merge Protections`, pas de force-push ni de suppression. La règle Mergify `Gate files unchanged` fait échouer `Mergify Merge Protections` si la PR touche un fichier du gate (`.github/`, `.mergify.yml`, `package.json`, `package-lock.json`, `next.config.mjs`, `vercel.json`, `scripts/assert-production-source.mjs`). `.github/CODEOWNERS` documente les propriétaires de ces fichiers.
- La règle `Gate files unchanged` est lue depuis `main` : une PR ne peut pas la retirer pour elle-même. Pour modifier un fichier du gate, le propriétaire doit retirer temporairement la règle (ou le check requis `Mergify Merge Protections`), merger la PR, puis la remettre. Aucun agent ne doit le faire.
- Ne jamais `git push` sur `main`, ne jamais `gh pr merge` ni `--admin`, et ne jamais lancer `vercel --prod` depuis un worktree : Vercel ne déploie que les commits de `main` après le merge.

## Lancer en local

```bash
npm install
npm run landing   # régénère la page depuis ../devsky-epure.html (planche Silence)
npm run dev
```

Sans Neon, une base Postgres locale est fournie pour les tests :

```bash
npm run dev:db   # écoute sur 127.0.0.1:5433, données dans .dev-db/
DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5433/postgres npm run dev
```

La page d'accueil est `public/landing.html`, servie sur `/` par une réécriture. Elle s'édite directement : `npm run landing` ne correspond plus à la maquette en production.

## Suivre les paiements

Chaque commande créée puis payée apparaît dans les journaux Vercel (`[commande:créée]`, `[commande:payée]`) avec le montant et l'e-mail du client.
Les fonds arrivent directement dans votre wallet Phantom.
