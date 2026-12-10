import Link from 'next/link';

export default function DocsNotFound() {
  return (
    <div className="docs-main">
      <article className="docs-article">
        <nav className="docs-bread" aria-label="Fil d’Ariane">
          <Link href="/fr/docs">Documentation</Link>
          <span aria-hidden="true">/</span>
          <span>Page introuvable</span>
        </nav>
        <h1>Cette page n’existe pas</h1>
        <p className="docs-lede">Le lien est peut-être ancien, ou la page a changé de nom.</p>
        <div className="d-cards">
          <Link className="d-card" href="/fr/docs">
            <b>Retour au démarrage</b>
            <span>Installer la CLI et lancer une première VM.</span>
          </Link>
          <Link className="d-card" href="/fr/docs/cli">
            <b>La CLI</b>
            <span>Toutes les commandes en un tableau.</span>
          </Link>
        </div>
      </article>
    </div>
  );
}
