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
} from '../../../../lib/credit.js';
import { bearerToken, verifyCliToken } from '../../../../lib/cli-auth.js';
import {
  listVms,
  restoreVm,
  setVmPassword,
  snapshotVm,
  startVm,
  stopVm,
  terminalUrl,
} from '../../../../lib/devsky.js';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
/* Une reprise de snapshot copie le disque et démarre la VM. */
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
    const { rows } = await query('SELECT id, email, os FROM users WHERE email = $1', [identity.email]);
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
    let requested = ['debian', 'alpine'].includes(body.os)
      ? body.os
      : user.os === 'alpine'
        ? 'alpine'
        : 'debian';
    const osName = requested === 'alpine' ? 'Alpine' : 'Debian';

    const pool = await listVms();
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

    /* Reprend d'abord une session sauvegardée en snapshot par ce compte. */
    const { rows: savedRows } = await query(
      `SELECT name, os FROM vms
        WHERE user_id = $1 AND status = 'saved'
        ORDER BY created_at DESC
        LIMIT 5`,
      [user.id],
    );
    let resumed = null;
    let started = null;
    let lastError = null;
    for (const row of savedRows) {
      const savedOs = ['debian', 'alpine'].includes(row.os) ? row.os : requested;
      try {
        const restored = await restoreVm(String(user.id), '', savedOs);
        started = { ...restored, started: restored.name };
        resumed = row;
        requested = savedOs;
        break;
      } catch (e) {
        lastError = e;
      }
    }

    if (!started) {
      const candidates = (pool.vms || [])
        .filter((vm) => vm.state === 'paused' && !vm.lease && !vm.saved && vm.os === requested)
        .slice(0, 2);
      if (candidates.length === 0) {
        return NextResponse.json(
          { error: lastError?.message || `Aucune VM ${osName} prête pour le moment. Réessaie dans un instant.` },
          { status: 503 },
        );
      }
      for (const candidate of candidates) {
        try {
          started = await startVm(candidate.name, requested, String(user.id));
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
    });
    if (!charged.ok) {
      /* Une session restaurée garde ses données : on la re-sauvegarde. */
      if (resumed) {
        await snapshotVm(started.started, String(user.id)).catch((e) =>
          console.error('[cli:start:rollback]', e.message),
        );
      } else {
        await stopVm(started.started).catch((e) => console.error('[cli:start:rollback]', e.message));
      }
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
    const password = user.viaCli ? '' : await setVmPassword(started.started);

    console.log('[cli:start]', {
      user: user.email,
      vm: started.started,
      os: requested,
      cost,
      free: charged.free,
      balance: charged.balanceUsd,
      restored: Boolean(resumed),
    });
    return NextResponse.json({
      ok: true,
      name: started.started,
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
      restored: Boolean(resumed),
      terminal: terminalUrl(started.started),
    });
  } catch (e) {
    console.error('[cli:start]', e.message);
    return NextResponse.json({ error: e.message || 'Démarrage impossible.' }, { status: 500 });
  }
}
