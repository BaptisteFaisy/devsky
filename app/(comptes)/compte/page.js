import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentUser } from '../../../lib/auth.js';
import { accountSummary } from '../../../lib/credit.js';
import { isAdmin } from '../../../lib/admin.js';
import { listVms } from '../../../lib/devsky.js';
import Logout from './logout.js';
import Deposit from './deposit.js';
import Password from './password.js';
import Machine from './machine.js';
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
    priceLabel: 'Prix de la VM',
    promoNote: 'Offre de lancement : la VM est facturée 0,00 $/h, aucun crédit n’est nécessaire.',
    vmsRunning: 'VMs en cours',
    yourMachines: 'Vos machines',
    empty: 'Aucune VM en cours. Votre crédit est prêt dès que vous lancez une machine.',
  },
  en: {
    unavailableTitle: 'Account unavailable',
    unavailableText: 'Your client area is temporarily unavailable. Please try again in a moment.',
    backToSite: 'Back to site',
    credit: 'of credit',
    paidOk: 'Payment received. Your balance updates as soon as Stripe confirms, within a few seconds.',
    hoursLeft: 'Hours remaining at $0.02/h',
    priceLabel: 'VM price',
    promoNote: 'Launch offer: the VM is billed $0.00/h, no credit is required.',
    vmsRunning: 'Running VMs',
    yourMachines: 'Your machines',
    empty: 'No VM running. Your credit is ready as soon as you launch a machine.',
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

  /* Le sandbox CI ne peut partir que si le pool n'a aucune VM active. */
  let pool = null;
  try {
    pool = await listVms();
  } catch (e) {
    console.error('[compte:pool]', e.message);
  }
  const sandboxAvailable = Boolean(pool) && Number(pool.active || 0) === 0;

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
          <span>{summary.promo ? t.priceLabel : t.hoursLeft}</span>
          <b>{summary.promo ? money(summary.pricePerHour) + '/h' : count(summary.hours) + ' h'}</b>
        </div>
        <div className="stat">
          <span>{t.vmsRunning}</span>
          <b>{count(summary.vms.filter((vm) => vm.status === 'en cours').length)}</b>
        </div>
      </div>

      {summary.promo && <p className="small">{t.promoNote}</p>}

      <Machine
        lang={lang}
        initialOs={summary.os}
        initialSize={summary.size}
        promo={summary.promo}
        sandboxAvailable={sandboxAvailable}
      />

      <Deposit lang={lang} />

      <Password lang={lang} />

      <div className="panel">
        <h2>{t.yourMachines}</h2>
        {summary.vms.length === 0 ? (
          <p className="empty">{t.empty}</p>
        ) : (
          <VmsList vms={summary.vms} lang={lang} />
        )}
      </div>

      <div className="account-foot">
        <Link className="ghost" href={prefix || '/'}>
          {t.backToSite}
        </Link>
        <Link className="ghost" href="/fr/docs">
          {lang === 'fr' ? 'Documentation' : 'Docs'}
        </Link>
        {isAdmin(user) && (
          <Link className="ghost" href="/admin">
            Administration
          </Link>
        )}
        <Logout lang={lang} />
      </div>
    </div>
  );
}

export default async function Compte({ searchParams }) {
  return <CompteView lang="en" searchParams={searchParams} />;
}
