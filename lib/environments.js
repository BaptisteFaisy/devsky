import { ensureSchema, query } from './db.js';
import { encryptSecret, decryptSecret } from './env-crypto.js';
import { execVm } from './devsky.js';

/*
 * Environnements de démarrage Devsky — l'équivalent, par compte, des
 * « environments » de Boat (docs.boat.dev/environments) :
 *
 *  - un environnement = ce qu'une nouvelle VM reçoit : dépôts GitHub clonés,
 *    variables d'environnement, fichiers secrets, scripts de setup par dépôt,
 *    credentials (GitHub, Devsky, profils IA), politique réseau ;
 *  - chaque sauvegarde crée une nouvelle version ; une VM garde la version de
 *    son démarrage jusqu'à un upgrade explicite ;
 *  - « safe for third parties » : rien du compte ne passe dans la VM ;
 *  - valeurs par VM (per-sandbox) et script de setup unique par VM.
 *
 *_Write_ (dans la VM) passe par execVm (SSH depuis le R630, plafond ~60 s côté
 * hôte) : les scripts générés ici sont donc best-effort et idempotents, et
 * chaque section marque ses erreurs sans empêcher les autres.
 */

export const MAX_VARS_PER_ENV = 100;
export const MAX_VARS_PER_VM = 100;
export const MAX_TOTAL_VAR_BYTES = 64 * 1024;
export const MAX_SECRET_FILE_BYTES = 256 * 1024;
export const MAX_SETUP_BYTES = 64 * 1024;

const KEY_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
const NAME_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

/* Noms réservés : internes à la plateforme, jamais injectés depuis un secret. */
export const RESERVED_KEYS = new Set([
  'ASCII_TOKEN', 'BOAT_ID',
  'DEVSKY_ID', 'DEVSKY_VM', 'DEVSKY_TOKEN', 'DEVSKY_ENV', 'DEVSKY_ENV_VERSION',
]);

export function validateEnvName(name) {
  const n = String(name || '').trim().toLowerCase();
  if (!NAME_RE.test(n)) throw new Error('Nom d’environnement invalide : minuscules, chiffres, « - » et « _ », 64 caractères maximum.');
  return n;
}

export function validateVarKey(key) {
  const k = String(key || '').trim();
  if (!KEY_RE.test(k) || k.length > 128) throw new Error(`Clé de variable invalide : ${k || '(vide)'}.`);
  if (RESERVED_KEYS.has(k)) throw new Error(`Clé réservée par Devsky : ${k}.`);
  return k;
}

export function validateVarValue(value) {
  const v = String(value ?? '');
  if (Buffer.byteLength(v, 'utf8') > MAX_TOTAL_VAR_BYTES) throw new Error('Valeur trop volumineuse (64 Ko maximum au total).');
  return v;
}

/** Chemin relatif à $HOME dans la VM : jamais absolu, jamais d’échappée « .. ». */
export function validateSecretPath(path) {
  const p = String(path || '').trim().replace(/\\/g, '/');
  if (!p || p.startsWith('/') || p.length > 512) throw new Error('Chemin de fichier secret invalide.');
  const parts = p.split('/');
  if (parts.some((s) => s === '..' || s === '')) throw new Error('Chemin de fichier secret invalide : relatif à $HOME, sans « .. ».');
  return parts.join('/');
}

export function validateRepoFullName(fullName) {
  const n = String(fullName || '').trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/$/, '');
  if (!REPO_RE.test(n)) throw new Error('Dépôt invalide : format attendu owner/repo.');
  return n;
}

/* ------------------------------------------------------------------ */
/* Lecture / écriture des lignes                                       */
/* ------------------------------------------------------------------ */

const ENV_COLS =
  'id, user_id, name, description, is_default, safe_for_third_parties, pass_github, pass_secrets, pass_boat_credentials, pass_agents_credentials, proxy_ai_credentials, credential_profile_id, network, version, created_at, updated_at';

/** Crée l’environnement « base » (par défaut, usage propre) au premier accès. */
export async function ensureBaseEnvironment(userId) {
  await ensureSchema();
  const { rows } = await query(
    `SELECT ${ENV_COLS} FROM environments WHERE user_id = $1 AND name = 'base' AND deleted_at IS NULL`,
    [userId],
  );
  if (rows[0]) return rows[0];
  const { rows: created } = await query(
    `INSERT INTO environments (user_id, name, is_default, safe_for_third_parties)
     VALUES ($1, 'base', true, false) RETURNING ${ENV_COLS}`,
    [userId],
  );
  await snapshotEnvironment(created[0], 'création');
  return created[0];
}

export async function listEnvironments(userId) {
  await ensureBaseEnvironment(userId);
  const { rows } = await query(
    `SELECT ${ENV_COLS} FROM environments WHERE user_id = $1 AND deleted_at IS NULL ORDER BY is_default DESC, name`,
    [userId],
  );
  return rows;
}

/** Résout un environnement par id numérique ou par nom. null si absent. */
export async function resolveEnvironment(userId, ref) {
  await ensureBaseEnvironment(userId);
  const raw = String(ref ?? '').trim();
  if (!raw) return null;
  if (/^\d+$/.test(raw)) {
    const { rows } = await query(
      `SELECT ${ENV_COLS} FROM environments WHERE user_id = $1 AND id = $2 AND deleted_at IS NULL`,
      [userId, Number(raw)],
    );
    return rows[0] || null;
  }
  const { rows } = await query(
    `SELECT ${ENV_COLS} FROM environments WHERE user_id = $1 AND lower(name) = lower($2) AND deleted_at IS NULL`,
    [userId, raw],
  );
  return rows[0] || null;
}

export async function defaultEnvironment(userId) {
  const envs = await listEnvironments(userId);
  return envs.find((e) => e.is_default) || envs[0] || null;
}

/** Instantané du contenu courant pour la version courante de l’environnement. */
export async function snapshotEnvironment(env, note = '') {
  const { rows: vars } = await query('SELECT key, value_enc FROM env_vars WHERE environment_id = $1', [env.id]);
  const { rows: files } = await query('SELECT path, contents_enc FROM env_secret_files WHERE environment_id = $1', [env.id]);
  const { rows: repos } = await query(
    'SELECT full_name, base_branch, setup_script, setup_blocking FROM env_repos WHERE environment_id = $1 ORDER BY id',
    [env.id],
  );
  const snapshot = {
    settings: {
      safeForThirdParties: env.safe_for_third_parties,
      passGithub: env.pass_github,
      passSecrets: env.pass_secrets,
      passBoatCredentials: env.pass_boat_credentials,
      passAgentsCredentials: env.pass_agents_credentials,
      proxyAiCredentials: env.proxy_ai_credentials,
      credentialProfileId: env.credential_profile_id,
      network: env.network,
    },
    vars,
    files,
    repos,
  };
  await query(
    `INSERT INTO env_versions (environment_id, version, note, snapshot)
     VALUES ($1, $2, $3, $4::jsonb)
     ON CONFLICT (environment_id, version)
     DO UPDATE SET note = EXCLUDED.note, snapshot = EXCLUDED.snapshot`,
    [env.id, env.version, note, JSON.stringify(snapshot)],
  );
}

/** Toute sauvegarde de contenu crée une nouvelle version (+ son instantané). */
export async function bumpEnvironment(envId, note = '') {
  const { rows } = await query(
    `UPDATE environments SET version = version + 1, updated_at = now() WHERE id = $1 RETURNING ${ENV_COLS}`,
    [envId],
  );
  const env = rows[0];
  if (env) await snapshotEnvironment(env, note);
  return env;
}

/* ------------------------------------------------------------------ */
/* État effectif et projection publique                                */
/* ------------------------------------------------------------------ */

/**
 * Ce que la VM reçoit vraiment. « safe for third parties » ou --no-env
 * coupent tout, quelles que soient les cases des sections.
 * Le proxy de credentials IA n’existe pas côté Devsky : toujours inactif.
 */
export function effectiveOf(env, { noEnv = false } = {}) {
  const withheld = Boolean(env?.safe_for_third_parties) || Boolean(noEnv);
  const eff = withheld
    ? { github: false, secrets: false, boatCredentials: false, agentsCredentials: false }
    : {
        github: Boolean(env.pass_github),
        secrets: Boolean(env.pass_secrets),
        boatCredentials: Boolean(env.pass_boat_credentials),
        agentsCredentials: Boolean(env.pass_agents_credentials),
      };
  return {
    ...eff,
    safeForThirdParties: Boolean(env?.safe_for_third_parties),
    noEnv: Boolean(noEnv),
    proxyAiCredentials: false,
  };
}

export async function serializeEnvironment(userId, env) {
  const { rows: vars } = await query('SELECT key FROM env_vars WHERE environment_id = $1 ORDER BY key', [env.id]);
  const { rows: files } = await query('SELECT path FROM env_secret_files WHERE environment_id = $1 ORDER BY path', [env.id]);
  const { rows: repos } = await query(
    'SELECT id, full_name, base_branch, setup_script, setup_blocking FROM env_repos WHERE environment_id = $1 ORDER BY id',
    [env.id],
  );
  const { rows: versions } = await query(
    `SELECT v.version, v.note, v.created_at,
            (SELECT count(*)::int FROM vms WHERE vms.environment_id = $1 AND vms.environment_version = v.version AND vms.status IN ('en cours', 'saved')) AS sandboxes
       FROM env_versions v WHERE v.environment_id = $1 ORDER BY v.version`,
    [env.id],
  );
  const warnings = [];
  if (env.safe_for_third_parties) {
    warnings.push('safe-for-third-parties : les valeurs stockées n’atteignent aucune VM.');
  }
  if (env.proxy_ai_credentials) {
    warnings.push('proxyAiCredentials : aucun proxy de credentials sur Devsky, demandé mais inactif.');
  }
  return {
    id: env.id,
    name: env.name,
    description: env.description || '',
    isDefault: Boolean(env.is_default),
    safeForThirdParties: Boolean(env.safe_for_third_parties),
    passGithub: Boolean(env.pass_github),
    passSecrets: Boolean(env.pass_secrets),
    passBoatCredentials: Boolean(env.pass_boat_credentials),
    passAgentsCredentials: Boolean(env.pass_agents_credentials),
    proxyAiCredentials: Boolean(env.proxy_ai_credentials),
    credentialProfileId: env.credential_profile_id,
    network: env.network || null,
    version: env.version,
    vars: vars.map((r) => r.key),
    secretFiles: files.map((r) => r.path),
    repositories: repos.map((r) => ({
      id: r.id,
      fullName: r.full_name,
      baseBranch: r.base_branch,
      setupScript: r.setup_script || '',
      setupBlocking: Boolean(r.setup_blocking),
    })),
    versions: versions.map((v) => ({
      version: v.version,
      note: v.note || '',
      createdAt: v.created_at,
      sandboxes: v.sandboxes,
    })),
    effective: effectiveOf(env),
    warnings,
    createdAt: env.created_at,
    updatedAt: env.updated_at,
  };
}

/* ------------------------------------------------------------------ */
/* Profils de credentials IA                                           */
/* ------------------------------------------------------------------ */

export async function listCredentialProfiles(userId) {
  await ensureSchema();
  const { rows } = await query(
    `SELECT cp.id, cp.name, cp.is_default, cp.created_at,
            (SELECT array_agg(key ORDER BY key) FROM credential_profile_vars WHERE profile_id = cp.id) AS vars
       FROM credential_profiles cp
      WHERE cp.user_id = $1 AND cp.deleted_at IS NULL
      ORDER BY cp.is_default DESC, cp.name`,
    [userId],
  );
  return rows.map((r) => ({ id: r.id, name: r.name, isDefault: Boolean(r.is_default), vars: r.vars || [], createdAt: r.created_at }));
}

export async function resolveCredentialProfile(userId, ref) {
  const raw = String(ref ?? '').trim();
  if (!raw) return null;
  const { rows } = /^\d+$/.test(raw)
    ? await query('SELECT * FROM credential_profiles WHERE user_id = $1 AND id = $2 AND deleted_at IS NULL', [userId, Number(raw)])
    : await query('SELECT * FROM credential_profiles WHERE user_id = $1 AND lower(name) = lower($2) AND deleted_at IS NULL', [userId, raw]);
  return rows[0] || null;
}

export async function defaultCredentialProfile(userId) {
  const { rows } = await query(
    'SELECT * FROM credential_profiles WHERE user_id = $1 AND is_default AND deleted_at IS NULL LIMIT 1',
    [userId],
  );
  return rows[0] || null;
}

/* ------------------------------------------------------------------ */
/* Chargement d’un état (courant ou instantané d’une version)          */
/* ------------------------------------------------------------------ */

function decryptMap(rows, valueField) {
  const out = {};
  for (const r of rows || []) out[r.key ?? r.path] = decryptSecret(r[valueField]);
  return out;
}

/**
 * État complet d’un environnement : réglages + contenu déchiffré.
 * Avec `version`, lit l’instantané de cette version (une VM épinglée garde
 * exactement sa version) ; repli sur le contenu courant sinon.
 */
export async function loadEnvironmentState(envId, version = null) {
  const { rows: envRows } = await query(`SELECT ${ENV_COLS} FROM environments WHERE id = $1`, [envId]);
  const env = envRows[0];
  if (!env) return null;

  const useSnapshot = Number.isInteger(version) && version >= 1 && version !== env.version;
  if (useSnapshot) {
    const { rows } = await query('SELECT snapshot FROM env_versions WHERE environment_id = $1 AND version = $2', [envId, version]);
    const snap = rows[0]?.snapshot;
    if (snap) {
      return {
        env,
        version,
        settings: snap.settings,
        vars: decryptMap(snap.vars, 'value_enc'),
        files: decryptMap(snap.files, 'contents_enc'),
        repos: (snap.repos || []).map((r) => ({
          fullName: r.full_name, baseBranch: r.base_branch, setupScript: r.setup_script || '', setupBlocking: Boolean(r.setup_blocking),
        })),
      };
    }
  }

  const { rows: vars } = await query('SELECT key, value_enc FROM env_vars WHERE environment_id = $1', [envId]);
  const { rows: files } = await query('SELECT path, contents_enc FROM env_secret_files WHERE environment_id = $1', [envId]);
  const { rows: repos } = await query(
    'SELECT full_name, base_branch, setup_script, setup_blocking FROM env_repos WHERE environment_id = $1 ORDER BY id',
    [envId],
  );
  return {
    env,
    version: env.version,
    settings: {
      safeForThirdParties: env.safe_for_third_parties,
      passGithub: env.pass_github,
      passSecrets: env.pass_secrets,
      passBoatCredentials: env.pass_boat_credentials,
      passAgentsCredentials: env.pass_agents_credentials,
      proxyAiCredentials: env.proxy_ai_credentials,
      credentialProfileId: env.credential_profile_id,
      network: env.network,
    },
    vars: decryptMap(vars, 'value_enc'),
    files: decryptMap(files, 'contents_enc'),
    repos: repos.map((r) => ({
      fullName: r.full_name, baseBranch: r.base_branch, setupScript: r.setup_script || '', setupBlocking: Boolean(r.setup_blocking),
    })),
  };
}

/** Variables du profil IA applicable (profil de l’env, sinon défaut du compte). */
export async function profileVarsFor(userId, settings) {
  let profile = null;
  if (settings.credentialProfileId) profile = await resolveCredentialProfile(userId, settings.credentialProfileId);
  if (!profile) profile = await defaultCredentialProfile(userId);
  if (!profile) return {};
  const { rows } = await query('SELECT key, value_enc FROM credential_profile_vars WHERE profile_id = $1', [profile.id]);
  return decryptMap(rows, 'value_enc');
}

/**
 * Ce qui sera injecté dans une VM : fusion profil IA → environnement →
 * variables propres à cette VM (elles gagnent, et atteignent aussi une VM
 * --no-env / safe-for-third-parties).
 */
export async function buildInjection(userId, state, { noEnv = false, perSandboxVars = {} } = {}) {
  const pseudoEnv = {
    safe_for_third_parties: state.settings.safeForThirdParties,
    pass_github: state.settings.passGithub,
    pass_secrets: state.settings.passSecrets,
    pass_boat_credentials: state.settings.passBoatCredentials,
    pass_agents_credentials: state.settings.passAgentsCredentials,
  };
  const effective = effectiveOf(pseudoEnv, { noEnv });
  const vars = {};
  if (effective.agentsCredentials) Object.assign(vars, await profileVarsFor(userId, state.settings));
  if (effective.secrets) Object.assign(vars, state.vars);
  Object.assign(vars, perSandboxVars);
  return {
    effective,
    vars,
    files: effective.secrets ? state.files : {},
    repos: effective.github ? state.repos : [],
    network: state.settings.network || null,
    envName: state.env.name,
    envVersion: state.version,
  };
}

/* ------------------------------------------------------------------ */
/* Génération du script appliqué dans la VM                            */
/* ------------------------------------------------------------------ */

const b64 = (s) => Buffer.from(String(s), 'utf8').toString('base64');
const shSingle = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;
/** Chemin sous $HOME en double quotes (expansion de $HOME, échappements sûrs). */
const qHome = (rel) => `"$HOME/${String(rel).replace(/["$`\\]/g, '\\$&')}"`;

/** Fichiers de credentials tiers retirés quand la VM devient protégée. */
const WITHHOLD_FILES = [
  '.config/gh/hosts.yml', '.git-credentials', '.codex/auth.json',
  '.aws/credentials', '.aws/sso/cache', '.netrc', '.pypirc',
  '.cargo/credentials.toml', '.terraform.d/credentials.tfrc.json',
  '.config/gcloud/application_default_credentials.json',
  '.azure/msal_token_cache.json', '.config/devsky/credentials.json',
];

function buildNetworkScript(network) {
  if (!network || network.mode === 'open' || network.mode === 'none') {
    return [
      'if command -v iptables >/dev/null 2>&1; then',
      '  sudo iptables -D OUTPUT -j DEVSKY-ENV 2>/dev/null || true',
      '  sudo iptables -F DEVSKY-ENV 2>/dev/null || true',
      '  sudo iptables -X DEVSKY-ENV 2>/dev/null || true',
      'fi',
    ].join('\n');
  }
  const lines = [
    'if command -v iptables >/dev/null 2>&1; then',
    '  sudo iptables -N DEVSKY-ENV 2>/dev/null || true',
    '  sudo iptables -F DEVSKY-ENV',
    '  sudo iptables -C OUTPUT -j DEVSKY-ENV 2>/dev/null || sudo iptables -A OUTPUT -j DEVSKY-ENV',
    '  sudo iptables -A DEVSKY-ENV -o lo -j ACCEPT',
    '  sudo iptables -A DEVSKY-ENV -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT',
  ];
  if (network.mode === 'allow') {
    for (const domain of network.allow || []) {
      const d = String(domain).replace(/^\*\./, '').replace(/[^A-Za-z0-9.-]/g, '');
      if (!d) continue;
      lines.push(
        `  for ip in $(getent hosts ${d} 2>/dev/null | awk '{print $1}'); do sudo iptables -A DEVSKY-ENV -d "$ip" -j ACCEPT; done`,
      );
    }
  }
  lines.push('  sudo iptables -A DEVSKY-ENV -j DROP', 'else echo DEVSKY_NO_IPTABLES; fi');
  return lines.join('\n');
}

/**
 * Script shell (utilisateur de la VM) appliquant l’injection : manifeste des
 * fichiers/vars précédents (nettoyage des valeurs retirées), bloc ~/.bashrc,
 * fichiers secrets, clonage des dépôts, scripts de setup, politique réseau.
 * Tous les secrets voyagent en base64 (jamais en clair dans la commande SSH).
 */
export function buildApplyScript(injection, { vmName = '', runSetup = true, perSandboxSetup = null, withholdCredentials = false } = {}) {
  const home = '$HOME';
  const cfg = `${home}/.config/devsky`;
  const filePaths = Object.keys(injection.files).sort();
  const varKeys = Object.keys(injection.vars).sort();
  const out = [];
  out.push('set -u');
  out.push(`mkdir -p ${cfg} ${cfg}/setup`);
  out.push('ERR=0');
  // Nettoyage des fichiers que la version précédente avait écrits.
  out.push(`if [ -f ${cfg}/env-files.txt ]; then while IFS= read -r f; do case "$f" in ''|/*|*..*) continue;; esac; rm -f "${home}/$f"; done < ${cfg}/env-files.txt; fi`);
  // Bloc managé ~/.bashrc : on repart d’un fichier propre.
  out.push(`touch ${home}/.bashrc; sed -i '/# >>> devsky env >>>/,/# <<< devsky env <<</d' ${home}/.bashrc`);
  if (withholdCredentials) {
    for (const f of WITHHOLD_FILES) out.push(`rm -f "${home}/${f}"`);
    out.push(`sed -i '/_authToken/d; /_password/d' ${home}/.npmrc 2>/dev/null || true`);
    out.push(`sed -i '/authToken/d' ${home}/.yarnrc.yml 2>/dev/null || true`);
  }
  // Fichiers secrets.
  for (const path of filePaths) {
    const dest = qHome(path);
    const dirRel = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '';
    if (dirRel) out.push(`mkdir -p ${qHome(dirRel)}`);
    out.push(`printf %s '${b64(injection.files[path])}' | base64 -d > ${dest}.devsky-tmp && mv ${dest}.devsky-tmp ${dest} && chmod 600 ${dest} || ERR=$((ERR+1))`);
  }
  // Variables : fichier sourceable + bloc ~/.bashrc, valeur décodée au runtime.
  const envLines = varKeys.map((k) => `export ${k}="$(printf %s '${b64(injection.vars[k])}' | base64 -d)"`);
  out.push(`: > ${cfg}/env.sh; chmod 600 ${cfg}/env.sh`);
  if (envLines.length) out.push(`printf '%s\\n' ${envLines.map(shSingle).join(' ')} >> ${cfg}/env.sh`);
  out.push(`{ echo '# >>> devsky env >>>'; [ -f ${cfg}/env.sh ] && cat ${cfg}/env.sh; echo '# <<< devsky env <<<'; } >> ${home}/.bashrc`);
  // Token GitHub éventuel : config gh (le clonage utilise et retire le token).
  const ghToken = injection.effective.github && injection.vars.GITHUB_TOKEN ? injection.vars.GITHUB_TOKEN : '';
  if (ghToken) {
    const hosts = `github.com:\\n    oauth_token: ${ghToken}\\n    git_protocol: https\\n`;
    out.push(`mkdir -p ${home}/.config/gh; printf %s '${b64(hosts)}' | base64 -d > ${home}/.config/gh/hosts.yml; chmod 600 ${home}/.config/gh/hosts.yml`);
  }
  // Fichier de credentials Devsky de la VM (aucun pouvoir comptable).
  if (injection.effective.boatCredentials) {
    const cred = JSON.stringify({ vm: vmName, site: 'https://devsky-eta.vercel.app', environment: injection.envName, environmentVersion: injection.envVersion });
    out.push(`printf %s '${b64(cred)}' | base64 -d > ${cfg}/credentials.json; chmod 600 ${cfg}/credentials.json`);
  }
  // Manifeste pour le prochain nettoyage.
  out.push(`printf '%s\\n' ${filePaths.map(shSingle).join(' ') || "''"} > ${cfg}/env-files.txt`);
  out.push(`printf '%s\\n' ${varKeys.map(shSingle).join(' ') || "''"} > ${cfg}/env-vars.txt`);
  out.push(`printf '%s' '${b64(JSON.stringify({ environment: injection.envName, version: injection.envVersion }))}' | base64 -d > ${cfg}/applied.json`);

  // Dépôts : clone (nouveau) ou pull (disque existant), script de setup ensuite.
  for (const repo of injection.repos) {
    const folder = repo.fullName.split('/')[1];
    const branch = String(repo.baseBranch || 'main').replace(/[^A-Za-z0-9._/-]/g, '');
    const dir = qHome(folder);
    const resetRemote = ghToken
      ? `git -C ${dir} remote set-url origin 'https://github.com/${repo.fullName}.git' 2>/dev/null || true; `
      : '';
    out.push(`if [ -d ${dir}/.git ]; then git -C ${dir} checkout '${branch}' >/dev/null 2>&1; git -C ${dir} pull --ff-only >/dev/null 2>&1 || true; else rm -rf ${dir}; git clone -q 'https://github.com/${repo.fullName}.git' ${dir} 2>/dev/null || ERR=$((ERR+1)); git -C ${dir} checkout '${branch}' >/dev/null 2>&1 || true; ${resetRemote}fi`);
    if (runSetup && repo.setupScript) {
      const tag = folder.replace(/[^A-Za-z0-9_-]/g, '-');
      const log = `${cfg}/setup/${tag}.log`;
      const status = `${cfg}/setup/${tag}.status`;
      out.push(`printf %s '${b64(repo.setupScript)}' | base64 -d > ${cfg}/setup/${tag}.sh`);
      const run = `( set -e; cd ${dir}; . ${cfg}/env.sh 2>/dev/null || true; bash ${cfg}/setup/${tag}.sh ) > ${log} 2>&1`;
      if (repo.setupBlocking) {
        out.push(`echo running > ${status}; ${run}; if [ $? -eq 0 ]; then echo done > ${status}; else echo failed > ${status}; ERR=$((ERR+1)); fi`);
      } else {
        out.push(`echo running > ${status}; nohup sh -c "${run.replace(/"/g, '\\"')}; if [ \\$? -eq 0 ]; then echo done > ${status}; else echo failed > ${status}; fi" >/dev/null 2>&1 &`);
      }
    }
  }

  // Script propre à cette VM (une seule fois, en arrière-plan).
  if (perSandboxSetup) {
    const log = `${cfg}/setup/per-sandbox.log`;
    const status = `${cfg}/setup/per-sandbox.status`;
    out.push(`printf %s '${b64(perSandboxSetup)}' | base64 -d > ${cfg}/setup/per-sandbox.sh; chmod 700 ${cfg}/setup/per-sandbox.sh`);
    out.push(`echo running > ${status}; nohup sh -c ". ${cfg}/env.sh 2>/dev/null || true; bash ${cfg}/setup/per-sandbox.sh > ${log} 2>&1; if [ \\$? -eq 0 ]; then echo done > ${status}; else echo failed > ${status}; fi" >/dev/null 2>&1 &`);
  }

  out.push(buildNetworkScript(injection.network));
  out.push('echo "DEVSKY_ENV_APPLIED errors=$ERR"');
  return out.join('\n');
}

/* ------------------------------------------------------------------ */
/* Application + upgrade                                               */
/* ------------------------------------------------------------------ */

/** Applique un état d’environnement à une VM en marche. Ne lève jamais. */
export async function applyEnvironmentToVm(vmName, injection, opts = {}) {
  try {
    const script = buildApplyScript(injection, { vmName, ...opts });
    const output = await execVm(vmName, script);
    const errors = /DEVSKY_ENV_APPLIED errors=(\d+)/.exec(output || '')?.[1];
    const noIptables = (output || '').includes('DEVSKY_NO_IPTABLES');
    return {
      ok: (output || '').includes('DEVSKY_ENV_APPLIED'),
      errors: errors === undefined ? null : Number(errors),
      warning: noIptables ? 'iptables absent dans la VM : politique réseau non appliquée.' : '',
      output: String(output || '').slice(-500),
    };
  } catch (e) {
    return { ok: false, errors: null, warning: '', error: e.message, output: '' };
  }
}

/** État du setup dans la VM (fichiers .status), ou null si illisible. */
export async function readVmSetupStatus(vmName) {
  try {
    const out = await execVm(
      vmName,
      'for f in "$HOME"/.config/devsky/setup/*.status; do [ -f "$f" ] && printf "%s=%s\\n" "$(basename "$f" .status)" "$(cat "$f")"; done; cat "$HOME"/.config/devsky/applied.json 2>/dev/null',
    );
    const statuses = {};
    for (const line of String(out || '').split('\n')) {
      const m = /^([A-Za-z0-9_-]+)=(pending|running|done|failed)$/.exec(line.trim());
      if (m) statuses[m[1]] = m[2];
    }
    return statuses;
  } catch {
    return null;
  }
}

/**
 * Upgrade : passe des VMs du compte à la dernière version de l’environnement.
 * VM en marche : application immédiate (les secrets retirés sont supprimés) ;
 * VM sauvegardée : l’épingle bouge, l’application aura lieu au prochain start.
 */
export async function upgradeEnvironment(userId, env, { vmNames = null } = {}) {
  const { rows } = await query(
    `SELECT id, name, status, environment_version, no_env FROM vms
      WHERE user_id = $1 AND environment_id = $2 AND status IN ('en cours', 'saved')
      ORDER BY id`,
    [userId, env.id],
  );
  const targets = rows.filter(
    (vm) => vmNames === null || vmNames.includes(vm.name),
  );
  const state = await loadEnvironmentState(env.id, env.version);
  const upgraded = [];
  const failed = [];
  for (const vm of targets) {
    if (vmNames === null && vm.environment_version === env.version) continue;
    const injection = await buildInjection(userId, state, { noEnv: Boolean(vm.no_env) });
    if (vm.status === 'en cours') {
      const result = await applyEnvironmentToVm(vm.name, injection, {
        runSetup: true,
        withholdCredentials: Boolean(vm.no_env) || injection.effective.safeForThirdParties,
      });
      if (!result.ok) {
        failed.push({ name: vm.name, error: result.error || 'application impossible' });
        continue;
      }
      if (result.errors > 0) failed.push({ name: vm.name, error: `${result.errors} erreur(s) d’application` });
    }
    await query(
      `UPDATE vms SET environment_version = $1, environment_name = $2,
                      setup_status = CASE WHEN status = 'en cours' THEN 'running' ELSE setup_status END
        WHERE id = $3`,
      [env.version, env.name, vm.id],
    );
    upgraded.push(vm.name);
  }
  return { upgraded, failed, version: env.version };
}

/** Enregistre l’environnement épinglé sur la ligne VM courante. */
export async function recordVmEnvironment(userId, vmName, { environmentId = null, environmentName = null, environmentVersion = null, noEnv = false, setupStatus = null, setupError = null, setupScript = null } = {}) {
  await query(
    `UPDATE vms SET environment_id = $1, environment_name = $2, environment_version = $3,
                    no_env = $4, setup_status = $5, setup_error = $6, setup_script_enc = $7
      WHERE id = (SELECT id FROM vms WHERE user_id = $8 AND name = $9 AND status = 'en cours' ORDER BY id DESC LIMIT 1)`,
    [environmentId, environmentName, environmentVersion, noEnv, setupStatus, setupError,
     setupScript ? encryptSecret(setupScript) : null, userId, vmName],
  );
}

/* ------------------------------------------------------------------ */
/* Mutations d’environnements (chacune crée une nouvelle version)      */
/* ------------------------------------------------------------------ */

export async function createEnvironment(userId, { name, description = '', safeForThirdParties } = {}) {
  await ensureBaseEnvironment(userId);
  const envName = validateEnvName(name);
  const { rows: existing } = await query(
    'SELECT id FROM environments WHERE user_id = $1 AND lower(name) = lower($2) AND deleted_at IS NULL',
    [userId, envName],
  );
  if (existing[0]) throw new Error(`Un environnement « ${envName} » existe déjà.`);
  const safe = safeForThirdParties === undefined ? true : Boolean(safeForThirdParties);
  const { rows } = await query(
    `INSERT INTO environments (user_id, name, description, safe_for_third_parties)
     VALUES ($1, $2, $3, $4) RETURNING ${ENV_COLS}`,
    [userId, envName, String(description || '').slice(0, 500), safe],
  );
  await snapshotEnvironment(rows[0], 'création');
  return rows[0];
}

const NETWORK_MODES = ['open', 'deny', 'allow'];
export function validateNetwork(network) {
  if (network === null || network === undefined) return null;
  if (typeof network !== 'object') throw new Error('Politique réseau invalide.');
  const mode = String(network.mode || 'open');
  if (!NETWORK_MODES.includes(mode)) throw new Error('Politique réseau : mode open, deny ou allow.');
  const allow = Array.isArray(network.allow)
    ? network.allow.map((d) => String(d).trim()).filter(Boolean).slice(0, 100)
    : [];
  const inbound = network.inbound === 'boat-only' ? 'devsky-only' : String(network.inbound || 'open');
  if (!['open', 'devsky-only'].includes(inbound)) throw new Error('Politique réseau entrante : open ou devsky-only.');
  const inboundAllow = Array.isArray(network.inboundAllow)
    ? network.inboundAllow.map((a) => String(a).trim()).filter(Boolean).slice(0, 20)
    : [];
  return { mode, allow, inbound, inboundAllow };
}

/** Réglages + remplacement complet optionnel des dépôts (forme de l’API Boat). */
export async function updateEnvironmentSettings(env, patch = {}) {
  const sets = [];
  const params = [];
  const push = (col, val) => { params.push(val); sets.push(`${col} = $${params.length}`); };
  if (patch.name !== undefined) push('name', validateEnvName(patch.name));
  if (patch.description !== undefined) push('description', String(patch.description || '').slice(0, 500));
  if (patch.safeForThirdParties !== undefined) push('safe_for_third_parties', Boolean(patch.safeForThirdParties));
  if (patch.passGithub !== undefined) push('pass_github', Boolean(patch.passGithub));
  if (patch.passSecrets !== undefined) push('pass_secrets', Boolean(patch.passSecrets));
  if (patch.passBoatCredentials !== undefined) push('pass_boat_credentials', Boolean(patch.passBoatCredentials));
  if (patch.passAgentsCredentials !== undefined) push('pass_agents_credentials', Boolean(patch.passAgentsCredentials));
  if (patch.proxyAiCredentials !== undefined) push('proxy_ai_credentials', Boolean(patch.proxyAiCredentials));
  if (patch.credentialProfileId !== undefined) push('credential_profile_id', patch.credentialProfileId || null);
  if (patch.network !== undefined) { params.push(JSON.stringify(validateNetwork(patch.network))); sets.push(`network = $${params.length}::jsonb`); }
  if (patch.isDefault) {
    await query('UPDATE environments SET is_default = false WHERE user_id = $1 AND deleted_at IS NULL', [env.user_id]);
    sets.push('is_default = true');
  }
  if (Array.isArray(patch.repositories)) {
    await query('DELETE FROM env_repos WHERE environment_id = $1', [env.id]);
    for (const repo of patch.repositories) {
      await query(
        `INSERT INTO env_repos (environment_id, full_name, base_branch, setup_script, setup_blocking)
         VALUES ($1, $2, $3, $4, $5) ON CONFLICT (environment_id, full_name) DO NOTHING`,
        [env.id, validateRepoFullName(repo.fullName || repo.repositoryId || ''),
         String(repo.baseBranch || 'main').slice(0, 100),
         String(repo.setupScript || '').slice(0, MAX_SETUP_BYTES),
         Boolean(repo.setupBlocking)],
      );
    }
  }
  if (!sets.length && !Array.isArray(patch.repositories)) return env;
  params.push(env.id);
  const { rows } = await query(
    `UPDATE environments SET ${sets.join(', ')}, updated_at = now() WHERE id = $${params.length} RETURNING ${ENV_COLS}`,
    params,
  );
  return bumpEnvironment(env.id, 'modification');
}

/** Nom unique vérifié avant renommage. */
export async function assertEnvNameFree(userId, name, exceptId) {
  const { rows } = await query(
    'SELECT id FROM environments WHERE user_id = $1 AND lower(name) = lower($2) AND deleted_at IS NULL AND id <> $3',
    [userId, name, exceptId],
  );
  if (rows[0]) throw new Error(`Un environnement « ${name} » existe déjà.`);
}

export async function setEnvironmentVar(env, key, value) {
  const k = validateVarKey(key);
  const v = validateVarValue(value);
  const { rows } = await query('SELECT count(*)::int AS n FROM env_vars WHERE environment_id = $1 AND key <> $2', [env.id, k]);
  if (rows[0].n >= MAX_VARS_PER_ENV) throw new Error(`Maximum ${MAX_VARS_PER_ENV} variables par environnement.`);
  await query(
    `INSERT INTO env_vars (environment_id, key, value_enc) VALUES ($1, $2, $3)
     ON CONFLICT (environment_id, key) DO UPDATE SET value_enc = EXCLUDED.value_enc`,
    [env.id, k, encryptSecret(v)],
  );
  return bumpEnvironment(env.id, `variable ${k}`);
}

export async function deleteEnvironmentVar(env, key) {
  const k = validateVarKey(key);
  await query('DELETE FROM env_vars WHERE environment_id = $1 AND key = $2', [env.id, k]);
  return bumpEnvironment(env.id, `variable ${k} retirée`);
}

export async function setEnvironmentSecretFile(env, path, contents) {
  const p = validateSecretPath(path);
  const text = String(contents ?? '');
  if (Buffer.byteLength(text, 'utf8') > MAX_SECRET_FILE_BYTES) throw new Error('Fichier secret trop volumineux (256 Ko maximum).');
  await query(
    `INSERT INTO env_secret_files (environment_id, path, contents_enc) VALUES ($1, $2, $3)
     ON CONFLICT (environment_id, path) DO UPDATE SET contents_enc = EXCLUDED.contents_enc`,
    [env.id, p, encryptSecret(text)],
  );
  return bumpEnvironment(env.id, `fichier ${p}`);
}

export async function deleteEnvironmentSecretFile(env, path) {
  const p = validateSecretPath(path);
  await query('DELETE FROM env_secret_files WHERE environment_id = $1 AND path = $2', [env.id, p]);
  return bumpEnvironment(env.id, `fichier ${p} retiré`);
}

export async function addEnvironmentRepo(env, { fullName, baseBranch = 'main', setupScript = '', setupBlocking = false } = {}) {
  const name = validateRepoFullName(fullName);
  const script = String(setupScript || '');
  if (Buffer.byteLength(script, 'utf8') > MAX_SETUP_BYTES) throw new Error('Script de setup trop volumineux (64 Ko maximum).');
  await query(
    `INSERT INTO env_repos (environment_id, full_name, base_branch, setup_script, setup_blocking)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (environment_id, full_name)
     DO UPDATE SET base_branch = EXCLUDED.base_branch, setup_script = EXCLUDED.setup_script, setup_blocking = EXCLUDED.setup_blocking`,
    [env.id, name, String(baseBranch || 'main').slice(0, 100), script, Boolean(setupBlocking)],
  );
  return bumpEnvironment(env.id, `dépôt ${name}`);
}

export async function deleteEnvironmentRepo(env, ref) {
  const raw = String(ref || '').trim();
  const { rows } = await query(
    'SELECT id FROM env_repos WHERE environment_id = $1 AND (id = $2 OR lower(full_name) = lower($3))',
    [env.id, /^\d+$/.test(raw) ? Number(raw) : -1, raw],
  );
  if (!rows[0]) throw new Error('Dépôt introuvable dans cet environnement.');
  await query('DELETE FROM env_repos WHERE id = $1', [rows[0].id]);
  return bumpEnvironment(env.id, 'dépôt retiré');
}

/**
 * Préréglages registres privés (npm/pip/uv/Docker) : écrivent les variables
 * et fichiers secrets correspondants dans l’environnement.
 */
export async function applyRegistryPreset(env, kind, body = {}) {
  const k = String(kind || '').toLowerCase();
  if (k === 'npm') {
    const registry = String(body.registry || 'https://npm.pkg.github.com').replace(/\/$/, '');
    if (body.token) await setEnvironmentVar(env, 'NPM_TOKEN', validateVarValue(body.token));
    const rc = `@acme_scope:registry=${registry}\n//${new URL(registry).host}/:_authToken=\${NPM_TOKEN}\n`;
    await setEnvironmentSecretFile(env, '.npmrc', body.npmrc || rc);
  } else if (k === 'pip') {
    if (body.indexUrl) await setEnvironmentVar(env, 'PIP_INDEX_URL', validateVarValue(body.indexUrl));
    else if (body.conf) await setEnvironmentSecretFile(env, '.config/pip/pip.conf', body.conf);
    else throw new Error('pip : fournir indexUrl ou conf.');
  } else if (k === 'uv') {
    if (body.indexUrl) await setEnvironmentVar(env, 'UV_DEFAULT_INDEX', validateVarValue(body.indexUrl));
    const name = String(body.indexName || 'ACME').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (body.username) await setEnvironmentVar(env, `UV_INDEX_${name}_USERNAME`, validateVarValue(body.username));
    if (body.password) await setEnvironmentVar(env, `UV_INDEX_${name}_PASSWORD`, validateVarValue(body.password));
    if (!body.indexUrl && !body.username) throw new Error('uv : fournir indexUrl et/ou indexName + username/password.');
  } else if (k === 'docker') {
    const config = String(body.config || '');
    if (!config) throw new Error('docker : fournir config (contenu de ~/.docker/config.json).');
    JSON.parse(config);
    await setEnvironmentSecretFile(env, '.docker/config.json', config);
  } else {
    throw new Error('Registre inconnu : npm, pip, uv ou docker.');
  }
  return bumpEnvironment(env.id, `registre ${k}`);
}

/* ------------------------------------------------------------------ */
/* Auth des routes environnements : session site ou jeton CLI          */
/* ------------------------------------------------------------------ */

export async function accountFromEnvRequest(req) {
  const { currentUser } = await import('./auth.js');
  const { bearerToken, verifyCliToken } = await import('./cli-auth.js');
  const token = bearerToken(req);
  if (token) {
    let identity = null;
    try { identity = verifyCliToken(token); } catch { identity = null; }
    if (!identity) return null;
    await ensureSchema();
    const { rows } = await query('SELECT id, email, os FROM users WHERE email = $1', [identity.email]);
    return rows[0] || null;
  }
  /* Pas de jeton : session cookie. Une erreur DB se propage (les routes
     répondent 500) plutôt que de masquer une panne en 401. */
  const user = await currentUser();
  return user ? { id: user.id, email: user.email } : null;
}
