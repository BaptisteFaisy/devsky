import { NextResponse } from 'next/server';
import { Connection, PublicKey, clusterApiUrl } from '@solana/web3.js';
import { FindReferenceError, ValidateTransferError, findReference, validateTransfer } from '@solana/pay';
import BigNumber from 'bignumber.js';
import { PublicError, SOLANA_TOKENS, recipientKey, tokenMint, verifyOrder } from '../../../../lib/payment.js';
import { creditTopup } from '../../../../lib/credit.js';
import { langOf, m } from '../../../../lib/messages.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Vérifie sur la blockchain Solana si la commande a été payée.
 * Si la commande appartient à un compte, le solde est crédité ici,
 * une seule fois par référence (la base refuse les doublons).
 */
export async function GET(req) {
  const lang = langOf(new URL(req.url).searchParams.get('lang'));
  try {
    const token = new URL(req.url).searchParams.get('order');
    const order = verifyOrder(token, lang);
    if (!order) throw new PublicError(m(lang, 'orderUnknown'));

    /* Commandes antérieures : currency vaut USDC ou SOL. Un jeton inconnu est refusé. */
    const symbol = SOLANA_TOKENS[order.currency] ? order.currency : '';
    if (!symbol) throw new PublicError(m(lang, 'paymentMismatch'));

    const connection = new Connection(process.env.SOLANA_RPC_URL || clusterApiUrl('mainnet-beta'), 'confirmed');
    const reference = new PublicKey(order.reference);
    try {
      const { signature } = await findReference(connection, reference, { finality: 'confirmed' });
      await validateTransfer(
        connection,
        signature,
        {
          recipient: recipientKey(lang),
          amount: new BigNumber(order.amount),
          /* Le SOL arrive en lamports, pas comme jeton SPL : pas de mint à vérifier. */
          splToken: symbol === 'SOL' ? undefined : tokenMint(symbol, lang),
          reference,
        },
        { commitment: 'confirmed' },
      );

      let credited = false;
      if (order.userId) {
        try {
          credited = await creditTopup({
            reference: order.reference,
            userId: order.userId,
            usd: order.usd,
            currency: symbol,
          });
        } catch (e) {
          /* Le paiement reste valide même si le crédit échoue ; il sera retenté au prochain appel. */
          console.error('[credit:erreur]', { reference: order.reference, message: e.message });
        }
      }

      console.log('[commande:payée]', { reference: order.reference, signature, currency: symbol, usd: order.usd, email: order.email, credited });
      return NextResponse.json({ paid: true, signature, credited });
    } catch (e) {
      if (e instanceof FindReferenceError) return NextResponse.json({ paid: false });
      if (e instanceof ValidateTransferError) return NextResponse.json({ paid: false, error: m(lang, 'paymentMismatch') });
      throw e;
    }
  } catch (e) {
    const status = e instanceof PublicError ? e.status : 500;
    if (status === 500) console.error('[statut:erreur]', e);
    return NextResponse.json({ error: e instanceof PublicError ? e.message : m(lang, 'verificationFailed') }, { status });
  }
}
