import { NextResponse } from 'next/server';
import { query } from '../../../../lib/db.js';
import {
  accountFromEnvRequest,
  assertEnvNameFree,
  resolveEnvironment,
  serializeEnvironment,
  updateEnvironmentSettings,
} from '../../../../lib/environments.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'private, no-store' };

async function load(req, ref) {
  const user = await accountFromEnvRequest(req);
  if (!user) return { status: 401, body: { error: 'Connectez-vous pour gérer vos environnements.' } };
  const env = await resolveEnvironment(user.id, ref);
  if (!env) return { status: 404, body: { error: 'Environnement introuvable.' } };
  return { user, env };
}

/** Détail d’un environnement (valeurs de secrets jamais renvoyées). */
export async function GET(req, { params }) {
  try {
    const { user, env, status, body } = await load(req, (await params).ref);
    if (!env) return NextResponse.json(body, { status, headers: NO_STORE });
    return NextResponse.json({ environment: await serializeEnvironment(user.id, env) }, { headers: NO_STORE });
  } catch (e) {
    console.error('[env:get]', e.message);
    return NextResponse.json({ error: e.message || 'Environnement indisponible.' }, { status: 500, headers: NO_STORE });
  }
}

/** Renomme, bascule les sections, choisit le profil IA / la politique réseau. */
export async function PUT(req, { params }) {
  try {
    const { user, env, status, body } = await load(req, (await params).ref);
    if (!env) return NextResponse.json(body, { status, headers: NO_STORE });
    const patch = await req.json().catch(() => ({}));
    if (patch.name !== undefined) await assertEnvNameFree(user.id, String(patch.name).trim().toLowerCase(), env.id);
    const updated = await updateEnvironmentSettings(env, patch);
    return NextResponse.json({ environment: await serializeEnvironment(user.id, updated) }, { headers: NO_STORE });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Modification impossible.' }, { status: 400, headers: NO_STORE });
  }
}

/** Suppression douce : les VMs épinglées continuent, plus aucun nouveau départ. */
export async function DELETE(req, { params }) {
  try {
    const { user, env, status, body } = await load(req, (await params).ref);
    if (!env) return NextResponse.json(body, { status, headers: NO_STORE });
    if (env.is_default) {
      return NextResponse.json(
        { error: 'Cet environnement est celui par défaut : choisissez-en un autre par défaut avant de le supprimer.' },
        { status: 400, headers: NO_STORE },
      );
    }
    await query('UPDATE environments SET deleted_at = now(), updated_at = now() WHERE id = $1', [env.id]);
    return NextResponse.json({ ok: true, deleted: env.name }, { headers: NO_STORE });
  } catch (e) {
    console.error('[env:delete]', e.message);
    return NextResponse.json({ error: e.message || 'Suppression impossible.' }, { status: 500, headers: NO_STORE });
  }
}
