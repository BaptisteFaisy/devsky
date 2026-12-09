import { NextResponse } from 'next/server';
import { currentUser } from '../../../lib/auth.js';
import { accountSummary } from '../../../lib/credit.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Espace client : solde, heures restantes, VMs en cours. */
export async function GET() {
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: 'Connectez-vous pour voir votre compte.' }, { status: 401 });
    const summary = await accountSummary(user.id);
    return NextResponse.json({ email: user.email, ...summary });
  } catch (e) {
    console.error('[compte:erreur]', e.message);
    return NextResponse.json({ error: 'Compte indisponible pour le moment.' }, { status: 500 });
  }
}
