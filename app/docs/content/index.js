/* Assemble the English documentation: page order, groups and helpers. */

import start from './start.js';
import reference from './reference.js';
import machines from './machines.js';
import organizations from './organizations.js';
import environments from './environments.js';
import guides from './guides.js';
import help from './help.js';

export const PAGES = [...start, ...reference, ...machines, ...organizations, ...environments, ...guides, ...help];

const groupPages = (name) => PAGES.filter((page) => page.group === name && page.slug);

export const NAV = [
  {
    title: 'Start',
    items: [
      { href: '/docs', label: 'Overview', exact: true },
      { href: '/get-started', label: 'Quickstart', external: true },
      ...groupPages('Start').map((page) => ({ href: hrefFor(page), label: page.title })),
    ],
  },
  {
    title: 'Reference',
    items: groupPages('Reference').map((page) => ({ href: hrefFor(page), label: page.title })),
  },
  {
    title: 'Machines',
    items: groupPages('Machines').map((page) => ({ href: hrefFor(page), label: page.title })),
  },
  {
    title: 'Teams',
    items: groupPages('Teams').map((page) => ({ href: hrefFor(page), label: page.title })),
  },
  {
    title: 'Environments',
    items: groupPages('Environments').map((page) => ({ href: hrefFor(page), label: page.title })),
  },
  {
    title: 'Guides',
    items: groupPages('Guides').map((page) => ({ href: hrefFor(page), label: page.title })),
  },
  {
    title: 'Help',
    items: groupPages('Help').map((page) => ({ href: hrefFor(page), label: page.title })),
  },
];

export function hrefFor(page) {
  return page.slug ? `/docs/${page.slug}` : '/docs';
}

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
