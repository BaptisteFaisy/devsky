'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

/* Paiement désactivé à l'inscription : le compte est créé, puis on ouvre
   directement l'espace client. Repasser à true réactive l'étape de dépôt. */
const PAY_IN_SIGNUP = false;

const AMOUNTS = {
  fr: [
    [0.02, '1 h'],
    [1, '50 h'],
    [10, '21 j'],
    [30, '63 j'],
  ],
  en: [
    [0.02, '1 h'],
    [1, '50 h'],
    [10, '21 d'],
    [30, '63 d'],
  ],
};

const moneyFor = (lang) => (v) =>
  lang === 'en'
    ? '$' + new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v)
    : new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v) + ' $';

const hours = (v) => Math.floor(Math.round(v * 100) / 2);

function durationFor(lang) {
  return (usd) => {
    const h = hours(usd);
    return h < 48 ? `${h} h` : `${Math.round(h / 24)} ${lang === 'en' ? 'd' : 'j'}`;
  };
}

const T = {
  fr: {
    signupFailed: 'Inscription impossible pour le moment.',
    paymentFailed: 'Paiement indisponible pour le moment.',
    back: 'Retour',
    yourEmail: 'Votre e-mail',
    emailPlaceholder: 'vous@exemple.com',
    continueLabel: 'Continuer',
    alreadyAccount: 'Déjà un compte ?',
    logIn: 'Se connecter',
    choosePassword: 'Choisissez un mot de passe',
    passwordPlaceholder: '8 caractères minimum',
    passwordLabel: 'Mot de passe',
    minHint: '8 caractères minimum.',
    creating: 'Création du compte…',
    hide: 'Masquer',
    show: 'Afficher',
    passwordHashed: 'Votre mot de passe est haché : nous ne pouvons pas le lire.',
    addCredit: 'Ajoutez du crédit',
    otherAmountPlaceholder: 'Autre montant, en $',
    otherAmountLabel: 'Autre montant',
    usdcSmall: 'Phantom · dès 0,02 $',
    solSmall: 'Phantom · au cours du jour',
    cardSoon: 'Carte bancaire : bientôt disponible.',
    promo: 'Offre de lancement : utilisation non facturée pour les comptes créés avant le 19 décembre à minuit.',
    depositVerb: 'Déposer',
    ofVps: 'de VPS',
    depositLabel: 'Déposer',
    skipToAccount: 'Aller à mon compte',
    skipHint: 'Sans payer maintenant : votre compte est déjà créé, vous pourrez ajouter du crédit plus tard.',
    payTitle: 'Payez avec Phantom',
    qrAlt: 'QR code de paiement Solana Pay',
    scanPre: 'Scannez avec Phantom, ou',
    openPhantom: 'ouvrez Phantom',
    amountLabel: 'Montant :',
    waiting: 'En attente du paiement…',
    paidTitle: 'Paiement reçu.',
    createdTitle: 'Compte créé.',
    creditLabel: 'Crédit :',
    creditMid: 'soit',
    creditTail: 'de VPS, rattaché à',
    creditEnd: 'Votre solde apparaît dans votre espace client dès la confirmation du paiement.',
    seeAccount: 'Voir mon compte',
  },
  en: {
    signupFailed: 'Could not create your account right now.',
    paymentFailed: 'Payment unavailable right now.',
    back: 'Back',
    yourEmail: 'Your email',
    emailPlaceholder: 'you@example.com',
    continueLabel: 'Continue',
    alreadyAccount: 'Already have an account?',
    logIn: 'Log in',
    choosePassword: 'Choose a password',
    passwordPlaceholder: '8 characters minimum',
    passwordLabel: 'Password',
    minHint: '8 characters minimum.',
    creating: 'Creating your account…',
    hide: 'Hide',
    show: 'Show',
    passwordHashed: 'Your password is hashed: we cannot read it.',
    addCredit: 'Add credit',
    otherAmountPlaceholder: 'Other amount, in $',
    otherAmountLabel: 'Other amount',
    usdcSmall: 'Phantom · from $0.02',
    solSmall: 'Phantom · current rate',
    cardSoon: 'Bank card: coming soon.',
    promo: 'Launch offer: usage is not billed for accounts created before December 19 at midnight.',
    depositVerb: 'Add',
    ofVps: 'of VPS',
    depositLabel: 'Add',
    skipToAccount: 'Go to my account',
    skipHint: 'Without paying now: your account is already created, you can add credit later.',
    payTitle: 'Pay with Phantom',
    qrAlt: 'Solana Pay payment QR code',
    scanPre: 'Scan with Phantom, or',
    openPhantom: 'open Phantom',
    amountLabel: 'Amount:',
    waiting: 'Waiting for payment…',
    paidTitle: 'Payment received.',
    createdTitle: 'Account created.',
    creditLabel: 'Credit:',
    creditMid: 'i.e.',
    creditTail: 'of VPS, attached to',
    creditEnd: 'Your balance appears in your client area as soon as the payment is confirmed.',
    seeAccount: 'View my account',
  },
};

export default function InscriptionForm({ next = '/compte', lang = 'fr' }) {
  const t = T[lang] || T.fr;
  const prefix = lang === 'fr' ? '/fr' : '';
  const amounts = AMOUNTS[lang] || AMOUNTS.fr;
  const money = moneyFor(lang);
  const duration = durationFor(lang);
  const router = useRouter();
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
        body: JSON.stringify({ email: email.trim(), password, ...(lang === 'en' ? { lang: 'en' } : {}) }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || t.signupFailed);
      if (!PAY_IN_SIGNUP || (next.includes('/compte') && next.includes('code='))) {
        router.push(next);
        return;
      }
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
        body: JSON.stringify({ usd: amount, currency, email: email.trim(), ...(lang === 'en' ? { lang: 'en' } : {}) }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || t.paymentFailed);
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
          const s = await fetch('/api/checkout/status?order=' + encodeURIComponent(d.order) + (lang === 'en' ? '&lang=en' : ''));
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

  function handleSubmit(e) {
    if (step === 1) {
      e.preventDefault();
      if (emailOk) setStep(2);
      return;
    }
    if (step === 2) return createAccount(e);
    if (step === 3) return startPayment(e);
    e.preventDefault();
  }

  function pickAmount(v) {
    setAmount(v);
    setCustom('');
    setError('');
  }

  return (
    <form className="card" onSubmit={handleSubmit} noValidate>
      <div className="ftop">
        {step > 1 && step < 5 ? (
          <button
            type="button"
            className="back"
            aria-label={t.back}
            onClick={() => {
              clearInterval(poll.current);
              setStep(step - 1);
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
        {step < 5 && (
          <div className="fdots" aria-hidden="true">
            {(PAY_IN_SIGNUP ? [1, 2, 3] : [1, 2]).map((i) => (
              <i key={i} className={i <= Math.min(step, 3) ? 'on' : ''} />
            ))}
          </div>
        )}
      </div>

      <p className="promo-note">{t.promo}</p>

      {step === 1 && (
        <>
          <h1>{t.yourEmail}</h1>
          <div className="row">
            <input
              className="field"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder={t.emailPlaceholder}
              aria-label={t.yourEmail}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
            />
            <button className="next" type="button" aria-label={t.continueLabel} disabled={!emailOk} onClick={() => setStep(2)}>
              <svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>
          <p className="small">
            {t.alreadyAccount} <Link href={`${prefix}/connexion?next=${encodeURIComponent(next)}`}>{t.logIn}</Link>
          </p>
        </>
      )}

      {step === 2 && (
        <>
          <h1>{t.choosePassword}</h1>
          <div className="row">
            <input
              className="field"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder={t.passwordPlaceholder}
              aria-label={t.passwordLabel}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
            <button className="next" type="submit" aria-label={t.continueLabel} disabled={!passwordOk || busy}>
              {busy ? <span className="spin" /> : <svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>}
            </button>
          </div>
          <div className="fend">
            <span className="hint">{busy ? t.creating : t.minHint}</span>
            <button className="ghost" type="button" onClick={() => setShowPassword((v) => !v)}>
              {showPassword ? t.hide : t.show}
            </button>
          </div>
          <p className="small">{t.passwordHashed}</p>
        </>
      )}

      {step === 3 && (
        <>
          <h1>{t.addCredit}</h1>
          <div className="amounts">
            {amounts.map(([v, label]) => (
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
            placeholder={t.otherAmountPlaceholder}
            aria-label={t.otherAmountLabel}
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
                <small>{c === 'USDC' ? t.usdcSmall : t.solSmall}</small>
              </button>
            ))}
          </div>
          <p className="small">{t.cardSoon}</p>
          <div className="fend">
            <span className={error ? 'hint warn' : 'hint'}>
              {error || (
                <>
                  {t.depositVerb} <b>{money(amount)}</b> · {duration(amount)} {t.ofVps}
                </>
              )}
            </span>
            <button className="next" type="submit" aria-label={t.depositLabel} disabled={!amountOk || busy}>
              {busy ? <span className="spin" /> : <svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>}
            </button>
          </div>
          <div className="later">
            <Link className="skip" href={`${prefix}/compte`}>
              {t.skipToAccount}
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
            </Link>
            <span className="hint">
              {t.skipHint}
            </span>
          </div>
        </>
      )}

      {step === 4 && pay && (
        <>
          <h1>{t.payTitle}</h1>
          <img className="qr" src={pay.qr} alt={t.qrAlt} />
          <p className="small" style={{ textAlign: 'center' }}>
            {t.scanPre}{' '}
            <a href={pay.url}>{t.openPhantom}</a>. {t.amountLabel}{' '}
            <b>
              {Number(pay.amount).toFixed(pay.currency === 'USDC' ? 2 : 6)} {pay.currency}
            </b>
            .
          </p>
          <div className="fend">
            <span className={error ? 'hint warn' : 'hint'}>{error || t.waiting}</span>
            <span />
          </div>
        </>
      )}

      {step === 5 && (
        <>
          <h1>{paid ? t.paidTitle : t.createdTitle}</h1>
          <p className="small">
            {t.creditLabel} <b>{money(amount)}</b>, {t.creditMid} {duration(amount)} {t.creditTail} {email.trim()}. {t.creditEnd}
          </p>
          <div className="fend">
            <span className="hint" />
            <Link className="next" href={next} aria-label={t.seeAccount}>
              <svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>
            </Link>
          </div>
        </>
      )}

      {error && step !== 3 && step !== 4 && <p className="hint warn">{error}</p>}
    </form>
  );
}
