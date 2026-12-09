# Devsky

Site de Devsky : le VPS le moins cher pour faire tourner des agents IA (SKY-15, 15 vCPU à Paris, 0,03 $/h).

## Ce que contient le projet

- `public/landing.html` : la page du site (haut de page, offre, comparatif, benchmark, avis, commande), en 5 langues.
  Elle est générée à partir de la maquette validée avec `npm run landing`. Ne pas la modifier à la main.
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
| `RESEND_API_KEY` | oui pour le contact | Clé API Resend, pour le formulaire de contact. |
| `CONTACT_EMAIL` | non | Boîte qui reçoit les messages (par défaut `hello@devsky.io`). |
| `CONTACT_FROM` | non | Expéditeur vérifié chez Resend (par défaut `Devsky <contact@devsky.io>`). |

Voir `.env.example`.

## Comptes clients

- `/inscription` : e-mail, mot de passe (8 caractères minimum), puis crédit et paiement Phantom.
- `/connexion` : e-mail, mot de passe, puis espace client.
- `/compte` : solde, heures restantes à 0,03 $/h, VMs en cours.
- Mots de passe hachés avec bcrypt (12 tours), jamais stockés ni journalisés en clair.
- Session : jeton aléatoire dans un cookie `httpOnly`, `SameSite=Lax`, `Secure` en production ; seule son empreinte SHA-256 est en base, et elle expire au bout de 30 jours.
- Connexion limitée à 8 essais par e-mail et 30 par IP sur 15 minutes.
- Le solde est crédité **uniquement** quand `/api/checkout/status` confirme le paiement sur la blockchain, une seule fois par référence (clé primaire `topups.reference`).
- Le schéma est créé automatiquement au premier appel (`lib/db.js`, repris dans `db/schema.sql`).

## Lancer en local

```bash
npm install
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
