import { Pool } from 'pg';

/*
 * Une seule connexion poolée par instance (Vercel réutilise le processus).
 * DATABASE_URL vient de Neon (Vercel → Marketplace → Neon).
 */
let pool;

export function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL manquant');
  if (!pool) {
    pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 30_000 });
    pool.on('error', (e) => console.error('[db:erreur]', e.message));
  }
  return pool;
}

export function query(text, params = []) {
  return db().query(text, params);
}

/*
 * Schéma créé au premier usage : idempotent, donc sûr à chaque démarrage.
 * Il est aussi écrit dans db/schema.sql pour référence.
 */
let ready;

export function ensureSchema() {
  if (!ready) {
    ready = migrate().catch((e) => {
      ready = undefined;
      throw e;
    });
  }
  return ready;
}

async function migrate() {
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id            bigserial PRIMARY KEY,
      email         text NOT NULL UNIQUE,
      password_hash text NOT NULL,
      created_at    timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash text PRIMARY KEY,
      user_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at timestamptz NOT NULL DEFAULT now(),
      expires_at timestamptz NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id);

    /* Chaque paiement confirmé, une seule fois par référence Solana Pay. */
    CREATE TABLE IF NOT EXISTS topups (
      reference  text PRIMARY KEY,
      user_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      usd        numeric(12,2) NOT NULL CHECK (usd > 0),
      currency   text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS topups_user_idx ON topups (user_id);

    /* Essais de connexion, pour limiter le bourrage d'identifiants. */
    CREATE TABLE IF NOT EXISTS login_attempts (
      id         bigserial PRIMARY KEY,
      email      text NOT NULL,
      ip         text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS login_attempts_email_idx ON login_attempts (email, created_at);
    CREATE INDEX IF NOT EXISTS login_attempts_ip_idx ON login_attempts (ip, created_at);

    /* Machines du client. Aucune n'est créée pour l'instant : l'espace les liste. */
    CREATE TABLE IF NOT EXISTS vms (
      id         bigserial PRIMARY KEY,
      user_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name       text NOT NULL,
      status     text NOT NULL DEFAULT 'en cours',
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS vms_user_idx ON vms (user_id);
  `);
}
