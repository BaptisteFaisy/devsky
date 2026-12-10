import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentUser } from '../../../lib/auth.js';
import { accountSummary } from '../../../lib/credit.js';
import { withPoolInfo } from '../../../lib/devsky.js';
import Logout from './logout.js';
import Deposit from './deposit.js';
import Machine from './machine.js';
import Snapshots from './snapshots.js';
import VmsList from './vms-list.js';
import AutoRefresh from '../admin/auto-refresh.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const moneyFor = (lang) => (v) =>
  lang === 'en'
    ? '$' + new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v)
    : new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v) + ' $';
const countFor = (lang) => (v) => new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'fr-FR').format(v);

const T = {
  fr: {
    unavailableTitle: 'Compte indisponible',
    unavailableText: 'Votre espace client est momentanément inaccessible. Réessayez dans un instant.',
    backToSite: 'Retour au site',
    credit: 'de crédit',
    paidOk: 'Paiement reçu. Votre solde se met à jour dès que Stripe confirme, en quelques secondes.',
    hoursLeft: 'Heures restantes à 0,02 $/h',
    vmsRunning: 'VMs en cours',
    yourMachines: 'Vos machines',
    empty: 'Aucune VM en cours. Votre crédit est prêt dès que vous lancez une machine.',
    docs: 'Documentation',
  },
  en: {
    unavailableTitle: 'Account unavailable',
    unavailableText: 'Your client area is temporarily unavailable. Please try again in a moment.',
    backToSite: 'Back to site',
    credit: 'of credit',
    paidOk: 'Payment received. Your balance updates as soon as Stripe confirms, within a few seconds.',
    hoursLeft: 'Hours remaining at $0.02/h',
    vmsRunning: 'Running VMs',
    yourMachines: 'Your machines',
    empty: 'No VM running. Your credit is ready as soon as you launch a machine.',
    docs: 'Documentation',
  },
};

const normalizeCode = (value) => {
  const compact = String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  return compact.length > 4 ? `${compact.slice(0, 4)}-${compact.slice(4)}` : compact;
};

function Unavailable({ lang = 'fr' }) {
  const t = T[lang] || T.fr;
  return (
    <div className="card">
      <h1>{t.unavailableTitle}</h1>
      <p className="small">{t.unavailableText}</p>
      <div className="fend">
        <span className="hint" />
        <Link className="next" href={lang === 'fr' ? '/fr' : '/'} aria-label={t.backToSite}>
          <svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>
        </Link>
      </div>
    </div>
  );
}

export async function CompteView({ lang = 'fr', searchParams }) {
  const t = T[lang] || T.fr;
  const prefix = lang === 'fr' ? '/fr' : '';
  const money = moneyFor(lang);
  const count = countFor(lang);
  const params = await searchParams;
  const code = normalizeCode(params?.code);
  const paid = params?.paiement === 'succes';
  let user = null;
  try {
    user = await currentUser();
  } catch (e) {
    console.error('[compte:lecture]', e.message);
    return <Unavailable lang={lang} />;
  }
  if (!user) {
    const target = `${prefix}/compte` + (code ? `?code=${code}` : '');
    redirect(`${prefix}/connexion?next=` + encodeURIComponent(target));
  }

  let summary;
  try {
    summary = await accountSummary(user.id);
  } catch (e) {
    console.error('[compte:resume]', e.message);
    return <Unavailable lang={lang} />;
  }

  /* IP et occupation disque lues sur le pool R630. */
  if (summary.vms.length) {
    try {
      summary.vms = await withPoolInfo(summary.vms);
    } catch (e) {
      console.error('[compte:pool]', e.message);
    }
  }

  /* Les lignes « saved » sont l'historique des snapshots : la liste dédiée
     sous le panneau machine les affiche, pas la liste des machines. */
  const runningVms = summary.vms.filter((vm) => vm.status !== 'saved');

  return (
    <div className="account">
      <div className="account-head">
        <span className="who">{user.email}</span>
        <div className="balance">
          {money(summary.balanceUsd)}
          <small>{t.credit}</small>
        </div>
      </div>

      {paid && (
        <>
          <p className="paid-ok">{t.paidOk}</p>
          <AutoRefresh seconds={4} times={3} />
        </>
      )}

      <div className="stats">
        <div className="stat">
          <span>{t.hoursLeft}</span>
          <b>{count(summary.hours)} h</b>
        </div>
        <div className="stat">
          <span>{t.vmsRunning}</span>
          <b>{count(summary.vms.filter((vm) => vm.status === 'en cours').length)}</b>
        </div>
      </div>

      <Machine lang={lang} initialOs={summary.os} />

      <Snapshots lang={lang} />

      <Deposit lang={lang} />

      <div className="panel">
        <h2>{t.yourMachines}</h2>
        {runningVms.length === 0 ? (
          <p className="empty">{t.empty}</p>
        ) : (
          <VmsList vms={runningVms} lang={lang} />
        )}
      </div>

      <div className="account-foot">
        <Link className="ghost" href={lang === 'fr' ? '/fr/docs' : '/docs'}>
          {t.docs}
        </Link>
        <Link className="ghost" href={prefix || '/'}>
          {t.backToSite}
        </Link>
        <Logout lang={lang} />
      </div>
    </div>
  );
}

export default async function Compte({ searchParams }) {
  return <CompteView lang="en" searchParams={searchParams} />;
}
