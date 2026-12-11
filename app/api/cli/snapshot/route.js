import { NextResponse } from 'next/server';
import { currentUser } from '../../../../lib/auth.js';
import { ensureSchema, query } from '../../../../lib/db.js';
import { accountBalance, markVmSaved, settleBilling } from '../../../../lib/credit.js';
import { bearerToken, verifyCliToken } from '../../../../lib/cli-auth.js';
import { snapshotVm } from '../../../../lib/devsky.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
/* Arrêt de la VM + copie du disque : jusqu'à une minute. */
export const maxDuration = 60;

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
    console.error('[compte:vm:snapshot:session]', e.message);
  }
  return user || null;
}

/**
 * Sauvegarde le disque de la VM, l'éteint et libère la machine.
 * Le bloc de 30 min en cours n'est pas remboursé ; aucun débit ensuite.
 */
export async function POST(req) {
  let user;
  try {
    user = await accountFromRequest(req);
  } catch (e) {
    console.error('[cli:snapshot:session]', e.message);
    return NextResponse.json({ error: 'Compte indisponible pour le moment.' }, { status: 503 });
  }
  if (!user) {
    return NextResponse.json(
      { error: 'Connectez-vous pour sauvegarder une VM, ou relance « devsky login ».' },
      { status: 401 },
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const name = String(body.name || '').trim();
    if (!/^(?:alpine-)?warm-[0-9]+$/.test(name)) {
      return NextResponse.json({ error: 'Nom de VM invalide.' }, { status: 400 });
    }

    /* Débite les blocs échus avant l'arrêt (le bloc courant reste dû). */
    await settleBilling(user.id);

    const { rows } = await query(
      `SELECT name FROM vms
        WHERE user_id = $1 AND name = $2 AND status = 'en cours'
        LIMIT 1`,
      [user.id, name],
    );
    if (!rows[0]) {
      return NextResponse.json({ error: `Aucune VM active ${name} pour ce compte.` }, { status: 404 });
    }

    const label = String(body.label || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    const saved = await snapshotVm(name, String(user.id), label);
    await markVmSaved(user.id, name);
    console.log('[cli:snapshot]', {
      user: user.email,
      vm: name,
      snapshot: saved.snapshot,
      size: saved.size_gb,
    });
    return NextResponse.json({
      ok: true,
      name,
      snapshot: saved.snapshot,
      label: saved.label || label,
      size_gb: saved.size_gb,
      saved: true,
      balance_usd: await accountBalance(user.id),
    });
  } catch (e) {
    console.error('[cli:snapshot]', e.message);
    return NextResponse.json({ error: e.message || 'Sauvegarde impossible.' }, { status: 502 });
  }
}
