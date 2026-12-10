import { db, ensureSchema, query } from './db.js';
import { PRICE_PER_HOUR } from './payment.js';

/**
 * Crédite un compte pour un paiement Solana Pay confirmé.
 * Idempotent : la référence est clé primaire, un second appel ne crédite rien.
 * Renvoie true si le crédit vient d'être ajouté, false s'il l'était déjà.
 */
export async function creditTopup({ reference, userId, usd, currency }) {
  if (!userId) return false;
  const amount = Math.round(Number(usd) * 100) / 100;
  if (!Number.isFinite(amount) || amount <= 0) return false;
  await ensureSchema();
  const { rowCount } = await query(
    `INSERT INTO topups (reference, user_id, usd, currency)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (reference) DO NOTHING`,
    [reference, userId, amount, currency === 'SOL' ? 'SOL' : 'USDC'],
  );
  return rowCount === 1;
}

const roundCents = (value) => Math.round(Number(value) * 100) / 100;

/** Solde du compte : crédits - démarrages déjà facturés. */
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

/** Solde et heures restantes du compte (1 h = 0,02 $, par pas d'une demi-heure). */
export async function accountSummary(userId) {
  await ensureSchema();
  const { rows } = await query(
    `SELECT
       COALESCE((SELECT sum(usd) FROM topups WHERE user_id = $1), 0) AS credited,
       COALESCE((SELECT sum(usd) FROM charges WHERE user_id = $1), 0) AS spent`,
    [userId],
  );
  const { rows: vms } = await query(
    `SELECT name, status, created_at, expires_at
       FROM vms
      WHERE user_id = $1
        AND status = 'en cours'
        AND (expires_at IS NULL OR expires_at > now())
      ORDER BY created_at DESC
      LIMIT 50`,
    [userId],
  );
  const balanceUsd = roundCents(Math.max(0, Number(rows[0]?.credited || 0) - Number(rows[0]?.spent || 0)));
  const hours = Math.round((balanceUsd / PRICE_PER_HOUR) * 2) / 2;
  return {
    balanceUsd,
    hours,
    vms: vms.map((v) => ({ name: v.name, status: v.status, createdAt: v.created_at, expiresAt: v.expires_at })),
  };
}

/** Démarrage actif non expiré, s'il existe. */
export async function activeVm(userId) {
  await ensureSchema();
  const { rows } = await query(
    `SELECT name, expires_at
       FROM vms
      WHERE user_id = $1
        AND status = 'en cours'
        AND (expires_at IS NULL OR expires_at > now())
      ORDER BY created_at DESC
      LIMIT 1`,
    [userId],
  );
  return rows[0] || null;
}

/**
 * Réserve un bloc de 30 min et enregistre la VM, dans une transaction.
 * Le verrou sur users sérialise deux démarrages simultanés du même compte.
 * Renvoie { ok, reason, name, balanceUsd }.
 */
export async function chargeVmStart({ userId, name, reference, usd, expiresAt }) {
  const amount = roundCents(usd);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('Montant de démarrage invalide.');

  const client = await db().connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]);

    const { rows: active } = await client.query(
      `SELECT name FROM vms
        WHERE user_id = $1
          AND status = 'en cours'
          AND (expires_at IS NULL OR expires_at > now())
        LIMIT 1`,
      [userId],
    );
    if (active[0]) {
      await client.query('ROLLBACK');
      return { ok: false, reason: 'active', name: active[0].name };
    }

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
      `INSERT INTO vms (user_id, name, status, expires_at)
       VALUES ($1, $2, 'en cours', $3)`,
      [userId, name, expiresAt],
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

/** Clôt la ligne de la VM courante (sans nouveau débit : le bloc est prépayé). */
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
