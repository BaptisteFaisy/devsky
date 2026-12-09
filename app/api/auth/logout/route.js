import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { SESSION_COOKIE, destroySession, readSessionCookie } from '../../../../lib/auth.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const token = await readSessionCookie();
    if (token) await destroySession(token);
  } catch (e) {
    console.error('[deconnexion:erreur]', e.message);
  }
  const jar = await cookies();
  jar.set(SESSION_COOKIE, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 });
  return NextResponse.json({ ok: true });
}
