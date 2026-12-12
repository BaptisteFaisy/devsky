import Link from 'next/link';
import '../../docs/docs.css';
import './en-docs.css';
import SideNav from '../../docs/side-nav.js';
import { NAV } from './content.js';

export const metadata = {
  title: { default: 'Machines · Devsky Docs', template: '%s · Devsky Docs' },
  description:
    'Devsky machines: large (30 vCPU / 15 GB) or small (4 vCPU / 8 GB), 200 GB of disk, minimal Debian 13 / Alpine 3.25 images, /dev/kvm nested virtualization, and fail-fast starts. $0.01 per 30-minute block.',
};

/* English Machines docs under /en/docs (the /docs tree redirects to the
   canonical French docs at /fr/docs). Reuses the EN docs shell styling and
   side navigation from app/docs. */
export default function EnDocsLayout({ children }) {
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
          <Link className="docs-brand" href="/en/docs/machines">
            <img src="/cloud.webp" alt="" width="27" height="27" />
            devsky<em>docs</em>
          </Link>
          <nav className="docs-top-nav" aria-label="Documentation sections">
            <Link href="/en/docs/machines">Machines</Link>
            <a href="/get-started">Quickstart</a>
            <Link href="/fr/docs/machines">FR</Link>
          </nav>
          <div className="docs-top-actions">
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
          <Link href="/en/docs/machines">Machines</Link>
          <Link href="/fr/docs/machines">Version française</Link>
          <Link href="/compte">Account</Link>
        </nav>
      </footer>
    </div>
  );
}
