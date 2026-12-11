import './compare.css';

export const metadata = {
  title: 'Compare · Devsky',
  description:
    'Devsky against boat, exe.dev, Novita and Freestyle: price per hour, agents per machine and cost per agent per month.',
};

/* Mêmes chiffres que le comparatif de la page d'accueil : 730 heures par mois,
   0,5 vCPU par agent, mémoire selon l'agent. */
const HOURS = 730;
const VCPU_PER_AGENT = 0.5;
const PROVIDERS = [
  { name: 'Devsky', price: 0.02, vcpu: 30, ram: 15360, mine: true },
  { name: 'boat', price: 0.036, vcpu: 4, ram: 8192 },
  { name: 'exe.dev', price: 0.21, vcpu: 4, ram: 8192 },
  { name: 'Novita', price: 0.233, vcpu: 4, ram: 8192 },
  { name: 'Freestyle', price: 0.264, vcpu: 4, ram: 8192 },
];

const AGENTS = [
  { key: 'claude', label: 'Claude Code', mem: 300, size: '300 MB' },
  { key: 'zeroclaw', label: 'ZeroClaw', mem: 5, size: '5 MB' },
];

function agentsPer(p, mem) {
  return Math.min(Math.floor(p.ram / mem), Math.floor(p.vcpu / VCPU_PER_AGENT + 1e-9));
}

function rows(mem) {
  return PROVIDERS.map((p) => {
    const per = agentsPer(p, mem);
    return { p, per, cost: (p.price * HOURS) / per };
  }).sort((a, b) => a.cost - b.cost);
}

const money = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

function usd(v) {
  return v < 1 ? `$${v.toFixed(3)}` : `$${money.format(v)}`;
}

export default function Compare() {
  return (
    <div className="cmp-page">
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link
        href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600&family=Inter+Tight:wght@400;500;600&display=swap"
        rel="stylesheet"
      />
      <header className="cmp-nav">
        <a className="cmp-brand" href="/">
          <img src="/cloud.webp" alt="" width="26" height="26" />
          devsky
        </a>
        <span className="cmp-links">
          <a href="/">Home</a>
          <a href="/docs">Docs</a>
          <a href="/ressources">Resources</a>
          <a href="/fr/ressources" hrefLang="fr">
            FR
          </a>
        </span>
      </header>

      <main className="cmp-main">
        <p className="cmp-crumb">Comparison</p>
        <h1>More agents per dollar.</h1>
        <p className="cmp-lede">
          Every provider below rents a machine by the hour. What changes is how many agents fit on
          that machine. Devsky gives one machine 30 vCPU and 15 GB, so a fleet fits on a single bill.
        </p>

        {AGENTS.map((agent) => (
          <section className="cmp-block" key={agent.key}>
            <h2>
              {agent.label} <small>{agent.size} per agent</small>
            </h2>
            <div className="cmp-wrap">
              <table className="cmp-table">
                <thead>
                  <tr>
                    <th>Provider</th>
                    <th>Price / hour</th>
                    <th>Machine</th>
                    <th>Agents / machine</th>
                    <th>Per agent / month</th>
                  </tr>
                </thead>
                <tbody>
                  {rows(agent.mem).map(({ p, per, cost }) => (
                    <tr className={p.mine ? 'mine' : undefined} key={p.name}>
                      <td>{p.name}</td>
                      <td>${p.price.toFixed(3)}</td>
                      <td>
                        {p.vcpu} vCPU · {p.ram >= 1024 ? `${Math.round(p.ram / 1024)} GB` : `${p.ram} MB`}
                      </td>
                      <td>{per}</td>
                      <td>{usd(cost)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}

        <div className="cmp-note">
          <b>How the numbers are built.</b>
          <p>
            730 hours per month, 0.5 vCPU reserved for each agent. Agents per machine are limited by
            RAM and vCPU: the smaller of the two. Prices are the published hourly prices of each
            provider. One machine, one bill: Devsky does not count the agents you run.
          </p>
        </div>

        <div className="cmp-actions">
          <a className="cmp-btn" href="/get-started">
            Start with $0.02 →
          </a>
          <a className="cmp-btn ghost" href="/docs/tarifs">
            Pricing details
          </a>
        </div>
      </main>

      <footer className="cmp-foot">
        <span>© 2026 Devsky · Paris</span>
        <span>
          <a href="/fr/ressources" hrefLang="fr">
            Version française
          </a>
          <a href="/">Back to site</a>
        </span>
      </footer>
    </div>
  );
}
