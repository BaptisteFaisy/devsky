-- Schéma des comptes Devsky.
-- L'application applique exactement ces instructions au premier appel (lib/db.js),
-- donc rien à lancer à la main. Ce fichier sert de référence.

CREATE TABLE IF NOT EXISTS users (
  id            bigserial PRIMARY KEY,
  email         text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  os            text NOT NULL DEFAULT 'debian',
  created_at    timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS os text NOT NULL DEFAULT 'debian';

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
  method     text NOT NULL DEFAULT 'solana',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS topups_user_idx ON topups (user_id);
ALTER TABLE topups ADD COLUMN IF NOT EXISTS method text NOT NULL DEFAULT 'solana';

CREATE TABLE IF NOT EXISTS login_attempts (
  id         bigserial PRIMARY KEY,
  email      text NOT NULL,
  ip         text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS login_attempts_email_idx ON login_attempts (email, created_at);
CREATE INDEX IF NOT EXISTS login_attempts_ip_idx ON login_attempts (ip, created_at);

CREATE TABLE IF NOT EXISTS vms (
  id           bigserial PRIMARY KEY,
  user_id      bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name         text NOT NULL,
  os           text NOT NULL DEFAULT 'debian',
  status       text NOT NULL DEFAULT 'en cours',
  created_at   timestamptz NOT NULL DEFAULT now(),
  expires_at   timestamptz,
  billed_until timestamptz
);
CREATE INDEX IF NOT EXISTS vms_user_idx ON vms (user_id);
ALTER TABLE vms ADD COLUMN IF NOT EXISTS os text NOT NULL DEFAULT 'debian';
ALTER TABLE vms ADD COLUMN IF NOT EXISTS expires_at timestamptz;
ALTER TABLE vms ADD COLUMN IF NOT EXISTS billed_until timestamptz;
UPDATE vms SET billed_until = now() + interval '30 minutes'
 WHERE billed_until IS NULL AND status = 'en cours';

-- Chaque bloc de 30 min d'une VM en marche débite 0,01 $ (0,02 $/h).
CREATE TABLE IF NOT EXISTS charges (
  id         bigserial PRIMARY KEY,
  user_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reference  text NOT NULL UNIQUE,
  vm_name    text,
  usd        numeric(12,2) NOT NULL CHECK (usd > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS charges_user_idx ON charges (user_id);
