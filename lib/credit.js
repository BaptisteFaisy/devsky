import { db, ensureSchema, query } from './db.js';
import { PRICE_PER_HOUR, isPromoAccount } from './payment.js';

/** Systèmes proposés. Toute autre valeur retombe sur Debian. */
export const OSES = ['debian', 'alpine'];
export const normalizeOs = (value) => (value === 'alpine' ? 'alpine' : 'debian');

/**
 * Deux profils, facturés au même tarif :
 * - vm : la VM complète du pool chaud (30 vCPU, 15 Go) ;
 * - ci : un sandbox éphémère 4 vCPU / 8 Go, qui ne peut démarrer que
 *   lorsqu'aucune autre VM ne tourne.
 * Le disque des deux profils est le même (200 Go, thin).
 */
export const MACHINE_KINDS = {
  vm: { id: 'vm', vcpus: 30, ramMb: 15360, diskGb: 200 },
  ci: { id: 'ci', vcpus: 4, ramMb: 8192, diskGb: 200 },
};
export const normalizeKind = (value) => (value === 'ci' ? 'ci' : 'vm');

/** Deux tailles de VM normale, facturées au même tarif que le sandbox CI. */
export const SIZES = {
  large: {
    vcpus: 30,
    ramMb: 15360,
    diskGb: 200,
    labelFr: '30 vCPU · 15 Go · 200 Go SSD',
    labelEn: '30 vCPU · 15 GB · 200 GB SSD',
  },
  small: {
    vcpus: 4,
    ramMb: 8192,
    diskGb: 200,
    labelFr: '4 vCPU · 8 Go · 200 Go SSD',
    labelEn: '4 vCPU · 8 GB · 200 GB SSD',
  },
};
export const DEFAULT_SIZE = 'large';
export const normalizeSize = (value) => (value === 'small' ? 'small' : 'large');

/** Durée d'un bloc de facturation. */
export const BLOCK_MINUTES = 30;
export const BLOCK_SECONDS = BLOCK_MINUTES * 60;

/**
 * Crédite un compte pour un paiement confirmé (Solana Pay ou carte Stripe).
 * Idempotent : la référence est clé primaire, un second appel ne crédite rien.
 * Renvoie true si le crédit vient d'être ajouté, false s'il l'était déjà.
 */
export async function creditTopup({ reference, userId, usd, currency, method }) {
  if (!userId) return false;
  const amount = Math.round(Number(usd) * 100) / 100;
  if (!Number.isFinite(amount) || amount <= 0) return false;
  await ensureSchema();
  const cur = ['SOL', 'USD', 'USDC', 'USDT'].includes(currency) ? currency : 'USDC';
  const { rowCount } = await query(
    `INSERT INTO topups (reference, user_id, usd, currency, method)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (reference) DO NOTHING`,
    [reference, userId, amount, cur, method || (cur === 'USD' ? 'stripe' : 'solana')],
  );
  return rowCount === 1;
}

const roundCents = (value) => Math.round(Number(value) * 100) / 100;

/** Prix d'un bloc de 30 min (0,01 $ au tarif de 0,02 $/h). */
export const blockUsd = () => Math.max(0.01, roundCents((PRICE_PER_HOUR * BLOCK_SECONDS) / 3600));

/** Solde du compte : crédits - blocs déjà facturés. */

/**
 * Reprend du crédit déjà versé : remboursement carte ou litige.
 * Écrit une ligne dans `charges` (vm_name porte la raison), donc le solde baisse.
 * La référence est unique : un second appel ne débite rien de plus.
 */
export async function debitCredit({ reference, userId, usd, reason }) {
  if (!userId) return false;
  const amount = roundCents(usd);
  if (!Number.isFinite(amount) || amount <= 0) return false;
  await ensureSchema();
  const { rowCount } = await query(
    `INSERT INTO charges (user_id, reference, vm_name, usd)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (reference) DO NOTHING`,
    [userId, reference, reason || null, amount],
  );
  return rowCount === 1;
}

/** Total déjà débité pour une clé de reprise (ex. `refund:ch_…`), en dollars. */
export async function debitedUsd(referencePrefix) {
  await ensureSchema();
  const { rows } = await query(
    `SELECT COALESCE(sum(usd), 0) AS debited FROM charges WHERE reference LIKE $1`,
    [`${referencePrefix}:%`],
  );
  return roundCents(rows[0]?.debited || 0);
}

/** Solde du compte : crédits - blocs déjà facturés. */
export async function accountBalance(userId) {
  await ensureSchema();
  const { rows } = await query(
    `SELECT
       COALESCE((SELECT sum(usd) FROM topups WHERE user_id = $1), 0) AS credited,
       COALESCE((SELECT sum(usd) FROM charges WHERE user_id = $1), 0) AS spent`,
    [userId],
  );
  return roundCents(Math.max(0, Number(rows[0]?.credited || 0) - Number(rows[0]?.spent || 0)));
}

/**
 * Débite les blocs de 30 min échus des VMs du compte.
 *
 * Un bloc est prépayé au démarrage ; à chaque nouvelle demi-heure, un autre
 * bloc est débité. Tant que le crédit suffit, la VM tourne sans limite de
 * durée. Quand il ne suffit plus, la VM est marquée arrêtée et son nom est
 * renvoyé dans `stopped` pour que l'appelant la remette en pause sur le R630.
 *
 * `liveNames` permet de réconcilier les baux : une VM sans bail sur le R630
 * (arrêtée hors du site) est marquée arrêtée sans nouveau débit.
 */
export async function settleBilling(userId, { liveNames = null } = {}) {
  await ensureSchema();

  /* Chemin rapide : rien d'échu (appelé toutes les 5 s par /compte). */
  if (!liveNames) {
    const { rows: due } = await query(
      `SELECT 1 FROM vms
        WHERE user_id = $1 AND status = 'en cours'
          AND (billed_until IS NULL OR billed_until <= now())
        LIMIT 1`,
      [userId],
    );
    if (!due[0]) {
      return { chargedUsd: 0, stopped: [], balanceUsd: await accountBalance(userId) };
    }
  }

  const price = blockUsd();
  const stopped = [];
  let chargedUsd = 0;

  const client = await db().connect();
  try {
    await client.query('BEGIN');
    const { rows: owners } = await client.query('SELECT id, created_at FROM users WHERE id = $1 FOR UPDATE', [userId]);
    /* Compte créé pendant l'offre : les blocs suivants ne sont pas débités. */
    const free = isPromoAccount(owners[0]?.created_at);

    const { rows: totals } = await client.query(
      `SELECT
         COALESCE((SELECT sum(usd) FROM topups WHERE user_id = $1), 0) AS credited,
         COALESCE((SELECT sum(usd) FROM charges WHERE user_id = $1), 0) AS spent`,
      [userId],
    );
    let balance = Number(totals[0]?.credited || 0) - Number(totals[0]?.spent || 0);

    const { rows: vms } = await client.query(
      `SELECT id, name, billed_until
         FROM vms
        WHERE user_id = $1 AND status = 'en cours'
        ORDER BY id
        FOR UPDATE`,
      [userId],
    );

    for (const vm of vms) {
      if (liveNames && !liveNames.has(vm.name)) {
        await client.query(
          `UPDATE vms SET status = 'arrêtée', expires_at = now() WHERE id = $1`,
          [vm.id],
        );
        stopped.push({ name: vm.name, reason: 'gone' });
        continue;
      }

      /* Ligne antérieure à la facturation récurrente : le bloc courant est
         déjà payé, on fixe simplement l'échéance suivante. */
      if (!vm.billed_until) {
        const next = new Date(Date.now() + BLOCK_SECONDS * 1000);
        await client.query('UPDATE vms SET billed_until = $2 WHERE id = $1', [vm.id, next]);
        continue;
      }

      let until = new Date(vm.billed_until);
      let guard = 0;
      while (until.getTime() <= Date.now() && guard < 48) {
        guard += 1;
        if (!free && balance + 1e-9 < price) {
          await client.query(
            `UPDATE vms SET status = 'arrêtée', expires_at = now() WHERE id = $1`,
            [vm.id],
          );
          stopped.push({ name: vm.name, reason: 'funds' });
          break;
        }
        if (!free) {
          const reference = `vm-block:${vm.id}:${until.toISOString()}`;
          const inserted = await client.query(
            `INSERT INTO charges (user_id, reference, vm_name, usd)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (reference) DO NOTHING
             RETURNING id`,
            [userId, reference, vm.name, price],
          );
          if (inserted.rowCount) {
            balance = roundCents(balance - price);
            chargedUsd = roundCents(chargedUsd + price);
          }
        }
        until = new Date(until.getTime() + BLOCK_SECONDS * 1000);
        await client.query('UPDATE vms SET billed_until = $2 WHERE id = $1', [vm.id, until]);
      }
    }

    await client.query('COMMIT');
    return { chargedUsd, stopped, balanceUsd: roundCents(Math.max(0, balance)) };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

/** Débite tous les comptes ayant une VM active (appelé par le R630). */
export async function settleAll(liveNames = null) {
  await ensureSchema();
  const { rows } = await query(
    `SELECT DISTINCT user_id FROM vms WHERE status = 'en cours' ORDER BY user_id`,
  );
  let chargedUsd = 0;
  const stopped = [];
  for (const row of rows) {
    try {
      const result = await settleBilling(row.user_id, { liveNames });
      chargedUsd = roundCents(chargedUsd + result.chargedUsd);
      stopped.push(...result.stopped);
    } catch (error) {
      console.error('[billing:compte]', { user: row.user_id, message: error.message });
    }
  }
  return { users: rows.length, chargedUsd, stopped };
}

/** Solde et machines du compte. Les blocs échus sont débités avant lecture. */
export async function accountSummary(userId) {
  await ensureSchema();
  await settleBilling(userId);
  const balanceUsd = await accountBalance(userId);
  const { rows: owners } = await query('SELECT created_at, os, size FROM users WHERE id = $1', [userId]);
  const promo = isPromoAccount(owners[0]?.created_at);
  const { rows: vms } = await query(
    `SELECT name, os, kind, size, status, created_at, billed_until,
            environment_name, environment_version, no_env, setup_status
       FROM vms
      WHERE user_id = $1 AND status IN ('en cours', 'saved')
      ORDER BY created_at DESC
      LIMIT 50`,
    [userId],
  );
  const block = promo ? 0 : blockUsd();
  const now = Date.now();
  const hours = promo ? null : Math.round((balanceUsd / PRICE_PER_HOUR) * 2) / 2;
  return {
    balanceUsd,
    hours,
    promo,
    pricePerHour: promo ? 0 : PRICE_PER_HOUR,
    os: normalizeOs(owners[0]?.os),
    size: normalizeSize(owners[0]?.size),
    blockUsd: block,
    blockMinutes: BLOCK_MINUTES,
    vms: vms.map((v) => {
      const next = v.billed_until ? new Date(v.billed_until).getTime() : now + BLOCK_SECONDS * 1000;
      const kind = normalizeKind(v.kind);
      const size = kind === 'ci' ? 'small' : normalizeSize(v.size);
      const profile = kind === 'ci' ? MACHINE_KINDS.ci : SIZES[size];
      return {
        name: v.name,
        os: normalizeOs(v.os),
        kind,
        size,
        vcpus: profile.vcpus,
        ramMb: profile.ramMb,
        diskGb: profile.diskGb,
        status: v.status,
        createdAt: v.created_at,
        billedUntil: v.billed_until,
        nextChargeIn: Math.max(0, Math.round((next - now) / 1000)),
        environment: v.environment_name || null,
        environmentVersion: v.environment_version || null,
        noEnv: Boolean(v.no_env),
        setupStatus: v.setup_status || null,
      };
    }),
  };
}

/**
 * Vrai si le compte a été créé avant la fin de l'offre : son usage n'est pas facturé.
 * Lève une erreur si la base ne répond pas (l'appelant décide du repli).
 */
export async function isFreeAccount(userId) {
  await ensureSchema();
  const { rows } = await query('SELECT created_at FROM users WHERE id = $1', [userId]);
  return isPromoAccount(rows[0]?.created_at);
}

/** VM active du compte, s'il en existe une. */
export async function activeVm(userId) {
  await ensureSchema();
  const { rows } = await query(
    `SELECT name, os, billed_until
       FROM vms
      WHERE user_id = $1 AND status = 'en cours'
      ORDER BY created_at DESC
      LIMIT 1`,
    [userId],
  );
  return rows[0] || null;
}

/**
 * Débite le premier bloc de 30 min et enregistre la VM, dans une transaction.
 * Le verrou sur users sérialise deux démarrages simultanés du même compte.
 * Renvoie { ok, reason, name, balanceUsd }.
 */
export async function chargeVmStart({ userId, name, reference, usd, billedUntil, os = 'debian', kind = 'vm', size = DEFAULT_SIZE }) {
  const amount = roundCents(usd);
  const machineKind = normalizeKind(kind);
  const machineSize = machineKind === 'ci' ? 'small' : normalizeSize(size);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('Montant de démarrage invalide.');

  const client = await db().connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]);

    const { rows } = await client.query(
      `SELECT
         COALESCE((SELECT sum(usd) FROM topups WHERE user_id = $1), 0) AS credited,
         COALESCE((SELECT sum(usd) FROM charges WHERE user_id = $1), 0) AS spent`,
      [userId],
    );
    const balance = roundCents(Math.max(0, Number(rows[0]?.credited || 0) - Number(rows[0]?.spent || 0)));
    if (balance < amount) {
      await client.query('ROLLBACK');
      return { ok: false, reason: 'funds', balanceUsd: balance };
    }

    await client.query(
      `INSERT INTO charges (user_id, reference, vm_name, usd)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (reference) DO NOTHING`,
      [userId, reference, name, amount],
    );
    await client.query(
      `INSERT INTO vms (user_id, name, os, kind, size, status, billed_until)
       VALUES ($1, $2, $3, $4, $5, 'en cours', $6)`,
      [userId, name, normalizeOs(os), machineKind, machineSize, billedUntil],
    );
    await client.query('COMMIT');
    return { ok: true, balanceUsd: roundCents(balance - amount) };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

/** Clôt la ligne de la VM courante (sans nouveau débit). */
export async function markVmStopped(userId, name) {
  await ensureSchema();
  const { rowCount } = await query(
    `UPDATE vms
        SET status = 'arrêtée', expires_at = now()
      WHERE user_id = $1 AND name = $2 AND status = 'en cours'`,
    [userId, name],
  );
  return rowCount > 0;
}

/** Conserve la ligne pour une session sauvegardée (aucun débit tant qu'elle est en pause). */
export async function markVmSaved(userId, name) {
  await ensureSchema();
  const { rowCount } = await query(
    `UPDATE vms
        SET status = 'saved', billed_until = NULL, expires_at = NULL
      WHERE user_id = $1 AND name = $2 AND status = 'en cours'`,
    [userId, name],
  );
  return rowCount > 0;
}

/** Clôt une ligne active ou sauvegardée après reprise. */
export async function markVmResumed(userId, name) {
  await ensureSchema();
  const { rowCount } = await query(
    `UPDATE vms
        SET status = 'arrêtée', expires_at = now()
      WHERE user_id = $1 AND name = $2 AND status IN ('en cours', 'saved')`,
    [userId, name],
  );
  return rowCount > 0;
}
