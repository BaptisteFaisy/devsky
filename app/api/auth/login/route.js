import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { ensureSchema, query } from '../../../../lib/db.js';
import {
  SESSION_COOKIE,
  checkPassword,
  clearFailures,
  clientIp,
  cookieOptions,
  createSession,
  isEmail,
  normalizeEmail,
  recordFailure,
  tooManyAttempts,
} from '../../../../lib/auth.js';
import { langOf, m } from '../../../../lib/messages.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Connexion : e-mail + mot de passe, avec limite d'essais par e-mail et par IP. */
export async function POST(req) {
  let lang = 'fr';
  try {
    const body = await req.json().catch(() => ({}));
    lang = langOf(body.lang);
    const email = normalizeEmail(body.email);
    const password = String(body.password || '');
    if (!isEmail(email) || !password) {
      return NextResponse.json({ error: m(lang, 'invalidCredentials') }, { status: 401 });
    }

    await ensureSchema();
    const ip = clientIp(req);

    if (await tooManyAttempts(email, ip)) {
      return NextResponse.json({ error: m(lang, 'tooManyAttempts') }, { status: 429 });
    }

    const { rows } = await query('SELECT id, email, password_hash FROM users WHERE email = $1', [email]);
    const user = rows[0];
    const ok = await checkPassword(password, user?.password_hash);
    if (!ok) {
      await recordFailure(email, ip);
      return NextResponse.json({ error: m(lang, 'invalidCredentials') }, { status: 401 });
    }

    await clearFailures(email);
    const { token, expiresAt } = await createSession(user.id);
    const jar = await cookies();
    jar.set(SESSION_COOKIE, token, cookieOptions(expiresAt));

    return NextResponse.json({ ok: true, email: user.email });
  } catch (e) {
    console.error('[connexion:erreur]', e.message);
    return NextResponse.json({ error: m(lang, 'loginFailed') }, { status: 500 });
  }
}
