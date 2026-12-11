import { NextResponse } from 'next/server';
import { currentUser } from '../../../../lib/auth.js';
import { approveDevice } from '../../../../lib/devsky.js';
import { issueCliToken } from '../../../../lib/cli-auth.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Approuve un code de terminal, uniquement pour un client connecté. */
export async function POST(req) {
  let user;
  try {
    user = await currentUser();
  } catch (e) {
    console.error('[terminal:session]', e.message);
    return NextResponse.json({ error: 'Compte indisponible pour le moment.' }, { status: 503 });
  }
  if (!user) {
    return NextResponse.json({ error: 'Connectez-vous pour autoriser ce terminal.' }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    /* Jeton signé pour les routes de crédit ; le navigateur ne le reçoit jamais. */
    let siteToken = '';
    try {
      siteToken = issueCliToken(user.email);
    } catch (e) {
      console.error('[terminal:jeton]', e.message);
    }
    const result = await approveDevice(body.user_code, siteToken, user.email);
    console.log('[terminal:approuvé]', { user: user.email, code: result.userCode });
    return NextResponse.json({ ok: true, email: user.email });
  } catch (e) {
    console.error('[terminal:erreur]', e.message);
    return NextResponse.json({ error: e.message || 'Autorisation impossible.' }, { status: 400 });
  }
}
