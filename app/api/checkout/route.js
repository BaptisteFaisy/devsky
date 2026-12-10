import { NextResponse } from 'next/server';
import { Keypair } from '@solana/web3.js';
import { encodeURL } from '@solana/pay';
import BigNumber from 'bignumber.js';
import QRCode from 'qrcode';
import { ALLOWED_HOURS, PRICE_PER_HOUR, PublicError, normalizeUsd, priceUsd, recipientKey, signOrder, solPriceUsd, usdcMint } from '../../../lib/payment.js';
import { currentUser, isEmail, normalizeEmail } from '../../../lib/auth.js';
import { langOf, m } from '../../../lib/messages.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Crée une demande de paiement Solana Pay vers le wallet Phantom de Devsky.
 * Accepte { usd, currency, email } (crédit libre) ou { hours } (durée prépayée).
 * Le montant est toujours recalculé ici, jamais repris du navigateur.
 * Si le client est connecté, la commande est rattachée à son compte.
 */
export async function POST(req) {
  let lang = 'fr';
  try {
    const body = await req.json().catch(() => ({}));
    lang = langOf(body.lang);
    const currency = body.currency === 'SOL' ? 'SOL' : 'USDC';

    let user = null;
    try {
      user = await currentUser();
    } catch (e) {
      /* Le paiement sans compte reste possible même si la base est indisponible. */
      console.error('[commande:session]', e.message);
    }

    const email = normalizeEmail(user?.email || body.email);
    if (!isEmail(email)) throw new PublicError(m(lang, 'invalidEmailAccess'));

    // Deux façons de commander : un crédit libre en dollars (dès 0,02 $) ou une durée prépayée.
    let usd;
    let hours;
    if (body.usd !== undefined && body.usd !== null && body.usd !== '') {
      usd = new BigNumber(normalizeUsd(body.usd, lang));
      hours = usd.div(PRICE_PER_HOUR).decimalPlaces(1, BigNumber.ROUND_DOWN).toNumber();
    } else {
      hours = Number(body.hours);
      if (!ALLOWED_HOURS.includes(hours)) throw new PublicError(m(lang, 'invalidDuration'));
      usd = priceUsd(hours);
    }

    const recipient = recipientKey(lang);
    let amount;
    let splToken;
    if (currency === 'USDC') {
      amount = new BigNumber(usd);
      splToken = usdcMint();
    } else {
      amount = new BigNumber(usd).div(await solPriceUsd(lang)).decimalPlaces(6, BigNumber.ROUND_UP);
    }

    const reference = Keypair.generate().publicKey;
    const url = encodeURL({ recipient, amount, splToken, reference, label: 'Devsky', message: `Devsky · crédit ${usd.toFixed(2)} $` });
    const qr = await QRCode.toDataURL(url.toString(), { margin: 1, width: 420, color: { dark: '#0B1B33', light: '#FFFFFF' } });
    const order = signOrder({
      reference: reference.toBase58(),
      amount: amount.toString(),
      currency,
      usd: usd.toFixed(2),
      hours,
      email,
      userId: user?.id || null,
      t: Date.now(),
    }, lang);

    console.log('[commande:créée]', { reference: reference.toBase58(), currency, amount: amount.toString(), usd: usd.toFixed(2), email, compte: Boolean(user) });
    return NextResponse.json({ url: url.toString(), qr, order, amount: amount.toString(), currency, usd: usd.toFixed(2) });
  } catch (e) {
    const status = e instanceof PublicError ? e.status : 500;
    if (status === 500) console.error('[commande:erreur]', e);
    return NextResponse.json({ error: e instanceof PublicError ? e.message : m(lang, 'internalError') }, { status });
  }
}
