import Stripe from 'stripe';

/*
 * Client Stripe unique : Vercel réutilise le processus entre deux appels.
 * STRIPE_SECRET_KEY : Stripe → Développeurs → Clés API (sk_test_… en test).
 * STRIPE_WEBHOOK_SECRET : Stripe → Développeurs → Webhooks → votre endpoint (whsec_…).
 */
let client;

/** Client Stripe, ou null si la clé manque (le reste du site continue de fonctionner). */
export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!client) client = new Stripe(key, { maxNetworkRetries: 2 });
  return client;
}

export function webhookSecret() {
  return process.env.STRIPE_WEBHOOK_SECRET || '';
}
