import { NextResponse } from 'next/server';
import { currentUser } from '../../../../lib/auth.js';
import { ensureSchema, query } from '../../../../lib/db.js';
import { listVms, setVmPassword } from '../../../../lib/devsky.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Définit un nouveau mot de passe dans la VM active du compte et le renvoie.
 * Utilisé quand la VM a été démarrée ailleurs (CLI, autre session) et que le
 * mot de passe du bail n'est plus connu du navigateur.
 */
export async function POST(req) {
  let user = null;
  try {
    user = await currentUser();
  } catch (e) {
    console.error('[compte:mot-de-passe:session]', e.message);
  }
  if (!user) {
    return NextResponse.json({ error: 'Connectez-vous pour voir le mot de passe.' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const name = String(body?.name || '');
  if (!/^(?:alpine-)?warm-[0-9]+$/.test(name)) {
    return NextResponse.json({ error: 'Nom de VM invalide.' }, { status: 400 });
  }

  try {
    await ensureSchema();
    const { rows } = await query(
      `SELECT name FROM vms
        WHERE user_id = $1 AND name = $2 AND status = 'en cours'
          AND (expires_at IS NULL OR expires_at > now())
        LIMIT 1`,
      [user.id, name],
    );
    if (!rows[0]) {
      return NextResponse.json({ error: `Aucune VM active ${name} pour ce compte.` }, { status: 404 });
    }

    const pool = await listVms();
    const live = (pool.vms || []).find((vm) => vm.name === name);
    if (!live || live.state !== 'running') {
      return NextResponse.json({ error: `La VM ${name} n'est pas en marche.` }, { status: 409 });
    }

    const password = await setVmPassword(name);
    if (!password) {
      return NextResponse.json({ error: 'Mot de passe non appliqué dans la VM. Réessaie dans un instant.' }, { status: 502 });
    }

    console.log('[compte:mot-de-passe]', { user: user.email, vm: name });
    return NextResponse.json({ ok: true, name, password });
  } catch (e) {
    console.error('[compte:mot-de-passe]', e.message);
    return NextResponse.json({ error: e.message || 'Mot de passe indisponible.' }, { status: 502 });
  }
}
