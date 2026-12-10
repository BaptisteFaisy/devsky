import { ensureSchema, query } from './db.js';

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

/** Solde et heures restantes du compte (1 h = 0,02 $). */
export async function accountSummary(userId) {
  await ensureSchema();
  /* Séquentiel volontairement : une seule connexion à la fois, y compris sur les bases locales. */
  const { rows: totals } = await query('SELECT COALESCE(sum(usd), 0) AS balance FROM topups WHERE user_id = $1', [userId]);
  const { rows: vms } = await query('SELECT name, status, created_at FROM vms WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50', [userId]);
  const balanceUsd = Number(totals[0]?.balance || 0);
  return {
    balanceUsd: Math.round(balanceUsd * 100) / 100,
    hours: Math.floor(Math.round(balanceUsd * 100) / 2),
    vms: vms.map((v) => ({ name: v.name, status: v.status, createdAt: v.created_at })),
  };
}
