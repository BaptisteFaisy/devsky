import Link from 'next/link';
import { Blocks } from '../../docs/blocks.js';
import { hrefFor, neighbours } from './content.js';

/* Same article shell as app/docs/doc-page.js, with /en/docs hrefs. */
export default function DocPage({ page }) {
  const { prev, next } = neighbours(page.slug);

  return (
    <>
      <div className="d-head">
        <p className="d-crumb">
          <Link href="/en/docs/machines">Docs</Link>
          <span aria-hidden="true">/</span>
          <span>{page.group}</span>
        </p>
        <h1>{page.title}</h1>
        <p className="d-lede">{page.desc}</p>
      </div>

      <Blocks blocks={page.blocks} />

      <nav className="d-pager" aria-label="Documentation pagination">
        {prev ? (
          <Link className="d-pager-link prev" href={hrefFor(prev)}>
            <span>Previous</span>
            <b>{prev.title}</b>
          </Link>
        ) : (
          <span className="d-pager-gap" />
        )}
        {next ? (
          <Link className="d-pager-link next" href={hrefFor(next)}>
            <span>Next</span>
            <b>{next.title}</b>
          </Link>
        ) : (
          <span className="d-pager-gap" />
        )}
      </nav>
    </>
  );
}
