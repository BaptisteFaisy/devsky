/* English Machines pages, served under /en/docs.
 *
 * The content source stays in app/docs/content/machines.js (shared with the
 * /docs shell). /docs itself redirects to the canonical French docs
 * (/fr/docs/*, see next.config.mjs), so these thin routes reuse the EN
 * blocks/nav/shell components but with /en/docs hrefs. Links inside the
 * content that point at other /docs/* pages are remapped to the canonical
 * French URLs; links to the Machines pages themselves stay in English. */

import machines from '../../docs/content/machines.js';

function remapLinks(value) {
  if (typeof value === 'string') {
    return value
      .replaceAll('/docs/', '/fr/docs/')
      .replaceAll('/fr/docs/machines', '/en/docs/machines');
  }
  if (Array.isArray(value)) return value.map(remapLinks);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, remapLinks(v)]));
  }
  return value;
}

export const PAGES = machines.map((page) => ({ ...page, blocks: remapLinks(page.blocks) }));

export function hrefFor(page) {
  return page.slug ? `/en/docs/${page.slug}` : '/en/docs';
}

export const NAV = [
  {
    title: 'Machines',
    items: PAGES.map((page) => ({ href: hrefFor(page), label: page.title })),
  },
];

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
