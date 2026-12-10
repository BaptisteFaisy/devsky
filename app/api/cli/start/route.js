import { NextResponse } from 'next/server';
import { ensureSchema, query } from '../../../../lib/db.js';
import { accountBalance, activeVm, chargeVmStart, markVmStopped } from '../../../../lib/credit.js';
import { bearerToken, verifyCliToken } from '../../../../lib/cli-auth.js';
import { listVms, startVm, stopVm } from '../../../../lib/devsky.js';
import { PRICE_PER_HOUR } from '../../../../lib/payment.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const roundCents = (value) => Math.round(Number(value) * 100) / 100;

async function accountFromRequest(req) {
  const identity = verifyCliToken(bearerToken(req));
  if (!identity) return null;
  await ensureSchema();
  const { rows } = await query('SELECT id, email FROM users WHERE email = $1', [identity.email]);
  return rows[0] || null;
}

/**
 * Démarre une VM du pool chaud pour le compte du jeton CLI.
 * Le prix est prépayé pour la durée du bail R630 (30 min par défaut) :
 * l'arrêt ne rembourse pas le temps non utilisé, mais ne débite rien de plus.
 */
export async function POST(req) {
  let user;
  try {
    user = await accountFromRequest(req);
  } catch (e) {
    console.error('[cli:start:session]', e.message);
    return NextResponse.json({ error: 'Compte indisponible pour le moment.' }, { status: 503 });
  }
  if (!user) return NextResponse.json({ error: 'Jeton CLI invalide. Relance « devsky login ».' }, { status: 401 });

  try {
    const current = await activeVm(user.id);
    if (current) {
      /* Si le bail a expiré côté R630, la ligne locale ne doit pas bloquer un nouveau départ. */
      const pool = await listVms();
      const live = (pool.vms || []).find((vm) => vm.name === current.name);
      if (live?.state === 'running') {
        return NextResponse.json(
          { error: `La VM ${current.name} est déjà démarrée. Arrête-la avec « devsky stop ».`, name: current.name },
          { status: 409 },
        );
      }
      await markVmStopped(user.id, current.name);
    }

    const pool = await listVms();
    const expiresIn = Number(pool.ttl || 1800);
    const cost = Math.max(0.01, roundCents((PRICE_PER_HOUR * expiresIn) / 3600));
    const balance = await accountBalance(user.id);
    if (balance < cost) {
      return NextResponse.json(
        {
          error: `Solde insuffisant : ${balance.toFixed(2)} $, un démarrage coûte ${cost.toFixed(2)} $. Recharge sur /compte.`,
          balance_usd: balance,
          cost_usd: cost,
        },
        { status: 402 },
      );
    }

    const candidates = (pool.vms || []).filter((vm) => vm.state === 'paused' && !vm.lease).slice(0, 2);
    if (candidates.length === 0) {
      return NextResponse.json({ error: 'Aucune VM prête pour le moment. Réessaie dans un instant.' }, { status: 503 });
    }

    let started = null;
    let lastError = null;
    for (const candidate of candidates) {
      try {
        started = await startVm(candidate.name);
        break;
      } catch (e) {
        lastError = e;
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
      expiresAt: new Date(Date.now() + Number(started.expires_in || expiresIn) * 1000),
    });
    if (!charged.ok) {
      await stopVm(started.started).catch((e) => console.error('[cli:start:rollback]', e.message));
      if (charged.reason === 'active') {
        return NextResponse.json(
          { error: `La VM ${charged.name} est déjà démarrée.`, name: charged.name },
          { status: 409 },
        );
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

    console.log('[cli:start]', { user: user.email, vm: started.started, cost, balance: charged.balanceUsd });
    return NextResponse.json({
      ok: true,
      name: started.started,
      ip: started.ip,
      expires_in: Number(started.expires_in || expiresIn),
      cost_usd: cost,
      balance_usd: charged.balanceUsd,
      ssh: started.ssh,
    });
  } catch (e) {
    console.error('[cli:start]', e.message);
    return NextResponse.json({ error: e.message || 'Démarrage impossible.' }, { status: 500 });
  }
}
