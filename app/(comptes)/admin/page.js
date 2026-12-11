import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentUser } from '../../../lib/auth.js';
import { isAdmin } from '../../../lib/admin.js';
import AutoRefresh from './auto-refresh.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Devsky · Administration' };

const API = (process.env.DEVSKY_API_BASE || 'https://r630-debian.tail3a8bdf.ts.net:8443/devsky').replace(/\/$/, '');

const STATE_LABELS = {
  running: 'en marche',
  paused: 'en pause',
  shutoff: 'éteinte',
  crashed: 'en crash',
  pmsuspended: 'veille',
  unknown: 'inconnu',
};

function fmtUptime(seconds) {
  if (seconds === null || seconds === undefined) return '—';
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d) return `${d} j ${h} h`;
  if (h) return `${h} h ${m} min`;
  return `${m} min`;
}

function fmtGb(value) {
  if (value === null || value === undefined) return '—';
  return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(value)} Go`;
}

function fmtLease(seconds) {
  if (!seconds || seconds <= 0) return 'expiré';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

/* Occupation du disque de la VM : espace alloué sur le qcow2 (thin). */
function fmtDisk(vm) {
  const used = Number(vm.disk_used_gb);
  const total = Number(vm.disk_total_gb);
  if (!Number.isFinite(used) || !Number.isFinite(total) || total <= 0) return '—';
  const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
  return `${nf.format(used)} / ${nf.format(total)} Go`;
}

async function loadStatus() {
  try {
    const [hostRes, vmsRes] = await Promise.all([
      fetch(`${API}/api/host`, { cache: 'no-store', signal: AbortSignal.timeout(8000) }),
      fetch(`${API}/api/vms`, { cache: 'no-store', signal: AbortSignal.timeout(8000) }),
    ]);
    if (!hostRes.ok) throw new Error(`API ${hostRes.status}`);
    if (!vmsRes.ok) throw new Error(`API ${vmsRes.status}`);
    return { host: await hostRes.json(), vms: await vmsRes.json(), error: '' };
  } catch (e) {
    const reason = e?.name === 'TimeoutError' ? 'délai dépassé' : e?.message || 'injoignable';
    return { host: null, vms: null, error: reason };
  }
}

function Notice({ title, children }) {
  return (
    <div className="account">
      <div className="account-head">
        <span className="who">Administration</span>
        <h1 style={{ fontSize: 'clamp(30px, 5vw, 44px)', fontWeight: 500, letterSpacing: '-0.04em', margin: 0 }}>{title}</h1>
      </div>
      <p className="small">{children}</p>
      <div className="account-foot">
        <Link className="ghost" href="/">
          Retour au site
        </Link>
        <Link className="ghost" href="/connexion">
          Se connecter
        </Link>
      </div>
    </div>
  );
}

export default async function Admin() {
  let user = null;
  try {
    user = await currentUser();
  } catch (e) {
    console.error('[admin:session]', e.message);
    return <Notice title="Base indisponible">La session ne peut pas être vérifiée pour le moment. Réessayez dans un instant.</Notice>;
  }

  if (!user) redirect('/connexion?next=' + encodeURIComponent('/admin'));
  if (!isAdmin(user)) {
    return (
      <Notice title="Accès réservé">
        Ce compte ({user.email}) n’est pas administrateur. Connectez-vous avec un compte autorisé.
      </Notice>
    );
  }

  const { host, vms, error } = await loadStatus();
  const online = Boolean(host);
  const pool = vms?.pool || {};
  const machines = Array.isArray(vms?.vms) ? vms.vms : [];
  const runningCount = pool.running || 0;
  const hostRunning = vms?.host_running || 0;
  const active = vms?.active || 0;
  const maxActive = vms?.max_active || 0;

  const memUsed = host?.mem_total_mb
    ? Math.max(0, host.mem_total_mb - (host.mem_available_mb || 0))
    : null;
  const diskUsed = host?.disk_total_gb
    ? Math.max(0, host.disk_total_gb - (host.disk_free_gb || 0))
    : null;

  return (
    <div className="account" style={{ width: 'min(820px, 100%)' }}>
      <div className="account-head">
        <span className="who">Administration · {user.email}</span>
        <h1 style={{ fontSize: 'clamp(32px, 5vw, 46px)', fontWeight: 500, letterSpacing: '-0.04em', lineHeight: 1.02, margin: 0 }}>
          État du serveur
        </h1>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
          padding: '16px 20px',
          borderRadius: 18,
          background: online ? '#edf9f1' : '#fff1ec',
          boxShadow: `inset 0 0 0 1px ${online ? '#c4e9d1' : '#f3c9bd'}`,
        }}
      >
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            background: online ? '#1f9d55' : '#c2410c',
            boxShadow: `0 0 0 4px ${online ? 'rgba(31,157,85,0.14)' : 'rgba(194,65,12,0.14)'}`,
          }}
        />
        <b style={{ fontSize: 15 }}>{online ? 'Serveur en ligne' : 'Serveur injoignable'}</b>
        <span className="small" style={{ marginLeft: 'auto' }}>
          {online ? `${host.host || 'R630'} · uptime ${fmtUptime(host.uptime_s)}` : `API : ${error}`}
        </span>
      </div>

      {error ? (
        <p className="small" style={{ color: '#b4441a' }}>
          Dernière erreur : {error}. La page réessaie automatiquement.
        </p>
      ) : null}

      <div className="stats" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
        <div className="stat">
          <span>VMs en marche</span>
          <b>{runningCount}</b>
        </div>
        <div className="stat">
          <span>Prêtes (en pause)</span>
          <b>{pool.paused || 0}</b>
        </div>
        <div className="stat">
          <span>Baux actifs</span>
          <b>
            {active}
            <small style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 400 }}> / {maxActive}</small>
          </b>
        </div>
        <div className="stat">
          <span>Machines en marche</span>
          <b>{hostRunning}</b>
        </div>
      </div>

      <div className="stats" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        <div className="stat">
          <span>Charge 1 / 5 / 15</span>
          <b style={{ fontSize: 18 }}>{host?.load?.length ? host.load.join(' / ') : '—'}</b>
        </div>
        <div className="stat">
          <span>RAM utilisée</span>
          <b style={{ fontSize: 18 }}>{memUsed === null ? '—' : `${fmtGb(Math.round(memUsed / 102.4) / 10)} / ${fmtGb(Math.round(host.mem_total_mb / 102.4) / 10)}`}</b>
        </div>
        <div className="stat">
          <span>Disque utilisé</span>
          <b style={{ fontSize: 18 }}>{diskUsed === null ? '—' : `${fmtGb(Math.round(diskUsed * 10) / 10)} / ${fmtGb(host.disk_total_gb)}`}</b>
        </div>
      </div>

      <div className="panel">
        <h2>Pool Devsky</h2>
        {machines.length === 0 ? (
          <p className="empty">{online ? 'Aucune VM dans le pool.' : 'Impossible de lire le pool pour le moment.'}</p>
        ) : (
          <>
            <div
              className="small"
              style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr 1.1fr 0.9fr 0.7fr', gap: 8, paddingBottom: 6 }}
            >
              <span>VM</span>
              <span>État</span>
              <span>IP</span>
              <span>Disque</span>
              <span style={{ textAlign: 'right' }}>Bail</span>
            </div>
            {machines.map((vm) => {
              const state = vm.state || 'unknown';
              const live = state === 'running';
              const paused = state === 'paused';
              return (
                <div
                  className="vm"
                  key={vm.name}
                  style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr 1.1fr 0.9fr 0.7fr', gap: 8, alignItems: 'center' }}
                >
                  <b>{vm.name}</b>
                  <span
                    style={{
                      justifySelf: 'start',
                      fontSize: 12,
                      fontWeight: 600,
                      padding: '3px 10px',
                      borderRadius: 999,
                      color: live ? '#1f7a45' : paused ? '#8a6110' : 'var(--muted)',
                      background: live ? '#e6f7ec' : paused ? '#fdf6e3' : 'var(--soft)',
                    }}
                  >
                    {STATE_LABELS[state] || state}
                  </span>
                  <span style={{ fontVariantNumeric: 'tabular-nums' }}>{vm.ip || '—'}</span>
                  <span style={{ fontVariantNumeric: 'tabular-nums' }}>{fmtDisk(vm)}</span>
                  <span style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                    {vm.lease ? fmtLease(vm.lease.expires_in || vm.lease.next_charge_in) : '—'}
                  </span>
                </div>
              );
            })}
          </>
        )}
      </div>

      <div className="panel">
        <h2>Détails du serveur</h2>
        <div className="small" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 24px' }}>
          <span>Nom : {host?.host || '—'}</span>
          <span>Noyau : {host?.kernel || '—'}</span>
          <span>CPU : {host?.cpu_count ? `${host.cpu_count} vCPU` : '—'}</span>
          <span>Machines en marche : {hostRunning} / {vms?.host_max || '—'}</span>
        </div>
      </div>

      <div className="account-foot">
        <Link className="ghost" href="/">
          Retour au site
        </Link>
        <span className="hint">Actualisation automatique toutes les 10 s</span>
      </div>

      <AutoRefresh seconds={10} />
    </div>
  );
}
