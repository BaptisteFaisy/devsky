import { Pool } from 'pg';

/*
 * Une seule connexion poolée par instance (Vercel réutilise le processus).
 * DATABASE_URL vient de Neon (Vercel → Marketplace → Neon).
 */
let pool;

/*
 * Neon installé depuis Vercel nomme la variable selon le préfixe choisi :
 * DATABASE_URL (préfixe DATABASE), POSTGRES_URL ou NEON_DATABASE_URL.
 * On accepte les trois pour ne pas dépendre du formulaire d'installation.
 */
const URL_VARS = ['DATABASE_URL', 'POSTGRES_URL', 'NEON_DATABASE_URL', 'DATABASE_URL_UNPOOLED'];

function databaseUrl() {
  for (const name of URL_VARS) if (process.env[name]) return process.env[name];
  return '';
}

export function db() {
  const url = databaseUrl();
  if (!url) throw new Error('Aucune base configurée : DATABASE_URL manquant');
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
      os            text NOT NULL DEFAULT 'debian',
      size          text NOT NULL DEFAULT 'large',
      created_at    timestamptz NOT NULL DEFAULT now()
    );
    ALTER TABLE users ADD COLUMN IF NOT EXISTS os text NOT NULL DEFAULT 'debian';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS size text NOT NULL DEFAULT 'large';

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
      method     text NOT NULL DEFAULT 'solana',
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS topups_user_idx ON topups (user_id);
    ALTER TABLE topups ADD COLUMN IF NOT EXISTS method text NOT NULL DEFAULT 'solana';

    /* Essais de connexion, pour limiter le bourrage d'identifiants. */
    CREATE TABLE IF NOT EXISTS login_attempts (
      id         bigserial PRIMARY KEY,
      email      text NOT NULL,
      ip         text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS login_attempts_email_idx ON login_attempts (email, created_at);
    CREATE INDEX IF NOT EXISTS login_attempts_ip_idx ON login_attempts (ip, created_at);

    /* Machines du client. Une ligne est créée à chaque démarrage facturé. */
    CREATE TABLE IF NOT EXISTS vms (
      id           bigserial PRIMARY KEY,
      user_id      bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name         text NOT NULL,
      os           text NOT NULL DEFAULT 'debian',
      kind         text NOT NULL DEFAULT 'vm',
      size         text NOT NULL DEFAULT 'large',
      status       text NOT NULL DEFAULT 'en cours',
      created_at   timestamptz NOT NULL DEFAULT now(),
      expires_at   timestamptz,
      billed_until timestamptz
    );
    CREATE INDEX IF NOT EXISTS vms_user_idx ON vms (user_id);
    ALTER TABLE vms ADD COLUMN IF NOT EXISTS os text NOT NULL DEFAULT 'debian';
    ALTER TABLE vms ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'vm';
    ALTER TABLE vms ADD COLUMN IF NOT EXISTS size text NOT NULL DEFAULT 'large';
    ALTER TABLE vms ADD COLUMN IF NOT EXISTS expires_at timestamptz;
    /* Facturation récurrente : prochaine échéance de bloc de 30 min. */
    ALTER TABLE vms ADD COLUMN IF NOT EXISTS billed_until timestamptz;
    UPDATE vms SET billed_until = now() + interval '30 minutes'
     WHERE billed_until IS NULL AND status = 'en cours';

    /* Débits du crédit : un bloc de 30 min par VM, reconduit tant qu'elle tourne. */
    CREATE TABLE IF NOT EXISTS charges (
      id         bigserial PRIMARY KEY,
      user_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reference  text NOT NULL UNIQUE,
      vm_name    text,
      usd        numeric(12,2) NOT NULL CHECK (usd > 0),
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS charges_user_idx ON charges (user_id);

    /* Environnements de démarrage (« ce qu'une nouvelle VM reçoit »). */
    CREATE TABLE IF NOT EXISTS environments (
      id                  bigserial PRIMARY KEY,
      user_id             bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name                text NOT NULL,
      description         text NOT NULL DEFAULT '',
      is_default          boolean NOT NULL DEFAULT false,
      safe_for_third_parties boolean NOT NULL DEFAULT true,
      pass_github         boolean NOT NULL DEFAULT true,
      pass_secrets        boolean NOT NULL DEFAULT true,
      pass_boat_credentials boolean NOT NULL DEFAULT true,
      pass_agents_credentials boolean NOT NULL DEFAULT true,
      proxy_ai_credentials boolean NOT NULL DEFAULT false,
      credential_profile_id bigint,
      network             jsonb,
      version             integer NOT NULL DEFAULT 1,
      created_at          timestamptz NOT NULL DEFAULT now(),
      updated_at          timestamptz NOT NULL DEFAULT now(),
      deleted_at          timestamptz
    );
    CREATE INDEX IF NOT EXISTS environments_user_idx ON environments (user_id);

    CREATE TABLE IF NOT EXISTS env_versions (
      environment_id bigint NOT NULL REFERENCES environments(id) ON DELETE CASCADE,
      version        integer NOT NULL,
      note           text NOT NULL DEFAULT '',
      snapshot       jsonb,
      created_at     timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (environment_id, version)
    );
    ALTER TABLE env_versions ADD COLUMN IF NOT EXISTS snapshot jsonb;

    /* Variables d'environnement (valeur chiffrée, jamais renvoyée en clair par l'API). */
    CREATE TABLE IF NOT EXISTS env_vars (
      environment_id bigint NOT NULL REFERENCES environments(id) ON DELETE CASCADE,
      key            text NOT NULL,
      value_enc      text NOT NULL DEFAULT '',
      PRIMARY KEY (environment_id, key)
    );

    /* Fichiers secrets relatifs à $HOME dans la VM (contenu chiffré). */
    CREATE TABLE IF NOT EXISTS env_secret_files (
      environment_id bigint NOT NULL REFERENCES environments(id) ON DELETE CASCADE,
      path           text NOT NULL,
      contents_enc   text NOT NULL DEFAULT '',
      PRIMARY KEY (environment_id, path)
    );

    /* Dépôts GitHub clonés à chaque démarrage, avec leur script de setup. */
    CREATE TABLE IF NOT EXISTS env_repos (
      id              bigserial PRIMARY KEY,
      environment_id  bigint NOT NULL REFERENCES environments(id) ON DELETE CASCADE,
      full_name       text NOT NULL,
      base_branch     text NOT NULL DEFAULT 'main',
      setup_script    text NOT NULL DEFAULT '',
      setup_blocking  boolean NOT NULL DEFAULT false,
      created_at      timestamptz NOT NULL DEFAULT now(),
      UNIQUE (environment_id, full_name)
    );

    /* Profils de credentials IA : jeux nommés de variables (clés API). */
    CREATE TABLE IF NOT EXISTS credential_profiles (
      id         bigserial PRIMARY KEY,
      user_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name       text NOT NULL,
      is_default boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now(),
      deleted_at timestamptz
    );
    CREATE INDEX IF NOT EXISTS credential_profiles_user_idx ON credential_profiles (user_id);

    CREATE TABLE IF NOT EXISTS credential_profile_vars (
      profile_id bigint NOT NULL REFERENCES credential_profiles(id) ON DELETE CASCADE,
      key        text NOT NULL,
      value_enc  text NOT NULL DEFAULT '',
      PRIMARY KEY (profile_id, key)
    );

    /* VM : environnement épinglé, version, --no-env et suivi du setup. */
    ALTER TABLE vms ADD COLUMN IF NOT EXISTS environment_id bigint REFERENCES environments(id);
    ALTER TABLE vms ADD COLUMN IF NOT EXISTS environment_name text;
    ALTER TABLE vms ADD COLUMN IF NOT EXISTS environment_version integer;
    ALTER TABLE vms ADD COLUMN IF NOT EXISTS no_env boolean NOT NULL DEFAULT false;
    ALTER TABLE vms ADD COLUMN IF NOT EXISTS setup_status text;
    ALTER TABLE vms ADD COLUMN IF NOT EXISTS setup_error text;
    ALTER TABLE vms ADD COLUMN IF NOT EXISTS setup_script_enc text;
  `);
}
