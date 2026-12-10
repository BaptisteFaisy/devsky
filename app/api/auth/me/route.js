import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  SESSION_COOKIE,
  SESSION_DAYS,
  cookieOptions,
  currentUser,
  readSessionCookie,
  touchSession,
} from '../../../../lib/auth.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* Réponse propre à l'utilisateur : jamais mise en cache partagée. */
const NO_STORE = { 'Cache-Control': 'private, no-store', Vary: 'Cookie' };

/* Renouvellement glissant : sous ce reste, la session repart pour 30 jours. */
const RENEW_BEFORE_MS = 15 * 24 * 3600 * 1000;

/**
 * Session courante, lue dans le cookie `devsky_session`.
 * 200 { email } si le cookie est valide, 401 sinon.
 * La page d'accueil s'en sert pour proposer « Mon compte » au retour,
 * au lieu de redemander une connexion.
 */
export async function GET() {
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: 'Non connecté.' }, { status: 401, headers: NO_STORE });

    const expiresAt = user.session_expires_at ? new Date(user.session_expires_at) : null;
    if (expiresAt && expiresAt.getTime() - Date.now() < RENEW_BEFORE_MS) {
      const fresh = new Date(Date.now() + SESSION_DAYS * 24 * 3600 * 1000);
      const token = await readSessionCookie();
      await touchSession(token, fresh);
      const jar = await cookies();
      jar.set(SESSION_COOKIE, token, cookieOptions(fresh));
    }

    return NextResponse.json({ email: user.email }, { headers: NO_STORE });
  } catch (e) {
    console.error('[session:erreur]', e.message);
    return NextResponse.json({ error: 'Session indisponible pour le moment.' }, { status: 500, headers: NO_STORE });
  }
}
