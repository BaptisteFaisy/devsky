// Vérifie les règles de page, à la source (lancé après `next build`) :
//   - chaque page a un <title> et une meta description, hérités du layout
//     parent si besoin ;
//   - aucun lien absolu vers le domaine de déploiement : les href restent
//     relatifs (les données structurées gardent une URL absolue, par format).
// Le <h1> unique se vérifie sur les pages servies : scripts/check-pages.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const problems = [];

const read = (file) => fs.readFileSync(file, 'utf8');
const count = (text, pattern) => (text.match(pattern) || []).length;

/* Métadonnées héritées : la page, puis ses dossiers parents jusqu'à app/. */
function metadataFor(file) {
  let dir = path.dirname(file);
  const found = { title: false, description: false };
  for (;;) {
    for (const name of ['page.js', 'layout.js']) {
      const candidate = path.join(dir, name);
      if (!fs.existsSync(candidate)) continue;
      const text = read(candidate);
      if (/\btitle:\s*['"{]/.test(text)) found.title = true;
      if (/\bdescription:\s*['"{]/.test(text)) found.description = true;
    }
    if (found.title && found.description) break;
    if (path.resolve(dir) === path.resolve(root, 'app')) break;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return found;
}

/* Un <h1> peut venir du composant que la page importe (doc-page, card…). */
function h1Count(file) {
  const text = read(file);
  let total = count(text, /<h1[ >]/g);
  for (const match of text.matchAll(/from\s+'(\.[^']+)'/g)) {
    const target = path.resolve(path.dirname(file), match[1]);
    if (fs.existsSync(target)) total += count(read(target), /<h1[ >]/g);
  }
  return total;
}

function pages(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'api') continue;
      pages(full, out);
    } else if (entry.name === 'page.js') {
      out.push(full);
    }
  }
  return out;
}

for (const file of pages(path.join(root, 'app'))) {
  const route = `/${path.relative(path.join(root, 'app'), path.dirname(file)).replace(/\\/g, '/')}`;
  /* Une page qui ne fait que rediriger ne s'affiche pas : rien à vérifier. */
  const text = read(file);
  if (/redirect\(/.test(text) && !/<h1[ >]/.test(text)) continue;
  const meta = metadataFor(file);
  if (!meta.title) problems.push(`${route}: pas de titre`);
  if (!meta.description) problems.push(`${route}: pas de meta description`);
}

/* Pages statiques de public/ : tout doit être dans le fichier. */
for (const name of fs.readdirSync(path.join(root, 'public'))) {
  if (!name.endsWith('.html')) continue;
  const text = read(path.join(root, 'public', name));
  const titles = count(text, /<title[ >]/g);
  const descriptions = count(text, /<meta name="description"/g);
  const h1 = count(text, /<h1[ >]/g);
  if (titles !== 1) problems.push(`public/${name}: ${titles} <title>`);
  if (descriptions !== 1) problems.push(`public/${name}: ${descriptions} meta description`);
  if (h1 !== 1) problems.push(`public/${name}: ${h1} <h1>`);
}

/* Liens absolus vers le déploiement, dans le HTML et les composants. */
const absolute = [];
const allowed = new Set(['lib/jsonld.js']);
function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(html|js|mjs)$/.test(entry.name)) out.push(full);
  }
  return out;
}
for (const dir of ['app', 'public', 'lib']) {
  for (const file of walk(path.join(root, dir))) {
    const rel = path.relative(root, file).replace(/\\/g, '/');
    if (allowed.has(rel) || rel === 'public/llms.txt') continue;
    if (/href="https:\/\/devsky-eta\.vercel\.app/.test(read(file))) absolute.push(rel);
  }
}

if (problems.length) {
  console.error('Règles de page non respectées :\n' + problems.map((p) => `  ${p}`).join('\n'));
}
if (absolute.length) {
  console.error(
    'Liens absolus vers le déploiement (mettre des chemins relatifs) :\n' +
      absolute.map((a) => `  ${a}`).join('\n'),
  );
}
if (!problems.length && !absolute.length) {
  console.log('Pages : titre, description, un seul h1 ; liens relatifs.');
}
process.exit(problems.length || absolute.length ? 1 : 0);
