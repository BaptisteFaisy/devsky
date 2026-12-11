/* Données structurées : un seul endroit pour le vocabulaire schema.org du site.
 *
 * Chaque page doit décrire ce qu'elle est : le layout racine pose
 * l'organisation et le site, puis la page ajoute son propre objet
 * (WebPage, CollectionPage, ItemList, Product…). Voir README, « Données
 * structurées ».
 */

export const SITE = 'https://devsky-eta.vercel.app';

export function organization() {
  return {
    '@type': 'Organization',
    '@id': `${SITE}/#organisation`,
    name: 'Devsky',
    url: SITE,
    logo: `${SITE}/cloud.png`,
    description:
      'VPS Linux à Paris pour faire tourner des agents IA : 30 vCPU, 15 Go de RAM et 200 Go de NVMe à 0,02 $ de l’heure.',
    sameAs: [
      'https://x.com/BFaisy22917',
      'https://www.linkedin.com/in/ga%C3%AFa-samama-giudicelli/',
      'https://github.com/devsky-cloud',
    ],
  };
}

export function website(lang = 'en') {
  return {
    '@type': 'WebSite',
    '@id': `${SITE}/#site`,
    url: SITE,
    name: 'Devsky',
    inLanguage: lang,
    publisher: { '@id': `${SITE}/#organisation` },
  };
}

export function webPage({ name, description, path, lang = 'en', type = 'WebPage' }) {
  return {
    '@type': type,
    '@id': `${SITE}${path}#page`,
    url: `${SITE}${path}`,
    name,
    description,
    inLanguage: lang,
    isPartOf: { '@id': `${SITE}/#site` },
    about: { '@id': `${SITE}/#organisation` },
  };
}

export function breadcrumbs(path, items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${SITE}${item.path}`,
    })),
  };
}

/* Offre VPS : sert la page d'accueil et le comparateur. */
export function productOffer({ price = '0.02', unit = 'HOUR', path = '/fr' } = {}) {
  return {
    '@type': 'Product',
    name: 'Devsky VPS',
    description:
      'Une machine Linux à Paris : 30 vCPU, 15 Go de RAM, 200 Go de SSD, agents IA préinstallés.',
    url: `${SITE}${path}`,
    brand: { '@type': 'Brand', name: 'Devsky' },
    offers: {
      '@type': 'Offer',
      price,
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      url: `${SITE}${path}`,
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price,
        priceCurrency: 'USD',
        unitCode: unit,
      },
    },
  };
}

export function itemList(name, items) {
  return {
    '@type': 'ItemList',
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      url: item.url,
      ...(item.description ? { description: item.description } : {}),
    })),
  };
}

/* Le composant qui écrit le JSON-LD dans la page. */
export function JsonLd({ data }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', ...data }) }}
    />
  );
}

export function graph(...objects) {
  return { '@graph': objects };
}
