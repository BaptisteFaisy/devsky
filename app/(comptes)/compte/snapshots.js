'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const T = {
  fr: {
    title: 'Vos snapshots',
    intro: 'Vos sessions sauvegardées. Démarrez-en une pour lancer une VM avec exactement cet état.',
    empty: 'Aucune snapshot pour le moment. Cochez « Conserver les données (snapshot) » avant d’arrêter une VM.',
    start: 'Démarrer',
    starting: 'Démarrage…',
    rename: 'Renommer',
    saving: 'Enregistrement…',
    save: 'Enregistrer',
    cancel: 'Annuler',
    namePlaceholder: 'Nom de la snapshot',
    untitled: 'Snapshot',
    started: 'VM {name} démarrée depuis la snapshot.',
    error: 'Action impossible.',
  },
  en: {
    title: 'Your snapshots',
    intro: 'Your saved sessions. Start one to launch a VM with exactly that state.',
    empty: 'No snapshot yet. Tick “Keep session data (snapshot)” before stopping a VM.',
    start: 'Start',
    starting: 'Starting…',
    rename: 'Rename',
    saving: 'Saving…',
    save: 'Save',
    cancel: 'Cancel',
    namePlaceholder: 'Snapshot name',
    untitled: 'Snapshot',
    started: 'VM {name} started from the snapshot.',
    error: 'Action failed.',
  },
};

const osLabel = (os) => (os === 'alpine' ? 'Alpine 3.25' : 'Debian 13');

const when = (seconds, lang) => {
  if (!seconds) return '';
  try {
    return new Date(seconds * 1000).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US', {
      dateStyle: 'short',
      timeStyle: 'short',
    });
  } catch {
    return '';
  }
};

export default function Snapshots({ lang = 'fr' }) {
  const t = T[lang] || T.fr;
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState('');
  const [draft, setDraft] = useState('');

  const load = useCallback(async () => {
    try {
      const response = await fetch('/api/cli/snapshots', { cache: 'no-store' });
      if (!response.ok) {
        setItems([]);
        return;
      }
      const data = await response.json().catch(() => ({}));
      setItems(Array.isArray(data.snapshots) ? data.snapshots : []);
    } catch {
      setItems([]);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    load();
    const changed = () => load();
    window.addEventListener('devsky:snapshots-changed', changed);
    return () => window.removeEventListener('devsky:snapshots-changed', changed);
  }, [load]);

  function edit(item) {
    setEditing(item.id);
    setDraft(item.label || '');
    setError('');
    setNotice('');
  }

  async function save(event, item) {
    event.preventDefault();
    setBusy(item.id + ':rename');
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/cli/snapshots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, label: draft }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || t.error);
      const label = typeof data.label === 'string' ? data.label : draft.trim();
      setItems((list) => list.map((entry) => (entry.id === item.id ? { ...entry, label } : entry)));
      setEditing('');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  }

  async function start(item) {
    setBusy(item.id + ':start');
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/cli/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ snapshot: item.id, os: item.os }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || t.error);
      setNotice(t.started.replace('{name}', data.name || ''));
      window.dispatchEvent(new CustomEvent('devsky:show-vm', { detail: { name: data.name } }));
      router.refresh();
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  }

  return (
    <section className="machine snapshots" aria-label={t.title}>
      <div className="mfend">
        <h2>{t.title}</h2>
        {items.length > 0 && <span className="hint">{items.length}</span>}
      </div>
      <p className="small">{t.intro}</p>

      {loaded && items.length === 0 && <p className="empty">{t.empty}</p>}

      {items.length > 0 && (
        <ul className="snaplist">
          {items.map((item) => (
            <li className="snapitem" key={item.id}>
              {editing === item.id ? (
                <form className="snapname" onSubmit={(event) => save(event, item)}>
                  <input
                    className="snapinput"
                    type="text"
                    value={draft}
                    maxLength={60}
                    placeholder={t.namePlaceholder}
                    aria-label={t.namePlaceholder}
                    onChange={(event) => setDraft(event.target.value)}
                    autoFocus
                  />
                  <button className="pill" type="submit" disabled={busy === item.id + ':rename'}>
                    {busy === item.id + ':rename' ? t.saving : t.save}
                  </button>
                  <button className="ghost" type="button" onClick={() => setEditing('')}>
                    {t.cancel}
                  </button>
                </form>
              ) : (
                <>
                  <div className="snaptop">
                    <b className="snaptitle">{item.label || t.untitled + ' ' + item.id}</b>
                    <span className="snapmeta">
                      {osLabel(item.os)} · {item.size_gb} GB
                      {when(item.created_at, lang) ? ' · ' + when(item.created_at, lang) : ''}
                    </span>
                  </div>
                  <div className="snapact">
                    <button
                      className="outline"
                      type="button"
                      onClick={() => start(item)}
                      disabled={busy === item.id + ':start'}
                    >
                      {busy === item.id + ':start' ? t.starting : t.start}
                    </button>
                    <button className="ghost" type="button" onClick={() => edit(item)}>
                      {t.rename}
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {notice && <p className="hint">{notice}</p>}
      {error && <p className="hint warn">{error}</p>}
    </section>
  );
}
