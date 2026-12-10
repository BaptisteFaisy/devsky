import Link from 'next/link';
import { Blocks, tocOf } from './blocks.js';
import { hrefFor, neighbours } from './content/index.js';

/* Une page de documentation : article, pagination, colonne « sur cette page ». */
export default function DocPage({ page }) {
  const toc = tocOf(page.blocks);
  const { prev, next } = neighbours(page.slug);

  return (
    <>
      <div className="docs-main">
        <article className="docs-article">
          <nav className="docs-bread" aria-label="Fil d’Ariane">
            <Link href="/fr/docs">Documentation</Link>
            <span aria-hidden="true">/</span>
            <span>{page.group}</span>
          </nav>

          <h1>{page.title}</h1>
          <p className="docs-lede">{page.desc}</p>

          <Blocks blocks={page.blocks} />

          <nav className="docs-pager" aria-label="Pages voisines">
            {prev ? (
              <Link href={hrefFor(prev)}>
                <small>Précédent</small>
                {prev.title}
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link className="right" href={hrefFor(next)}>
                <small>Suivant</small>
                {next.title}
              </Link>
            )}
          </nav>

          <footer className="docs-foot">
            <Link href="/fr/compte">Espace client</Link>
            <Link href="/fr#contact">Contact</Link>
            <Link href="/fr/docs/aide/statut">Disponibilité</Link>
            <span>Devsky · Documentation</span>
          </footer>
        </article>
      </div>

      {toc.length > 0 && (
        <aside className="docs-toc" aria-label="Sur cette page">
          <p>Sur cette page</p>
          {toc.map((item, i) => (
            <a key={`${item.id}-${i}`} href={`#${item.id}`} className={item.sub ? 'sub' : undefined}>
              {item.text}
            </a>
          ))}
        </aside>
      )}
    </>
  );
}
