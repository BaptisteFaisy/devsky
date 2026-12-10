import crypto from 'node:crypto';

/*
 * Jeton CLI signé, émis au moment où un client connecté autorise un terminal.
 * Il ne remplace pas le jeton du R630 : il sert uniquement aux routes Next qui
 * manipulent le crédit du compte (/api/cli/start et /api/cli/stop).
 *
 * ORDER_SECRET est déjà requis pour les paiements Solana Pay ; on le réutilise
 * pour éviter une variable d'environnement supplémentaire. CLI_TOKEN_SECRET
 * permet de le séparer si besoin.
 */
const TOKEN_TTL_SECONDS = 30 * 86400;

function secret() {
  const value = process.env.CLI_TOKEN_SECRET || process.env.ORDER_SECRET;
  if (!value || value.length < 32) throw new Error('CLI_TOKEN_SECRET ou ORDER_SECRET manquant (32 caractères minimum).');
  return value;
}

const b64 = (value) => Buffer.from(value).toString('base64url');

export function issueCliToken(email) {
  const body = b64(JSON.stringify({ email, exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS }));
  const signature = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  return `${body}.${signature}`;
}

export function verifyCliToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [body, signature] = token.split('.');
  if (!body || !signature) return null;
  const expected = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  if (signature.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!data?.email || !Number.isFinite(data.exp) || data.exp <= Math.floor(Date.now() / 1000)) return null;
    return { email: String(data.email) };
  } catch {
    return null;
  }
}

export function bearerToken(req) {
  const header = req.headers.get('authorization') || '';
  return header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : '';
}
