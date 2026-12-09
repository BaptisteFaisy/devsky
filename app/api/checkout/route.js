import { NextResponse } from 'next/server';
import { Keypair } from '@solana/web3.js';
import { encodeURL } from '@solana/pay';
import BigNumber from 'bignumber.js';
import QRCode from 'qrcode';
import { ALLOWED_HOURS, PublicError, priceUsd, recipientKey, signOrder, solPriceUsd, usdcMint } from '../../../lib/payment.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Crée une demande de paiement Solana Pay vers le wallet Phantom de Devsky.
 * Le montant est toujours recalculé ici, jamais repris du navigateur.
 */
export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const hours = Number(body.hours);
    if (!ALLOWED_HOURS.includes(hours)) throw new PublicError('Durée invalide.');
    const currency = body.currency === 'SOL' ? 'SOL' : 'USDC';
    const email = String(body.email || '').trim().slice(0, 200);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new PublicError('Indiquez une adresse e-mail valide pour recevoir vos accès.');

    const recipient = recipientKey();
    const usd = priceUsd(hours);
    let amount;
    let splToken;
    if (currency === 'USDC') {
      amount = usd;
      splToken = usdcMint();
    } else {
      amount = usd.div(await solPriceUsd()).decimalPlaces(6, BigNumber.ROUND_UP);
    }

    const reference = Keypair.generate().publicKey;
    const url = encodeURL({ recipient, amount, splToken, reference, label: 'Devsky', message: `SKY-15 · ${hours} h` });
    const qr = await QRCode.toDataURL(url.toString(), { margin: 1, width: 420, color: { dark: '#0B1B33', light: '#FFFFFF' } });
    const order = signOrder({ reference: reference.toBase58(), amount: amount.toString(), currency, hours, usd: usd.toString(), email, t: Date.now() });

    console.log('[commande:créée]', { reference: reference.toBase58(), currency, amount: amount.toString(), usd: usd.toString(), hours, email });
    return NextResponse.json({ url: url.toString(), qr, order, amount: amount.toString(), currency, usd: usd.toString() });
  } catch (e) {
    const status = e instanceof PublicError ? e.status : 500;
    if (status === 500) console.error('[commande:erreur]', e);
    return NextResponse.json({ error: e instanceof PublicError ? e.message : 'Erreur interne. Réessayez dans un instant.' }, { status });
  }
}
