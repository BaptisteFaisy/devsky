/* Documentation Devsky — miroir page pour page de docs.boat.dev.
 *
 * Les slugs sont ceux de Boat. Les pages déjà rédigées pour Devsky sont
 * réutilisées telles quelles (champ `legacy`) ; les autres reçoivent une page
 * miroir qui dit ce que fait Boat et ce que Devsky propose à la place.
 */

import demarrage from './demarrage.js';
import cliPages from './cli.js';
import machines from './machines.js';
import acces from './acces.js';
import snapshots from './snapshots.js';
import compte from './compte.js';
import securite from './securite.js';
import legacyGuides from './guides.js';
import apiPages from './api.js';
import aide from './aide.js';
import equipes from './equipes.js';
import environnements from './environnements.js';
import travaux from './travaux.js';
import boatGuides from './boat-guides.js';
import boatApi from './boat-api.js';
import { API_GROUP_TEXT, GUIDE_GROUPS } from './boat-groups.js';

const LEGACY = new Map();
for (const list of [demarrage, cliPages, machines, acces, snapshots, compte, securite, legacyGuides, apiPages, aide, equipes, environnements, travaux]) {
  for (const page of list) LEGACY.set(page.slug, page);
}

const STATUS_LABEL = {
  ok: 'Disponible sur Devsky',
  partial: 'Partiellement disponible sur Devsky',
  absent: 'Non disponible sur Devsky',
};

const STATUS_TEXT = {
  ok: "Cette fonctionnalité existe sur Devsky, avec les différences décrites sur cette page.",
  partial:
    "Devsky couvre une partie de ce sujet. Les éléments propres à Boat qui ne s'appliquent pas ici sont signalés dans le texte.",
  absent:
    "Devsky ne propose pas cette fonctionnalité aujourd'hui. La page est conservée pour que la documentation suive la même structure que celle de Boat ; elle indique l'équivalent le plus proche.",
};

/* Traduction des titres d'endpoints (les noms techniques restent en anglais). */
const API_VERBS = [
  ['Get the caller\'s address', "Adresse de l'appelant"],
  ['Turn the AI credentials proxy on or off', "Activer ou désactiver le proxy d'identifiants IA"],
  ['Block or unblock', 'Bloquer ou débloquer'],
  ['Permanently delete', 'Supprimer définitivement'],
  ['Stop and archive', 'Arrêter et archiver'],
  ['Create', 'Créer'],
  ['Delete', 'Supprimer'],
  ['Update', 'Mettre à jour'],
  ['Rotate', 'Renouveler'],
  ['Revoke', 'Révoquer'],
  ['Remove', 'Retirer'],
  ['Replace', 'Remplacer'],
  ['Resume', 'Reprendre'],
  ['Attach', 'Attacher'],
  ['Detach', 'Détacher'],
  ['Interrupt', 'Interrompre'],
  ['Share', 'Partager'],
  ['Unshare', 'Retirer le partage'],
  ['Move', 'Déplacer'],
  ['Search', 'Rechercher'],
  ['Find', 'Trouver'],
  ['Write', 'Écrire'],
  ['Read', 'Lire'],
  ['Prompt', 'Solliciter'],
  ['Steer', 'Orienter'],
  ['List', 'Lister'],
  ['Get', 'Obtenir'],
  ['Set', 'Définir'],
  ['Add', 'Ajouter'],
  ['Start', 'Démarrer'],
  ['Stop', 'Arrêter'],
  ['Fork', 'Cloner'],
];

const NOUNS = [
  ['Network policy', 'politique réseau'],
  ['Saved snapshot', 'snapshot sauvegardée'],
  ['sandbox', 'sandbox'],
  ['snapshot', 'snapshot'],
  ['webhook', 'webhook'],
];

function frenchApiTitle(title) {
  let out = title;
  for (const [from, to] of API_VERBS) {
    if (out.startsWith(from)) {
      out = to + out.slice(from.length);
      break;
    }
  }
  for (const [from, to] of NOUNS) {
    out = out.replace(new RegExp(`\\b${from}`, 'g'), to);
  }
  return out;
}

function mirrorBlocks(page, groupText) {
  const blocks = [{ t: 'p', text: page.desc }];
  blocks.push({
    t: 'note',
    kind: page.status === 'ok' ? 'info' : 'warn',
    title: STATUS_LABEL[page.status],
    text: STATUS_TEXT[page.status],
  });
  blocks.push({ t: 'h2', text: 'Sur Boat' });
  blocks.push({ t: 'p', text: groupText.boat });
  blocks.push({ t: 'h2', text: 'Sur Devsky' });
  blocks.push({ t: 'p', text: groupText.devsky });
  if (page.alt) {
    blocks.push({
      t: 'cards',
      items: [
        {
          title: 'Équivalent le plus proche sur Devsky',
          desc: 'La page Devsky qui couvre le sujet dans le produit actuel.',
          href: `/fr/docs/${page.alt}`,
        },
      ],
    });
  }
  blocks.push({ t: 'h2', text: 'Page d’origine' });
  blocks.push({
    t: 'p',
    text: `[${page.title} sur docs.boat.dev](https://docs.boat.dev/${page.slug})`,
  });
  return blocks;
}

function resolveGuide(entry) {
  const [slug, title, status, legacySlug, alt] = entry;
  const legacy = legacySlug ? LEGACY.get(legacySlug) : null;
  const finalStatus = status || (legacy ? 'ok' : 'absent');
  let blocks;
  if (legacy) {
    blocks = legacy.blocks;
    if (finalStatus === 'partial') {
      blocks = [
        {
          t: 'note',
          kind: 'warn',
          title: STATUS_LABEL.partial,
          text: STATUS_TEXT.partial,
        },
        ...blocks,
      ];
    }
  } else {
    blocks = null;
  }
  return {
    slug,
    group: '',
    title,
    desc: legacy?.desc || `${title} — page miroir de la documentation Boat, avec l'état de cette fonctionnalité sur Devsky.`,
    status: finalStatus,
    alt,
    legacy: Boolean(legacy),
    blocks,
  };
}

const GUIDE_SECTIONS = boatGuides.map((section) => ({
  group: section.group,
  items: section.pages.map(resolveGuide),
}));

for (const section of GUIDE_SECTIONS) {
  for (const page of section.items) {
    page.group = section.group;
    page.blocks = page.blocks || mirrorBlocks(page, GUIDE_GROUPS[section.group]);
  }
}

const API_SECTIONS = boatApi.map((section) => ({
  group: `API · ${section.group}`,
  items: section.pages.map((page) => {
    const title = frenchApiTitle(page.title);
    return {
      slug: page.slug,
      group: `API · ${section.group}`,
      title,
      desc: `Endpoint « ${title} » de l'API Boat, non disponible sur Devsky.`,
      status: 'absent',
      blocks: mirrorBlocks(
        {
          slug: page.slug,
          title,
          status: 'absent',
          desc: `La référence Boat documente l'endpoint « ${title} ». Devsky n'expose pas cet endpoint : son API HTTP se limite aux routes du site et de la CLI.`,
          alt: 'api/v1',
        },
        API_GROUP_TEXT,
      ),
    };
  }),
}));

export const SECTIONS = [...GUIDE_SECTIONS, ...API_SECTIONS];
export const PAGES = SECTIONS.flatMap((section) => section.items);
export const NAV = SECTIONS.map(({ group, items }) => ({ group, items }));
export const GROUPS = NAV.map((section) => section.group);

export const hrefFor = (page) => `/fr/docs/${page.slug}`;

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

export const SEARCH_PAGES = PAGES.map((page) => ({
  slug: page.slug,
  title: page.title,
  desc: page.desc,
  group: page.group,
  keywords: `${page.slug} ${page.group} ${page.title}`,
  href: hrefFor(page),
}));
