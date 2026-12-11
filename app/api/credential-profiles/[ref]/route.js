import { NextResponse } from 'next/server';
import { query } from '../../../../lib/db.js';
import { accountFromEnvRequest, resolveCredentialProfile } from '../../../../lib/environments.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const NO_STORE = { 'Cache-Control': 'private, no-store' };

async function load(req, ref) {
  const user = await accountFromEnvRequest(req);
  if (!user) return { status: 401, body: { error: 'Connectez-vous pour gérer vos profils.' } };
  const profile = await resolveCredentialProfile(user.id, ref);
  if (!profile) return { status: 404, body: { error: 'Profil introuvable.' } };
  return { user, profile };
}

export async function PUT(req, { params }) {
  try {
    const { user, profile, status, body } = await load(req, (await params).ref);
    if (!profile) return NextResponse.json(body, { status, headers: NO_STORE });
    const patch = await req.json().catch(() => ({}));
    if (patch.isDefault) {
      await query('UPDATE credential_profiles SET is_default = false WHERE user_id = $1 AND deleted_at IS NULL', [user.id]);
      await query('UPDATE credential_profiles SET is_default = true WHERE id = $1', [profile.id]);
    }
    if (patch.name !== undefined) {
      const name = String(patch.name || '').trim().slice(0, 100);
      if (!name) return NextResponse.json({ error: 'Nom de profil requis.' }, { status: 400, headers: NO_STORE });
      await query('UPDATE credential_profiles SET name = $1 WHERE id = $2', [name, profile.id]);
    }
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Modification impossible.' }, { status: 400, headers: NO_STORE });
  }
}

export async function DELETE(req, { params }) {
  try {
    const { profile, status, body } = await load(req, (await params).ref);
    if (!profile) return NextResponse.json(body, { status, headers: NO_STORE });
    await query('UPDATE credential_profiles SET deleted_at = now(), is_default = false WHERE id = $1', [profile.id]);
    await query('UPDATE environments SET credential_profile_id = NULL WHERE credential_profile_id = $1', [profile.id]);
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (e) {
    console.error('[env:profiles:delete]', e.message);
    return NextResponse.json({ error: 'Suppression impossible.' }, { status: 500, headers: NO_STORE });
  }
}
