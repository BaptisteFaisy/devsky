'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const isActive = (pathname, page) => {
  const href = page.slug ? `/fr/docs/${page.slug}` : '/fr/docs';
  return pathname === href;
};

function Groups({ nav, pathname, onNavigate }) {
  return nav.map((section) => (
    <div className="docs-group" key={section.group}>
      <p>{section.group}</p>
      {section.items.map((page) => {
        const href = page.slug ? `/fr/docs/${page.slug}` : '/fr/docs';
        return (
          <Link
            key={href}
            href={href}
            className={`docs-navlink${isActive(pathname, page) ? ' on' : ''}`}
            onClick={onNavigate}
          >
            {page.title}
          </Link>
        );
      })}
    </div>
  ));
}

export function SideNav({ nav }) {
  const pathname = usePathname() || '';
  return (
    <aside className="docs-side" aria-label="Sommaire de la documentation">
      <Groups nav={nav} pathname={pathname} />
    </aside>
  );
}

export function MobileNav({ nav }) {
  const pathname = usePathname() || '';
  return (
    <details className="docs-mobile-nav" key={pathname}>
      <summary>Sommaire de la documentation</summary>
      <Groups nav={nav} pathname={pathname} onNavigate={() => {}} />
    </details>
  );
}
