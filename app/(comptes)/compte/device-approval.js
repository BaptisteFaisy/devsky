'use client';

import { useEffect, useRef, useState } from 'react';

const normalize = (value) => {
  const compact = String(value || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
  return compact.length > 4 ? `${compact.slice(0, 4)}-${compact.slice(4)}` : compact;
};

const T = {
  fr: {
    incomplete: 'Code incomplet : format ABCD-EFGH.',
    busyMsg: 'Autorisation du terminal…',
    approveFailed: (s) => `Autorisation impossible (${s}).`,
    okMsg: 'Terminal autorisé. La connexion se termine dans le terminal.',
    intro: 'Autorisez le terminal qui affiche ce code. Il expire au bout de 10 minutes.',
    codeLabel: 'Code du terminal',
    authorizeLabel: 'Autoriser ce terminal',
  },
  en: {
    incomplete: 'Incomplete code: ABCD-EFGH format.',
    busyMsg: 'Authorizing the terminal…',
    approveFailed: (s) => `Could not authorize (${s}).`,
    okMsg: 'Terminal authorized. The connection finishes in the terminal.',
    intro: 'Authorize the terminal showing this code. It expires after 10 minutes.',
    codeLabel: 'Terminal code',
    authorizeLabel: 'Authorize this terminal',
  },
};

export default function DeviceApproval({ code = '', lang = 'fr' }) {
  const t = T[lang] || T.fr;
  const [value, setValue] = useState(code);
  const [state, setState] = useState('idle');
  const [message, setMessage] = useState('');
  const started = useRef(false);

  async function approve(raw) {
    const userCode = normalize(raw);
    if (userCode.length !== 9) {
      setState('error');
      setMessage(t.incomplete);
      return;
    }
    setState('busy');
    setMessage(t.busyMsg);
    try {
      const response = await fetch('/api/device/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_code: userCode }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || t.approveFailed(response.status));
      setState('ok');
      setMessage(t.okMsg);
      setValue('');
    } catch (error) {
      setState('error');
      setMessage(error.message);
    }
  }

  useEffect(() => {
    if (!code || started.current) return;
    started.current = true;
    approve(code);
    // Appel unique au chargement pour le code fourni par `devsky login`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  const busy = state === 'busy';

  return (
    <div className="panel">
      <h2>Terminal Devsky</h2>
      <p className="small">
        {t.intro}
      </p>
      <div className="row">
        <input
          className="field"
          value={value}
          onChange={(event) => setValue(normalize(event.target.value))}
          placeholder="ABCD-EFGH"
          maxLength={9}
          aria-label={t.codeLabel}
          autoComplete="one-time-code"
        />
        <button
          className="next"
          type="button"
          onClick={() => approve(value)}
          disabled={busy || normalize(value).length !== 9}
          aria-label={t.authorizeLabel}
        >
          <svg viewBox="0 0 24 24">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
      {message && <p className={state === 'error' ? 'hint warn' : 'hint'}>{message}</p>}
    </div>
  );
}
