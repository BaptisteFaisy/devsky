import { NextResponse } from 'next/server';
import {
  accountFromEnvRequest,
  deleteEnvironmentSecretFile,
  resolveEnvironment,
  serializeEnvironment,
  setEnvironmentSecretFile,
} from '../../../../../lib/environments.js';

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

/** PUT {path, contents} — secrets chiffrés, chemin relatif à $HOME dans la VM. */
export async function PUT(req, { params }) {
  try {
    const { user, env, status, body } = await load(req, (await params).ref);
    if (!env) return NextResponse.json(body, { status, headers: NO_STORE });
    const payload = await req.json().catch(() => ({}));
    const updated = await setEnvironmentSecretFile(env, payload.path, payload.contents ?? '');
    return NextResponse.json({ environment: await serializeEnvironment(user.id, updated) }, { headers: NO_STORE });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Fichier secret impossible à enregistrer.' }, { status: 400, headers: NO_STORE });
  }
}

/** DELETE ?path=backend/.env */
export async function DELETE(req, { params }) {
  try {
    const { user, env, status, body } = await load(req, (await params).ref);
    if (!env) return NextResponse.json(body, { status, headers: NO_STORE });
    const path = new URL(req.url).searchParams.get('path') || '';
    const updated = await deleteEnvironmentSecretFile(env, path);
    return NextResponse.json({ environment: await serializeEnvironment(user.id, updated) }, { headers: NO_STORE });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Fichier secret impossible à retirer.' }, { status: 400, headers: NO_STORE });
  }
}
