'use client';

import { usePathname } from 'next/navigation';

const PAGES = new Set(['compte', 'connexion', 'inscription']);

function section(pathname) {
  const parts = (pathname || '/').split('/').filter(Boolean);
  const name = parts[0] === 'en' || parts[0] === 'fr' ? parts[1] : parts[0];
  return PAGES.has(name) ? name : null;
}

export default function LangLink({ lang, children, ...props }) {
  const pathname = usePathname() || '/';
  const page = section(pathname);
  const href = page ? `/${lang}/${page}` : lang === 'fr' ? '/fr' : '/';

  return (
    <a href={href} hrefLang={lang} {...props}>
      {children}
    </a>
  );
}
