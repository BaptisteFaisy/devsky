import { NextResponse } from 'next/server';
import { currentUser } from '../../../../lib/auth.js';
import { ensureSchema, query } from '../../../../lib/db.js';
import {
  accountBalance,
  blockUsd,
  chargeVmStart,
  isFreeAccount,
  markVmResumed,
  settleBilling,
  BLOCK_SECONDS,
  MACHINE_KINDS,
  normalizeSize,
  SIZES,
} from '../../../../lib/credit.js';
import { bearerToken, verifyCliToken } from '../../../../lib/cli-auth.js';
import { listVms, setVmPassword, startSandbox, startVm, stopVm, terminalUrl } from '../../../../lib/devsky.js';
import {
  MAX_SETUP_BYTES,
  MAX_TOTAL_VAR_BYTES,
  MAX_VARS_PER_VM,
  applyEnvironmentToVm,
  buildInjection,
  defaultEnvironment,
  loadEnvironmentState,
  recordVmEnvironment,
  resolveEnvironment,
  validateVarKey,
} from '../../../../lib/environments.js';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
/* Un démarrage à froid du pool prend 20–40 s (90 s max côté R630). */
export const maxDuration = 60;

/**
 * Jeton CLI (`devsky start`) ou session du site (/compte), pour la même
 * facturation : un bloc de 30 min est débité au départ, puis à chaque demi-heure.
 */
async function accountFromRequest(req) {
  const token = bearerToken(req);
  if (token) {
    let identity = null;
    try {
      identity = verifyCliToken(token);
    } catch (e) {
      identity = null;
    }
    if (!identity) return null;
    await ensureSchema();
    const { rows } = await query('SELECT id, email, os, size FROM users WHERE email = $1', [identity.email]);
    return rows[0] ? { ...rows[0], viaCli: true } : null;
  }

  let user = null;
  try {
    user = await currentUser();
  } catch (e) {
    console.error('[compte:vm:session]', e.message);
  }
  return user ? { ...user, viaCli: false } : null;
}

/**
 * Démarre une VM du pool chaud pour le compte connecté (ou le jeton CLI).
 * Le premier bloc de 30 min est débité au démarrage, puis un bloc toutes les
 * 30 min tant que la VM tourne. L'arrêt ne rembourse pas le bloc en cours.
 */
export async function POST(req) {
  let user;
  try {
    user = await accountFromRequest(req);
  } catch (e) {
    console.error('[cli:start:session]', e.message);
    return NextResponse.json({ error: 'Compte indisponible pour le moment.' }, { status: 503 });
  }
  if (!user) {
    return NextResponse.json(
      { error: 'Connectez-vous pour démarrer une VM, ou relance « devsky login ».' },
      { status: 401 },
    );
  }

  try {
    /* Débite les blocs échus : si le crédit est vide, la VM est déjà arrêtée. */
    await settleBilling(user.id);

    const body = await req.json().catch(() => ({}));
    const kind = body.type === 'ci' ? 'ci' : 'vm';
    const requestedSize = kind === 'ci'
      ? 'small'
      : body.size === undefined || body.size === null || body.size === ''
        ? normalizeSize(user.size)
        : SIZES[body.size]
          ? body.size
          : null;
    if (!requestedSize) {
      return NextResponse.json({ error: 'Taille invalide : large ou small.' }, { status: 400 });
    }
    const profile = kind === 'ci' ? MACHINE_KINDS.ci : SIZES[requestedSize];

    /* Environnement de démarrage : validation AVANT tout débit/démarrage
       (un nom inconnu ne coûte rien, comme chez Boat). Le sandbox CI est
       volontairement nu : il ignore les environnements du compte. */
    const noEnv = kind === 'ci' ? false : Boolean(body.noEnv);
    const perSandboxVars = {};
    if (kind !== 'ci' && body.env && typeof body.env === 'object' && !Array.isArray(body.env)) {
      const entries = Object.entries(body.env);
      if (entries.length > MAX_VARS_PER_VM) {
        return NextResponse.json({ error: `Maximum ${MAX_VARS_PER_VM} variables pour cette VM.` }, { status: 400 });
      }
      let total = 0;
      for (const [k, v] of entries) {
        let key;
        try { key = validateVarKey(k); } catch (e) { return NextResponse.json({ error: e.message }, { status: 400 }); }
        total += Buffer.byteLength(String(v ?? ''), 'utf8') + key.length;
        perSandboxVars[key] = String(v ?? '');
      }
      if (total > MAX_TOTAL_VAR_BYTES) {
        return NextResponse.json({ error: 'Variables de cette VM trop volumineuses (64 Ko maximum au total).' }, { status: 400 });
      }
    }
    const perSandboxSetup = typeof body.setupScript === 'string' && body.setupScript ? body.setupScript.slice(0, MAX_SETUP_BYTES) : null;
    let namedEnv = null;
    if (kind !== 'ci' && body.environment !== undefined && body.environment !== null && body.environment !== '') {
      namedEnv = await resolveEnvironment(user.id, body.environment);
      if (!namedEnv) {
        return NextResponse.json({ error: `Environnement inconnu : ${body.environment}. Aucune VM démarrée, aucun débit.` }, { status: 400 });
      }
    }
    let requested = ['debian', 'alpine'].includes(body.os)
      ? body.os
      : user.os === 'alpine'
        ? 'alpine'
        : 'debian';
    /* Le sandbox CI utilise toujours l'image Debian du microVM. */
    if (kind === 'ci') requested = 'debian';
    const osName = requested === 'alpine' ? 'Alpine' : 'Debian';

    const pool = await listVms();
    /* Le sandbox CI réserve sa mémoire : il ne part que si le pool est vide. */
    if (kind === 'ci' && Number(pool.active || 0) > 0) {
      return NextResponse.json(
        { error: "Le sandbox CI n'est disponible que lorsqu'aucune VM ne tourne. Arrêtez votre VM d'abord." },
        { status: 409 },
      );
    }
    const cost = blockUsd();
    /* Compte créé avant la fin de l'offre : pas de vérification de solde ni de débit. */
    const free = await isFreeAccount(user.id);
    const balance = await accountBalance(user.id);
    if (!free && balance < cost) {
      return NextResponse.json(
        {
          error: `Solde insuffisant : ${balance.toFixed(2)} $, un démarrage coûte ${cost.toFixed(2)} $. Recharge sur /compte.`,
          balance_usd: balance,
          cost_usd: cost,
        },
        { status: 402 },
      );
    }

    let resumed = null;
    let started = null;
    let lastError = null;
    /* Une session sauvegardée ne concerne que les VM, jamais le sandbox CI. */
    if (kind !== 'ci') {
      const { rows: savedRows } = await query(
        `SELECT name, os, size, environment_id, environment_version, no_env FROM vms
          WHERE user_id = $1 AND status = 'saved'
          ORDER BY created_at DESC
          LIMIT 5`,
        [user.id],
      );
      for (const row of savedRows) {
        const savedOs = ['debian', 'alpine'].includes(row.os) ? row.os : requested;
        const savedSize = normalizeSize(row.size);
        if (savedSize !== requestedSize) continue;
        try {
          started = await startVm(row.name, savedOs, user.email, savedSize);
          resumed = row;
          requested = savedOs;
          break;
        } catch (e) {
          lastError = e;
        }
      }
    }

    /* Le sandbox CI est un démarrage dédié, sans pool de VMs. */
    if (!started && kind === 'ci') {
      try {
        started = await startSandbox(user.email);
      } catch (e) {
        lastError = e;
      }
    }

    if (!started && kind !== 'ci') {
      /* Pool en cold start : les slots sont éteints, pas en pause. Le R630
         les démarre à la demande ; on préfère quand même une VM en pause. */
      const candidates = (pool.vms || [])
        .filter((vm) => !String(vm.name || '').startsWith('sandbox-'))
        .filter(
          (vm) =>
            (vm.state === 'paused' || vm.state === 'shutoff') &&
            !vm.lease &&
            !vm.saved &&
            !vm.resetting &&
            vm.kind !== 'ci' &&
            vm.os === requested &&
            (Array.isArray(vm.sizes)
              ? vm.sizes
              : vm.size
                ? [normalizeSize(vm.size)]
                : ['large', 'small']
            ).includes(requestedSize),
        )
        .sort((a, b) => Number(b.state === 'paused') - Number(a.state === 'paused'))
        .slice(0, 2);
      if (candidates.length === 0) {
        return NextResponse.json(
          { error: lastError?.message || `Aucune VM ${osName} prête pour le moment. Réessaie dans un instant.` },
          { status: 503 },
        );
      }
      for (const candidate of candidates) {
        try {
          started = await startVm(candidate.name, requested, user.email, requestedSize);
          break;
        } catch (e) {
          lastError = e;
        }
      }
    }
    if (!started) {
      console.error('[cli:start:r630]', lastError?.message);
      return NextResponse.json(
        { error: lastError?.message || 'Démarrage impossible pour le moment.' },
        { status: 503 },
      );
    }

    const charged = await chargeVmStart({
      userId: user.id,
      name: started.started,
      reference: `vm-start:${started.started}:${Date.now()}`,
      usd: cost,
      billedUntil: new Date(Date.now() + BLOCK_SECONDS * 1000),
      os: requested,
      kind,
      size: requestedSize,
    });
    if (!charged.ok) {
      await stopVm(
        started.started,
        resumed ? { keep: true, account: user.email } : {},
      ).catch((e) => console.error('[cli:start:rollback]', e.message));
      return NextResponse.json(
        {
          error: `Solde insuffisant : ${(charged.balanceUsd || 0).toFixed(2)} $, un démarrage coûte ${cost.toFixed(2)} $.`,
          balance_usd: charged.balanceUsd,
          cost_usd: cost,
        },
        { status: 402 },
      );
    }

    if (resumed) await markVmResumed(user.id, resumed.name);
    /* Le sandbox CI est joint par SSH/terminal : pas de mot de passe à injecter. */
    const password = user.viaCli || kind === 'ci' ? '' : await setVmPassword(started.started);

    /* Application de l’environnement épinglé (ou choisi) à la VM démarrée.
       Un échec d’application/setup ne supprime pas la VM : il est signalé. */
    let envInfo = { environment: null, environmentVersion: null, noEnv, setupStatus: null, applied: false, warning: '' };
    if (kind !== 'ci') try {
      let envRow = namedEnv;
      let envVersion = null;
      if (!envRow && resumed?.environment_id) {
        /* Épinglé : on garde l’environnement même s’il a été supprimé depuis
           (suppression douce — les VMs épinglées continuent). */
        const { rows: pinned } = await query('SELECT id, name FROM environments WHERE id = $1', [resumed.environment_id]);
        envRow = pinned[0] || null;
        envVersion = resumed.environment_version || null;
        if (resumed.no_env && !noEnv) envInfo.noEnv = true;
      }
      if (!envRow && !noEnv) envRow = await defaultEnvironment(user.id);
      if (envRow) {
        const state = await loadEnvironmentState(envRow.id, envVersion);
        if (state) {
          const injection = await buildInjection(user.id, state, { noEnv: envInfo.noEnv, perSandboxVars });
          const result = await applyEnvironmentToVm(started.started, injection, {
            runSetup: true,
            perSandboxSetup: resumed ? null : perSandboxSetup,
            withholdCredentials: envInfo.noEnv || injection.effective.safeForThirdParties,
          });
          const hasSetup = injection.repos.some((r) => r.setupScript) || (!resumed && perSandboxSetup);
          const anyAsync = injection.repos.some((r) => r.setupScript && !r.setupBlocking) || (!resumed && perSandboxSetup);
          const setupStatus = !result.ok || result.errors > 0 ? 'failed' : anyAsync ? 'running' : hasSetup ? 'done' : null;
          await recordVmEnvironment(user.id, started.started, {
            environmentId: envRow.id,
            environmentName: envRow.name,
            environmentVersion: state.version,
            noEnv: envInfo.noEnv,
            setupStatus,
            setupError: setupStatus === 'failed' ? (result.error || `${result.errors || 0} erreur(s) d’application`) : null,
            setupScript: resumed ? null : perSandboxSetup,
          });
          envInfo = {
            environment: envRow.name,
            environmentVersion: state.version,
            noEnv: envInfo.noEnv,
            setupStatus,
            applied: result.ok,
            warning: result.warning || (result.ok ? '' : `Application de l’environnement incomplète : ${result.error || 'voir les logs serveur'}`),
          };
        }
      } else if (noEnv) {
        await recordVmEnvironment(user.id, started.started, { noEnv: true });
      }
    } catch (e) {
      console.error('[cli:start:env]', e.message);
      envInfo.warning = `Environnement non appliqué : ${e.message}`;
    }

    console.log('[cli:start]', {
      user: user.email,
      vm: started.started,
      kind,
      os: requested,
      resumed: Boolean(resumed),
      cost,
      free: charged.free,
      balance: charged.balanceUsd,
    });
    return NextResponse.json({
      ok: true,
      name: started.started,
      kind,
      size: requestedSize,
      vcpus: profile.vcpus,
      ram_mb: profile.ramMb,
      disk_gb: profile.diskGb,
      os: requested,
      ip: started.ip,
      next_charge_in: Number(started.next_charge_in || BLOCK_SECONDS),
      block_seconds: BLOCK_SECONDS,
      expires_in: Number(started.next_charge_in || BLOCK_SECONDS),
      free: charged.free,
      cost_usd: charged.free ? 0 : cost,
      balance_usd: charged.balanceUsd,
      ssh: started.ssh,
      password,
      resumed: Boolean(resumed),
      terminal: terminalUrl(started.started),
      environment: envInfo.environment,
      environment_version: envInfo.environmentVersion,
      no_env: envInfo.noEnv,
      setup_status: envInfo.setupStatus,
      environment_applied: envInfo.applied,
      ...(envInfo.warning ? { environment_warning: envInfo.warning } : {}),
    });
  } catch (e) {
    console.error('[cli:start]', e.message);
    return NextResponse.json({ error: e.message || 'Démarrage impossible.' }, { status: 500 });
  }
}
