'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const T = {
  fr: {
    loginFailed: 'Connexion impossible pour le moment.',
    back: 'Retour',
    title: 'Connexion',
    emailPlaceholder: 'vous@exemple.com',
    emailLabel: 'Votre e-mail',
    continueLabel: 'Continuer',
    noAccount: 'Pas encore de compte ?',
    createAccount: 'Créer un compte',
    passwordTitle: 'Votre mot de passe',
    passwordPlaceholder: 'Mot de passe',
    passwordLabel: 'Mot de passe',
    loginLabel: 'Se connecter',
    loggingIn: 'Connexion…',
    hide: 'Masquer',
    show: 'Afficher',
  },
  en: {
    loginFailed: 'Could not log you in right now.',
    back: 'Back',
    title: 'Log in',
    emailPlaceholder: 'you@example.com',
    emailLabel: 'Your email',
    continueLabel: 'Continue',
    noAccount: 'No account yet?',
    createAccount: 'Create an account',
    passwordTitle: 'Your password',
    passwordPlaceholder: 'Password',
    passwordLabel: 'Password',
    loginLabel: 'Log in',
    loggingIn: 'Logging in…',
    hide: 'Hide',
    show: 'Show',
  },
};

export default function ConnexionForm({ next = '/compte', lang = 'fr' }) {
  const t = T[lang] || T.fr;
  const prefix = lang === 'fr' ? '/fr' : '';
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const emailOk = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());

  function handleSubmit(e) {
    if (step === 1) {
      e.preventDefault();
      if (emailOk) setStep(2);
      return;
    }
    submit(e);
  }

  async function submit(e) {
    e.preventDefault();
    if (!emailOk || !password || busy) return;
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password, ...(lang === 'en' ? { lang: 'en' } : {}) }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || t.loginFailed);
      router.push(next);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={handleSubmit} noValidate>
      <div className="ftop">
        {step === 2 ? (
          <button
            className="back"
            type="button"
            aria-label={t.back}
            onClick={() => {
              setStep(1);
              setPassword('');
              setError('');
            }}
          >
            <svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
        ) : (
          <Link className="sky-brand" href={prefix || '/'} style={{ fontSize: 17 }}>
            <img src="/cloud.webp" alt="" width="26" height="26" />
            devsky
          </Link>
        )}
        <div className="fdots" aria-hidden="true">
          {[1, 2].map((i) => (
            <i key={i} className={i <= step ? 'on' : ''} />
          ))}
        </div>
      </div>

      {step === 1 && (
        <>
          <h1>{t.title}</h1>
          <div className="row">
            <input
              className="field"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder={t.emailPlaceholder}
              aria-label={t.emailLabel}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
            />
            <button className="next" type="button" aria-label={t.continueLabel} disabled={!emailOk} onClick={() => setStep(2)}>
              <svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>
          <p className="small">
            {t.noAccount} <Link href={`${prefix}/inscription?next=${encodeURIComponent(next)}`}>{t.createAccount}</Link>
          </p>
        </>
      )}

      {step === 2 && (
        <>
          <h1>{t.passwordTitle}</h1>
          <div className="row">
            <input
              className="field"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder={t.passwordPlaceholder}
              aria-label={t.passwordLabel}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
            <button className="next" type="submit" aria-label={t.loginLabel} disabled={!password || busy}>
              {busy ? <span className="spin" /> : <svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>}
            </button>
          </div>
          <div className="fend">
            <span className={error ? 'hint warn' : 'hint'}>{busy ? t.loggingIn : error || email.trim()}</span>
            <button className="ghost" type="button" onClick={() => setShowPassword((v) => !v)}>
              {showPassword ? t.hide : t.show}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
