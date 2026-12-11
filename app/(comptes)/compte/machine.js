'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

const STORE = 'devsky_compte_vm';
const TTY_FALLBACK = 'https://r630-debian.tail3a8bdf.ts.net:8096/?arg=';

const T = {
  fr: {
    title: 'Votre machine',
    intro: 'Une VM {os} avec root, facturée 0,01 $ par bloc de 30 min. Elle tourne jusqu’à l’arrêt ou l’épuisement du crédit.',
    promoIntro: 'Une VM {os} avec root, gratuite pendant l’offre de lancement. Elle tourne jusqu’à l’arrêt.',
    os: 'Système',
    spec: '0,01 $/30 min · 8 vCPU · 3 Go · 200 Go SSD',
    promoSpec: '0,00 $/30 min · 8 vCPU · 3 Go · 200 Go SSD',
    start: 'Démarrer une VM',
    starting: 'Démarrage…',
    newVm: 'Nouvelle VM',
    newVmHint: 'Démarre une VM supplémentaire (0,01 $ par bloc de 30 min).',
    machine: 'Machine',
    ip: 'Adresse IP',
    password: 'Mot de passe',
    hidden: 'non affiché',
    showPassword: 'Afficher le mot de passe',
    passwordLoading: 'Génération…',
    passwordError: 'Mot de passe indisponible.',
    terminal: 'Terminal',
    stop: 'Arrêter la VM',
    stopping: 'Arrêt…',
    keepSession: 'Conserver les données de la session',
    keepHint: 'La VM est mise en pause et réservée pour votre compte ; le prochain démarrage reprend ce même disque.',
    savedNotice: 'Session sauvegardée. Cliquez sur « Démarrer une VM » pour la reprendre.',
    nextCharge: 'Prochain débit',
    nextBlock: 'Bloc en cours',
    charging: 'Débit en cours',
    renewing: 'Renouvellement',
    environment: 'Environnement',
    envDefault: 'Environnement par défaut',
    envNone: 'Aucun (--no-env : rien du compte)',
    perVmVars: 'Variables pour cette VM seulement (CLÉ=valeur, une par ligne)',
    setupOnce: 'Script de setup pour cette VM (une seule fois)',
    setupStatus: 'Setup',
    copied: 'copié',
    copiedF: 'copiée',
    startError: 'Démarrage impossible.',
    stopError: 'Arrêt impossible.',
    accountError: 'Compte indisponible.',
  },
  en: {
    title: 'Your machine',
    intro: 'An {os} VM with root, billed $0.01 per 30-minute block. It runs until you stop it or the credit runs out.',
    promoIntro: 'An {os} VM with root, free during the launch offer. It runs until you stop it.',
    os: 'Operating system',
    spec: '$0.01/30 min · 8 vCPU · 3 GB · 200 GB SSD',
    promoSpec: '$0.00/30 min · 8 vCPU · 3 GB · 200 GB SSD',
    start: 'Start a VM',
    starting: 'Starting…',
    newVm: 'New VM',
    newVmHint: 'Starts an additional VM ($0.01 per 30-minute block).',
    machine: 'Machine',
    ip: 'IP address',
    password: 'Password',
    hidden: 'not shown',
    showPassword: 'Show password',
    passwordLoading: 'Generating…',
    passwordError: 'Password unavailable.',
    terminal: 'Terminal',
    stop: 'Stop the VM',
    stopping: 'Stopping…',
    keepSession: 'Keep session data',
    keepHint: 'The VM is paused and reserved for your account; the next start resumes the same disk.',
    savedNotice: 'Session saved. Click “Start a VM” to resume it.',
    nextCharge: 'Next charge',
    nextBlock: 'Current block',
    charging: 'Charge in progress',
    renewing: 'Renewing',
    environment: 'Environment',
    envDefault: 'Default environment',
    envNone: 'None (--no-env: nothing from the account)',
    perVmVars: 'Variables for this VM only (KEY=value, one per line)',
    setupOnce: 'Setup script for this VM (runs once)',
    setupStatus: 'Setup',
    copied: 'copied',
    copiedF: 'copied',
    startError: 'Could not start the VM.',
    stopError: 'Could not stop the VM.',
    accountError: 'Account unavailable.',
  },
};

function readStored() {
  try {
    const value = JSON.parse(localStorage.getItem(STORE) || 'null');
    return value && value.name ? value : null;
  } catch {
    return null;
  }
}

function store(value) {
  try {
    if (value) localStorage.setItem(STORE, JSON.stringify(value));
    else localStorage.removeItem(STORE);
  } catch {
    /* stockage indisponible */
  }
}

const stamp = (value) => {
  if (!value) return 0;
  const ms = typeof value === 'number' ? value : new Date(value).getTime();
  return Number.isFinite(ms) ? ms : 0;
};

function clock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m + ':' + (s < 10 ? '0' : '') + s;
}

export default function Machine({ lang = 'fr', initialOs = 'debian', promo = false }) {
  const t = T[lang] || T.fr;
  const router = useRouter();
  const [os, setOs] = useState(initialOs === 'alpine' ? 'alpine' : 'debian');
  const [vm, setVm] = useState(null);
  const [left, setLeft] = useState(0);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');
  const [keepSession, setKeepSession] = useState(false);
  const [envChoice, setEnvChoice] = useState('default');
  const [envList, setEnvList] = useState([]);
  const [perVmVars, setPerVmVars] = useState('');
  const [setupScript, setSetupScript] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const latest = useRef(null);
  latest.current = vm;

  const accountUrl = lang === 'en' ? '/api/account?lang=en' : '/api/account';

  async function requestPassword(name) {
    const response = await fetch('/api/cli/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || t.passwordError);
    return data.password || '';
  }

  /* Liste des environnements du compte pour le sélecteur de démarrage. */
  useEffect(() => {
    let stopped = false;
    fetch('/api/environments', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (!stopped && data?.environments) setEnvList(data.environments); })
      .catch(() => {});
    return () => { stopped = true; };
  }, []);

  /* Reprise après rechargement : la VM du compte prime sur le stockage local. */
  useEffect(() => {
    let stopped = false;

    async function boot() {
      const saved = readStored();
      try {
        const response = await fetch(accountUrl, { cache: 'no-store' });
        const data = await response.json().catch(() => ({}));
        if (stopped) return;
        if (response.ok) {
          if (data.os) setOs(data.os === 'alpine' ? 'alpine' : 'debian');
          const machines = data.vms || [];
          if (saved) {
            const match = machines.find((item) => item.name === saved.name);
            if (match) {
              const next = { ...saved, ip: match.ip || saved.ip, expiresAt: stamp(match.billedUntil) || saved.expiresAt };
              store(next);
              setVm(next);
            } else {
              store(null);
              setVm(null);
            }
          } else if (machines.find((item) => item.status !== 'saved')) {
            const activeMachine = machines.find((item) => item.status !== 'saved');
            const restored = {
              name: activeMachine.name,
              os: activeMachine.os || 'debian',
              ip: activeMachine.ip || '',
              password: '',
              expiresAt: stamp(activeMachine.billedUntil),
              terminal: '',
            };
            setVm(restored);
            /* VM démarrée ailleurs : on redemande un mot de passe au serveur. */
            try {
              const password = await requestPassword(restored.name);
              if (!stopped && password) {
                const next = { ...restored, password };
                store(next);
                setVm(next);
              }
            } catch {
              /* le bouton « Afficher le mot de passe » reste disponible */
            }
          }
        } else if (saved) {
          setVm(saved);
        }
      } catch {
        if (!stopped && saved) setVm(saved);
      }
      if (!stopped) setLoaded(true);
    }

    boot();
    return () => {
      stopped = true;
    };
  }, [accountUrl]);

  /* Compte à rebours du prochain débit de 30 min. */
  useEffect(() => {
    if (!vm) return;
    const tick = () => setLeft(Math.max(0, Math.round((stamp(vm.expiresAt) - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [vm]);

  /* Vérifie que la VM tourne toujours et recale l'échéance de facturation. */
  useEffect(() => {
    if (!loaded) return;
    let stopped = false;

    async function sync() {
      const current = latest.current;
      if (!current) return;
      try {
        const response = await fetch(accountUrl, { cache: 'no-store' });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || stopped) return;
        const match = (data.vms || []).find((item) => item.name === current.name);
        if (!match) {
          store(null);
          setVm(null);
          setError('');
          return;
        }
        const next = {
          ...current,
          ip: match.ip || current.ip,
          expiresAt: stamp(match.billedUntil) || current.expiresAt,
        };
        store(next);
        setVm(next);
      } catch {
        /* on réessaiera au prochain tour */
      }
    }

    const id = setInterval(sync, 5000);
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [loaded, accountUrl]);

  /* Clic sur une machine de la liste : on affiche ses informations dans ce panneau. */
  useEffect(() => {
    async function onShow(event) {
      const name = event.detail?.name;
      if (!name) return;
      setBusy('select');
      setError('');
      setCopied('');
      try {
        const response = await fetch(accountUrl, { cache: 'no-store' });
        const data = await response.json().catch(() => ({}));
        const match = (data.vms || []).find((item) => item.name === name);
        const next = {
          name,
          os: match?.os || 'debian',
          ip: match?.ip || '',
          password: '',
          expiresAt: stamp(match?.billedUntil),
          terminal: '',
        };
        store(next);
        setVm(next);
        try {
          const password = await requestPassword(name);
          if (password) {
            const withPassword = { ...next, password };
            store(withPassword);
            setVm(withPassword);
          }
        } catch {
          /* le bouton « Afficher le mot de passe » reste disponible */
        }
      } catch (e) {
        setError(e.message);
      } finally {
        setBusy('');
      }
    }

    window.addEventListener('devsky:show-vm', onShow);
    return () => window.removeEventListener('devsky:show-vm', onShow);
  }, [accountUrl]);

  /* Une VM affichée sans mot de passe (démarrée par la CLI ou avant) : on en demande un. */
  const askedPassword = useRef(false);
  useEffect(() => {
    if (!loaded || askedPassword.current) return;
    const current = latest.current;
    if (current && !current.password) {
      askedPassword.current = true;
      showPassword();
    }
  }, [loaded, vm]);

  async function chooseOs(next) {
    if (busy || next === os) return;
    setBusy('os');
    setError('');
    setOs(next);
    try {
      const response = await fetch(accountUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ os: next }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || t.accountError);
      router.refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  }

  async function start() {
    if (busy) return;
    setBusy('start');
    setError('');
    setCopied('');
    setSavedNotice(false);
    try {
      const envMap = {};
      for (const line of perVmVars.split('\n')) {
        const m = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(line.trim());
        if (m) envMap[m[1]] = m[2];
      }
      const payload = { os };
      if (envChoice === '__none__') payload.noEnv = true;
      else if (envChoice !== 'default') payload.environment = envChoice;
      if (Object.keys(envMap).length) payload.env = envMap;
      if (setupScript.trim()) payload.setupScript = setupScript;
      const response = await fetch('/api/cli/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || t.startError);
      const value = {
        name: data.name,
        os: data.os || os,
        ip: data.ip || '',
        password: data.password || '',
        terminal: data.terminal || '',
        environment: data.environment || '',
        environmentVersion: data.environment_version || '',
        setupStatus: data.setup_status || '',
        expiresAt: Date.now() + Number(data.next_charge_in || data.expires_in || 1800) * 1000,
      };
      store(value);
      setVm(value);
      router.refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  }

  async function showPassword() {
    const current = latest.current;
    if (!current || busy) return;
    setBusy('pw');
    setError('');
    try {
      const password = await requestPassword(current.name);
      if (!password) throw new Error(t.passwordError);
      const next = { ...current, password };
      store(next);
      setVm(next);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  }

  async function stop() {
    const current = latest.current;
    if (!current || busy) return;
    setBusy('stop');
    setError('');
    try {
      const response = await fetch('/api/cli/stop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: current.name, keep: keepSession }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || t.stopError);
      setSavedNotice(Boolean(data.saved));
      store(null);
      setVm(null);
      setCopied('');
      router.refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  }

  async function copy(text, what) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(''), 1600);
    } catch {
      /* presse-papiers refusé */
    }
  }

  const terminal = vm ? vm.terminal || TTY_FALLBACK + encodeURIComponent(vm.name) : '';
  const osLabel = os === 'alpine' ? 'Alpine 3.25' : 'Debian 13';

  return (
    <section className="machine" aria-label={t.title}>
      <div className="mfend">
        <h2>{t.title}</h2>
        {vm && (
          <span className={left > 0 ? 'hint' : 'hint warn'}>
            {left > 0
              ? (promo ? t.nextBlock : t.nextCharge) + ' ' + clock(left)
              : promo
                ? t.renewing
                : t.charging}
          </span>
        )}
      </div>

      {!vm ? (
        <>
          <p className="small">{(promo ? t.promoIntro : t.intro).replace('{os}', osLabel)}</p>
          {savedNotice && <p className="hint">{t.savedNotice}</p>}
          <div className="mrow">
            <span>{t.os}</span>
            <select
              value={os}
              onChange={(e) => chooseOs(e.target.value)}
              disabled={!!busy}
              aria-label={t.os}
            >
              <option value="debian">Debian 13</option>
              <option value="alpine">Alpine 3.25</option>
            </select>
          </div>
          <div className="mrow">
            <span>{t.environment}</span>
            <select value={envChoice} onChange={(e) => setEnvChoice(e.target.value)} disabled={!!busy} aria-label={t.environment}>
              <option value="default">{t.envDefault}</option>
              {envList.map((e) => (
                <option key={e.id} value={e.name}>{e.name} (v{e.version})</option>
              ))}
              <option value="__none__">{t.envNone}</option>
            </select>
          </div>
          <details>
            <summary className="small">{t.perVmVars} · {t.setupOnce}</summary>
            <textarea className="field" style={{ width: '100%', marginTop: 8, fontFamily: 'ui-monospace, monospace', fontSize: 13 }}
              rows={3} value={perVmVars} onChange={(e) => setPerVmVars(e.target.value)} placeholder={'DATABASE_URL=postgres://…'} />
            <textarea className="field" style={{ width: '100%', marginTop: 8, fontFamily: 'ui-monospace, monospace', fontSize: 13 }}
              rows={4} value={setupScript} onChange={(e) => setSetupScript(e.target.value)} placeholder={'#!/bin/sh\nnpm install'} />
          </details>
          <div className="mfend">
            <span className={error ? 'hint warn' : 'hint'}>{error || (promo ? t.promoSpec : t.spec)}</span>
            <button className="pill" type="button" onClick={start} disabled={!!busy}>
              <span className="dot">GO</span>
              {busy === 'start' ? t.starting : t.start}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="mrow">
            <span>{t.machine}</span>
            <b className="mono">{vm.name}</b>
          </div>
          <div className="mrow">
            <span>{t.os}</span>
            <b>{vm.os === 'alpine' ? 'Alpine 3.25' : 'Debian 13'}</b>
          </div>
          {vm.environment && (
            <div className="mrow">
              <span>{t.environment}</span>
              <b className="mono">{vm.environment}{vm.environmentVersion ? ` v${vm.environmentVersion}` : ''}</b>
            </div>
          )}
          <div className="mrow">
            <span>{t.ip}</span>
            {vm.ip ? (
              <button className="mono copy" type="button" onClick={() => copy(vm.ip, 'ip')}>
                {vm.ip}
                {copied === 'ip' ? ' · ' + t.copiedF : ''}
              </button>
            ) : (
              <span className="mono">{t.hidden}</span>
            )}
          </div>
          <div className="mrow">
            <span>{t.password}</span>
            {vm.password ? (
              <button className="mono copy" type="button" onClick={() => copy(vm.password, 'pw')}>
                {vm.password}
                {copied === 'pw' ? ' · ' + t.copied : ''}
              </button>
            ) : (
              <button className="ghost" type="button" onClick={showPassword} disabled={busy === 'pw'}>
                {busy === 'pw' ? t.passwordLoading : t.showPassword}
              </button>
            )}
          </div>

          <div className="mact">
            <label
              className="small"
              title={t.keepHint}
              style={{ display: 'flex', alignItems: 'center', gap: 6, flexBasis: '100%' }}
            >
              <input
                type="checkbox"
                checked={keepSession}
                onChange={(e) => setKeepSession(e.target.checked)}
                disabled={busy === 'stop'}
              />
              <span>{t.keepSession}</span>
            </label>
            <a className="pill" href={terminal} target="_blank" rel="noopener">
              <span className="dot">›_</span>
              {t.terminal}
            </a>
            <button
              className="outline"
              type="button"
              onClick={start}
              disabled={busy === 'start'}
              title={t.newVmHint}
            >
              {busy === 'start' ? t.starting : t.newVm}
            </button>
            <button className="ghost" type="button" onClick={stop} disabled={busy === 'stop'}>
              {busy === 'stop' ? t.stopping : t.stop}
            </button>
          </div>

          {error && <p className="hint warn">{error}</p>}
        </>
      )}
    </section>
  );
}
