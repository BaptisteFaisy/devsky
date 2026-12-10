import { NextResponse } from 'next/server';
import { currentUser } from '../../../lib/auth.js';
import { accountSummary } from '../../../lib/credit.js';
import { langOf, m } from '../../../lib/messages.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* Données du compte : jamais mises en cache partagée. */
const NO_STORE = { 'Cache-Control': 'private, no-store', Vary: 'Cookie' };

/** Espace client : solde, heures restantes, VMs en cours. */
export async function GET(req) {
  const lang = langOf(new URL(req.url).searchParams.get('lang'));
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: m(lang, 'accountLoginRequired') }, { status: 401, headers: NO_STORE });
    const summary = await accountSummary(user.id);
    return NextResponse.json({ email: user.email, ...summary }, { headers: NO_STORE });
  } catch (e) {
    console.error('[compte:erreur]', e.message);
    return NextResponse.json({ error: m(lang, 'accountUnavailable') }, { status: 500, headers: NO_STORE });
  }
}
