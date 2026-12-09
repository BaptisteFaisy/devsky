import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentUser } from '../../../lib/auth.js';
import { accountSummary } from '../../../lib/credit.js';
import Logout from './logout.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const money = (v) =>
  new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v) + ' $';
const count = (v) => new Intl.NumberFormat('fr-FR').format(v);

function Unavailable() {
  return (
    <div className="card">
      <h1>Compte indisponible</h1>
      <p className="small">Votre espace client est momentanément inaccessible. Réessayez dans un instant.</p>
      <div className="fend">
        <span className="hint" />
        <Link className="next" href="/" aria-label="Retour au site">
          <svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>
        </Link>
      </div>
    </div>
  );
}

export default async function Compte() {
  let user = null;
  try {
    user = await currentUser();
  } catch (e) {
    console.error('[compte:lecture]', e.message);
    return <Unavailable />;
  }
  if (!user) redirect('/connexion');

  let summary;
  try {
    summary = await accountSummary(user.id);
  } catch (e) {
    console.error('[compte:resume]', e.message);
    return <Unavailable />;
  }

  return (
    <div className="account">
      <div className="account-head">
        <span className="who">{user.email}</span>
        <div className="balance">
          {money(summary.balanceUsd)}
          <small>de crédit</small>
        </div>
      </div>

      <div className="stats">
        <div className="stat">
          <span>Heures restantes à 0,03 $/h</span>
          <b>{count(summary.hours)} h</b>
        </div>
        <div className="stat">
          <span>VMs en cours</span>
          <b>{count(summary.vms.length)}</b>
        </div>
      </div>

      <div className="panel">
        <h2>Vos machines</h2>
        {summary.vms.length === 0 ? (
          <p className="empty">Aucune VM en cours. Votre crédit est prêt dès que vous lancez une machine.</p>
        ) : (
          summary.vms.map((vm, i) => (
            <div className="vm" key={`${vm.name}-${i}`}>
              <b>{vm.name}</b>
              <span>{vm.status}</span>
            </div>
          ))
        )}
      </div>

      <div className="account-foot">
        <Link className="ghost" href="/">
          Retour au site
        </Link>
        <Logout />
      </div>
    </div>
  );
}
