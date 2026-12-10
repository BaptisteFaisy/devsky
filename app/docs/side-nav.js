'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function SideNav({ nav }) {
  const pathname = usePathname() || '';

  return (
    <nav className="d-side-nav" aria-label="Documentation">
      {nav.map((group) => (
        <div className="d-side-group" key={group.title}>
          <p className="d-side-label">{group.title}</p>
          {group.items.map((item) => {
            const active = pathname === item.href;
            const className = `d-side-link${active ? ' is-active' : ''}`;
            return item.external ? (
              <a key={item.href} className={className} href={item.href}>
                {item.label}
              </a>
            ) : (
              <Link
                key={item.href}
                className={className}
                href={item.href}
                aria-current={active ? 'page' : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
