'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

const AMOUNTS = [
  [0.02, '1 h'],
  [1, '50 h'],
  [10, '21 j'],
  [30, '63 j'],
];

const money = (v) =>
  new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v) + ' $';

const hours = (v) => Math.floor(Math.round(v * 100) / 2);

function duration(usd) {
  const h = hours(usd);
  return h < 48 ? `${h} h` : `${Math.round(h / 24)} j`;
}

export default function Inscription() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [amount, setAmount] = useState(0.02);
  const [custom, setCustom] = useState('');
  const [currency, setCurrency] = useState('USDC');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pay, setPay] = useState(null);
  const [paid, setPaid] = useState(false);
  const poll = useRef(null);

  useEffect(() => () => clearInterval(poll.current), []);

  const emailOk = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
  const passwordOk = password.length >= 8;
  const amountOk = amount >= 0.02 && amount <= 1000;

  async function createAccount(e) {
    e.preventDefault();
    if (!passwordOk || busy) return;
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Inscription impossible pour le moment.');
      setStep(3);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function startPayment(e) {
    e.preventDefault();
    if (!amountOk || busy) return;
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usd: amount, currency, email: email.trim() }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Paiement indisponible pour le moment.');
      setPay(d);
      setStep(4);
      if (/Android|iPhone|iPad/i.test(navigator.userAgent)) window.location.href = d.url;

      let tries = 0;
      clearInterval(poll.current);
      poll.current = setInterval(async () => {
        if (++tries > 225) {
          clearInterval(poll.current);
          return;
        }
        try {
          const s = await fetch('/api/checkout/status?order=' + encodeURIComponent(d.order));
          const j = await s.json();
          if (j.paid) {
            clearInterval(poll.current);
            setPaid(true);
            setStep(5);
          } else if (j.error) {
            setError(j.error);
          }
        } catch {
          /* on réessaie au prochain tour */
        }
      }, 4000);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function pickAmount(v) {
    setAmount(v);
    setCustom('');
    setError('');
  }

  return (
    <form className="card" onSubmit={step === 2 ? createAccount : startPayment} noValidate>
      <div className="ftop">
        {step > 1 && step < 5 ? (
          <button
            type="button"
            className="back"
            aria-label="Retour"
            onClick={() => {
              clearInterval(poll.current);
              setStep(step - 1);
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
        {step < 5 && (
          <div className="fdots" aria-hidden="true">
            {[1, 2, 3].map((i) => (
              <i key={i} className={i <= Math.min(step, 3) ? 'on' : ''} />
            ))}
          </div>
        )}
      </div>

      {step === 1 && (
        <>
          <h1>Votre e-mail</h1>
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
            Déjà un compte ? <Link href="/connexion">Se connecter</Link>
          </p>
        </>
      )}

      {step === 2 && (
        <>
          <h1>Choisissez un mot de passe</h1>
          <div className="row">
            <input
              className="field"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="8 caractères minimum"
              aria-label="Mot de passe"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
            <button className="next" type="submit" aria-label="Continuer" disabled={!passwordOk || busy}>
              <svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>
          <div className="fend">
            <span className="hint">8 caractères minimum.</span>
            <button className="ghost" type="button" onClick={() => setShowPassword((v) => !v)}>
              {showPassword ? 'Masquer' : 'Afficher'}
            </button>
          </div>
          <p className="small">Votre mot de passe est haché : nous ne pouvons pas le lire.</p>
        </>
      )}

      {step === 3 && (
        <>
          <h1>Ajoutez du crédit</h1>
          <div className="amounts">
            {AMOUNTS.map(([v, label]) => (
              <button
                key={v}
                type="button"
                className="amt"
                aria-pressed={amount === v && !custom}
                onClick={() => pickAmount(v)}
              >
                {money(v)}
                <small>{label}</small>
              </button>
            ))}
          </div>
          <input
            className="field"
            type="number"
            min="0.02"
            max="1000"
            step="0.01"
            inputMode="decimal"
            placeholder="Autre montant, en $"
            aria-label="Autre montant"
            value={custom}
            onChange={(e) => {
              setCustom(e.target.value);
              const v = parseFloat(String(e.target.value).replace(',', '.'));
              if (!Number.isNaN(v)) setAmount(Math.round(v * 100) / 100);
              setError('');
            }}
          />
          <div className="methods">
            {['USDC', 'SOL'].map((c) => (
              <button
                key={c}
                type="button"
                className="method"
                aria-pressed={currency === c}
                onClick={() => setCurrency(c)}
              >
                {c}
                <small>{c === 'USDC' ? 'Phantom · dès 0,02 $' : 'Phantom · au cours du jour'}</small>
              </button>
            ))}
          </div>
          <p className="small">Carte bancaire : bientôt disponible.</p>
          <div className="fend">
            <span className={error ? 'hint warn' : 'hint'}>
              {error || (
                <>
                  Déposer <b>{money(amount)}</b> · {duration(amount)} de VPS
                </>
              )}
            </span>
            <button className="next" type="submit" aria-label="Déposer" disabled={!amountOk || busy}>
              <svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>
        </>
      )}

      {step === 4 && pay && (
        <>
          <h1>Payez avec Phantom</h1>
          <img className="qr" src={pay.qr} alt="QR code de paiement Solana Pay" />
          <p className="small" style={{ textAlign: 'center' }}>
            Scannez avec Phantom, ou{' '}
            <a href={pay.url}>ouvrez Phantom</a>. Montant :{' '}
            <b>
              {Number(pay.amount).toFixed(pay.currency === 'USDC' ? 2 : 6)} {pay.currency}
            </b>
            .
          </p>
          <div className="fend">
            <span className={error ? 'hint warn' : 'hint'}>{error || 'En attente du paiement…'}</span>
            <span />
          </div>
        </>
      )}

      {step === 5 && (
        <>
          <h1>{paid ? 'Paiement reçu.' : 'Compte créé.'}</h1>
          <p className="small">
            Crédit : <b>{money(amount)}</b>, soit {duration(amount)} de VPS, rattaché à {email.trim()}. Votre solde
            apparaît dans votre espace client dès la confirmation du paiement.
          </p>
          <div className="fend">
            <span className="hint" />
            <Link className="next" href="/compte" aria-label="Voir mon compte">
              <svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>
            </Link>
          </div>
        </>
      )}

      {error && step !== 3 && step !== 4 && <p className="hint warn">{error}</p>}
    </form>
  );
}
