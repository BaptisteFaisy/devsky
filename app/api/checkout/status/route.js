import { NextResponse } from 'next/server';
import { Connection, PublicKey, clusterApiUrl } from '@solana/web3.js';
import { FindReferenceError, ValidateTransferError, findReference, validateTransfer } from '@solana/pay';
import BigNumber from 'bignumber.js';
import { PublicError, recipientKey, usdcMint, verifyOrder } from '../../../../lib/payment.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Vérifie sur la blockchain Solana si la commande a été payée. */
export async function GET(req) {
  try {
    const token = new URL(req.url).searchParams.get('order');
    const order = verifyOrder(token);
    if (!order) throw new PublicError('Commande inconnue.');

    const connection = new Connection(process.env.SOLANA_RPC_URL || clusterApiUrl('mainnet-beta'), 'confirmed');
    const reference = new PublicKey(order.reference);
    try {
      const { signature } = await findReference(connection, reference, { finality: 'confirmed' });
      await validateTransfer(
        connection,
        signature,
        {
          recipient: recipientKey(),
          amount: new BigNumber(order.amount),
          splToken: order.currency === 'USDC' ? usdcMint() : undefined,
          reference,
        },
        { commitment: 'confirmed' },
      );
      console.log('[commande:payée]', { reference: order.reference, signature, currency: order.currency, amount: order.amount, hours: order.hours, email: order.email });
      return NextResponse.json({ paid: true, signature });
    } catch (e) {
      if (e instanceof FindReferenceError) return NextResponse.json({ paid: false });
      if (e instanceof ValidateTransferError) return NextResponse.json({ paid: false, error: 'Un paiement a été trouvé mais le montant ou le destinataire ne correspond pas.' });
      throw e;
    }
  } catch (e) {
    const status = e instanceof PublicError ? e.status : 500;
    if (status === 500) console.error('[statut:erreur]', e);
    return NextResponse.json({ error: e instanceof PublicError ? e.message : 'Vérification impossible pour le moment.' }, { status });
  }
}
