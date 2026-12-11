// Vérifie public/llms.txt : chaque lien interne doit exister, et chaque page de
// contenu doit y figurer. Lancé avant `next build` : un lien mort casse le
// build au lieu de partir en production. Relancer `node scripts/check-llms-txt.mjs`
// après tout ajout de page.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://devsky-eta.vercel.app';

/* Routes servies par app/ : chaque page.js devient une route, les groupes
   entre parenthèses disparaissent, les segments dynamiques deviennent des
   expressions régulières. */
function appRoutes(dir = path.join(root, 'app'), prefix = '', out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const name = entry.name;
    if (name.startsWith('_') || name === 'api') continue;
    const full = path.join(dir, name);
    if (entry.isDirectory()) {
      const segment = name.startsWith('(') && name.endsWith(')') ? '' : name;
      appRoutes(full, `${prefix}/${segment}`.replace(/\/+/g, '/'), out);
      continue;
    }
    if (name === 'page.js' || name === 'route.js') {
      out.push(prefix || '/');
    }
  }
  return out;
}

function toMatcher(route) {
  const pattern = route
    .replace(/\[\.\.\.[^\]]+\]/g, ':rest*')
    .replace(/\[[^\]]+\]/g, ':one');
  const regex = pattern
    .split('/')
    .map((part) => {
      if (part === ':rest*') return '(?:.*)?';
      if (part === ':one') return '[^/]+';
      return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('/');
  return new RegExp(`^${regex}/?$`);
}

/* Sources déclarées dans next.config.mjs (redirections et réécritures). */
const config = fs.readFileSync(path.join(root, 'next.config.mjs'), 'utf8');
const configSources = [...config.matchAll(/source:\s*'([^']+)'/g)].map((m) => m[1]);

const matchers = [
  ...appRoutes().map(toMatcher),
  ...configSources.map(toMatcher),
];

function publicFile(urlPath) {
  const file = path.join(root, 'public', decodeURIComponent(urlPath));
  return fs.existsSync(file) && fs.statSync(file).isFile();
}

function exists(urlPath) {
  const clean = urlPath.replace(/\/+$/, '') || '/';
  return publicFile(clean) || matchers.some((match) => match.test(clean));
}

const llms = fs.readFileSync(path.join(root, 'public/llms.txt'), 'utf8');
const links = [...llms.matchAll(/\]\((https:\/\/devsky-eta\.vercel\.app[^)]*|\/[^)]*)\)/g)].map((m) =>
  m[1].startsWith('http') ? new URL(m[1]).pathname : m[1],
);

const dead = [...new Set(links)].filter((link) => !exists(link));

/* Pages de contenu absentes de llms.txt : un avertissement, pas une erreur,
   car comptes et API n'ont pas leur place dans ce fichier. */
const IGNORED = [
  '/api',
  '/admin',
  '/compte',
  '/connexion',
  '/inscription',
  '/en',
  '/fr/compte',
  '/fr/connexion',
  '/fr/inscription',
  '/docs',
  '/fr/docs/aide/statut',
  '/fr/docs/agent-code',
  '/install',
];
const listed = new Set(links.map((link) => link.replace(/\/+$/, '') || '/'));
const missing = [...new Set(appRoutes())].filter((route) => {
  const clean = route.replace(/\/+$/, '') || '/';
  if (listed.has(clean)) return false;
  if (route.includes('[')) return false;
  return !IGNORED.some((prefix) => clean === prefix || clean.startsWith(`${prefix}/`));
});

if (dead.length) {
  console.error('llms.txt : liens sans page ou fichier :\n' + dead.map((d) => `  ${d}`).join('\n'));
}
if (missing.length) {
  console.warn(
    'llms.txt : pages du site non listées (à ajouter si elles servent aux modèles) :\n' +
      missing.map((m) => `  ${m}`).join('\n'),
  );
}
if (!dead.length) {
  console.log(`llms.txt : ${new Set(links).size} liens vérifiés, aucun mort.`);
}
process.exit(dead.length ? 1 : 0);
