import crypto from 'node:crypto';

/*
 * Client serveur de l'API du R630.
 *
 * Le terminal (`devsky login`) crée un code auprès de l'API du R630. La page
 * /compte, une fois la session cliente vérifiée, approuve ce code côté serveur.
 * L'API du R630 exige la clé partagée (ou un jeton) pour /api/device/approve :
 * on utilise DEVSKY_KEY si elle est configurée, sinon on lit la clé déjà
 * publique du dashboard de démonstration. Aucune clé n'est envoyée au navigateur.
 *
 * Les routes /api/cli/start et /api/cli/stop utilisent aussi cette clé pour
 * démarrer/arrêter une VM après avoir débité le compte côté Next.
 */

const API = (process.env.DEVSKY_API_BASE || 'https://r630-debian.tail3a8bdf.ts.net:8443/devsky').replace(/\/$/, '');

let cachedKey = '';

function normalizeCode(value) {
  const compact = String(value || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
  return compact.length > 4 ? `${compact.slice(0, 4)}-${compact.slice(4)}` : compact;
}

async function sharedKey() {
  if (process.env.DEVSKY_KEY) return process.env.DEVSKY_KEY;
  if (cachedKey) return cachedKey;

  const response = await fetch(`${API}/dashboard`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`API Devsky indisponible (${response.status})`);
  const page = await response.text();
  const match = page.match(/var KEY = "([^"]+)"/);
  if (!match) throw new Error('Clé Devsky absente du dashboard');
  cachedKey = match[1];
  return cachedKey;
}

async function apiRequest(path, { method = 'GET', body, timeout = 10000 } = {}) {
  const key = await sharedKey();
  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${key}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(timeout),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || data.detail || `API Devsky ${response.status}`);
  return data;
}

export async function approveDevice(rawCode, siteToken = '') {
  const userCode = normalizeCode(rawCode);
  if (userCode.length !== 9) throw new Error('Code de terminal invalide (format ABCD-EFGH).');

  const key = await sharedKey();
  const response = await fetch(`${API}/api/device/approve`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({ user_code: userCode, site_token: siteToken }),
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `API Devsky ${response.status}`);
  return { userCode, ...data };
}

/** Liste publique du pool (noms, états, baux). */
export function listVms() {
  return apiRequest('/api/vms');
}

/** Enrichit les VMs d'un compte avec l'état du pool (IP et occupation disque). */
export async function withPoolInfo(vms) {
  if (!vms.length) return vms;
  const pool = await listVms();
  const byName = new Map((pool.vms || []).map((vm) => [vm.name, vm]));
  return vms.map((vm) => {
    const live = byName.get(vm.name);
    return {
      ...vm,
      ip: live?.ip || null,
      cpuPct: live?.cpu_pct ?? null,
      ramUsedMb: live?.ram_used_mb ?? null,
      ramTotalMb: live?.ram_total_mb ?? null,
      diskUsedGb: live?.disk_used_gb ?? null,
      diskTotalGb: live?.disk_total_gb ?? null,
    };
  });
}

/** Démarre une VM précise du pool chaud. */
export function startVm(name, os = 'debian', account = '') {
  return apiRequest('/api/vm/start', {
    method: 'POST',
    body: { name, os, account },
    timeout: 15000,
  });
}

/** Remet une VM en pause et libère son bail. */
export function stopVm(name) {
  return apiRequest('/api/vm/stop', {
    method: 'POST',
    body: { name },
    timeout: 15000,
  });
}

/**
 * Sauvegarde le disque de la VM, l'éteint et la rend au pool.
 * La copie et l'extinction prennent jusqu'à deux minutes.
 */
export function snapshotVm(name, account = '', label = '') {
  return apiRequest('/api/vm/snapshot', {
    method: 'POST',
    body: { name, account, label },
    timeout: 180000,
  });
}

/** Renomme une snapshot du compte. */
export function renameSnapshot(account, id, label) {
  return apiRequest('/api/vm/snapshot/rename', {
    method: 'POST',
    body: { account, id, label },
    timeout: 15000,
  });
}

/** Démarre une VM neuve avec le disque d'une snapshot du compte. */
export function restoreVm(account, snapshot = '', os = 'debian') {
  return apiRequest('/api/vm/restore', {
    method: 'POST',
    body: { account, snapshot, os },
    timeout: 180000,
  });
}

/** Snapshots sauvegardées d'un compte. */
export function listSnapshots(account) {
  return apiRequest(`/api/snapshots?account=${encodeURIComponent(account)}`, { timeout: 15000 });
}

/** Exécute une commande shell dans une VM (clé partagée, en-tête X-Devsky-VM). */
export async function execVm(name, command) {
  const key = await sharedKey();
  const response = await fetch(`${API}/api/exec`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'X-Devsky-VM': name,
      'Content-Type': 'text/plain; charset=utf-8',
    },
    body: command,
    cache: 'no-store',
    signal: AbortSignal.timeout(40000),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(text.slice(0, 200) || `API Devsky ${response.status}`);
  return text;
}

/**
 * Applique un mot de passe aléatoire dans la VM (comme la CLI) et le renvoie.
 * Renvoie '' si la commande n'a pas pu être exécutée.
 */
export async function setVmPassword(name, user = process.env.DEVSKY_VM_USER || 'devsky') {
  const password = crypto.randomBytes(8).toString('hex');
  const command =
    `printf '%s:%s\\n' '${user}' '${password}' | sudo chpasswd && ` +
    `echo 'PasswordAuthentication yes' | sudo tee /etc/ssh/sshd_config.d/00-devsky-password.conf >/dev/null && ` +
    `(sudo systemctl reload ssh 2>/dev/null || sudo systemctl restart ssh 2>/dev/null || sudo rc-service sshd reload 2>/dev/null || sudo rc-service sshd restart 2>/dev/null) && echo DEvSKY_PW_SET`;
  try {
    const output = await execVm(name, command);
    if (output.includes('DEvSKY_PW_SET')) return password;
  } catch (e) {
    console.error('[devsky:mot-de-passe]', e.message);
  }
  return '';
}

/** URL publique du terminal web (ttyd) pour une VM. */
export function terminalUrl(name) {
  const base = (process.env.DEVSKY_TTY_BASE || 'https://r630-debian.tail3a8bdf.ts.net:8096').replace(/\/$/, '');
  return `${base}/?arg=${encodeURIComponent(name)}`;
}
