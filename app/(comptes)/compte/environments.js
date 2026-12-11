'use client';

import { useCallback, useEffect, useState } from 'react';

const T = {
  fr: {
    title: 'Environnements de démarrage',
    intro: 'Ce qu’une nouvelle VM reçoit : dépôts clonés, variables, fichiers secrets, scripts de setup, credentials et politique réseau. Chaque sauvegarde crée une version ; les VMs en marche gardent la leur jusqu’à l’upgrade.',
    loading: 'Chargement…',
    loadError: 'Environnements indisponibles.',
    create: 'Créer',
    newName: 'Nom (ex. staging)',
    newSafe: 'Safe for third parties (rien du compte ne passe dans les VMs)',
    select: 'Environnement',
    version: 'version',
    defaultBadge: 'par défaut',
    save: 'Enregistrer',
    saved: 'Enregistré (nouvelle version).',
    delete: 'Supprimer',
    rename: 'Renommer',
    setDefault: 'Définir par défaut',
    upgrade: 'Mettre à jour mes VMs vers cette version',
    upgrading: 'Upgrade…',
    upgradeDone: (r) => `Upgrade v${r.version} : ${r.upgraded?.length || 0} VM(s) à jour${r.failed?.length ? `, ${r.failed.length} en échec` : ''}.`,
    settings: 'Réglages',
    description: 'Description',
    safe: 'Safe for third parties',
    passGithub: 'Dépôts GitHub + scripts de setup',
    passSecrets: 'Variables et fichiers secrets',
    passBoat: 'Fichier de credentials Devsky de la VM',
    passAgents: 'Credentials IA (profil ci-dessous)',
    proxy: 'Proxy des credentials IA',
    proxyNote: 'Aucun proxy sur Devsky : ce réglage reste inactif.',
    profile: 'Profil de credentials IA',
    profileDefault: 'Profil par défaut du compte',
    network: 'Politique réseau',
    netOpen: 'open (tout)',
    netDeny: 'deny (rien sauf établi)',
    netAllow: 'allow (liste ci-dessous)',
    allowDomains: 'Domaines autorisés (séparés par des virgules)',
    inbound: 'Entrant',
    inboundOpen: 'open',
    inboundDevsky: 'devsky-only (non appliqué dans la VM : l’accès passe déjà par l’hôte)',
    inboundAllow: 'Adresses entrantes autorisées (virgules)',
    vars: 'Variables d’environnement',
    varKey: 'CLÉ',
    varValue: 'valeur',
    add: 'Ajouter',
    remove: 'Retirer',
    secrets: 'Fichiers secrets (chemin relatif à $HOME)',
    filePath: 'ex. backend/.env',
    fileContents: 'contenu du fichier',
    repos: 'Dépôts GitHub',
    repoName: 'owner/repo',
    branch: 'branche',
    setupScript: 'script de setup (à chaque démarrage)',
    setupBlocking: 'bloquant (attendre la fin au démarrage)',
    registries: 'Registres privés',
    regKind: 'Type',
    regToken: 'token',
    regIndex: 'URL de l’index / registre',
    regUser: 'utilisateur',
    regPass: 'mot de passe / token',
    regConfig: 'config Docker (JSON)',
    applyPreset: 'Appliquer',
    versions: 'Versions',
    sandboxesOn: (n) => `${n} VM(s)`,
    profiles: 'Profils de credentials IA',
    profileName: 'Nom du profil',
    profileDefaultSet: 'par défaut',
    setProfileDefault: 'Par défaut',
    deleteProfile: 'Supprimer le profil',
    confirmDelete: 'Supprimer cet environnement ? Les VMs épinglées dessus continuent de tourner.',
    confirmDeleteProfile: 'Supprimer ce profil ? Les environnements liés repassent au défaut.',
    error: 'Opération impossible.',
  },
  en: {
    title: 'Startup environments',
    intro: 'What a new VM receives: cloned repositories, variables, secret files, setup scripts, credentials and network policy. Each save creates a version; running VMs keep theirs until you upgrade.',
    loading: 'Loading…',
    loadError: 'Environments unavailable.',
    create: 'Create',
    newName: 'Name (e.g. staging)',
    newSafe: 'Safe for third parties (nothing from the account reaches the VMs)',
    select: 'Environment',
    version: 'version',
    defaultBadge: 'default',
    save: 'Save',
    saved: 'Saved (new version).',
    delete: 'Delete',
    rename: 'Rename',
    setDefault: 'Set as default',
    upgrade: 'Upgrade my VMs to this version',
    upgrading: 'Upgrading…',
    upgradeDone: (r) => `Upgrade v${r.version}: ${r.upgraded?.length || 0} VM(s) updated${r.failed?.length ? `, ${r.failed.length} failed` : ''}.`,
    settings: 'Settings',
    description: 'Description',
    safe: 'Safe for third parties',
    passGithub: 'GitHub repositories + setup scripts',
    passSecrets: 'Variables and secret files',
    passBoat: 'Devsky credential file in the VM',
    passAgents: 'AI credentials (profile below)',
    proxy: 'AI credentials proxy',
    proxyNote: 'No proxy on Devsky: this setting stays inactive.',
    profile: 'AI credential profile',
    profileDefault: 'Account default profile',
    network: 'Network policy',
    netOpen: 'open (everything)',
    netDeny: 'deny (nothing but established)',
    netAllow: 'allow (list below)',
    allowDomains: 'Allowed domains (comma-separated)',
    inbound: 'Inbound',
    inboundOpen: 'open',
    inboundDevsky: 'devsky-only (not enforced inside the guest: access already goes through the host)',
    inboundAllow: 'Allowed inbound addresses (comma)',
    vars: 'Environment variables',
    varKey: 'KEY',
    varValue: 'value',
    add: 'Add',
    remove: 'Remove',
    secrets: 'Secret files (path relative to $HOME)',
    filePath: 'e.g. backend/.env',
    fileContents: 'file contents',
    repos: 'GitHub repositories',
    repoName: 'owner/repo',
    branch: 'branch',
    setupScript: 'setup script (at every start)',
    setupBlocking: 'blocking (wait for it at start)',
    registries: 'Private registries',
    regKind: 'Kind',
    regToken: 'token',
    regIndex: 'Index / registry URL',
    regUser: 'username',
    regPass: 'password / token',
    regConfig: 'Docker config (JSON)',
    applyPreset: 'Apply',
    versions: 'Versions',
    sandboxesOn: (n) => `${n} VM(s)`,
    profiles: 'AI credential profiles',
    profileName: 'Profile name',
    profileDefaultSet: 'default',
    setProfileDefault: 'Set default',
    deleteProfile: 'Delete profile',
    confirmDelete: 'Delete this environment? VMs pinned to it keep running.',
    confirmDeleteProfile: 'Delete this profile? Linked environments fall back to the default.',
    error: 'Operation failed.',
  },
};

async function api(url, options = {}) {
  const r = await fetch(url, { cache: 'no-store', headers: { 'Content-Type': 'application/json' }, ...options });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'HTTP ' + r.status);
  return data;
}

export default function Environments({ lang = 'fr' }) {
  const t = T[lang] || T.fr;
  const [envs, setEnvs] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [newName, setNewName] = useState('');
  const [newSafe, setNewSafe] = useState(true);
  const [renameTo, setRenameTo] = useState('');
  const [varKey, setVarKey] = useState('');
  const [varValue, setVarValue] = useState('');
  const [filePath, setFilePath] = useState('');
  const [fileContents, setFileContents] = useState('');
  const [repoName, setRepoName] = useState('');
  const [repoBranch, setRepoBranch] = useState('main');
  const [repoSetup, setRepoSetup] = useState('');
  const [repoBlocking, setRepoBlocking] = useState(false);
  const [regKind, setRegKind] = useState('npm');
  const [reg, setReg] = useState({ token: '', indexUrl: '', username: '', password: '', config: '', registry: '' });
  const [profileName, setProfileName] = useState('');
  const [draft, setDraft] = useState(null);

  const load = useCallback(async () => {
    try {
      const [e, p] = await Promise.all([api('/api/environments'), api('/api/credential-profiles')]);
      setEnvs(e.environments || []);
      setProfiles(p.profiles || []);
      setSelectedId((cur) => cur || e.environments?.find((x) => x.isDefault)?.id || e.environments?.[0]?.id || '');
    } catch (err) {
      setError(err.message || t.loadError);
      setEnvs([]);
    }
  }, [t.loadError]);

  useEffect(() => { load(); }, [load]);

  const env = (envs || []).find((e) => String(e.id) === String(selectedId)) || null;

  useEffect(() => {
    if (!env) { setDraft(null); return; }
    setDraft({
      description: env.description || '',
      safeForThirdParties: env.safeForThirdParties,
      passGithub: env.passGithub,
      passSecrets: env.passSecrets,
      passBoatCredentials: env.passBoatCredentials,
      passAgentsCredentials: env.passAgentsCredentials,
      proxyAiCredentials: env.proxyAiCredentials,
      credentialProfileId: env.credentialProfileId || '',
      network: env.network ? {
        mode: env.network.mode || 'open',
        allow: (env.network.allow || []).join(', '),
        inbound: env.network.inbound || 'open',
        inboundAllow: (env.network.inboundAllow || []).join(', '),
      } : { mode: 'open', allow: '', inbound: 'open', inboundAllow: '' },
    });
    setRenameTo(env.name);
  }, [env?.id, env?.version]); // eslint-disable-line react-hooks/exhaustive-deps

  async function run(label, fn, after) {
    setBusy(label); setError(''); setNotice('');
    try {
      const out = await fn();
      if (after) after(out);
      await load();
    } catch (e) {
      setError(e.message || t.error);
    } finally {
      setBusy('');
    }
  }

  const ref = (e) => encodeURIComponent(e?.name || e?.id);
  const replaceEnv = (out) => {
    if (out?.environment) setEnvs((cur) => (cur || []).map((e) => (e.id === out.environment.id ? out.environment : e)));
  };

  if (envs === null) return <p className="small">{t.loading}</p>;

  return (
    <section className="panel envpanel" aria-label={t.title}>
      <h2>{t.title}</h2>
      <p className="small">{t.intro}</p>
      {error && <p className="hint warn">{error}</p>}
      {notice && <p className="hint">{notice}</p>}

      <div className="envrow">
        <select className="field" value={selectedId} onChange={(e) => setSelectedId(e.target.value)} aria-label={t.select}>
          {envs.map((e) => (
            <option key={e.id} value={e.id}>{e.name} · v{e.version}{e.isDefault ? ' ★' : ''}</option>
          ))}
        </select>
      </div>

      <div className="envrow">
        <input className="field" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={t.newName} />
        <button className="outline" disabled={!!busy || !newName.trim()}
          onClick={() => run('create', () => api('/api/environments', { method: 'POST', body: JSON.stringify({ name: newName.trim(), safeForThirdParties: newSafe }) }),
            (out) => { setNewName(''); setSelectedId(out.environment.id); })}>
          {t.create}
        </button>
      </div>
      <label className="small"><input type="checkbox" checked={newSafe} onChange={(e) => setNewSafe(e.target.checked)} /> {t.newSafe}</label>

      {env && draft && (
        <>
          <div className="mrow">
            <span>{env.name} · {t.version} {env.version}{env.isDefault ? ' · ★ ' + t.defaultBadge : ''}</span>
            <span className="hint">{env.effective.safeForThirdParties ? 'safe' : 'github:' + (env.effective.github ? '✓' : '—') + ' secrets:' + (env.effective.secrets ? '✓' : '—')}</span>
          </div>
          {env.warnings?.map((w, i) => <p key={i} className="hint warn">{w}</p>)}

          <h3>{t.settings}</h3>
          <input className="field" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder={t.description} />
          {[
            ['safeForThirdParties', t.safe],
            ['passGithub', t.passGithub],
            ['passSecrets', t.passSecrets],
            ['passBoatCredentials', t.passBoat],
            ['passAgentsCredentials', t.passAgents],
          ].map(([key, label]) => (
            <label key={key} className="small">
              <input type="checkbox" checked={Boolean(draft[key])} onChange={(e) => setDraft({ ...draft, [key]: e.target.checked })} /> {label}
            </label>
          ))}
          <label className="small">
            <input type="checkbox" checked={Boolean(draft.proxyAiCredentials)} onChange={(e) => setDraft({ ...draft, proxyAiCredentials: e.target.checked })} /> {t.proxy}
            <span className="hint"> — {t.proxyNote}</span>
          </label>
          <div className="envrow">
            <span className="small">{t.profile}</span>
            <select className="field" value={draft.credentialProfileId || ''} onChange={(e) => setDraft({ ...draft, credentialProfileId: e.target.value })}>
              <option value="">{t.profileDefault}</option>
              {profiles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>

          <h3>{t.network}</h3>
          <div className="envrow">
            <select className="field" value={draft.network.mode} onChange={(e) => setDraft({ ...draft, network: { ...draft.network, mode: e.target.value } })}>
              <option value="open">{t.netOpen}</option>
              <option value="deny">{t.netDeny}</option>
              <option value="allow">{t.netAllow}</option>
            </select>
            <select className="field" value={draft.network.inbound} onChange={(e) => setDraft({ ...draft, network: { ...draft.network, inbound: e.target.value } })} aria-label={t.inbound}>
              <option value="open">{t.inboundOpen}</option>
              <option value="devsky-only">{t.inboundDevsky}</option>
            </select>
          </div>
          {draft.network.mode === 'allow' && (
            <input className="field" value={draft.network.allow} onChange={(e) => setDraft({ ...draft, network: { ...draft.network, allow: e.target.value } })} placeholder={t.allowDomains} />
          )}
          <input className="field" value={draft.network.inboundAllow} onChange={(e) => setDraft({ ...draft, network: { ...draft.network, inboundAllow: e.target.value } })} placeholder={t.inboundAllow} />

          <div className="envrow">
            <button className="pill" disabled={!!busy} onClick={() => run('save', () => api(`/api/environments/${ref(env)}`, {
              method: 'PUT',
              body: JSON.stringify({
                description: draft.description,
                safeForThirdParties: draft.safeForThirdParties,
                passGithub: draft.passGithub,
                passSecrets: draft.passSecrets,
                passBoatCredentials: draft.passBoatCredentials,
                passAgentsCredentials: draft.passAgentsCredentials,
                proxyAiCredentials: draft.proxyAiCredentials,
                credentialProfileId: draft.credentialProfileId || null,
                network: draft.network.mode === 'open' && draft.network.inbound === 'open' ? null : {
                  mode: draft.network.mode,
                  allow: draft.network.allow.split(',').map((s) => s.trim()).filter(Boolean),
                  inbound: draft.network.inbound,
                  inboundAllow: draft.network.inboundAllow.split(',').map((s) => s.trim()).filter(Boolean),
                },
              }),
            }), (out) => { replaceEnv(out); setNotice(t.saved); })}>
              {t.save}
            </button>
            <input className="field" value={renameTo} onChange={(e) => setRenameTo(e.target.value)} aria-label={t.rename} />
            <button className="ghost" disabled={!!busy || !renameTo.trim() || renameTo.trim() === env.name}
              onClick={() => run('rename', () => api(`/api/environments/${ref(env)}`, { method: 'PUT', body: JSON.stringify({ name: renameTo.trim() }) }), replaceEnv)}>
              {t.rename}
            </button>
            {!env.isDefault && (
              <button className="ghost" disabled={!!busy}
                onClick={() => run('default', () => api(`/api/environments/${ref(env)}`, { method: 'PUT', body: JSON.stringify({ isDefault: true }) }), replaceEnv)}>
                {t.setDefault}
              </button>
            )}
            <button className="ghost" disabled={!!busy}
              onClick={() => { if (confirm(t.confirmDelete)) run('delete', () => api(`/api/environments/${ref(env)}`, { method: 'DELETE' }), () => setSelectedId('')); }}>
              {t.delete}
            </button>
          </div>

          <h3>{t.vars}</h3>
          {env.vars.map((k) => (
            <div key={k} className="envrow">
              <span className="mono">{k}</span>
              <button className="ghost" disabled={!!busy}
                onClick={() => run('var', () => api(`/api/environments/${ref(env)}/vars/${encodeURIComponent(k)}`, { method: 'DELETE' }), replaceEnv)}>{t.remove}</button>
            </div>
          ))}
          <div className="envrow">
            <input className="field" value={varKey} onChange={(e) => setVarKey(e.target.value)} placeholder={t.varKey} />
            <input className="field" type="password" value={varValue} onChange={(e) => setVarValue(e.target.value)} placeholder={t.varValue} />
            <button className="outline" disabled={!!busy || !varKey.trim()}
              onClick={() => run('var', () => api(`/api/environments/${ref(env)}/vars/${encodeURIComponent(varKey.trim())}`, { method: 'PUT', body: JSON.stringify({ value: varValue }) }),
                (out) => { replaceEnv(out); setVarKey(''); setVarValue(''); })}>{t.add}</button>
          </div>

          <h3>{t.secrets}</h3>
          {env.secretFiles.map((p) => (
            <div key={p} className="envrow">
              <span className="mono">{p}</span>
              <button className="ghost" disabled={!!busy}
                onClick={() => run('file', () => api(`/api/environments/${ref(env)}/secret-files?path=${encodeURIComponent(p)}`, { method: 'DELETE' }), replaceEnv)}>{t.remove}</button>
            </div>
          ))}
          <input className="field" value={filePath} onChange={(e) => setFilePath(e.target.value)} placeholder={t.filePath} />
          <textarea className="field envtext" value={fileContents} onChange={(e) => setFileContents(e.target.value)} placeholder={t.fileContents} rows={4} />
          <div className="envrow">
            <button className="outline" disabled={!!busy || !filePath.trim()}
              onClick={() => run('file', () => api(`/api/environments/${ref(env)}/secret-files`, { method: 'PUT', body: JSON.stringify({ path: filePath.trim(), contents: fileContents }) }),
                (out) => { replaceEnv(out); setFilePath(''); setFileContents(''); })}>{t.add}</button>
          </div>

          <h3>{t.repos}</h3>
          {env.repositories.map((r) => (
            <div key={r.id} className="envrow">
              <span className="mono">{r.fullName}@{r.baseBranch}{r.setupScript ? ' · setup' + (r.setupBlocking ? ' (blocking)' : '') : ''}</span>
              <button className="ghost" disabled={!!busy}
                onClick={() => run('repo', () => api(`/api/environments/${ref(env)}/repos/${encodeURIComponent(r.fullName)}`, { method: 'DELETE' }), replaceEnv)}>{t.remove}</button>
            </div>
          ))}
          <div className="envrow">
            <input className="field" value={repoName} onChange={(e) => setRepoName(e.target.value)} placeholder={t.repoName} />
            <input className="field" value={repoBranch} onChange={(e) => setRepoBranch(e.target.value)} placeholder={t.branch} />
          </div>
          <textarea className="field envtext" value={repoSetup} onChange={(e) => setRepoSetup(e.target.value)} placeholder={t.setupScript} rows={3} />
          <label className="small"><input type="checkbox" checked={repoBlocking} onChange={(e) => setRepoBlocking(e.target.checked)} /> {t.setupBlocking}</label>
          <div className="envrow">
            <button className="outline" disabled={!!busy || !repoName.trim()}
              onClick={() => run('repo', () => api(`/api/environments/${ref(env)}/repos`, { method: 'POST', body: JSON.stringify({ fullName: repoName.trim(), baseBranch: repoBranch || 'main', setupScript: repoSetup, setupBlocking: repoBlocking }) }),
                (out) => { replaceEnv(out); setRepoName(''); setRepoSetup(''); })}>{t.add}</button>
          </div>

          <h3>{t.registries}</h3>
          <div className="envrow">
            <span className="small">{t.regKind}</span>
            <select className="field" value={regKind} onChange={(e) => setRegKind(e.target.value)}>
              <option value="npm">npm</option><option value="pip">pip</option><option value="uv">uv</option><option value="docker">Docker</option>
            </select>
          </div>
          {regKind === 'npm' && <>
            <input className="field" type="password" value={reg.token} onChange={(e) => setReg({ ...reg, token: e.target.value })} placeholder="NPM_TOKEN" />
            <input className="field" value={reg.registry} onChange={(e) => setReg({ ...reg, registry: e.target.value })} placeholder={t.regIndex + ' (https://npm.pkg.github.com)'} />
          </>}
          {(regKind === 'pip' || regKind === 'uv') && <>
            <input className="field" value={reg.indexUrl} onChange={(e) => setReg({ ...reg, indexUrl: e.target.value })} placeholder={t.regIndex} />
            <input className="field" value={reg.username} onChange={(e) => setReg({ ...reg, username: e.target.value })} placeholder={t.regUser} />
            <input className="field" type="password" value={reg.password} onChange={(e) => setReg({ ...reg, password: e.target.value })} placeholder={t.regPass} />
          </>}
          {regKind === 'docker' && (
            <textarea className="field envtext" value={reg.config} onChange={(e) => setReg({ ...reg, config: e.target.value })} placeholder={t.regConfig} rows={3} />
          )}
          <div className="envrow">
            <button className="outline" disabled={!!busy}
              onClick={() => run('reg', () => api(`/api/environments/${ref(env)}/registries/${regKind}`, { method: 'POST', body: JSON.stringify(reg) }), replaceEnv)}>
              {t.applyPreset}
            </button>
          </div>

          <h3>{t.versions}</h3>
          {env.versions.map((v) => (
            <p key={v.version} className="small">v{v.version} — {t.sandboxesOn(v.sandboxes)}{v.note ? ` · ${v.note}` : ''}</p>
          ))}
          <div className="envrow">
            <button className="pill" disabled={!!busy}
              onClick={() => run('upgrade', () => api(`/api/environments/${ref(env)}/upgrade`, { method: 'POST', body: JSON.stringify({}) }),
                (out) => setNotice(t.upgradeDone(out)))}>
              {busy === 'upgrade' ? t.upgrading : t.upgrade}
            </button>
          </div>
        </>
      )}

      <h3>{t.profiles}</h3>
      {profiles.map((p) => (
        <ProfileRow key={p.id} profile={p} t={t} busy={busy} run={run} load={load} />
      ))}
      <div className="envrow">
        <input className="field" value={profileName} onChange={(e) => setProfileName(e.target.value)} placeholder={t.profileName} />
        <button className="outline" disabled={!!busy || !profileName.trim()}
          onClick={() => run('profile', () => api('/api/credential-profiles', { method: 'POST', body: JSON.stringify({ name: profileName.trim() }) }), () => setProfileName(''))}>
          {t.create}
        </button>
      </div>
    </section>
  );
}

function ProfileRow({ profile, t, busy, run, load }) {
  const [key, setKey] = useState('');
  const [value, setValue] = useState('');
  const pref = encodeURIComponent(profile.name);
  return (
    <div className="envprofile">
      <div className="envrow">
        <b>{profile.name}</b>
        {profile.isDefault && <span className="hint">★ {t.profileDefaultSet}</span>}
        <span className="mono">{(profile.vars || []).join(', ')}</span>
        {!profile.isDefault && (
          <button className="ghost" disabled={!!busy}
            onClick={() => run('profile', () => api(`/api/credential-profiles/${pref}`, { method: 'PUT', body: JSON.stringify({ isDefault: true }) }), load)}>{t.setProfileDefault}</button>
        )}
        <button className="ghost" disabled={!!busy}
          onClick={() => { if (confirm(t.confirmDeleteProfile)) run('profile', () => api(`/api/credential-profiles/${pref}`, { method: 'DELETE' }), load); }}>{t.deleteProfile}</button>
      </div>
      <div className="envrow">
        <input className="field" value={key} onChange={(e) => setKey(e.target.value)} placeholder="OPENAI_API_KEY" />
        <input className="field" type="password" value={value} onChange={(e) => setValue(e.target.value)} placeholder={t.varValue} />
        <button className="outline" disabled={!!busy || !key.trim()}
          onClick={() => run('pvar', () => api(`/api/credential-profiles/${pref}/vars/${encodeURIComponent(key.trim())}`, { method: 'PUT', body: JSON.stringify({ value }) }),
            () => { setKey(''); setValue(''); load(); })}>{t.add}</button>
      </div>
      {(profile.vars || []).map((k) => (
        <div key={k} className="envrow">
          <span className="mono small">{k}</span>
          <button className="ghost" disabled={!!busy}
            onClick={() => run('pvar', () => api(`/api/credential-profiles/${pref}/vars/${encodeURIComponent(k)}`, { method: 'DELETE' }), load)}>{t.remove}</button>
        </div>
      ))}
    </div>
  );
}
