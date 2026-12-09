import crypto from 'node:crypto';
import { PublicKey } from '@solana/web3.js';
import BigNumber from 'bignumber.js';

/** Prix de l'offre SKY-15, en dollars par heure. Modifier ici seulement. */
export const PRICE_PER_HOUR = 0.03;
/** Durées prépayées encore acceptées pour l'ancien format de commande. */
export const ALLOWED_HOURS = [24, 168, 720];
/** Dépôt libre en crypto : minimum 0,03 $ (une heure), maximum 1 000 $. */
export const MIN_DEPOSIT_USD = 0.03;
export const MAX_DEPOSIT_USD = 1000;
/** Jeton USDC officiel sur Solana mainnet (source : developers.circle.com). */
export const DEFAULT_USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

export function recipientKey() {
  const v = process.env.SOLANA_RECIPIENT;
  if (!v) throw new PublicError('Le paiement n\'est pas encore configuré (SOLANA_RECIPIENT manquant).', 503);
  try { return new PublicKey(v); } catch { throw new PublicError('Adresse SOLANA_RECIPIENT invalide.', 500); }
}

export function usdcMint() {
  return new PublicKey(process.env.USDC_MINT || DEFAULT_USDC_MINT);
}

export function priceUsd(hours) {
  return new BigNumber(PRICE_PER_HOUR).times(hours).decimalPlaces(2, BigNumber.ROUND_HALF_UP);
}

/** Montant en dollars saisi par le client : 2 décimales, entre MIN_DEPOSIT_USD et MAX_DEPOSIT_USD. */
export function normalizeUsd(value) {
  const raw = typeof value === 'string' ? value.replace(',', '.') : value;
  const n = Number(raw);
  if (!Number.isFinite(n)) throw new PublicError('Montant invalide.');
  const usd = Math.round(n * 100) / 100;
  if (usd < MIN_DEPOSIT_USD) throw new PublicError(`Le dépôt minimum est de ${MIN_DEPOSIT_USD} $.`);
  if (usd > MAX_DEPOSIT_USD) throw new PublicError(`Le dépôt maximum est de ${MAX_DEPOSIT_USD} $.`);
  return usd;
}

/** Cours du SOL en dollars, au moment de la commande. */
export async function solPriceUsd() {
  const r = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd', { cache: 'no-store' });
  if (!r.ok) throw new PublicError('Impossible de récupérer le cours du SOL. Réessayez ou payez en USDC.', 502);
  const j = await r.json();
  const p = j?.solana?.usd;
  if (!p) throw new PublicError('Cours du SOL indisponible. Réessayez ou payez en USDC.', 502);
  return new BigNumber(p);
}

/* Jeton de commande signé (HMAC) : vérifie un paiement sans base de données. */
function secret() {
  const s = process.env.ORDER_SECRET;
  if (!s || s.length < 32) throw new PublicError('ORDER_SECRET manquant ou trop court (32 caractères minimum).', 503);
  return s;
}
const b64 = (s) => Buffer.from(s).toString('base64url');
export function signOrder(data) {
  const body = b64(JSON.stringify(data));
  const sig = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}
export function verifyOrder(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const good = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  try { return JSON.parse(Buffer.from(body, 'base64url').toString()); } catch { return null; }
}

export class PublicError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
