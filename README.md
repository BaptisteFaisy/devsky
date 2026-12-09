# Devsky

Site de Devsky : le VPS le moins cher pour faire tourner des agents IA (SKY-15, 15 vCPU à Paris, 0,03 $/h).

## Ce que contient le projet

- `public/landing.html` : la page du site, design « Silence » (haut de page, offre, comparatif, technique, contact).
  Elle est générée à partir de la maquette validée avec `npm run landing`. Ne pas la modifier à la main.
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
| `RESEND_API_KEY` | conseillé | Clé Resend (resend.com) pour recevoir les messages du formulaire par e-mail. Sans elle, les messages sont seulement dans les journaux Vercel. |
| `CONTACT_FROM` | non | Expéditeur vérifié chez Resend, par exemple `Devsky <contact@devsky.io>`. |
| `CONTACT_TO` | non | Destinataires, séparés par des virgules (par défaut : les deux adresses de l'équipe). |

Voir `.env.example`.

## Lancer en local

```bash
npm install
npm run landing   # régénère la page depuis ../devsky-epure.html (planche Silence)
npm run dev
```

## Suivre les paiements

Chaque commande créée puis payée apparaît dans les journaux Vercel (`[commande:créée]`, `[commande:payée]`) avec la durée achetée et l'e-mail du client.
Les fonds arrivent directement dans votre wallet Phantom.
