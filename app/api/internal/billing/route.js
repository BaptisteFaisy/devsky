import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { settleAll } from '../../../../lib/credit.js';
import { listVms, stopVm } from '../../../../lib/devsky.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/*
 * Facturation récurrente déclenchée par le R630 (sonde toutes les 60 s).
 * Le R630 connaît les baux actifs ; ce site tient le crédit. Chaque bloc de
 * 30 min échu est débité, et une VM dont le crédit est épuisé est remise en
 * pause sur le R630.
 *
 * Authentification : la clé partagée DEVSKY_KEY, déjà utilisée dans l'autre
 * sens par /api/cli/start pour démarrer les VMs.
 */
function authorized(req) {
  const key = process.env.DEVSKY_KEY || '';
  if (!key) return false;
  const header = req.headers.get('authorization') || '';
  const given = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : '';
  if (!given || given.length !== key.length) return false;
  return crypto.timingSafeEqual(Buffer.from(given), Buffer.from(key));
}

async function post(req) {
  if (!authorized(req)) {
    return NextResponse.json({ error: 'clé invalide' }, { status: 401 });
  }

  try {
    /* Baux réellement actifs : une VM arrêtée hors du site ne doit plus être
       facturée, même si sa ligne locale est encore « en cours ». */
    let liveNames = null;
    try {
      const pool = await listVms();
      liveNames = new Set(
        (pool.vms || [])
          .filter((vm) => vm.state === 'running' && vm.lease)
          .map((vm) => vm.name),
      );
    } catch (error) {
      console.error('[billing:pool]', error.message);
    }

    const result = await settleAll(liveNames);

    /* Crédit épuisé : la ligne est déjà arrêtée, on libère la VM du R630. */
    for (const vm of result.stopped) {
      if (vm.reason !== 'funds') continue;
      try {
        await stopVm(vm.name);
      } catch (error) {
        console.error('[billing:arrêt]', { vm: vm.name, message: error.message });
      }
    }

    if (result.chargedUsd || result.stopped.length) {
      console.log('[billing]', {
        users: result.users,
        charged: result.chargedUsd,
        stopped: result.stopped,
      });
    }
    return NextResponse.json({
      ok: true,
      users: result.users,
      charged_usd: result.chargedUsd,
      stopped: result.stopped,
      live: liveNames ? liveNames.size : null,
    });
  } catch (error) {
    console.error('[billing]', error.message);
    return NextResponse.json({ error: error.message || 'facturation impossible' }, { status: 500 });
  }
}

export async function POST(req) {
  return post(req);
}

/* Déclenchement manuel pratique : curl -X GET -H "Authorization: Bearer …" */
export async function GET(req) {
  return post(req);
}
