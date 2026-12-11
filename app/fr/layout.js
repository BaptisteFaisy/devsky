import Link from 'next/link';
import LangLink from '../lang-link';
import '../(comptes)/comptes.css';

export const metadata = { title: 'Devsky · Compte' };

/* Pages françaises : mêmes styles que le compte anglais, en-tête français. */
export default function FrLayout({ children }) {
  return (
    <div className="sky">
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link
        href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600&family=Inter+Tight:wght@400;500;600&display=swap"
        rel="stylesheet"
      />
      <header className="sky-nav">
        <Link className="sky-brand" href="/fr">
          <img src="/cloud.webp" alt="" width="26" height="26" />
          devsky
        </Link>
        <span style={{ display: 'inline-flex', gap: 18, alignItems: 'center' }}>
          <Link className="sky-link" href="/fr/docs">
            Docs
          </Link>
          <LangLink className="sky-link" lang="en" aria-label="English version">
            EN
          </LangLink>
          <Link className="sky-link" href="/fr/docs/guides/agents">
            Guide
          </Link>
          <Link className="sky-link" href="/fr">
            Retour au site
          </Link>
        </span>
      </header>
      <main className="sky-main">{children}</main>
    </div>
  );
}
