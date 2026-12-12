import AutoRefresh from './auto-refresh.js';

/* L'API de suivi tourne sur le poste de contrôle et publie déjà les contrôles
   enregistrés (uptime, latence, barres par jour). La page ne mesure rien
   elle-même : elle affiche le dernier instantané, ou dit qu'il est absent. */
const STATUS_API = process.env.HARNESS_STATUS_API
  || 'https://baptiste-ms-7d18-2.tail3a8bdf.ts.net:8443/api/status';

const DAYS = 14;

const STATE_CLASS = {
  operational: 'ok',
  degraded: 'warn',
  outage: 'bad',
  'no data': 'none',
};

const COMPONENTS = [
  { key: 'api', en: 'API Devsky', fr: 'API Devsky' },
  { key: 'creation', en: 'VM creation', fr: 'Création de VM' },
  { key: 'r630', en: 'R630 server', fr: 'Serveur R630' },
  { key: 'runner', en: 'CI runner', fr: 'Runner CI' },
];

const COPY = {
  en: {
    crumb: 'System status',
    title: 'Is Devsky up?',
    lede: 'Live checks of the API, VM creation, the R630 server and the CI runner. One measurement per minute; each bar is one day.',
    overall: {
      operational: 'All systems operational',
      degraded: 'Degraded performance',
      outage: 'Ongoing outage',
      'no data': 'No measurement yet',
    },
    states: {
      operational: 'operational',
      degraded: 'degraded',
      outage: 'outage',
      'no data': 'no data',
    },
    lastCheck: 'Last check',
    latency: 'Latency',
    uptime: 'uptime',
    noUptime: 'uptime — no check in the period',
    cadence: 'checks every 60 s',
    checks: 'checks',
    noChecks: 'no check',
    unavailable: 'Status data is unavailable right now.',
    unavailableHint: 'The recorder that publishes the checks could not be reached. Nothing is filled in.',
    note: 'Uptime is the share of recorded checks where the component was operational; a degraded check counts as unavailable. Days before recording started stay empty.',
    since: 'Recording since',
    noData: 'no measurement yet',
    fallbackDetail: 'No check recorded',
  },
  fr: {
    crumb: 'État du système',
    title: 'Est-ce que Devsky répond ?',
    lede: 'Contrôles réels de l’API, de la création de VM, du serveur R630 et du runner CI. Une mesure par minute ; chaque barre est un jour.',
    overall: {
      operational: 'Tous les systèmes opérationnels',
      degraded: 'Fonctionnement dégradé',
      outage: 'Panne en cours',
      'no data': 'Pas encore de mesure',
    },
    states: {
      operational: 'opérationnel',
      degraded: 'dégradé',
      outage: 'panne',
      'no data': 'pas de donnée',
    },
    lastCheck: 'Dernier contrôle',
    latency: 'Latence',
    uptime: 'd’uptime',
    noUptime: 'uptime — aucun contrôle sur la période',
    cadence: 'contrôle toutes les 60 s',
    checks: 'contrôles',
    noChecks: 'aucun contrôle',
    unavailable: 'Les données d’état sont indisponibles pour le moment.',
    unavailableHint: 'Le service qui enregistre les contrôles est injoignable. Rien n’est rempli à sa place.',
    note: 'L’uptime est la part des contrôles enregistrés où le composant était opérationnel ; un contrôle dégradé compte comme indisponible. Les jours précédant le début de l’enregistrement restent vides.',
    since: 'Enregistrement depuis le',
    noData: 'pas encore de mesure',
    fallbackDetail: 'Aucun contrôle enregistré',
  },
};

function locale(lang) {
  return lang === 'fr' ? 'fr-FR' : 'en-US';
}

function fmtPct(value, lang) {
  return new Intl.NumberFormat(locale(lang), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value) + ' %';
}

function fmtMs(value, lang) {
  return new Intl.NumberFormat(locale(lang), {
    maximumFractionDigits: 0,
  }).format(value) + ' ms';
}

function fmtDay(day) {
  return day ? `${day.slice(8, 10)}/${day.slice(5, 7)}` : '';
}

function fmtTime(stamp) {
  return stamp ? String(stamp).slice(11, 19) : '—';
}

function labelFor(component, lang) {
  const known = COMPONENTS.find((item) => item.key === component.key);
  if (known) return known[lang];
  return component.label || component.key;
}

async function loadStatus() {
  try {
    const response = await fetch(STATUS_API, {
      cache: 'no-store',
      headers: { 'User-Agent': 'devsky-status-page' },
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const doc = await response.json();
    if (!doc || !doc.statuspage || !Array.isArray(doc.statuspage.components)) {
      throw new Error('status payload missing');
    }
    return { page: doc.statuspage, error: null };
  } catch (error) {
    return { page: null, error: error.message || 'unreachable' };
  }
}

function Row({ component, lang, t }) {
  const days = Array.isArray(component.days) ? component.days.slice(-DAYS) : [];
  const bars = days.length
    ? days
    : Array.from({ length: DAYS }, () => ({ d: '', s: 'no data', n: 0, up: 0 }));

  let total = 0;
  let up = 0;
  let msSum = 0;
  let msCount = 0;
  days.forEach((day) => {
    if (!day.n) return;
    total += day.n;
    up += day.up;
    if (typeof day.ms === 'number') {
      msSum += day.ms;
      msCount += 1;
    }
  });
  const uptime = total ? (100 * up) / total : null;
  const average = msCount ? msSum / msCount : null;
  const latency = typeof component.ms === 'number' ? component.ms : average;
  const state = component.status || 'no data';

  return (
    <section className="status-row">
      <div className="status-row-head">
        <h2>{labelFor(component, lang)}</h2>
        <span className={`status-state ${STATE_CLASS[state] || 'none'}`}>
          {t.states[state] || t.states['no data']}
        </span>
      </div>

      <p className="status-meta">
        {typeof latency === 'number' && (
          <span>{t.latency}: {fmtMs(latency, lang)}</span>
        )}
        <span>{t.lastCheck}: {fmtTime(component.last)}</span>
        <span>{uptime === null ? t.noUptime : `${fmtPct(uptime, lang)} ${t.uptime}`}</span>
      </p>

      {component.detail && <p className="status-detail">{component.detail}</p>}

      <div className="status-bars">
        {bars.map((day, index) => {
          const title = [
            fmtDay(day.d),
            t.states[day.s] || t.states['no data'],
            day.n ? `${day.up}/${day.n} ${t.checks}` : t.noChecks,
          ].filter(Boolean).join(' · ');
          return (
            <span
              key={`${day.d || 'empty'}-${index}`}
              className={`status-bar ${STATE_CLASS[day.s] || 'none'}`}
              title={title}
            />
          );
        })}
      </div>
    </section>
  );
}

export default async function StatusPage({ lang = 'en' }) {
  const t = COPY[lang] || COPY.en;
  const { page, error } = await loadStatus();
  const overall = page?.overall || 'no data';
  const components = page?.components?.length
    ? page.components
    : COMPONENTS.map((item) => ({
      key: item.key,
      label: item[lang],
      status: 'no data',
      days: [],
      detail: t.fallbackDetail,
    }));

  return (
    <div className="status-page">
      <AutoRefresh />
      <p className="status-crumb">{t.crumb}</p>
      <h1 className="status-title">{t.title}</h1>
      <p className="status-lede">{t.lede}</p>

      <div className={`status-banner ${STATE_CLASS[overall] || 'none'}`}>
        <span className="status-dot" aria-hidden="true" />
        <div className="status-banner-text">
          <strong>{t.overall[overall] || t.overall['no data']}</strong>
          <span>
            {page?.t ? `${t.lastCheck}: ${fmtTime(page.t)}` : t.noData}
            {' · '}
            {t.cadence}
          </span>
        </div>
      </div>

      {error && (
        <p className="status-error">
          <strong>{t.unavailable}</strong> {t.unavailableHint} ({error})
        </p>
      )}

      <div className="status-list">
        {components.map((component) => (
          <Row key={component.key} component={component} lang={lang} t={t} />
        ))}
      </div>

      <p className="status-note">{t.note}</p>
      {page?.recording_since && (
        <p className="status-note">
          {t.since} {String(page.recording_since).replace('T', ' ')}
        </p>
      )}
    </div>
  );
}
