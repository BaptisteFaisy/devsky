import { NextResponse } from 'next/server';
import { Keypair } from '@solana/web3.js';
import { encodeURL } from '@solana/pay';
import BigNumber from 'bignumber.js';
import QRCode from 'qrcode';
import { ALLOWED_HOURS, PublicError, normalizeUsd, priceUsd, recipientKey, signOrder, solPriceUsd, usdcMint } from '../../../lib/payment.js';
import { currentUser, isEmail, normalizeEmail } from '../../../lib/auth.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Crée une demande de paiement Solana Pay vers le wallet Phantom de Devsky.
 * Accepte { usd, currency, email } (nouveau parcours) ou { hours } (ancien).
 * Le montant est toujours recalculé ici, jamais repris du navigateur.
 * Si le client est connecté, la commande est rattachée à son compte.
 */
export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));

    let usd;
    const hours = Number(body.hours);
    if (body.usd !== undefined && body.usd !== null && body.usd !== '') {
      usd = normalizeUsd(body.usd);
    } else if (ALLOWED_HOURS.includes(hours)) {
      usd = priceUsd(hours).toNumber();
    } else {
      throw new PublicError('Montant invalide.');
    }

    const currency = body.currency === 'SOL' ? 'SOL' : 'USDC';

    let user = null;
    try {
      user = await currentUser();
    } catch (e) {
      /* Le paiement sans compte reste possible même si la base est indisponible. */
      console.error('[commande:session]', e.message);
    }

    const email = normalizeEmail(user?.email || body.email);
    if (!isEmail(email)) throw new PublicError('Indiquez une adresse e-mail valide pour recevoir vos accès.');

    const recipient = recipientKey();
    let amount;
    let splToken;
    if (currency === 'USDC') {
      amount = new BigNumber(usd);
      splToken = usdcMint();
    } else {
      amount = new BigNumber(usd).div(await solPriceUsd()).decimalPlaces(6, BigNumber.ROUND_UP);
    }

    const reference = Keypair.generate().publicKey;
    const url = encodeURL({ recipient, amount, splToken, reference, label: 'Devsky', message: `SKY-15 · ${usd} $` });
    const qr = await QRCode.toDataURL(url.toString(), { margin: 1, width: 420, color: { dark: '#0B1B33', light: '#FFFFFF' } });
    const order = signOrder({
      reference: reference.toBase58(),
      amount: amount.toString(),
      currency,
      usd: usd.toFixed(2),
      hours: Math.round(usd / 0.03),
      email,
      userId: user?.id || null,
      t: Date.now(),
    });

    console.log('[commande:créée]', { reference: reference.toBase58(), currency, amount: amount.toString(), usd, email, compte: Boolean(user) });
    return NextResponse.json({ url: url.toString(), qr, order, amount: amount.toString(), currency, usd: usd.toFixed(2) });
  } catch (e) {
    const status = e instanceof PublicError ? e.status : 500;
    if (status === 500) console.error('[commande:erreur]', e);
    return NextResponse.json({ error: e instanceof PublicError ? e.message : 'Erreur interne. Réessayez dans un instant.' }, { status });
  }
}
