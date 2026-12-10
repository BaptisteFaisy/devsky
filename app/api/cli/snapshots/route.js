import { NextResponse } from 'next/server';
import { currentUser } from '../../../../lib/auth.js';
import { ensureSchema, query } from '../../../../lib/db.js';
import { bearerToken, verifyCliToken } from '../../../../lib/cli-auth.js';
import { listSnapshots } from '../../../../lib/devsky.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'private, no-store' };

/** Snapshots sauvegardées du compte (`devsky snapshots` ou espace client). */
export async function GET(req) {
  let user = null;
  const token = bearerToken(req);
  if (token) {
    let identity = null;
    try {
      identity = verifyCliToken(token);
    } catch (e) {
      return NextResponse.json({ error: 'Jeton CLI invalide.' }, { status: 401, headers: NO_STORE });
    }
    if (!identity) {
      return NextResponse.json({ error: 'Jeton CLI invalide.' }, { status: 401, headers: NO_STORE });
    }
    await ensureSchema();
    const { rows } = await query('SELECT id, email FROM users WHERE email = $1', [identity.email]);
    user = rows[0] || null;
  } else {
    try {
      user = await currentUser();
    } catch (e) {
      console.error('[cli:snapshots:session]', e.message);
    }
  }
  if (!user) {
    return NextResponse.json({ error: 'Connectez-vous pour voir vos snapshots.' }, { status: 401, headers: NO_STORE });
  }

  try {
    const data = await listSnapshots(String(user.id));
    return NextResponse.json({ ok: true, snapshots: data.snapshots || [] }, { headers: NO_STORE });
  } catch (e) {
    console.error('[cli:snapshots]', e.message);
    return NextResponse.json({ error: e.message || 'Snapshots indisponibles.' }, { status: 502, headers: NO_STORE });
  }
}
