import { JsonLd, breadcrumbs, itemList, webPage } from '../../../lib/jsonld.js';
import './ressources.css';

export const metadata = {
  title: 'Ressources Devsky',
  description:
    'Guides, documentation et outils Devsky pour lancer vos agents IA sur un VPS à Paris, à 0,02 $ de l’heure.',
};

/* La page ressources a sa propre adresse (/fr/ressources) ; aucun extrait
   n'apparaît sur la page d'accueil. */
const CARDS = [
  {
    k: 'Documentation',
    title: 'La documentation',
    desc: 'Installer la CLI, démarrer une VM Debian ou Alpine, se connecter et facturer.',
    href: '/fr/docs',
  },
  {
    k: 'Démarrage',
    title: 'Démarrage rapide',
    desc: 'Une commande pour lancer votre première machine, avec la session d’exemple.',
    href: '/fr/get-started',
  },
  {
    k: 'Guide',
    title: 'Faire tourner des agents',
    desc: 'Codex, Claude Code, OpenCode et Pi : ce qui est préinstallé et comment le lancer.',
    href: '/fr/run-agents',
  },
  {
    k: 'Référence',
    title: 'La CLI',
    desc: 'Chaque commande, le modèle de session et les variables d’environnement.',
    href: '/fr/docs/cli',
  },
  {
    k: 'Tarifs',
    title: 'Les prix',
    desc: '0,02 $ de l’heure, une VM 30 vCPU et 15 Go de mémoire, sans engagement.',
    href: '/fr/docs/tarifs',
  },
  {
    k: 'API',
    title: 'L’API HTTP',
    desc: 'État du parc, exécution authentifiée et routes de compte utilisées par la CLI.',
    href: '/fr/docs/api/introduction',
  },
];

export default function Ressources() {
  return (
    <article className="res">
      <JsonLd
        data={{
          '@graph': [
            webPage({
              type: 'CollectionPage',
              name: 'Ressources Devsky',
              description:
                'Guides, documentation et références Devsky pour lancer et exploiter des agents IA sur un VPS à Paris.',
              path: '/fr/ressources',
              lang: 'fr',
            }),
            breadcrumbs('/fr/ressources', [
              { name: 'Devsky', path: '/fr' },
              { name: 'Ressources', path: '/fr/ressources' },
            ]),
            itemList(
              'Ressources Devsky',
              CARDS.map((card) => ({
                name: card.title,
                description: card.desc,
                url: `https://devsky-eta.vercel.app${card.href}`,
              })),
            ),
          ],
        }}
      />
      <header className="res-head">
        <p className="res-crumb">Ressources</p>
        <h1>Tout pour lancer vos agents.</h1>
        <p className="res-lede">
          Les guides, la documentation et les références Devsky, au même endroit. Une machine à Paris,
          30 vCPU et 200 Go de SSD, à 0,02 $ de l’heure.
        </p>
      </header>

      <div className="res-grid">
        {CARDS.map((card) => (
          <a className="res-card" key={card.href} href={card.href}>
            <span className="res-k">{card.k}</span>
            <h2>{card.title}</h2>
            <p>{card.desc}</p>
            <span className="res-go">Ouvrir →</span>
          </a>
        ))}
      </div>

      <div className="res-note">
        <span className="res-note-dot" aria-hidden="true" />
        <p>
          Les articles arrivent bientôt. En attendant, la documentation répond à la plupart des
          questions, et le support reste joignable depuis le site.
        </p>
      </div>
    </article>
  );
}
