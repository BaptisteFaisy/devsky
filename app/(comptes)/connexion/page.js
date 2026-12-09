'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function Connexion() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const emailOk = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());

  async function submit(e) {
    e.preventDefault();
    if (!emailOk || !password || busy) return;
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Connexion impossible pour le moment.');
      router.push('/compte');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={submit} noValidate>
      <div className="ftop">
        {step === 2 ? (
          <button
            className="back"
            type="button"
            aria-label="Retour"
            onClick={() => {
              setStep(1);
              setPassword('');
              setError('');
            }}
          >
            <svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
        ) : (
          <Link className="sky-brand" href="/" style={{ fontSize: 17 }}>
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
          <h1>Connexion</h1>
          <div className="row">
            <input
              className="field"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="vous@exemple.com"
              aria-label="Votre e-mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
            />
            <button className="next" type="button" aria-label="Continuer" disabled={!emailOk} onClick={() => setStep(2)}>
              <svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>
          <p className="small">
            Pas encore de compte ? <Link href="/inscription">Créer un compte</Link>
          </p>
        </>
      )}

      {step === 2 && (
        <>
          <h1>Votre mot de passe</h1>
          <div className="row">
            <input
              className="field"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Mot de passe"
              aria-label="Mot de passe"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
            <button className="next" type="submit" aria-label="Se connecter" disabled={!password || busy}>
              <svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>
          <div className="fend">
            <span className={error ? 'hint warn' : 'hint'}>{error || email.trim()}</span>
            <button className="ghost" type="button" onClick={() => setShowPassword((v) => !v)}>
              {showPassword ? 'Masquer' : 'Afficher'}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
