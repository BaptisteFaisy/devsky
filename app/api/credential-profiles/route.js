import { NextResponse } from 'next/server';
import { ensureSchema, query } from '../../../lib/db.js';
import { accountFromEnvRequest, listCredentialProfiles } from '../../../lib/environments.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const NO_STORE = { 'Cache-Control': 'private, no-store' };

export async function GET(req) {
  const user = await accountFromEnvRequest(req);
  if (!user) return NextResponse.json({ error: 'Connectez-vous pour gérer vos profils.' }, { status: 401, headers: NO_STORE });
  try {
    return NextResponse.json({ profiles: await listCredentialProfiles(user.id) }, { headers: NO_STORE });
  } catch (e) {
    console.error('[env:profiles]', e.message);
    return NextResponse.json({ error: 'Profils indisponibles.' }, { status: 500, headers: NO_STORE });
  }
}

/** POST {name, isDefault} — jeu nommé de clés API injecté selon le profil de l’env. */
export async function POST(req) {
  const user = await accountFromEnvRequest(req);
  if (!user) return NextResponse.json({ error: 'Connectez-vous pour gérer vos profils.' }, { status: 401, headers: NO_STORE });
  try {
    await ensureSchema();
    const body = await req.json().catch(() => ({}));
    const name = String(body.name || '').trim().slice(0, 100);
    if (!name) return NextResponse.json({ error: 'Nom de profil requis.' }, { status: 400, headers: NO_STORE });
    const { rows: existing } = await query(
      'SELECT id FROM credential_profiles WHERE user_id = $1 AND lower(name) = lower($2) AND deleted_at IS NULL',
      [user.id, name],
    );
    if (existing[0]) return NextResponse.json({ error: `Un profil « ${name} » existe déjà.` }, { status: 400, headers: NO_STORE });
    if (body.isDefault) {
      await query('UPDATE credential_profiles SET is_default = false WHERE user_id = $1 AND deleted_at IS NULL', [user.id]);
    }
    const { rows } = await query(
      'INSERT INTO credential_profiles (user_id, name, is_default) VALUES ($1, $2, $3) RETURNING id, name, is_default, created_at',
      [user.id, name, Boolean(body.isDefault)],
    );
    return NextResponse.json({ profile: { ...rows[0], vars: [] } }, { status: 201, headers: NO_STORE });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Création impossible.' }, { status: 400, headers: NO_STORE });
  }
}
