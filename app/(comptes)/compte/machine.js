'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

const STORE = 'devsky_compte_vm';
const TTY_FALLBACK = 'https://r630-debian.tail3a8bdf.ts.net:8096/?arg=';

const T = {
  fr: {
    title: 'Votre machine',
    intro: 'Une VM {os} avec root, facturée 0,01 $ par bloc de 30 min. Elle tourne jusqu’à l’arrêt ou l’épuisement du crédit.',
    os: 'Système',
    spec: '0,01 $/30 min · 8 vCPU · 3 Go · 40 Go SSD',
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
    snapshotOn: 'Conserver les données (snapshot)',
    snapshotName: 'Nom de la snapshot (facultatif)',
    snapshotHint: 'Sans cette case, arrêter la VM remet son disque à zéro : les fichiers non sauvegardés sont perdus. Cochée, le disque est sauvegardé avec un nom, la VM s’éteint et revient au pool ; démarrez la snapshot pour retrouver cet état.',
    snapshotting: 'Sauvegarde…',
    snapshotNotice: 'Snapshot sauvegardée : la machine est libérée. Retrouvez-la sous « Vos snapshots » pour démarrer une VM dans cet état.',
    snapshotError: 'Sauvegarde impossible.',
    nextCharge: 'Prochain débit',
    charging: 'Débit en cours',
    copied: 'copié',
    copiedF: 'copiée',
    startError: 'Démarrage impossible.',
    stopError: 'Arrêt impossible.',
    stopHint: 'Sans la case snapshot, arrêter la VM remet son disque à zéro : les fichiers non sauvegardés sont perdus.',
    accountError: 'Compte indisponible.',
  },
  en: {
    title: 'Your machine',
    intro: 'An {os} VM with root, billed $0.01 per 30-minute block. It runs until you stop it or the credit runs out.',
    os: 'Operating system',
    spec: '$0.01/30 min · 8 vCPU · 3 GB · 40 GB SSD',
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
    snapshotOn: 'Keep session data (snapshot)',
    snapshotName: 'Snapshot name (optional)',
    snapshotHint: 'Without this box, stopping the VM resets its disk: unsaved files are lost. With it, the disk is saved under a name, the VM shuts down and returns to the pool; start the snapshot to get that state back.',
    snapshotting: 'Saving…',
    snapshotNotice: 'Snapshot saved: the machine was released. Find it under “Your snapshots” to start a VM in that state.',
    snapshotError: 'Could not save the snapshot.',
    nextCharge: 'Next charge',
    charging: 'Charge in progress',
    copied: 'copied',
    copiedF: 'copied',
    startError: 'Could not start the VM.',
    stopError: 'Could not stop the VM.',
    stopHint: 'Without the snapshot box, stopping the VM resets its disk: unsaved files are lost.',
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

export default function Machine({ lang = 'fr', initialOs = 'debian' }) {
  const t = T[lang] || T.fr;
  const router = useRouter();
  const [os, setOs] = useState(initialOs === 'alpine' ? 'alpine' : 'debian');
  const [vm, setVm] = useState(null);
  const [left, setLeft] = useState(0);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');
  const [snapshot, setSnapshot] = useState(false);
  const [snapshotName, setSnapshotName] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [hasSaved, setHasSaved] = useState(false);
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
          setHasSaved(machines.some((item) => item.status === 'saved'));
          if (saved) {
            const match = machines.find((item) => item.name === saved.name && item.status !== 'saved');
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
      const response = await fetch('/api/account', {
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
    setHasSaved(false);
    try {
      const response = await fetch('/api/cli/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ os }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || t.startError);
      const value = {
        name: data.name,
        os: data.os || os,
        ip: data.ip || '',
        password: data.password || '',
        terminal: data.terminal || '',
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
      const body = { name: current.name };
      if (snapshot) body.label = snapshotName.trim();
      const response = await fetch(snapshot ? '/api/cli/snapshot' : '/api/cli/stop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || (snapshot ? t.snapshotError : t.stopError));
      setSavedNotice(Boolean(data.saved));
      if (data.saved) {
        setHasSaved(true);
        setSnapshotName('');
        window.dispatchEvent(new Event('devsky:snapshots-changed'));
      }
      store(null);
      setVm(null);
      setCopied('');
      setSnapshot(false);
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
            {left > 0 ? t.nextCharge + ' ' + clock(left) : t.charging}
          </span>
        )}
      </div>

      {!vm ? (
        <>
          <p className="small">{t.intro.replace('{os}', osLabel)}</p>
          {(savedNotice || hasSaved) && <p className="hint">{t.snapshotNotice}</p>}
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
          <div className="mfend">
            <span className={error ? 'hint warn' : 'hint'}>{error || t.spec}</span>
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
            <div className="snapopt">
              <label className="small" title={t.snapshotHint}>
                <input
                  type="checkbox"
                  checked={snapshot}
                  onChange={(e) => setSnapshot(e.target.checked)}
                  disabled={busy === 'stop'}
                />
                <span>{t.snapshotOn}</span>
              </label>
              {snapshot && (
                <input
                  className="snapinput"
                  type="text"
                  value={snapshotName}
                  maxLength={60}
                  placeholder={t.snapshotName}
                  aria-label={t.snapshotName}
                  onChange={(e) => setSnapshotName(e.target.value)}
                  disabled={busy === 'stop'}
                />
              )}
            </div>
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
              {busy === 'stop' ? (snapshot ? t.snapshotting : t.stopping) : t.stop}
            </button>
          </div>

          <p className="small">{t.stopHint}</p>
          {error && <p className="hint warn">{error}</p>}
        </>
      )}
    </section>
  );
}
