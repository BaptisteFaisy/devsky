import { NextResponse } from 'next/server';
import {
  accountFromEnvRequest,
  addEnvironmentRepo,
  resolveEnvironment,
  serializeEnvironment,
} from '../../../../../lib/environments.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const NO_STORE = { 'Cache-Control': 'private, no-store' };

/** POST {fullName, baseBranch, setupScript, setupBlocking} */
export async function POST(req, { params }) {
  try {
    const user = await accountFromEnvRequest(req);
    if (!user) return NextResponse.json({ error: 'Connectez-vous pour gérer vos environnements.' }, { status: 401, headers: NO_STORE });
    const env = await resolveEnvironment(user.id, (await params).ref);
    if (!env) return NextResponse.json({ error: 'Environnement introuvable.' }, { status: 404, headers: NO_STORE });
    const body = await req.json().catch(() => ({}));
    const updated = await addEnvironmentRepo(env, {
      fullName: body.fullName || body.repository || body.name,
      baseBranch: body.baseBranch,
      setupScript: body.setupScript,
      setupBlocking: body.setupBlocking,
    });
    return NextResponse.json({ environment: await serializeEnvironment(user.id, updated) }, { status: 201, headers: NO_STORE });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Dépôt impossible à ajouter.' }, { status: 400, headers: NO_STORE });
  }
}
