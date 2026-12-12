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
    ciIntro: 'Un sandbox CI Debian avec root, 4 vCPU et 8 Go, facturé 0,01 $ par bloc de 30 min. Il ne démarre que si aucune VM ne tourne, et libère sa mémoire à l’arrêt.',
    promoCiIntro: 'Un sandbox CI Debian avec root, 4 vCPU et 8 Go, gratuit pendant l’offre de lancement. Il ne démarre que si aucune VM ne tourne.',
    os: 'Système',
    size: 'Taille',
    sizeLarge: '30 vCPU · 15 Go · 200 Go SSD',
    sizeSmall: '4 vCPU · 8 Go · 200 Go SSD',
    spec: '0,01 $/30 min · {size}',
    promoSpec: '0,00 $/30 min · {size}',
    ciSpec: '0,01 $/30 min · 4 vCPU · 8 Go · 200 Go SSD',
    promoCiSpec: '0,00 $/30 min · 4 vCPU · 8 Go · 200 Go SSD',
    start: 'Démarrer une VM',
    startCi: 'Démarrer le sandbox CI',
    starting: 'Démarrage…',
    newVm: 'Nouvelle VM',
    newVmHint: 'Démarre une VM supplémentaire (0,01 $ par bloc de 30 min).',
    kindVm: 'VM',
    kindCi: 'Sandbox CI',
    kindVmSpec: '30/15 ou 4/8',
    kindCiSpec: '4 vCPU · 8 Go',
    kindUnavailable: 'Arrêtez votre VM pour libérer la mémoire du sandbox.',
    type: 'Type',
    resources: 'Ressources',
    stopCi: 'Arrêter le sandbox',
    ciNote: 'Le sandbox CI est éphémère : son disque est remis à zéro à l’arrêt.',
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
    ciIntro: 'A Debian CI sandbox with root, 4 vCPU and 8 GB, billed $0.01 per 30-minute block. It only starts when no VM is running, and frees its memory when stopped.',
    promoCiIntro: 'A Debian CI sandbox with root, 4 vCPU and 8 GB, free during the launch offer. It only starts when no VM is running.',
    os: 'Operating system',
    size: 'Size',
    sizeLarge: '30 vCPU · 15 GB · 200 GB SSD',
    sizeSmall: '4 vCPU · 8 GB · 200 GB SSD',
    spec: '$0.01/30 min · {size}',
    promoSpec: '$0.00/30 min · {size}',
    ciSpec: '$0.01/30 min · 4 vCPU · 8 GB · 200 GB SSD',
    promoCiSpec: '$0.00/30 min · 4 vCPU · 8 GB · 200 GB SSD',
    start: 'Start a VM',
    startCi: 'Start the CI sandbox',
    starting: 'Starting…',
    newVm: 'New VM',
    newVmHint: 'Starts an additional VM ($0.01 per 30-minute block).',
    kindVm: 'VM',
    kindCi: 'CI sandbox',
    kindVmSpec: '30/15 or 4/8',
    kindCiSpec: '4 vCPU · 8 GB',
    kindUnavailable: 'Stop your VM to free the sandbox memory.',
    type: 'Type',
    resources: 'Resources',
    stopCi: 'Stop the sandbox',
    ciNote: 'The CI sandbox is ephemeral: its disk is reset when stopped.',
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

export default function Machine({ lang = 'fr', initialOs = 'debian', initialSize = 'large', promo = false, sandboxAvailable = false }) {
  const t = T[lang] || T.fr;
  const router = useRouter();
  const [os, setOs] = useState(initialOs === 'alpine' ? 'alpine' : 'debian');
  const [size, setSize] = useState(initialSize === 'small' ? 'small' : 'large');
  const [kind, setKind] = useState('vm');
  const [sandbox, setSandbox] = useState(Boolean(sandboxAvailable));
  const [vm, setVm] = useState(null);
  const [left, setLeft] = useState(0);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');
  const [keepSession, setKeepSession] = useState(false);
  const [envChoice, setEnvChoice] = useState('default');
  const [envList, setEnvList] = useState([]);
  const [savedNotice, setSavedNotice] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const latest = useRef(null);
  latest.current = vm;

  const accountUrl = lang === 'en' ? '/api/account?lang=en' : '/api/account';

  /* Le serveur recalcule la disponibilité après un arrêt ou un refresh. */
  useEffect(() => {
    setSandbox(Boolean(sandboxAvailable));
  }, [sandboxAvailable]);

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
          if (data.size) setSize(data.size === 'small' ? 'small' : 'large');
          if (typeof data.sandboxAvailable === 'boolean') setSandbox(data.sandboxAvailable);
          const machines = data.vms || [];
          if (saved) {
            const match = machines.find((item) => item.name === saved.name);
            if (match) {
              const next = {
                ...saved,
                ip: match.ip || saved.ip,
                kind: match.kind || saved.kind || 'vm',
                size: match.size || saved.size || 'large',
                vcpus: match.vcpus ?? saved.vcpus,
                ramMb: match.ramMb ?? saved.ramMb,
                diskGb: match.diskGb ?? saved.diskGb,
                expiresAt: stamp(match.billedUntil) || saved.expiresAt,
              };
              store(next);
              setVm(next);
              setKind(next.kind === 'ci' ? 'ci' : 'vm');
              setSize(next.size === 'small' ? 'small' : 'large');
            } else {
              store(null);
              setVm(null);
            }
          } else if (machines.find((item) => item.status !== 'saved')) {
            const activeMachine = machines.find((item) => item.status !== 'saved');
            const restored = {
              name: activeMachine.name,
              os: activeMachine.os || 'debian',
              kind: activeMachine.kind || 'vm',
              size: activeMachine.size || 'large',
              vcpus: activeMachine.vcpus,
              ramMb: activeMachine.ramMb,
              diskGb: activeMachine.diskGb,
              ip: activeMachine.ip || '',
              password: '',
              expiresAt: stamp(activeMachine.billedUntil),
              terminal: '',
            };
            setKind(restored.kind === 'ci' ? 'ci' : 'vm');
            setSize(restored.size === 'small' ? 'small' : 'large');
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
          setKind('vm');
          setError('');
          return;
        }
        if (typeof data.sandboxAvailable === 'boolean') setSandbox(data.sandboxAvailable);
        const next = {
          ...current,
          ip: match.ip || current.ip,
          kind: match.kind || current.kind || 'vm',
          size: match.size || current.size || 'large',
          vcpus: match.vcpus ?? current.vcpus,
          ramMb: match.ramMb ?? current.ramMb,
          diskGb: match.diskGb ?? current.diskGb,
          expiresAt: stamp(match.billedUntil) || current.expiresAt,
        };
        store(next);
        setVm(next);
        setSize(next.size === 'small' ? 'small' : 'large');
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
          kind: match?.kind || 'vm',
          size: match?.size || 'large',
          vcpus: match?.vcpus,
          ramMb: match?.ramMb,
          diskGb: match?.diskGb,
          ip: match?.ip || '',
          password: '',
          expiresAt: stamp(match?.billedUntil),
          terminal: '',
        };
        store(next);
        setVm(next);
        setSize(next.size === 'small' ? 'small' : 'large');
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
    if (current && current.kind !== 'ci' && !current.password) {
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

  async function chooseSize(next) {
    if (busy || next === size || kind === 'ci') return;
    setBusy('size');
    setError('');
    setSize(next);
    try {
      const response = await fetch(accountUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ size: next }),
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

  async function start(nextKind = kind) {
    if (busy) return;
    if (nextKind === 'ci' && !sandbox) {
      setError(t.kindUnavailable);
      return;
    }
    setBusy('start');
    setError('');
    setCopied('');
    setSavedNotice(false);
    try {
      const payload = {
        os: nextKind === 'ci' ? 'debian' : os,
        type: nextKind,
        size: nextKind === 'ci' ? 'small' : size,
      };
      if (nextKind !== 'ci') {
        if (envChoice === '__none__') payload.noEnv = true;
        else if (envChoice !== 'default') payload.environment = envChoice;
      }
      const response = await fetch('/api/cli/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || t.startError);
      const value = {
        name: data.name,
        os: data.os || (nextKind === 'ci' ? 'debian' : os),
        kind: data.kind || nextKind,
        size: data.size || (nextKind === 'ci' ? 'small' : size),
        vcpus: data.vcpus,
        ramMb: data.ram_mb,
        diskGb: data.disk_gb,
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
      setSandbox(false);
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
      const keep = keepSession && current.kind !== 'ci';
      const response = await fetch('/api/cli/stop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: current.name, keep }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || t.stopError);
      setSavedNotice(Boolean(data.saved));
      store(null);
      setVm(null);
      setCopied('');
      setKind('vm');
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
  const vmKind = vm?.kind === 'ci' ? 'ci' : 'vm';
  const vmRamGb = vm?.ramMb ? Math.round(Number(vm.ramMb) / 1024) : vmKind === 'ci' || vm?.size === 'small' ? 8 : 15;
  const vmVcpus = vm?.vcpus || (vmKind === 'ci' || vm?.size === 'small' ? 4 : 30);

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
          <div className="mkinds" role="group" aria-label={t.type}>
            <button
              type="button"
              className={kind === 'vm' ? 'mk on' : 'mk'}
              aria-pressed={kind === 'vm'}
              onClick={() => { setKind('vm'); setError(''); }}
              disabled={!!busy}
            >
              <b>{t.kindVm}</b>
              <span>{t.kindVmSpec}</span>
            </button>
            <button
              type="button"
              className={kind === 'ci' ? 'mk on' : 'mk'}
              aria-pressed={kind === 'ci'}
              onClick={() => { setKind('ci'); setError(''); }}
              disabled={!!busy}
            >
              <b>{t.kindCi}</b>
              <span>{t.kindCiSpec}</span>
              {!sandbox && <small>{t.kindUnavailable}</small>}
            </button>
          </div>
          <p className="small">
            {kind === 'ci'
              ? (promo ? t.promoCiIntro : t.ciIntro)
              : (promo ? t.promoIntro : t.intro).replace('{os}', osLabel)}
          </p>
          {savedNotice && kind === 'vm' && <p className="hint">{t.savedNotice}</p>}
          <div className="mrow">
            <span>{t.os}</span>
            {kind === 'ci' ? (
              <b>Debian 13</b>
            ) : (
              <select
                value={os}
                onChange={(e) => chooseOs(e.target.value)}
                disabled={!!busy}
                aria-label={t.os}
              >
                <option value="debian">Debian 13</option>
                <option value="alpine">Alpine 3.25</option>
              </select>
            )}
          </div>
          {kind !== 'ci' && (
            <div className="mrow">
              <span>{t.size}</span>
              <select
                value={size}
                onChange={(e) => chooseSize(e.target.value)}
                disabled={!!busy}
                aria-label={t.size}
              >
                <option value="large">{t.sizeLarge}</option>
                <option value="small">{t.sizeSmall}</option>
              </select>
            </div>
          )}
          {kind !== 'ci' && (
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
          )}
          <div className="mfend">
            <span className={error ? 'hint warn' : 'hint'}>
              {error ||
                (kind === 'ci'
                  ? (promo ? t.promoCiSpec : t.ciSpec)
                  : (promo ? t.promoSpec : t.spec).replace(
                    '{size}',
                    size === 'small' ? t.sizeSmall : t.sizeLarge,
                  ))}
            </span>
            <button
              className="pill"
              type="button"
              onClick={() => start(kind)}
              disabled={!!busy || (kind === 'ci' && !sandbox)}
            >
              <span className="dot">GO</span>
              {busy === 'start' ? t.starting : kind === 'ci' ? t.startCi : t.start}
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
            <span>{t.type}</span>
            <b>{vmKind === 'ci' ? t.kindCi : t.kindVm}</b>
          </div>
          <div className="mrow">
            <span>{t.os}</span>
            <b>{vm.os === 'alpine' ? 'Alpine 3.25' : 'Debian 13'}</b>
          </div>
          <div className="mrow">
            <span>{t.size}</span>
            <b>{vm.size === 'small' ? t.sizeSmall : t.sizeLarge}</b>
          </div>
          <div className="mrow">
            <span>{t.resources}</span>
            <b>{vmVcpus} vCPU · {vmRamGb} Go</b>
          </div>
          {vmKind !== 'ci' && vm.environment && (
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
          {vmKind !== 'ci' && (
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
          )}

          <div className="mact">
            {vmKind !== 'ci' && (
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
            )}
            <a className="pill" href={terminal} target="_blank" rel="noopener">
              <span className="dot">›_</span>
              {t.terminal}
            </a>
            {vmKind !== 'ci' && (
              <button
                className="outline"
                type="button"
                onClick={() => start('vm')}
                disabled={busy === 'start'}
                title={t.newVmHint}
              >
                {busy === 'start' ? t.starting : t.newVm}
              </button>
            )}
            <button className="ghost" type="button" onClick={stop} disabled={busy === 'stop'}>
              {busy === 'stop' ? t.stopping : vmKind === 'ci' ? t.stopCi : t.stop}
            </button>
          </div>

          <p className="small">{vmKind === 'ci' ? t.ciNote : ''}</p>
          {error && <p className="hint warn">{error}</p>}
        </>
      )}
    </section>
  );
}
