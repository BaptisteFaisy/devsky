/* Comptes administrateurs : liste blanche d'e-mails dans ADMIN_EMAILS. */
function parseList(value) {
  return String(value || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdmin(user) {
  if (!user || !user.email) return false;
  const allowed = parseList(process.env.ADMIN_EMAILS || process.env.ADMIN_EMAIL || '');
  return allowed.includes(String(user.email).toLowerCase());
}
