/* Assemblage de la documentation : ordre des groupes et des pages. */

import demarrage from './demarrage.js';
import cli from './cli.js';
import machines from './machines.js';
import acces from './acces.js';
import snapshots from './snapshots.js';
import compte from './compte.js';
import equipes from './equipes.js';
import securite from './securite.js';
import guides from './guides.js';
import api from './api.js';
import aide from './aide.js';

export const GROUPS = [
  'Démarrage',
  'CLI',
  'Machines',
  'Accès',
  'Snapshots',
  'Compte et facturation',
  'Équipes',
  'Sécurité',
  'Guides',
  'API',
  'Aide',
];

export const PAGES = [
  ...demarrage,
  ...cli,
  ...machines,
  ...acces,
  ...snapshots,
  ...compte,
  ...equipes,
  ...securite,
  ...guides,
  ...api,
  ...aide,
];

/* Le sommaire suit l'ordre de déclaration des pages. */
export const NAV = GROUPS.map((group) => ({
  group,
  items: PAGES.filter((page) => page.group === group),
})).filter((section) => section.items.length > 0);

export const hrefFor = (page) => (page.slug ? `/fr/docs/${page.slug}` : '/fr/docs');

const index = new Map(PAGES.map((page, position) => [page.slug, { page, position }]));

export function findPage(slug) {
  return index.get(slug)?.page || null;
}

export function neighbours(slug) {
  const entry = index.get(slug);
  if (!entry) return { prev: null, next: null };
  return {
    prev: PAGES[entry.position - 1] || null,
    next: PAGES[entry.position + 1] || null,
  };
}

/* Liste plate et sérialisable pour la recherche côté navigateur. */
export const SEARCH_PAGES = PAGES.map((page) => ({
  slug: page.slug,
  title: page.title,
  desc: page.desc,
  group: page.group,
  keywords: page.keywords || '',
  href: hrefFor(page),
}));
