import Link from 'next/link';
import LangLink from '../lang-link';
import './comptes.css';

export const metadata = { title: 'Devsky · Account' };

/* English client area (default). French pages live under /fr with their own header. */
export default function ComptesLayout({ children }) {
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
