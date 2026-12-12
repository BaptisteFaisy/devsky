import { NextResponse } from 'next/server';
import { currentUser } from '../../../lib/auth.js';
import { OSES, SIZES, accountSummary } from '../../../lib/credit.js';
import { query } from '../../../lib/db.js';
import { bearerToken, verifyCliToken } from '../../../lib/cli-auth.js';
import { listVms } from '../../../lib/devsky.js';
import { langOf, m } from '../../../lib/messages.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* Données du compte : jamais mises en cache partagée. */
const NO_STORE = { 'Cache-Control': 'private, no-store', Vary: 'Cookie' };

/** Espace client : solde, heures restantes, VMs en cours. */
export async function GET(req) {
  const lang = langOf(new URL(req.url).searchParams.get('lang'));
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: m(lang, 'accountLoginRequired') }, { status: 401, headers: NO_STORE });
    const summary = await accountSummary(user.id);

    /* Adresse IP des VMs et disponibilité du sandbox CI, lues sur le pool. */
    let pool = null;
    try {
      pool = await listVms();
      if (summary.vms.length) {
        const byName = new Map((pool.vms || []).map((vm) => [vm.name, vm]));
        summary.vms = summary.vms.map((vm) => ({ ...vm, ip: byName.get(vm.name)?.ip || null }));
      }
    } catch (e) {
      console.error('[compte:pool]', e.message);
    }
    summary.sandboxAvailable = Boolean(pool) && Number(pool.active || 0) === 0;

    return NextResponse.json({ email: user.email, ...summary }, { headers: NO_STORE });
  } catch (e) {
    console.error('[compte:erreur]', e.message);
    return NextResponse.json({ error: m(lang, 'accountUnavailable') }, { status: 500, headers: NO_STORE });
  }
}

/** Enregistre la préférence d'OS et de taille du compte. */
export async function POST(req) {
  const lang = langOf(new URL(req.url).searchParams.get('lang'));
  try {
    let user = null;
    try {
      user = await currentUser();
    } catch (e) {
      console.error('[compte:os:session]', e.message);
    }
    if (!user) {
      /* `devsky settings` peut enregistrer la préférence avec le jeton CLI. */
      const token = bearerToken(req);
      if (token) {
        try {
          const identity = verifyCliToken(token);
          const { rows } = await query('SELECT id, email FROM users WHERE email = $1', [identity.email]);
          user = rows[0] || null;
        } catch (e) {
          user = null;
        }
      }
    }
    if (!user) return NextResponse.json({ error: m(lang, 'accountLoginRequired') }, { status: 401, headers: NO_STORE });
    const body = await req.json().catch(() => ({}));
    const hasOs = body.os !== undefined;
    const hasSize = body.size !== undefined;
    if (!hasOs && !hasSize) {
      return NextResponse.json({ error: 'Renseignez os ou size.' }, { status: 400, headers: NO_STORE });
    }
    if (hasOs && !OSES.includes(body.os)) {
      return NextResponse.json({ error: 'OS invalide : debian ou alpine.' }, { status: 400, headers: NO_STORE });
    }
    if (hasSize && !SIZES[body.size]) {
      return NextResponse.json({ error: 'Taille invalide : large ou small.' }, { status: 400, headers: NO_STORE });
    }
    if (hasOs) await query('UPDATE users SET os = $1 WHERE id = $2', [body.os, user.id]);
    if (hasSize) await query('UPDATE users SET size = $1 WHERE id = $2', [body.size, user.id]);
    return NextResponse.json(
      { ok: true, ...(hasOs ? { os: body.os } : {}), ...(hasSize ? { size: body.size } : {}) },
      { headers: NO_STORE },
    );
  } catch (e) {
    console.error('[compte:os]', e.message);
    return NextResponse.json({ error: m(lang, 'accountUnavailable') }, { status: 500, headers: NO_STORE });
  }
}
