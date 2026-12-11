# Devsky

Site de Devsky : le VPS le moins cher pour faire tourner des agents IA (30 vCPU, 15 Go de RAM et 200 Go de disque à Paris, 0,02 $/h).

## Ce que contient le projet

- `public/landing.html` : la page du site, design « Silence » (haut de page, offre, comparatif, technique, contact).
  La maquette source (`../devsky-epure.html`) n'est plus présente sur la machine ni dans le dépôt : `npm run landing` échoue avec un message explicite et ne touche pas au fichier. La page est donc maintenue directement.
- `public/landing-en.html` : la même page en anglais, servie sur `/en`. Régénérée avec `node scripts/build-landing-en.mjs` à partir de `landing.html`.
  Toute retouche de `landing.html` doit être répercutée dans la génération anglaise (le script échoue si un texte source a changé).
- `public/cloud.webp`, `public/cloud.png`, `public/favicon.png` : le nuage de verre, pré-rendu en 3D.
- `app/api/contact` : le formulaire « Nous contacter » ; les messages partent par e-mail à l'équipe (Resend) et restent dans les journaux Vercel.
- `app/api/checkout` : crée une demande de paiement **Solana Pay** (USDC ou SOL) vers votre wallet Phantom, avec QR code.
- `app/api/checkout/status` : vérifie sur la blockchain que le paiement est bien arrivé, avec le bon montant.
- `lib/payment.js` : prix à l'heure, durées proposées, signature des commandes.
- `app/fr/docs` : la documentation du service, servie sur `/fr/docs` (voir ci-dessous).

## Documentation

La documentation est servie sur **`/fr/docs`** (source : `app/fr/docs`). `/docs` et `/docs/*` redirigent vers la version française, pour que l'URL évidente fonctionne aussi depuis le site anglais.

- `app/fr/docs/content/*.js` : les pages, groupées par thème (démarrage, CLI, machines, accès, snapshots, compte et facturation, équipes, sécurité, guides, API, aide). Chaque page est un tableau de blocs (`p`, `h2`, `ul`, `code`, `note`, `table`, `steps`, `cards`).
- `app/fr/docs/content/index.js` : ordre des groupes et des pages, sommaire, pagination et index de recherche.
- `app/fr/docs/nav.js`, `search.js`, `doc-page.js`, `blocks.js` : navigation, recherche locale (⌘K), rendu et table des matières.
- `app/fr/docs/docs.css` : coque de la documentation, adaptée de docs.boat.dev.
- Pour ajouter une page : l'ajouter au module de son groupe, puis l'importer dans `content/index.js`. Les liens internes sont des chemins `/fr/docs/...`.

La page Compte pointe vers la documentation (`/fr/docs` en français, `/docs` en anglais).

## Règles pour chaque page

Une page n'est pas finie tant que ces trois points ne sont pas faits.

**1. Données structurées.** `lib/jsonld.js` contient le vocabulaire schema.org du site et le composant `JsonLd`.
Le layout racine (`app/layout.js`) pose déjà l'`Organization` et le `WebSite` sur toutes les pages Next ; une page ajoute ensuite son propre objet :

```js
import { JsonLd, breadcrumbs, itemList, webPage } from '../../lib/jsonld.js';

<JsonLd data={{ '@graph': [webPage({ type: 'CollectionPage', name, description, path, lang }), breadcrumbs(path, [{ name: 'Devsky', path: '/fr' }, { name, path }]), itemList(name, items)] }} />
```

Objets disponibles : `organization`, `website`, `webPage` (`WebPage`, `CollectionPage`, `AboutPage`…), `breadcrumbs`, `productOffer` (l'offre à 0,02 $/h), `itemList`, `graph`.
Les pages HTML statiques (`public/landing.html`, `public/landing-en.html`) portent leur JSON-LD dans une balise `script type="application/ld+json"` ; le bloc est identique en français et en anglais, donc il n'a pas de règle de traduction.

**2. Ordinateur, tablette, mobile.** Chaque page doit être lisible à 390 px, 768 px et 1440 px de large. Les points de rupture utilisés sont `1024px` (tablette) et `700px` (mobile). Une table large devient une liste de cartes sous 700 px (voir `app/compare/compare.css`, avec l'attribut `data-label` sur chaque cellule).

**3. `/llms.txt`.** `public/llms.txt` liste les pages utiles aux modèles : l'ajouter quand une page nouvelle mérite d'y figurer.
Le fichier est vérifié à chaque build : `scripts/check-llms-txt.mjs` (lancé par `npm run build`, aussi disponible avec `npm run llms`) échoue si un lien ne correspond à aucune page, aucune redirection et aucun fichier de `public/`. Il avertit aussi quand une page de `app/` n'est pas listée. Après un ajout de page, lancer `npm run llms`, ajouter la page au fichier, puis relancer.

**4. Titre, description, un seul `h1`.** Chaque page a un `<title>`, une meta description et un seul `<h1>`. Le titre et la description peuvent venir du layout parent (`app/layout.js` en fournit par défaut). Deux contrôles :

- `node scripts/check-seo.mjs` (lancé en `postbuild`) : une page sans titre ou sans description fait échouer le build.
- `node scripts/check-pages.mjs` (ou `npm run check:pages`) : sur un serveur qui tourne, il compte les `<title>`, les meta descriptions et les `<h1>` de chaque page servie. L'espace client (`/compte`) est exclu : il demande une session.

Un écran à plusieurs étapes (connexion, inscription) garde un seul `h1` visible par étape ; plusieurs `h1` dans le fichier sont acceptés seulement si une seule étape s'affiche à la fois.

**5. Liens relatifs.** Dans le code, les liens sont des chemins : `/compare`, `/fr/docs`, jamais `https://devsky-eta.vercel.app`. Le contrôle du build (`scripts/check-seo.mjs`) refuse un `href` absolu vers ce domaine. Trois exceptions, par format : `lib/jsonld.js` (les données structurées exigent une URL absolue), `public/llms.txt` (même raison) et la commande `curl … | sh` des pages de démarrage.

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

- `/inscription` : e-mail, mot de passe (8 caractères minimum), puis crédit et paiement Phantom.
- `/connexion` : e-mail, mot de passe, puis espace client.
- `/compte` : solde, heures restantes à 0,02 $/h, VMs en cours.
- `devsky start` réserve un bloc de 30 min et débite 0,01 $ du solde ; `devsky stop` arrête la VM sans rembourser le bloc déjà payé. Les débits sont dans `charges`, les VMs actives dans `vms` avec leur expiration.
- Offre de lancement : un compte créé **avant le 19 décembre 2026 à 00:00 (heure de Paris)** n'est pas facturé à l'usage (aucun débit, solde nul accepté). La date est `PROMO_END` dans `lib/payment.js` ; `lib/credit.js` lit `users.created_at`.
- Snapshot : la case « Sauvegarder une snapshot avant l'arrêt » du panneau machine (ou `devsky snapshot`) appelle `/api/cli/snapshot` ; le R630 copie le disque, éteint la VM et la rend au pool. La ligne `vms` passe en `saved` (aucun débit). `devsky start`, « Démarrer une VM » ou `devsky restore` recréent une VM à partir de la snapshot (`/api/cli/restore`), facturée comme un démarrage (gratuite pour les comptes de l'offre). Trois snapshots par compte sont conservées sur le R630.
- Mots de passe hachés avec bcrypt (12 tours), jamais stockés ni journalisés en clair.
- Session : jeton aléatoire dans un cookie `httpOnly`, `SameSite=Lax`, `Secure` en production ; seule son empreinte SHA-256 est en base, et elle expire au bout de 30 jours.
- Retour sur le site : `GET /api/auth/me` lit ce cookie (réponse `private, no-store`) ; la page d'accueil affiche alors l'e-mail dans le bandeau et envoie vers `/compte`, `/connexion` et `/inscription` redirigent vers `/compte` quand la session est valide, et une session à moins de 15 jours de l'expiration est prolongée de 30 jours (renouvellement glissant). On reste donc connecté d'une visite à l'autre, sans ressaisir son mot de passe.
- Connexion limitée à 8 essais par e-mail et 30 par IP sur 15 minutes.
- Le solde est crédité **uniquement** quand `/api/checkout/status` confirme le paiement sur la blockchain, une seule fois par référence (clé primaire `topups.reference`).
- Le schéma est créé automatiquement au premier appel (`lib/db.js`, repris dans `db/schema.sql`).

## Version anglaise

- `/en` : page d'accueil en anglais (`public/landing-en.html`, servie par réécriture comme `/` pour le français). Le globe du bandeau bascule FR ↔ EN sur les deux pages ; les deux fichiers partagent le même HTML/CSS/JS, seuls les textes et le format des nombres changent.
- `/en/inscription`, `/en/connexion`, `/en/compte` : mêmes écrans que les routes françaises, avec la propriété `lang="en"` sur les formulaires partagés (le français reste le défaut) et un en-tête propre (`app/en/layout.js`). Les boutons de la page anglaise mènent vers ces routes.
- API : les routes acceptent `lang: 'en'` dans le corps JSON (POST) ou `?lang=en` (GET) pour renvoyer leurs messages en anglais. Sans ce paramètre, les messages français sont inchangés (`lib/messages.js`).

## CI et Mergify

- `.github/workflows/ci.yml` : le job `Build` (Node 20, `npm ci`, `npm run build`) tourne sur `ubuntu-latest` pour les pushes et les PR. Il ne dépend plus du runner auto-hébergé : le check requis reste disponible même si `baptiste-MS-7D18` est hors ligne, et le code d'une PR ne s'exécute pas sur la machine qui détient les identifiants du dépôt. Le job `Main provenance` vérifie après merge que le commit de `main` est bien associé à une PR.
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
