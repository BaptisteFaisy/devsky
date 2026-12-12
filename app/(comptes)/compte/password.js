'use client';

import { useState } from 'react';

const T = {
  fr: {
    title: 'Mot de passe',
    intro: 'Changez le mot de passe de votre compte. Vos autres sessions seront fermées.',
    open: 'Changer le mot de passe',
    currentLabel: 'Mot de passe actuel',
    newLabel: 'Nouveau mot de passe',
    confirmLabel: 'Confirmer le nouveau mot de passe',
    hint: '8 caractères minimum.',
    tooShort: '8 caractères minimum.',
    mismatch: 'Les deux nouveaux mots de passe ne correspondent pas.',
    save: 'Enregistrer le mot de passe',
    cancel: 'Annuler',
    failed: 'Changement impossible pour le moment.',
    changed: 'Mot de passe mis à jour. Vos autres sessions ont été fermées.',
  },
  en: {
    title: 'Password',
    intro: 'Change the password of your account. Your other sessions will be signed out.',
    open: 'Change password',
    currentLabel: 'Current password',
    newLabel: 'New password',
    confirmLabel: 'Confirm the new password',
    hint: '8 characters minimum.',
    tooShort: '8 characters minimum.',
    mismatch: 'The two new passwords do not match.',
    save: 'Save password',
    cancel: 'Cancel',
    failed: 'Could not change your password right now.',
    changed: 'Password updated. Your other sessions have been signed out.',
  },
};

export default function Password({ lang = 'fr' }) {
  const t = T[lang] || T.fr;
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const longEnough = next.length >= 8;
  const matches = next === confirm;
  const ok = Boolean(current) && longEnough && matches;

  function close() {
    setOpen(false);
    setCurrent('');
    setNext('');
    setConfirm('');
    setError('');
  }

  async function submit(e) {
    e.preventDefault();
    if (!ok || busy) return;
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/auth/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: current, newPassword: next, ...(lang === 'en' ? { lang: 'en' } : {}) }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || t.failed);
      setDone(true);
      close();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel">
      <h2>{t.title}</h2>
      <p className="small">{done ? t.changed : t.intro}</p>
      {open ? (
        <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input
            className="field"
            type="password"
            autoComplete="current-password"
            placeholder={t.currentLabel}
            aria-label={t.currentLabel}
            value={current}
            onChange={(e) => {
              setCurrent(e.target.value);
              setError('');
            }}
            autoFocus
          />
          <input
            className="field"
            type="password"
            autoComplete="new-password"
            placeholder={t.newLabel}
            aria-label={t.newLabel}
            value={next}
            onChange={(e) => {
              setNext(e.target.value);
              setError('');
            }}
          />
          <input
            className="field"
            type="password"
            autoComplete="new-password"
            placeholder={t.confirmLabel}
            aria-label={t.confirmLabel}
            value={confirm}
            onChange={(e) => {
              setConfirm(e.target.value);
              setError('');
            }}
          />
          <div className="fend">
            <span className={error ? 'hint warn' : 'hint'}>
              {error || (!longEnough && next ? t.tooShort : !matches && confirm ? t.mismatch : t.hint)}
            </span>
            <div className="row">
              <button className="ghost" type="button" onClick={close}>
                {t.cancel}
              </button>
              <button className="next" type="submit" aria-label={t.save} disabled={!ok || busy}>
                {busy ? <span className="spin" /> : <svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="fend">
          <span className="hint" />
          <button className="ghost" type="button" onClick={() => setOpen(true)}>
            {t.open}
          </button>
        </div>
      )}
    </div>
  );
}
