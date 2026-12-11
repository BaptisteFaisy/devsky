// Vérifie les pages servies : un <title>, une meta description, un seul <h1>.
// Il faut un serveur qui tourne : `npm run dev` puis `node scripts/check-pages.mjs`,
// ou BASE_URL=https://exemple.com node scripts/check-pages.mjs.
// Les pages qui redirigent et les pages de compte (connexion requise) sont
// ignorées : elles ne sont pas des pages de contenu.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = process.env.BASE_URL || 'http://127.0.0.1:3100';

function routes(dir = path.join(root, 'app'), prefix = '', out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'api') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const segment = /^\(.*\)$/.test(entry.name) ? '' : entry.name;
      routes(full, `${prefix}/${segment}`.replace(/\/+/g, '/'), out);
      continue;
    }
    if (entry.name !== 'page.js') continue;
    const text = fs.readFileSync(full, 'utf8');
    /* Page qui ne fait que rediriger : rien à vérifier ici. */
    if (/redirect\(/.test(text) && !/<h1[ >]/.test(text)) continue;
    out.push(prefix || '/');
  }
  return out;
}

const list = new Set(routes());
list.add('/');
list.add('/fr');
/* Pages concrètes des routes dynamiques (documentation) et pages en HTML. */
for (const route of [
  '/fr/docs',
  '/get-started',
  '/run-agents',
  '/long-running-tasks',
  '/fr/get-started',
  '/fr/run-agents',
]) list.add(route);
for (const name of fs.readdirSync(path.join(root, 'public'))) {
  if (name === 'landing.html') list.add('/fr');
  if (name === 'landing-en.html') list.add('/');
}

const count = (html, pattern) => (html.match(pattern) || []).length;
const problems = [];

/* Espace client : page réservée, servie en flux avec un écran de chargement.
   Elle a son propre h1, mais la réponse sans session ne montre que l'attente. */
const EXCLUDED = new Set(['/compte', '/en/compte', '/fr/compte']);

for (const route of [...list].sort()) {
  if (route.includes('[') || EXCLUDED.has(route)) continue;
  const response = await fetch(base + route, { redirect: 'manual' });
  const html = await response.text();
  if (response.status >= 300 && response.status < 400) continue;
  if (response.status !== 200) {
    problems.push(`${route}: HTTP ${response.status}`);
    continue;
  }
  /* Redirection rendue par le serveur (compte sans session) : pas de page. */
  if (!/<body/.test(html)) continue;
  const titles = count(html, /<title[ >]/g);
  const descriptions = count(html, /<meta name="description"/g);
  const h1 = count(html, /<h1[ >]/g);
  if (titles !== 1) problems.push(`${route}: ${titles} <title>`);
  if (descriptions !== 1) problems.push(`${route}: ${descriptions} meta description`);
  if (h1 !== 1) problems.push(`${route}: ${h1} <h1>`);
}

if (problems.length) {
  console.error('Pages servies hors règle :\n' + problems.map((p) => `  ${p}`).join('\n'));
} else {
  console.log(`${list.size} pages : un titre, une description, un seul h1.`);
}
process.exit(problems.length ? 1 : 0);
