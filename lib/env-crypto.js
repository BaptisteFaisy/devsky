import crypto from 'node:crypto';

/*
 * Chiffrement au repos des secrets d'environnement (variables, fichiers
 * secrets, variables de profil de credentials, variables par VM).
 *
 * AES-256-GCM, clé dérivée (SHA-256) de DEVSKY_ENV_SECRET ou, à défaut,
 * ORDER_SECRET (déjà exigé pour Solana Pay). Format stocké :
 *   v1:<iv base64url>:<tag base64url>:<ciphertext base64url>
 * Sans secret de chiffrement configuré, on refuse plutôt que stocker en clair.
 */
function key() {
  const raw = process.env.DEVSKY_ENV_SECRET || process.env.ORDER_SECRET || '';
  if (raw.length < 32) {
    throw new Error('DEVSKY_ENV_SECRET ou ORDER_SECRET manquant (32 caractères minimum) pour chiffrer les secrets.');
  }
  return crypto.createHash('sha256').update(raw).digest();
}

/** Chiffre une chaîne. Renvoie '' pour une valeur vide. */
export function encryptSecret(plain) {
  const text = String(plain ?? '');
  if (text === '') return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const ct = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString('base64url')}:${tag.toString('base64url')}:${ct.toString('base64url')}`;
}

/** Déchiffre une valeur produite par encryptSecret. '' reste ''. */
export function decryptSecret(stored) {
  const text = String(stored ?? '');
  if (text === '') return '';
  const [v, ivB64, tagB64, ctB64] = text.split(':');
  if (v !== 'v1' || !ivB64 || !tagB64 || ctB64 === undefined) {
    throw new Error('Secret illisible (format inconnu).');
  }
  const decipher = crypto.createDecipheriv('aes-256-gcm', key(), Buffer.from(ivB64, 'base64url'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(ctB64, 'base64url')), decipher.final()]).toString('utf8');
}
