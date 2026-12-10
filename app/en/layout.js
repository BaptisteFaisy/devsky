import Link from 'next/link';
import LangLink from '../lang-link';
import '../(comptes)/comptes.css';

export const metadata = { title: 'Devsky · Account' };

/* English account pages: same styling as the French (comptes) layout, own header. */
export default function EnLayout({ children }) {
  return (
    <div className="sky">
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link
        href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600&family=Inter+Tight:wght@400;500;600&display=swap"
        rel="stylesheet"
      />
      <header className="sky-nav">
        <Link className="sky-brand" href="/">
          <img src="/cloud.webp" alt="" width="26" height="26" />
          devsky
        </Link>
        <span style={{ display: 'inline-flex', gap: 18, alignItems: 'center' }}>
          <Link className="sky-link" href="/docs">
            Docs
          </Link>
          <LangLink className="sky-link" lang="fr" aria-label="Version française">
            FR
          </LangLink>
          <Link className="sky-link" href="/">
            Back to site
          </Link>
        </span>
      </header>
      <main className="sky-main">{children}</main>
    </div>
  );
}
