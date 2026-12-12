import { NextResponse } from 'next/server';
import { applyStripeEvent } from '../../../../lib/stripe-events.js';
import { stripe, webhookSecret } from '../../../../lib/stripe.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/*
 * Webhook Stripe : seule source de vérité d'un paiement par carte.
 * Le corps brut est obligatoire : la signature porte sur les octets exacts.
 * Événements traités : paiement réussi, remboursement, litige (voir lib/stripe-events.js).
 * Chaque écriture est idempotente, donc un renvoi ne change rien.
 */
export async function POST(req) {
  const client = stripe();
  const secret = webhookSecret();
  if (!client || !secret) {
    console.error('[stripe:config]', 'STRIPE_SECRET_KEY ou STRIPE_WEBHOOK_SECRET manquant');
    return NextResponse.json({ error: 'Stripe non configuré.' }, { status: 503 });
  }

  const signature = req.headers.get('stripe-signature');
  if (!signature) return NextResponse.json({ error: 'Signature absente.' }, { status: 400 });

  const raw = await req.text();
  let event;
  try {
    event = client.webhooks.constructEvent(raw, signature, secret);
  } catch (e) {
    console.error('[stripe:signature]', e.message);
    return NextResponse.json({ error: 'Signature invalide.' }, { status: 400 });
  }

  try {
    await applyStripeEvent(event, client);
    return NextResponse.json({ received: true });
  } catch (e) {
    /* 500 : Stripe renvoie l'événement plus tard. */
    console.error('[stripe:webhook]', event.type, e.message);
    return NextResponse.json({ error: 'Traitement impossible.' }, { status: 500 });
  }
}
