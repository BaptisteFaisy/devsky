import { NextResponse } from 'next/server';
import {
  accountFromEnvRequest,
  deleteEnvironmentRepo,
  resolveEnvironment,
  serializeEnvironment,
} from '../../../../../../lib/environments.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const NO_STORE = { 'Cache-Control': 'private, no-store' };

export async function DELETE(req, { params }) {
  try {
    const { ref, repo } = await params;
    const user = await accountFromEnvRequest(req);
    if (!user) return NextResponse.json({ error: 'Connectez-vous pour gérer vos environnements.' }, { status: 401, headers: NO_STORE });
    const env = await resolveEnvironment(user.id, ref);
    if (!env) return NextResponse.json({ error: 'Environnement introuvable.' }, { status: 404, headers: NO_STORE });
    const updated = await deleteEnvironmentRepo(env, decodeURIComponent(repo));
    return NextResponse.json({ environment: await serializeEnvironment(user.id, updated) }, { headers: NO_STORE });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Dépôt impossible à retirer.' }, { status: 400, headers: NO_STORE });
  }
}
