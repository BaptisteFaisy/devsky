import { NextResponse } from 'next/server';
import { currentUser } from '../../../../lib/auth.js';
import { ensureSchema, query } from '../../../../lib/db.js';
import { accountBalance, markVmSaved, markVmStopped, settleBilling } from '../../../../lib/credit.js';
import { bearerToken, verifyCliToken } from '../../../../lib/cli-auth.js';
import { stopVm } from '../../../../lib/devsky.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function accountFromRequest(req) {
  const token = bearerToken(req);
  if (token) {
    let identity = null;
    try {
      identity = verifyCliToken(token);
    } catch (e) {
      identity = null;
    }
    if (!identity) return null;
    await ensureSchema();
    const { rows } = await query('SELECT id, email FROM users WHERE email = $1', [identity.email]);
    return rows[0] || null;
  }

  let user = null;
  try {
    user = await currentUser();
  } catch (e) {
    console.error('[compte:vm:stop:session]', e.message);
  }
  return user || null;
}

/** Arrête une VM du compte. Le bloc de 30 min en cours n'est pas remboursé. */
export async function POST(req) {
  let user;
  try {
    user = await accountFromRequest(req);
  } catch (e) {
    console.error('[cli:stop:session]', e.message);
    return NextResponse.json({ error: 'Compte indisponible pour le moment.' }, { status: 503 });
  }
  if (!user) {
    return NextResponse.json(
      { error: 'Connectez-vous pour arrêter une VM, ou relance « devsky login ».' },
      { status: 401 },
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const name = String(body.name || '').trim();
    const keep = Boolean(body.keep);
    if (!/^(?:alpine-)?warm-[0-9]+$/.test(name)) {
      return NextResponse.json({ error: 'Nom de VM invalide.' }, { status: 400 });
    }

    /* Débite les blocs échus avant l'arrêt (le bloc courant reste dû). */
    await settleBilling(user.id);

    const { rows } = await query(
      `SELECT name FROM vms
        WHERE user_id = $1 AND name = $2
        ORDER BY created_at DESC
        LIMIT 1`,
      [user.id, name],
    );
    if (!rows[0]) {
      return NextResponse.json({ error: `Aucune VM ${name} pour ce compte.` }, { status: 404 });
    }

    await stopVm(name, { keep, account: user.email });
    if (keep) await markVmSaved(user.id, name);
    else await markVmStopped(user.id, name);
    console.log('[cli:stop]', { user: user.email, vm: name, keep });
    return NextResponse.json({
      ok: true,
      name,
      saved: keep,
      balance_usd: await accountBalance(user.id),
    });
  } catch (e) {
    console.error('[cli:stop]', e.message);
    return NextResponse.json({ error: e.message || 'Arrêt impossible.' }, { status: 502 });
  }
}
