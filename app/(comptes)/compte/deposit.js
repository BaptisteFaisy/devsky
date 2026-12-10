'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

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

/** Dépôt par carte : 5 $ minimum, aligné sur MIN_CARD_USD (lib/payment.js). */
const CARD_AMOUNTS = [5, 10, 20, 50];
const MIN_CARD = 5;

/** Méthodes affichées dans le panneau, dans cet ordre. */
const METHODS = ['USDC', 'USDT', 'SOL', 'CARD'];
/** Clé de texte courte associée à chaque méthode. */
const SMALL = { USDC: 'usdcSmall', USDT: 'usdtSmall', SOL: 'solSmall', CARD: 'cardSmall' };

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
    paymentFailed: 'Paiement indisponible pour le moment.',
    openTitle: 'Déposer du crédit',
    openSmall: 'Carte, USDC, USDT ou SOL · dès 0,02 $',
    doneTitle: 'Paiement reçu.',
    cancel: 'Annuler',
    close: 'Fermer',
    otherAmountPlaceholder: 'Autre montant, en $',
    otherAmountLabel: 'Autre montant',
    usdcSmall: 'Phantom · dès 0,02 $',
    usdtSmall: 'Phantom · dès 0,02 $',
    solSmall: 'Phantom · au cours du jour',
    cardSmall: 'Stripe · dès 5 $',
    card: 'Carte',
    depositVerb: 'Déposer',
    ofVps: 'de VPS',
    depositLabel: 'Déposer',
    qrAlt: 'QR code de paiement Solana Pay',
    scanPre: 'Scannez avec Phantom, ou',
    openPhantom: 'ouvrez Phantom',
    amountLabel: 'Montant :',
    credited: 'Crédit ajouté à votre compte.',
    balanceUpdated: 'Votre solde est à jour.',
    waiting: 'En attente du paiement…',
  },
  en: {
    paymentFailed: 'Payment unavailable right now.',
    openTitle: 'Add credit',
    openSmall: 'Card, USDC, USDT or SOL · from $0.02',
    doneTitle: 'Payment received.',
    cancel: 'Cancel',
    close: 'Close',
    otherAmountPlaceholder: 'Other amount, in $',
    otherAmountLabel: 'Other amount',
    usdcSmall: 'Phantom · from $0.02',
    usdtSmall: 'Phantom · from $0.02',
    solSmall: 'Phantom · current rate',
    cardSmall: 'Stripe · from $5',
    card: 'Card',
    depositVerb: 'Add',
    ofVps: 'of VPS',
    depositLabel: 'Add',
    qrAlt: 'Solana Pay payment QR code',
    scanPre: 'Scan with Phantom, or',
    openPhantom: 'open Phantom',
    amountLabel: 'Amount:',
    credited: 'Credit added to your account.',
    balanceUpdated: 'Your balance is up to date.',
    waiting: 'Waiting for payment…',
  },
};

export default function Deposit({ lang = 'fr' }) {
  const t = T[lang] || T.fr;
  const money = moneyFor(lang);
  const duration = durationFor(lang);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(0.02);
  const [custom, setCustom] = useState('');
  const [method, setMethod] = useState('USDC');
  const [pay, setPay] = useState(null);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const poll = useRef(null);

  useEffect(() => () => clearInterval(poll.current), []);

  const minAmount = method === 'CARD' ? MIN_CARD : 0.02;
  const amountOk = amount >= minAmount;
  const presets = method === 'CARD' ? CARD_AMOUNTS.map((v) => [v, duration(v)]) : AMOUNTS[lang] || AMOUNTS.fr;

  async function start(e) {
    e.preventDefault();
    if (!amountOk || busy) return;
    setBusy(true);
    setError('');
    try {
      /* Carte bancaire : session Stripe Checkout, puis retour sur /compte?paiement=succes. */
      if (method === 'CARD') {
        const r = await fetch('/api/wallet/deposit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ usd: amount, ...(lang === 'en' ? { lang: 'en' } : {}) }),
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.url) throw new Error(d.error || t.paymentFailed);
        window.location.assign(d.url);
        return;
      }

      /* Le cookie de session identifie le compte : aucun e-mail dans la requête. */
      const r = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usd: amount, currency: method, ...(lang === 'en' ? { lang: 'en' } : {}) }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || t.paymentFailed);
      setPay(d);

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
            setDone(true);
            router.refresh();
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

  function pickMethod(v) {
    setMethod(v);
    const min = v === 'CARD' ? MIN_CARD : 0.02;
    if (amount < min) setAmount(min);
    setCustom('');
    setError('');
  }

  function close() {
    clearInterval(poll.current);
    setOpen(false);
    setPay(null);
    setDone(false);
    setError('');
    setBusy(false);
  }

  if (!open) {
    return (
      <div className="deposit">
        <button className="deposit-open" type="button" onClick={() => setOpen(true)}>
          {t.openTitle}
          <small>{t.openSmall}</small>
        </button>
      </div>
    );
  }

  return (
    <div className="deposit">
      <div className="deposit-panel">
        <div className="deposit-top">
          <h2>{done ? t.doneTitle : t.openTitle}</h2>
          <button className="ghost" type="button" onClick={close}>
            {done ? t.close : t.cancel}
          </button>
        </div>

        {!pay ? (
          <form onSubmit={start} noValidate>
            <div className="amounts">
              {presets.map(([v, label]) => (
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
              min={minAmount}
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
              style={{ marginTop: 10 }}
            />
            <div className="methods" style={{ marginTop: 10 }}>
              {METHODS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className="method"
                  aria-pressed={method === c}
                  onClick={() => pickMethod(c)}
                >
                  {c === 'CARD' ? t.card : c}
                  <small>{t[SMALL[c]]}</small>
                </button>
              ))}
            </div>
            <div className="fend" style={{ marginTop: 16 }}>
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
          </form>
        ) : (
          <>
            {!done && <img className="qr" src={pay.qr} alt={t.qrAlt} />}
            <p className="small" style={{ textAlign: 'center' }}>
              {done ? (
                <>{t.credited}</>
              ) : (
                <>
                  {t.scanPre} <a href={pay.url}>{t.openPhantom}</a>. {t.amountLabel}{' '}
                  <b>
                    {Number(pay.amount).toFixed(pay.currency === 'SOL' ? 6 : 2)} {pay.currency}
                  </b>
                  .
                </>
              )}
            </p>
            <div className="fend">
              <span className={error ? 'hint warn' : 'hint'}>
                {done ? t.balanceUpdated : error || t.waiting}
              </span>
              <span className="hint">{!done && <span className="spin spin-dark" />}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
