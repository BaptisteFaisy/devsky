import { NextResponse } from 'next/server';
import {
  accountFromEnvRequest,
  createEnvironment,
  listEnvironments,
  serializeEnvironment,
} from '../../../lib/environments.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'private, no-store' };

async function account(req) {
  const user = await accountFromEnvRequest(req);
  if (!user) {
    return { error: NextResponse.json({ error: 'Connectez-vous pour gérer vos environnements.' }, { status: 401, headers: NO_STORE }) };
  }
  return { user };
}

/** Liste des environnements du compte (« base » est créé au premier accès). */
export async function GET(req) {
  const { user, error } = await account(req);
  if (error) return error;
  try {
    const envs = await listEnvironments(user.id);
    const out = [];
    for (const env of envs) out.push(await serializeEnvironment(user.id, env));
    return NextResponse.json({ environments: out }, { headers: NO_STORE });
  } catch (e) {
    console.error('[env:list]', e.message);
    return NextResponse.json({ error: e.message || 'Environnements indisponibles.' }, { status: 500, headers: NO_STORE });
  }
}

/**
 * Crée un environnement. Comme chez Boat, il démarre « safe for third
 * parties » sauf demande explicite safeForThirdParties:false.
 */
export async function POST(req) {
  const { user, error } = await account(req);
  if (error) return error;
  try {
    const body = await req.json().catch(() => ({}));
    const env = await createEnvironment(user.id, {
      name: body.name,
      description: body.description,
      safeForThirdParties: body.safeForThirdParties,
    });
    return NextResponse.json({ environment: await serializeEnvironment(user.id, env) }, { status: 201, headers: NO_STORE });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Création impossible.' }, { status: 400, headers: NO_STORE });
  }
}
