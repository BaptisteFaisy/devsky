import Link from 'next/link';
import './docs.css';
import SideNav from './side-nav.js';
import { NAV } from './content/index.js';

export const metadata = {
  title: { default: 'Docs · Devsky', template: '%s · Devsky Docs' },
  description: 'Devsky documentation: install the CLI, run 30 vCPU / 15 GB / 200 GB VMs on Debian 13 or Alpine 3.25, and use the HTTP API. $0.01 per 30-minute block.',
};

export default function DocsLayout({ children }) {
  return (
    <div className="docs">
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link
        href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600&family=Inter+Tight:wght@400;500;600&family=Geist+Mono:wght@400;500&display=swap"
        rel="stylesheet"
      />

      <header className="docs-top">
        <div className="docs-top-in">
          <Link className="docs-brand" href="/">
            <img src="/cloud.webp" alt="" width="27" height="27" />
            devsky<em>docs</em>
          </Link>
          <nav className="docs-top-nav" aria-label="Documentation sections">
            <Link href="/docs">Docs</Link>
            <a href="/get-started">Quickstart</a>
            <Link href="/docs/cli">CLI</Link>
            <Link href="/docs/api">API</Link>
          </nav>
          <div className="docs-top-actions">
            <a className="docs-lang" href="/fr/get-started" hrefLang="fr" aria-label="Version française">
              FR
            </a>
            <Link className="docs-btn ghost" href="/connexion">Sign in</Link>
            <a className="docs-btn dark" href="/get-started">
              Get started <span className="ar" aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </header>

      <details className="docs-mobile">
        <summary>Documentation menu</summary>
        <SideNav nav={NAV} />
      </details>

      <div className="docs-shell">
        <aside className="docs-side">
          <div className="docs-side-in">
            <SideNav nav={NAV} />
            <div className="d-side-card">
              Need your balance?<br />
              <Link href="/compte">Open your dashboard</Link> to top up and see your VMs.
            </div>
          </div>
        </aside>
        <main className="docs-main" id="main">{children}</main>
      </div>

      <footer className="docs-foot">
        <span>© 2026 Devsky · VPS for AI agents</span>
        <nav aria-label="Footer">
          <Link href="/">Home</Link>
          <a href="/get-started">Quickstart</a>
          <Link href="/docs/cli">CLI</Link>
          <Link href="/docs/api">API</Link>
          <Link href="/compte">Account</Link>
        </nav>
      </footer>
    </div>
  );
}
