import { NextResponse } from 'next/server';
import { currentUser } from '../../../../lib/auth.js';
import { ensureSchema } from '../../../../lib/db.js';
import {
  accountBalance,
  blockUsd,
  chargeVmStart,
  isFreeAccount,
  markSavedResumed,
  settleBilling,
  BLOCK_SECONDS,
} from '../../../../lib/credit.js';
import { bearerToken, verifyCliToken } from '../../../../lib/cli-auth.js';
import { restoreVm, setVmPassword, snapshotVm, terminalUrl } from '../../../../lib/devsky.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
/* Copie du disque + démarrage de la VM : jusqu'à une minute. */
export const maxDuration = 60;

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
    console.error('[compte:vm:restore:session]', e.message);
  }
  return user ? { ...user, viaCli: false } : null;
}

/**
 * Restaure la snapshot d'un compte dans une VM neuve du pool chaud.
 * Le premier bloc de 30 min est débité comme un démarrage normal.
 */
export async function POST(req) {
  let user;
  try {
    user = await accountFromRequest(req);
  } catch (e) {
    console.error('[cli:restore:session]', e.message);
    return NextResponse.json({ error: 'Compte indisponible pour le moment.' }, { status: 503 });
  }
  if (!user) {
    return NextResponse.json(
      { error: 'Connectez-vous pour restaurer une snapshot, ou relance « devsky login ».' },
      { status: 401 },
    );
  }

  try {
    await settleBilling(user.id);

    const body = await req.json().catch(() => ({}));
    const requested = ['debian', 'alpine'].includes(body.os)
      ? body.os
      : user.os === 'alpine'
        ? 'alpine'
        : 'debian';
    const snapshot = String(body.snapshot || '').trim();
    if (snapshot && !/^snap-[A-Za-z0-9]+$/.test(snapshot)) {
      return NextResponse.json({ error: 'Snapshot invalide.' }, { status: 400 });
    }

    const cost = blockUsd();
    /* Compte créé avant la fin de l'offre : pas de vérification de solde ni de débit. */
    const free = await isFreeAccount(user.id);
    const balance = await accountBalance(user.id);
    if (!free && balance < cost) {
      return NextResponse.json(
        {
          error: `Solde insuffisant : ${balance.toFixed(2)} $, une restauration coûte ${cost.toFixed(2)} $. Recharge sur /compte.`,
          balance_usd: balance,
          cost_usd: cost,
        },
        { status: 402 },
      );
    }

    const started = await restoreVm(String(user.id), snapshot, requested);
    const charged = await chargeVmStart({
      userId: user.id,
      name: started.name,
      reference: `vm-start:${started.name}:${Date.now()}`,
      usd: cost,
      billedUntil: new Date(Date.now() + BLOCK_SECONDS * 1000),
      os: started.os || requested,
    });
    if (!charged.ok) {
      /* La VM restaurée garde les données : on les re-sauvegarde avant de rendre la machine. */
      await snapshotVm(started.name, String(user.id)).catch((e) =>
        console.error('[cli:restore:rollback]', e.message),
      );
      return NextResponse.json(
        {
          error: `Solde insuffisant : ${(charged.balanceUsd || 0).toFixed(2)} $, une restauration coûte ${cost.toFixed(2)} $.`,
          balance_usd: charged.balanceUsd,
          cost_usd: cost,
        },
        { status: 402 },
      );
    }

    await markSavedResumed(user.id);
    const password = user.viaCli ? '' : await setVmPassword(started.name);

    console.log('[cli:restore]', {
      user: user.email,
      vm: started.name,
      os: started.os || requested,
      cost,
      free: charged.free,
      balance: charged.balanceUsd,
    });
    return NextResponse.json({
      ok: true,
      name: started.name,
      os: started.os || requested,
      ip: started.ip,
      next_charge_in: Number(started.next_charge_in || BLOCK_SECONDS),
      block_seconds: BLOCK_SECONDS,
      expires_in: Number(started.next_charge_in || BLOCK_SECONDS),
      free: charged.free,
      cost_usd: charged.free ? 0 : cost,
      balance_usd: charged.balanceUsd,
      ssh: started.ssh,
      password,
      restored: true,
      terminal: terminalUrl(started.name),
    });
  } catch (e) {
    console.error('[cli:restore]', e.message);
    return NextResponse.json({ error: e.message || 'Restauration impossible.' }, { status: 500 });
  }
}
