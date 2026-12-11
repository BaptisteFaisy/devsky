import { NextResponse } from 'next/server';
import { query } from '../../../../../../lib/db.js';
import { encryptSecret } from '../../../../../../lib/env-crypto.js';
import {
  accountFromEnvRequest,
  resolveCredentialProfile,
  validateVarKey,
  validateVarValue,
} from '../../../../../../lib/environments.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const NO_STORE = { 'Cache-Control': 'private, no-store' };

async function load(req, ref) {
  const user = await accountFromEnvRequest(req);
  if (!user) return { status: 401, body: { error: 'Connectez-vous pour gérer vos profils.' } };
  const profile = await resolveCredentialProfile(user.id, ref);
  if (!profile) return { status: 404, body: { error: 'Profil introuvable.' } };
  return { profile };
}

export async function PUT(req, { params }) {
  try {
    const { ref, key } = await params;
    const { profile, status, body } = await load(req, ref);
    if (!profile) return NextResponse.json(body, { status, headers: NO_STORE });
    const payload = await req.json().catch(() => ({}));
    const k = validateVarKey(decodeURIComponent(key));
    await query(
      `INSERT INTO credential_profile_vars (profile_id, key, value_enc) VALUES ($1, $2, $3)
       ON CONFLICT (profile_id, key) DO UPDATE SET value_enc = EXCLUDED.value_enc`,
      [profile.id, k, encryptSecret(validateVarValue(payload.value ?? ''))],
    );
    return NextResponse.json({ ok: true, key: k }, { headers: NO_STORE });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Variable impossible à enregistrer.' }, { status: 400, headers: NO_STORE });
  }
}

export async function DELETE(req, { params }) {
  try {
    const { ref, key } = await params;
    const { profile, status, body } = await load(req, ref);
    if (!profile) return NextResponse.json(body, { status, headers: NO_STORE });
    await query('DELETE FROM credential_profile_vars WHERE profile_id = $1 AND key = $2', [profile.id, validateVarKey(decodeURIComponent(key))]);
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Variable impossible à retirer.' }, { status: 400, headers: NO_STORE });
  }
}
