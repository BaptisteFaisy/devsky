-- Schéma des comptes Devsky.
-- L'application applique exactement ces instructions au premier appel (lib/db.js),
-- donc rien à lancer à la main. Ce fichier sert de référence.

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

-- Un paiement confirmé = une ligne, une seule fois par référence Solana Pay.
CREATE TABLE IF NOT EXISTS topups (
  reference  text PRIMARY KEY,
  user_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  usd        numeric(12,2) NOT NULL CHECK (usd > 0),
  currency   text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS topups_user_idx ON topups (user_id);

CREATE TABLE IF NOT EXISTS login_attempts (
  id         bigserial PRIMARY KEY,
  email      text NOT NULL,
  ip         text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS login_attempts_email_idx ON login_attempts (email, created_at);
CREATE INDEX IF NOT EXISTS login_attempts_ip_idx ON login_attempts (ip, created_at);

CREATE TABLE IF NOT EXISTS vms (
  id         bigserial PRIMARY KEY,
  user_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       text NOT NULL,
  status     text NOT NULL DEFAULT 'en cours',
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz
);
CREATE INDEX IF NOT EXISTS vms_user_idx ON vms (user_id);
ALTER TABLE vms ADD COLUMN IF NOT EXISTS expires_at timestamptz;

-- Un démarrage de VM consomme un bloc prépayé de 30 min (0,01 $ à 0,02 $/h).
CREATE TABLE IF NOT EXISTS charges (
  id         bigserial PRIMARY KEY,
  user_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reference  text NOT NULL UNIQUE,
  vm_name    text,
  usd        numeric(12,2) NOT NULL CHECK (usd > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS charges_user_idx ON charges (user_id);
