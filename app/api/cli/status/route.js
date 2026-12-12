import { NextResponse } from 'next/server';
import { bearerToken, verifyCliToken } from '../../../../lib/cli-auth.js';
import { accountSummary } from '../../../../lib/credit.js';
import { ensureSchema, query } from '../../../../lib/db.js';
import { readVmSetupStatus, resolveEnvironment } from '../../../../lib/environments.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'private, no-store' };

/** Solde et VMs du compte pour `devsky status` (jeton CLI). */
export async function GET(req) {
  const token = bearerToken(req);
  if (!token) {
    return NextResponse.json({ error: 'Jeton CLI manquant.' }, { status: 401, headers: NO_STORE });
  }
  let identity;
  try {
    identity = verifyCliToken(token);
  } catch (e) {
    return NextResponse.json({ error: 'Jeton CLI invalide.' }, { status: 401, headers: NO_STORE });
  }
  if (!identity) {
    return NextResponse.json({ error: 'Jeton CLI invalide.' }, { status: 401, headers: NO_STORE });
  }
  try {
    await ensureSchema();
    const { rows } = await query('SELECT id, email FROM users WHERE email = $1', [identity.email]);
    if (!rows[0]) {
      return NextResponse.json({ error: 'Compte introuvable.' }, { status: 401, headers: NO_STORE });
    }
    const summary = await accountSummary(rows[0].id);
    /* Environnement épinglé par VM + état réel du setup (lu dans la VM
       quand elle tourne) : pending/running/done/failed par script. */
    const vms = [];
    for (const vm of summary.vms) {
      let setupByScript = null;
      if (vm.status === 'en cours') setupByScript = await readVmSetupStatus(vm.name);
      let latestVersion = null;
      if (vm.environment) {
        const env = await resolveEnvironment(rows[0].id, vm.environment).catch(() => null);
        latestVersion = env ? env.version : null;
      }
      vms.push({
        name: vm.name,
        os: vm.os,
        kind: vm.kind,
        size: vm.size,
        vcpus: vm.vcpus,
        ram_mb: vm.ramMb,
        disk_gb: vm.diskGb,
        status: vm.status,
        environment: vm.environment,
        environment_version: vm.environmentVersion,
        environment_latest_version: latestVersion,
        upgrade_available: Boolean(latestVersion && vm.environmentVersion && latestVersion > vm.environmentVersion),
        no_env: vm.noEnv,
        setup_status: (setupByScript && Object.keys(setupByScript).length)
          ? (Object.values(setupByScript).includes('failed') ? 'failed' : Object.values(setupByScript).includes('running') ? 'running' : 'done')
          : vm.setupStatus,
        setup_by_script: setupByScript,
      });
    }
    return NextResponse.json(
      {
        ok: true,
        email: rows[0].email,
        balance_usd: summary.balanceUsd,
        hours: summary.hours,
        vms: summary.vms.length,
        machines: vms,
      },
      { headers: NO_STORE },
    );
  } catch (e) {
    console.error('[cli:status]', e.message);
    return NextResponse.json({ error: 'Statut indisponible.' }, { status: 503, headers: NO_STORE });
  }
}
