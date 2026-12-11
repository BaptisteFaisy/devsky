import { NextResponse } from 'next/server';
import {
  accountFromEnvRequest,
  applyRegistryPreset,
  resolveEnvironment,
  serializeEnvironment,
} from '../../../../../../lib/environments.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const NO_STORE = { 'Cache-Control': 'private, no-store' };

/** POST /environments/{ref}/registries/{npm|pip|uv|docker} — préréglages registres privés. */
export async function POST(req, { params }) {
  try {
    const { ref, kind } = await params;
    const user = await accountFromEnvRequest(req);
    if (!user) return NextResponse.json({ error: 'Connectez-vous pour gérer vos environnements.' }, { status: 401, headers: NO_STORE });
    const env = await resolveEnvironment(user.id, ref);
    if (!env) return NextResponse.json({ error: 'Environnement introuvable.' }, { status: 404, headers: NO_STORE });
    const body = await req.json().catch(() => ({}));
    const updated = await applyRegistryPreset(env, decodeURIComponent(kind), body);
    return NextResponse.json({ environment: await serializeEnvironment(user.id, updated) }, { headers: NO_STORE });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Registre impossible à configurer.' }, { status: 400, headers: NO_STORE });
  }
}
