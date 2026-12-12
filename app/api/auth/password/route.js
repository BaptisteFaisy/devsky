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
  currentUser,
  hashPassword,
  isPassword,
  recordFailure,
  tooManyAttempts,
} from '../../../../lib/auth.js';
import { langOf, m } from '../../../../lib/messages.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Change le mot de passe du compte connecté.
 * Le mot de passe actuel est exigé ; les autres sessions sont fermées et le
 * navigateur courant reçoit une session neuve.
 */
export async function POST(req) {
  let lang = 'fr';
  try {
    const body = await req.json().catch(() => ({}));
    lang = langOf(body.lang);

    let user = null;
    try {
      user = await currentUser();
    } catch (e) {
      console.error('[mot-de-passe:session]', e.message);
    }
    if (!user) {
      return NextResponse.json({ error: m(lang, 'accountLoginRequired') }, { status: 401 });
    }

    const current = String(body.currentPassword || '');
    const next = body.newPassword;
    if (!current) {
      return NextResponse.json({ error: m(lang, 'invalidCredentials') }, { status: 400 });
    }
    if (!isPassword(next)) {
      return NextResponse.json({ error: m(lang, 'passwordTooShort') }, { status: 400 });
    }

    await ensureSchema();
    const ip = clientIp(req);
    if (await tooManyAttempts(user.email, ip)) {
      return NextResponse.json({ error: m(lang, 'tooManyAttempts') }, { status: 429 });
    }

    const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [user.id]);
    const hash = rows[0]?.password_hash;
    if (!(await checkPassword(current, hash))) {
      await recordFailure(user.email, ip);
      return NextResponse.json({ error: m(lang, 'currentPasswordWrong') }, { status: 401 });
    }
    if (await checkPassword(next, hash)) {
      return NextResponse.json({ error: m(lang, 'passwordSame') }, { status: 400 });
    }

    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [await hashPassword(next), user.id]);
    await clearFailures(user.email);

    /* Toutes les sessions existantes tombent, y compris celle-ci ; on en rouvre une. */
    await query('DELETE FROM sessions WHERE user_id = $1', [user.id]);
    const { token, expiresAt } = await createSession(user.id);
    const jar = await cookies();
    jar.set(SESSION_COOKIE, token, cookieOptions(expiresAt));

    console.log('[compte:mot-de-passe-change]', { id: user.id });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('[compte:mot-de-passe-change]', e.message);
    return NextResponse.json({ error: m(lang, 'passwordChangeFailed') }, { status: 500 });
  }
}
