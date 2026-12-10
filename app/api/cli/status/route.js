import { NextResponse } from 'next/server';
import { bearerToken, verifyCliToken } from '../../../../lib/cli-auth.js';
import { accountSummary } from '../../../../lib/credit.js';
import { ensureSchema, query } from '../../../../lib/db.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'private, no-store' };

/** Solde et VMs du compte pour `devsky status` (jeton CLI). */
export async function GET(req) {
  const token = bearerToken(req);
  if (!token) {
    return NextResponse.json({ error: 'Jeton CLI manquant.' }, { status: 401, headers: NO_STORE });
  }
  let identity;
  try {
    identity = verifyCliToken(token);
  } catch (e) {
    return NextResponse.json({ error: 'Jeton CLI invalide.' }, { status: 401, headers: NO_STORE });
  }
  if (!identity) {
    return NextResponse.json({ error: 'Jeton CLI invalide.' }, { status: 401, headers: NO_STORE });
  }
  try {
    await ensureSchema();
    const { rows } = await query('SELECT id, email FROM users WHERE email = $1', [identity.email]);
    if (!rows[0]) {
      return NextResponse.json({ error: 'Compte introuvable.' }, { status: 401, headers: NO_STORE });
    }
    const summary = await accountSummary(rows[0].id);
    return NextResponse.json(
      {
        ok: true,
        email: rows[0].email,
        balance_usd: summary.balanceUsd,
        hours: summary.hours,
        vms: summary.vms.length,
      },
      { headers: NO_STORE },
    );
  } catch (e) {
    console.error('[cli:status]', e.message);
    return NextResponse.json({ error: 'Statut indisponible.' }, { status: 503, headers: NO_STORE });
  }
}
