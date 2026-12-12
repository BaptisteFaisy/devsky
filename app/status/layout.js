import Link from 'next/link';
import '../(comptes)/comptes.css';
import './status.css';

export const metadata = {
  title: { absolute: 'System status · Devsky' },
  description: 'Live status of the Devsky API, VM creation, the R630 server and the CI runner, measured every minute.',
};

export default function StatusLayout({ children }) {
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
          <Link className="sky-link" href="/fr/statut" hrefLang="fr" aria-label="Version française">
            FR
          </Link>
          <Link className="sky-link" href="/">
            Back to site
          </Link>
        </span>
      </header>
      <main className="sky-main">{children}</main>
    </div>
  );
}
