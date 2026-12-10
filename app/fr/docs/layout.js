import Link from 'next/link';
import './docs.css';
import { NAV, SEARCH_PAGES } from './content/index.js';
import { MobileNav, SideNav } from './nav.js';
import Search from './search.js';

export const metadata = {
  title: 'Documentation Devsky',
  description: 'Installer la CLI, démarrer une VM Debian ou Alpine, se connecter, sauvegarder et facturer : la documentation Devsky.',
};

export default function DocsLayout({ children }) {
  return (
    <div className="docs">
      <header className="docs-top">
        <Link className="docs-brand" href="/fr/docs" aria-label="Documentation Devsky">
          <img src="/cloud.webp" alt="" width="24" height="24" />
          devsky
          <span>docs</span>
        </Link>

        <nav className="docs-tabs" aria-label="Sections">
          <Link className="docs-tab on" href="/fr/docs">
            Documentation
          </Link>
          <Link className="docs-tab" href="/fr/docs/tarifs">
            Tarifs
          </Link>
          <Link className="docs-tab" href="/fr/docs/api/introduction">
            API
          </Link>
        </nav>

        <div className="docs-top-end">
          <Search pages={SEARCH_PAGES} />
          <Link className="docs-cta" href="/fr/compte">
            Compte
          </Link>
        </div>
      </header>

      <div className="docs-body">
        <MobileNav nav={NAV} />
        <SideNav nav={NAV} />
        {children}
      </div>
    </div>
  );
}
