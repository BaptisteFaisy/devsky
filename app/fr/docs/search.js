'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const plain = (value) =>
  String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/* Recherche locale : titre, description, groupe et mots-clés. Aucune requête. */
export default function Search({ pages }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const field = useRef(null);
  const router = useRouter();

  const results = useMemo(() => {
    const terms = plain(query).split(/\s+/).filter(Boolean);
    if (!terms.length) return pages.slice(0, 9);
    return pages
      .filter((page) => {
        const haystack = plain(`${page.title} ${page.desc} ${page.group} ${page.keywords}`);
        return terms.every((term) => haystack.includes(term));
      })
      .slice(0, 12);
  }, [pages, query]);

  useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(true);
      }
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    setActive(0);
    const id = setTimeout(() => field.current?.focus(), 20);
    return () => clearTimeout(id);
  }, [open]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  const go = (index) => {
    const page = results[index];
    if (!page) return;
    close();
    router.push(page.href);
  };

  return (
    <>
      <button className="docs-searchbtn" type="button" onClick={() => setOpen(true)} aria-label="Rechercher dans la documentation">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <span>Rechercher…</span>
        <kbd>⌘K</kbd>
      </button>

      {open && (
        <div className="docs-modal" onMouseDown={(event) => event.target === event.currentTarget && close()}>
          <div className="docs-modal-box" role="dialog" aria-modal="true" aria-label="Recherche">
            <input
              ref={field}
              value={query}
              placeholder="Rechercher une page…"
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown') {
                  event.preventDefault();
                  setActive((i) => Math.min(i + 1, results.length - 1));
                } else if (event.key === 'ArrowUp') {
                  event.preventDefault();
                  setActive((i) => Math.max(i - 1, 0));
                } else if (event.key === 'Enter') {
                  event.preventDefault();
                  go(active);
                }
              }}
            />
            <div className="docs-results">
              {results.length === 0 && <p className="docs-empty">Aucun résultat pour « {query} ».</p>}
              {results.map((page, index) => (
                <Link
                  key={page.href}
                  href={page.href}
                  className={`docs-result${index === active ? ' on' : ''}`}
                  onClick={close}
                  onMouseEnter={() => setActive(index)}
                >
                  <span className="grp">{page.group}</span>
                  <b>{page.title}</b>
                  <span>{page.desc}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
