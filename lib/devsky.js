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

/** Démarre une VM précise du pool chaud. */
export function startVm(name) {
  return apiRequest('/api/vm/start', {
    method: 'POST',
    body: { name },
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
