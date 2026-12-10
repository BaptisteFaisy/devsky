import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { ensureSchema, query } from './db.js';

export const SESSION_COOKIE = 'devsky_session';
export const SESSION_DAYS = 30;
const BCRYPT_ROUNDS = 12;

/** Adresse normalisée (minuscules, sans espaces). */
export function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase().slice(0, 200);
}

export function isEmail(value) {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value) && value.length <= 200;
}

export function isPassword(value) {
  return typeof value === 'string' && value.length >= 8 && value.length <= 200;
}

export async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/* Haché factice : même coût qu'une vérification réelle quand l'e-mail est inconnu. */
const DUMMY_HASH = bcrypt.hashSync('devsky-email-inconnu', BCRYPT_ROUNDS);

export async function checkPassword(password, hash) {
  if (!hash) {
    await bcrypt.compare(String(password || ''), DUMMY_HASH);
    return false;
  }
  return bcrypt.compare(String(password || ''), hash);
}

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

/** Ouvre une session : jeton aléatoire dans le cookie, empreinte en base. */
export async function createSession(userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 3600 * 1000);
  await query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [sha256(token), userId, expiresAt]);
  return { token, expiresAt };
}

export async function destroySession(token) {
  if (!token) return;
  await query('DELETE FROM sessions WHERE token_hash = $1', [sha256(token)]);
}

/** Prolonge une session (renouvellement glissant) : nouvelle expiration en base. */
export async function touchSession(token, expiresAt) {
  if (!token) return;
  await query('UPDATE sessions SET expires_at = $2 WHERE token_hash = $1', [sha256(token), expiresAt]);
}

export function cookieOptions(expiresAt) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  };
}

export async function readSessionCookie() {
  const jar = await cookies();
  return jar.get(SESSION_COOKIE)?.value || null;
}

/** Utilisateur connecté, ou null. Ne lève jamais pour une session invalide. */
export async function currentUser() {
  const token = await readSessionCookie();
  if (!token) return null;
  await ensureSchema();
  const { rows } = await query(
    `SELECT u.id, u.email, u.created_at, s.expires_at AS session_expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [sha256(token)],
  );
  return rows[0] || null;
}

/* ---- Limite d'essais de connexion : 8 par e-mail et 30 par IP sur 15 minutes ---- */

export const MAX_ATTEMPTS_PER_EMAIL = 8;
export const MAX_ATTEMPTS_PER_IP = 30;
const WINDOW = '15 minutes';

export async function tooManyAttempts(email, ip) {
  const { rows } = await query(
    `SELECT
       count(*) FILTER (WHERE email = $1) AS by_email,
       count(*) FILTER (WHERE ip = $2) AS by_ip
     FROM login_attempts
     WHERE created_at > now() - interval '${WINDOW}'`,
    [email, ip],
  );
  const row = rows[0] || {};
  return Number(row.by_email) >= MAX_ATTEMPTS_PER_EMAIL || Number(row.by_ip) >= MAX_ATTEMPTS_PER_IP;
}

export async function recordFailure(email, ip) {
  await query('INSERT INTO login_attempts (email, ip) VALUES ($1, $2)', [email, ip]);
}

export async function clearFailures(email) {
  await query('DELETE FROM login_attempts WHERE email = $1', [email]);
}

export function clientIp(req) {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim().slice(0, 60);
  return (req.headers.get('x-real-ip') || 'inconnue').slice(0, 60);
}
