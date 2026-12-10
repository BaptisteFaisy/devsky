/*
 * Autorisation d'un terminal Devsky.
 *
 * Le terminal (`devsky login`) crée un code auprès de l'API du R630. La page
 * /compte, une fois la session cliente vérifiée, approuve ce code côté serveur.
 * L'API du R630 exige la clé partagée (ou un jeton) pour /api/device/approve :
 * on utilise DEVSKY_KEY si elle est configurée, sinon on lit la clé déjà
 * publique du dashboard de démonstration. Aucune clé n'est envoyée au navigateur.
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

export async function approveDevice(rawCode) {
  const userCode = normalizeCode(rawCode);
  if (userCode.length !== 9) throw new Error('Code de terminal invalide (format ABCD-EFGH).');

  const key = await sharedKey();
  const response = await fetch(`${API}/api/device/approve`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({ user_code: userCode }),
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `API Devsky ${response.status}`);
  return { userCode, ...data };
}
