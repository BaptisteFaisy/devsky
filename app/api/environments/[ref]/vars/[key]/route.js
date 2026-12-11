import { NextResponse } from 'next/server';
import {
  accountFromEnvRequest,
  deleteEnvironmentVar,
  resolveEnvironment,
  serializeEnvironment,
  setEnvironmentVar,
} from '../../../../../../lib/environments.js';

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

/** PUT /environments/{ref}/vars/{key} {value} — une sauvegarde = une version. */
export async function PUT(req, { params }) {
  try {
    const { key, ref } = await params;
    const { user, env, status, body } = await load(req, ref);
    if (!env) return NextResponse.json(body, { status, headers: NO_STORE });
    const payload = await req.json().catch(() => ({}));
    const updated = await setEnvironmentVar(env, decodeURIComponent(key), payload.value ?? '');
    return NextResponse.json({ environment: await serializeEnvironment(user.id, updated) }, { headers: NO_STORE });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Variable impossible à enregistrer.' }, { status: 400, headers: NO_STORE });
  }
}

export async function DELETE(req, { params }) {
  try {
    const { key, ref } = await params;
    const { user, env, status, body } = await load(req, ref);
    if (!env) return NextResponse.json(body, { status, headers: NO_STORE });
    const updated = await deleteEnvironmentVar(env, decodeURIComponent(key));
    return NextResponse.json({ environment: await serializeEnvironment(user.id, updated) }, { headers: NO_STORE });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Variable impossible à retirer.' }, { status: 400, headers: NO_STORE });
  }
}
