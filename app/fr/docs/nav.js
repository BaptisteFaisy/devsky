'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const hrefOf = (page) => (page.slug ? `/fr/docs/${page.slug}` : '/fr/docs');

function Groups({ nav, pathname }) {
  return nav.map((section) => {
    const active = section.items.some((page) => pathname === hrefOf(page));
    return (
      <details className="docs-group" key={section.group} open={active || undefined}>
        <summary>{section.group}</summary>
        {section.items.map((page) => {
          const href = hrefOf(page);
          return (
            <Link
              key={href}
              href={href}
              className={`docs-navlink${pathname === href ? ' on' : ''}`}
            >
              {page.title}
            </Link>
          );
        })}
      </details>
    );
  });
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
      <Groups nav={nav} pathname={pathname} />
    </details>
  );
}
