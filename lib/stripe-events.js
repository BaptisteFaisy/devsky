import { creditTopup, debitCredit, debitedUsd } from './credit.js';

/*
 * Traitement des événements Stripe, hors de la route HTTP pour rester testable.
 * Un paiement crédite. Un remboursement ou un litige reprend le crédit.
 * Toutes les écritures sont idempotentes : rejouer un événement ne change rien.
 */

const REFUND_KEY = 'refund';
const DISPUTE_KEY = 'dispute';

/** Centimes Stripe → dollars arrondis au centime. */
const cents = (value) => Math.round(Number(value || 0)) / 100;

/** Identifiant d'un PaymentIntent, que Stripe renvoie en texte ou en objet. */
const intentId = (value) => (typeof value === 'string' ? value : value?.id || '');

/** Compte visé par une vente Checkout, ou 0 si la vente n'est pas rattachée. */
function userIdOf(session) {
  const id = Number(session?.client_reference_id || session?.metadata?.userId);
  return Number.isInteger(id) && id > 0 ? id : 0;
}

/** Vente Checkout qui contient ce paiement (une seule par paiement). */
async function sessionForIntent(client, paymentIntent) {
  const id = intentId(paymentIntent);
  if (!id) return null;
  const list = await client.checkout.sessions.list({ payment_intent: id, limit: 1 });
  return list.data?.[0] || null;
}

/** Compte qui a payé ce paiement, en repassant par la vente. */
async function userIdForCharge(client, chargeOrId) {
  const charge = typeof chargeOrId === 'string' ? await client.charges.retrieve(chargeOrId) : chargeOrId;
  const session = await sessionForIntent(client, charge?.payment_intent);
  return userIdOf(session);
}

/** Paiement carte réussi : crédite une fois par session. */
export async function creditCardSession(session) {
  if (session.payment_status !== 'paid') {
    console.log('[stripe:en-attente]', session.id, session.payment_status);
    return;
  }
  /* Le solde est en dollars : toute autre devise est refusée, jamais convertie en silence. */
  if (session.currency !== 'usd') {
    console.error('[stripe:devise]', session.id, session.currency);
    return;
  }
  const userId = userIdOf(session);
  const usd = cents(session.amount_total);
  if (!userId || !(usd > 0)) {
    console.error('[stripe:paiement-invalide]', { session: session.id, userId, usd });
    return;
  }
  const credited = await creditTopup({
    reference: `stripe:${session.id}`,
    userId,
    usd,
    currency: 'USD',
    method: 'stripe',
  });
  console.log('[stripe:paiement]', { session: session.id, user_id: userId, usd: usd.toFixed(2), credited });
}

/**
 * Remboursement (total ou partiel) : reprend le montant rendu au client.
 * `charge.amount_refunded` est cumulatif, donc on ne débite que la différence.
 */
export async function refundCharge(client, charge) {
  const target = cents(charge.amount_refunded);
  if (!(target > 0)) return;
  const userId = await userIdForCharge(client, charge);
  if (!userId) {
    console.error('[stripe:remboursement]', { charge: charge.id, motif: 'vente introuvable' });
    return;
  }
  const key = `${REFUND_KEY}:${charge.id}`;
  const already = await debitedUsd(key);
  const delta = Math.round((target - already) * 100) / 100;
  if (delta <= 0) {
    console.log('[stripe:remboursement-deja-fait]', charge.id, target.toFixed(2));
    return;
  }
  const debited = await debitCredit({
    reference: `${key}:${charge.amount_refunded}`,
    userId,
    usd: delta,
    reason: 'remboursement',
  });
  console.log('[stripe:remboursement]', {
    charge: charge.id,
    user_id: userId,
    rendu: target.toFixed(2),
    debite: delta.toFixed(2),
    debited,
  });
}

/** Litige ouvert : la banque reprend l'argent tout de suite, le crédit part avec. */
export async function holdDispute(client, dispute) {
  const usd = cents(dispute.amount);
  const userId = await userIdForCharge(client, dispute.charge);
  if (!userId || !(usd > 0)) {
    console.error('[stripe:litige]', { dispute: dispute.id, motif: 'vente introuvable' });
    return;
  }
  const debited = await debitCredit({
    reference: `${DISPUTE_KEY}:${dispute.id}`,
    userId,
    usd,
    reason: 'litige',
  });
  console.log('[stripe:litige]', { dispute: dispute.id, user_id: userId, usd: usd.toFixed(2), debited });
}

/** Litige gagné : l'argent revient, le crédit aussi. Un litige perdu garde le débit. */
export async function closeDispute(client, dispute) {
  if (dispute.status !== 'won') {
    console.log('[stripe:litige-clos]', dispute.id, dispute.status);
    return;
  }
  const usd = cents(dispute.amount);
  const userId = await userIdForCharge(client, dispute.charge);
  if (!userId || !(usd > 0)) return;
  const credited = await creditTopup({
    reference: `litige-gagne:${dispute.id}`,
    userId,
    usd,
    currency: 'USD',
    method: 'stripe',
  });
  console.log('[stripe:litige-gagne]', { dispute: dispute.id, user_id: userId, usd: usd.toFixed(2), credited });
}

/** Aiguillage : le webhook ne fait qu'appeler cette fonction. */
export async function applyStripeEvent(event, client) {
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded':
      return creditCardSession(event.data.object);
    case 'charge.refunded':
      return refundCharge(client, event.data.object);
    case 'charge.dispute.created':
      return holdDispute(client, event.data.object);
    case 'charge.dispute.closed':
      return closeDispute(client, event.data.object);
    default:
      return undefined;
  }
}
