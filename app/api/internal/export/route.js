import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { query } from '../../../../lib/db.js';

/*
 * Export en lecture seule, temporaire, pour la migration Vercel/Neon -> R630.
 * Protégé par la clé partagée DEVSKY_KEY (déjà présente en production et en
 * preview), comme /api/internal/billing. Pas d'écriture, pas de schéma.
 *
 *   GET ?stats=1                          -> nombre de lignes par table
 *   GET ?table=vms&offset=0&limit=500     -> lignes brutes (JSON)
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const TABLES = [
  'users',
  'sessions',
  'topups',
  'login_attempts',
  'vms',
  'charges',
  'environments',
  'env_versions',
  'env_vars',
  'env_secret_files',
  'env_repos',
  'credential_profiles',
  'credential_profile_vars',
];

/* Colonnes chiffrées : on ne renvoie jamais de clair, seulement le compte. */
const ENCRYPTED = {
  env_vars: 'value_enc',
  env_secret_files: 'contents_enc',
  credential_profile_vars: 'value_enc',
};

const ORDER = {
  env_versions: 'environment_id, version',
  env_vars: 'environment_id, key',
  env_secret_files: 'environment_id, path',
  credential_profile_vars: 'profile_id, key',
};

function authorized(req) {
  const key = process.env.DEVSKY_KEY || '';
  if (!key) return false;
  const header = req.headers.get('authorization') || '';
  const given = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : '';
  if (!given || given.length !== key.length) return false;
  return crypto.timingSafeEqual(Buffer.from(given), Buffer.from(key));
}

function integer(value, fallback, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(Math.max(Math.trunc(n), min), max);
}

export async function GET(req) {
  if (!authorized(req)) {
    return NextResponse.json({ error: 'clé invalide' }, { status: 401 });
  }

  const params = new URL(req.url).searchParams;

  try {
    if (params.get('stats') === '1') {
      const stats = {};
      for (const table of TABLES) {
        const { rows } = await query(`SELECT count(*)::bigint AS n FROM ${table}`);
        stats[table] = Number(rows[0].n);
      }
      const encrypted = {};
      for (const [table, column] of Object.entries(ENCRYPTED)) {
        const { rows } = await query(
          `SELECT count(*)::bigint AS n FROM ${table} WHERE coalesce(${column}, '') <> ''`,
        );
        encrypted[table] = Number(rows[0].n);
      }
      return NextResponse.json({ ok: true, stats, encrypted });
    }

    const table = params.get('table') || '';
    if (!TABLES.includes(table)) {
      return NextResponse.json({ error: 'table inconnue' }, { status: 400 });
    }
    const limit = integer(params.get('limit'), 500, 1, 2000);
    const offset = integer(params.get('offset'), 0, 0, Number.MAX_SAFE_INTEGER);
    const order = ORDER[table] || 'id';

    const { rows } = await query(
      `SELECT * FROM ${table} ORDER BY ${order} LIMIT $1 OFFSET $2`,
      [limit, offset],
    );
    return NextResponse.json({ ok: true, table, offset, limit, count: rows.length, rows });
  } catch (error) {
    console.error('[export]', error.message);
    return NextResponse.json({ error: error.message || 'export impossible' }, { status: 500 });
  }
}
