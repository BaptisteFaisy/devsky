import { NextResponse } from 'next/server';
import { currentUser } from '../../../../lib/auth.js';
import { ensureSchema, query } from '../../../../lib/db.js';
import { bearerToken, verifyCliToken } from '../../../../lib/cli-auth.js';
import { listSnapshots, renameSnapshot } from '../../../../lib/devsky.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'private, no-store' };

/** Compte de la requête : jeton CLI ou session du site. */
async function accountFromRequest(req) {
  const token = bearerToken(req);
  if (token) {
    let identity = null;
    try {
      identity = verifyCliToken(token);
    } catch (e) {
      identity = null;
    }
    if (!identity) return { invalidToken: true };
    await ensureSchema();
    const { rows } = await query('SELECT id, email FROM users WHERE email = $1', [identity.email]);
    return { user: rows[0] || null };
  }

  try {
    return { user: (await currentUser()) || null };
  } catch (e) {
    console.error('[cli:snapshots:session]', e.message);
    return { user: null };
  }
}

/** Snapshots sauvegardées du compte (`devsky snapshots` ou espace client). */
export async function GET(req) {
  let auth;
  try {
    auth = await accountFromRequest(req);
  } catch (e) {
    console.error('[cli:snapshots:session]', e.message);
    return NextResponse.json({ error: 'Compte indisponible pour le moment.' }, { status: 503, headers: NO_STORE });
  }
  if (auth.invalidToken) {
    return NextResponse.json({ error: 'Jeton CLI invalide.' }, { status: 401, headers: NO_STORE });
  }
  if (!auth.user) {
    return NextResponse.json({ error: 'Connectez-vous pour voir vos snapshots.' }, { status: 401, headers: NO_STORE });
  }

  try {
    const data = await listSnapshots(String(auth.user.id));
    return NextResponse.json({ ok: true, snapshots: data.snapshots || [] }, { headers: NO_STORE });
  } catch (e) {
    console.error('[cli:snapshots]', e.message);
    return NextResponse.json({ error: e.message || 'Snapshots indisponibles.' }, { status: 502, headers: NO_STORE });
  }
}

/** Renomme une snapshot du compte. */
export async function POST(req) {
  let auth;
  try {
    auth = await accountFromRequest(req);
  } catch (e) {
    console.error('[cli:snapshots:rename:session]', e.message);
    return NextResponse.json({ error: 'Compte indisponible pour le moment.' }, { status: 503, headers: NO_STORE });
  }
  if (auth.invalidToken) {
    return NextResponse.json({ error: 'Jeton CLI invalide.' }, { status: 401, headers: NO_STORE });
  }
  if (!auth.user) {
    return NextResponse.json({ error: 'Connectez-vous pour renommer une snapshot.' }, { status: 401, headers: NO_STORE });
  }

  const body = await req.json().catch(() => ({}));
  const id = String(body.id || '').trim();
  const label = String(body.label || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!/^snap-[A-Za-z0-9]+$/.test(id)) {
    return NextResponse.json({ error: 'Snapshot invalide.' }, { status: 400, headers: NO_STORE });
  }

  try {
    const data = await renameSnapshot(String(auth.user.id), id, label);
    const savedLabel = typeof data.label === 'string' ? data.label : label;
    return NextResponse.json({ ok: true, id, label: savedLabel }, { headers: NO_STORE });
  } catch (e) {
    console.error('[cli:snapshots:rename]', e.message);
    return NextResponse.json({ error: e.message || 'Renommage impossible.' }, { status: 502, headers: NO_STORE });
  }
}
