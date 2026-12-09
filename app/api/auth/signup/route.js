import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { ensureSchema, query } from '../../../../lib/db.js';
import { SESSION_COOKIE, cookieOptions, createSession, hashPassword, isEmail, isPassword, normalizeEmail } from '../../../../lib/auth.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Inscription : e-mail + mot de passe. Le crédit se fait ensuite via le paiement. */
export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = normalizeEmail(body.email);
    const password = body.password;

    if (!isEmail(email)) return NextResponse.json({ error: 'Indiquez une adresse e-mail valide.' }, { status: 400 });
    if (!isPassword(password)) return NextResponse.json({ error: 'Le mot de passe doit faire au moins 8 caractères.' }, { status: 400 });

    await ensureSchema();
    const hash = await hashPassword(password);

    let user;
    try {
      const { rows } = await query('INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email', [email, hash]);
      user = rows[0];
    } catch (e) {
      if (e.code === '23505') return NextResponse.json({ error: 'Un compte existe déjà avec cette adresse. Connectez-vous.' }, { status: 409 });
      throw e;
    }

    const { token, expiresAt } = await createSession(user.id);
    const jar = await cookies();
    jar.set(SESSION_COOKIE, token, cookieOptions(expiresAt));

    console.log('[compte:créé]', { id: user.id });
    return NextResponse.json({ ok: true, email: user.email });
  } catch (e) {
    console.error('[inscription:erreur]', e.message);
    return NextResponse.json({ error: 'Inscription impossible pour le moment. Réessayez dans un instant.' }, { status: 500 });
  }
}
