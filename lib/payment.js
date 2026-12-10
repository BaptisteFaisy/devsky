import crypto from 'node:crypto';
import { PublicKey } from '@solana/web3.js';
import BigNumber from 'bignumber.js';
import { m } from './messages.js';

/** Prix de l'offre SKY-8, en dollars par heure. Modifier ici seulement. */
export const PRICE_PER_HOUR = 0.02;
/**
 * Fin de l'offre de lancement (19 décembre 2026 à 00:00, heure de Paris).
 * Un compte créé avant cette date n'est pas facturé à l'usage.
 */
export const PROMO_END = new Date('2026-12-19T00:00:00+01:00');
/** Vrai si le compte a été créé pendant l'offre : ses démarrages de VM sont gratuits. */
export function isPromoAccount(createdAt) {
  if (!createdAt) return false;
  const t = new Date(createdAt).getTime();
  return Number.isFinite(t) && t < PROMO_END.getTime();
}
/** Durées prépayées encore acceptées pour l'ancien format de commande. */
export const ALLOWED_HOURS = [24, 168, 720];
/** Dépôt libre en crypto : minimum 0,02 $ (une heure), maximum 1 000 $. */
export const MIN_DEPOSIT_USD = 0.02;
export const MAX_DEPOSIT_USD = 1000;
/** Dépôt par carte (Stripe) : 5 $ minimum, pas de plafond produit. */
export const MIN_CARD_USD = 5;
/** Garde technique seulement : évite les montants absurdes, pas un plafond commercial. */
const CARD_SANITY_USD = 1_000_000;

/*
 * Jetons Solana acceptés au dépôt.
 * Mints et décimales vérifiés sur la liste Jupiter le 10 décembre 2026.
 * `usd: true` = jeton stable, 1 jeton = 1 dollar (le montant est repris tel quel).
 * Chaque mint peut être remplacé par une variable d'environnement du même nom
 * (ex. USDC_MINT) sans toucher au code.
 */
export const SOLANA_TOKENS = {
  USDC: { mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', decimals: 6, usd: true },
  USDT: { mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', decimals: 6, usd: true },
  SOL: { mint: 'So11111111111111111111111111111111111111112', decimals: 9, usd: false },
};
/** Jetons proposés au client, dans l'ordre d'affichage. */
export const TOKEN_SYMBOLS = ['USDC', 'USDT', 'SOL'];

/** Symbole valide en majuscules, ou chaîne vide si le jeton n'est pas accepté. */
export function normalizeToken(value) {
  const v = String(value || '').trim().toUpperCase();
  return SOLANA_TOKENS[v] ? v : '';
}

/** Adresse du jeton sur Solana. Lève une erreur si le jeton n'est pas accepté. */
export function tokenMint(symbol, lang = 'fr') {
  const token = SOLANA_TOKENS[symbol];
  if (!token) throw new PublicError(m(lang, 'invalidAmount'), 400);
  const override = process.env[`${symbol}_MINT`];
  try {
    return new PublicKey(override || token.mint);
  } catch {
    throw new PublicError(m(lang, 'recipientInvalid'), 500);
  }
}

/** Décimales du jeton (6 pour les stables, 9 pour le SOL). */
export function tokenDecimals(symbol) {
  return SOLANA_TOKENS[symbol]?.decimals || 6;
}

export function recipientKey(lang) {
  const v = process.env.SOLANA_RECIPIENT;
  if (!v) throw new PublicError(m(lang, 'recipientMissing'), 503);
  try { return new PublicKey(v); } catch { throw new PublicError(m(lang, 'recipientInvalid'), 500); }
}

export function priceUsd(hours) {
  return new BigNumber(PRICE_PER_HOUR).times(hours).decimalPlaces(2, BigNumber.ROUND_HALF_UP);
}

/** Montant en dollars saisi par le client : 2 décimales, entre MIN_DEPOSIT_USD et MAX_DEPOSIT_USD. */
export function normalizeUsd(value, lang) {
  const raw = typeof value === 'string' ? value.replace(',', '.') : value;
  const n = Number(raw);
  if (!Number.isFinite(n)) throw new PublicError(m(lang, 'invalidAmount'));
  const usd = Math.round(n * 100) / 100;
  if (usd < MIN_DEPOSIT_USD) throw new PublicError(m(lang, 'minDeposit', MIN_DEPOSIT_USD));
  if (usd > MAX_DEPOSIT_USD) throw new PublicError(m(lang, 'maxDeposit', MAX_DEPOSIT_USD));
  return usd;
}

/** Montant carte saisi par le client : 2 décimales, 5 $ minimum, pas de plafond. */
export function normalizeCardUsd(value, lang) {
  const raw = typeof value === 'string' ? value.replace(',', '.') : value;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) throw new PublicError(m(lang, 'invalidAmount'));
  const usd = Math.round(n * 100) / 100;
  if (usd < MIN_CARD_USD) throw new PublicError(m(lang, 'minCardDeposit', MIN_CARD_USD));
  if (usd > CARD_SANITY_USD) throw new PublicError(m(lang, 'invalidAmount'));
  return usd;
}

/** Cours du SOL en dollars, au moment de la commande. */
export async function solPriceUsd(lang) {
  const r = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd', { cache: 'no-store' });
  if (!r.ok) throw new PublicError(m(lang, 'solRateFailed'), 502);
  const j = await r.json();
  const p = j?.solana?.usd;
  if (!p) throw new PublicError(m(lang, 'solRateUnavailable'), 502);
  return new BigNumber(p);
}

/* Jeton de commande signé (HMAC) : vérifie un paiement sans base de données. */
function secret(lang) {
  const s = process.env.ORDER_SECRET;
  if (!s || s.length < 32) throw new PublicError(m(lang, 'orderSecretMissing'), 503);
  return s;
}
const b64 = (s) => Buffer.from(s).toString('base64url');
export function signOrder(data, lang) {
  const body = b64(JSON.stringify(data));
  const sig = crypto.createHmac('sha256', secret(lang)).update(body).digest('base64url');
  return `${body}.${sig}`;
}
export function verifyOrder(token, lang) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const good = crypto.createHmac('sha256', secret(lang)).update(body).digest('base64url');
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  try { return JSON.parse(Buffer.from(body, 'base64url').toString()); } catch { return null; }
}

export class PublicError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
