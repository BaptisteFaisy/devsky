import { NextResponse } from 'next/server';
import {
  accountFromEnvRequest,
  resolveEnvironment,
  upgradeEnvironment,
} from '../../../../../lib/environments.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const NO_STORE = { 'Cache-Control': 'private, no-store' };

/**
 * POST {vmNames?: string[]} — sans liste, toutes les VMs du compte sur cet
 * environnement passent à la dernière version ; avec une liste, seulement
 * celles-ci. Les VMs sauvegardées sont épinglées et appliquées au démarrage.
 */
export async function POST(req, { params }) {
  try {
    const user = await accountFromEnvRequest(req);
    if (!user) return NextResponse.json({ error: 'Connectez-vous pour gérer vos environnements.' }, { status: 401, headers: NO_STORE });
    const env = await resolveEnvironment(user.id, (await params).ref);
    if (!env) return NextResponse.json({ error: 'Environnement introuvable.' }, { status: 404, headers: NO_STORE });
    const body = await req.json().catch(() => ({}));
    const vmNames = Array.isArray(body.vmNames) ? body.vmNames.map(String) : null;
    const result = await upgradeEnvironment(user.id, env, { vmNames });
    return NextResponse.json({ ok: true, ...result }, { headers: NO_STORE });
  } catch (e) {
    console.error('[env:upgrade]', e.message);
    return NextResponse.json({ error: e.message || 'Upgrade impossible.' }, { status: 500, headers: NO_STORE });
  }
}
