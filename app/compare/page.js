import CompareTable from './compare-table.js';
import { ROWS } from './data.js';
import './compare.css';

export const metadata = {
  title: 'VPS comparison · Devsky',
  description:
    'Compare 50 VPS providers: price per month, vCPU, RAM, disk and price per vCPU. Devsky included, at $0.020 per hour.',
};

export default function Compare() {
  return (
    <div className="cmp-page">
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link
        href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600&family=Inter+Tight:wght@400;500;600&family=Geist+Mono:wght@400;500&display=swap"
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
        <p className="cmp-crumb">Comparison · 50 providers</p>
        <h1>Fifty VPS, one price per vCPU.</h1>
        <p className="cmp-lede">
          50 VPS offers plus Devsky, in one table. Search, filter and sort them. The last two columns
          show what each machine costs and what one vCPU costs inside it. Devsky gives 30 vCPU for
          $0.020 an hour.
        </p>

        <CompareTable rows={ROWS} />

        <div className="cmp-note">
          <b>How to read this table.</b>
          <p>
            Each row is the cheapest general-purpose Linux offer that the provider lists for one to
            four vCPU, at monthly billing, VAT excluded. Prices were read on the provider pages in
            December 2026; some are promotional and renew higher, and that is written under the plan
            name. Where the disk or the network is sold apart (Google, Azure, Oracle, Alibaba,
            Tencent, Scaleway, Gcore, Fly.io, Railway, Render, Northflank), the row says so, and the
            monthly price covers computing only. Price per vCPU is the monthly price divided by the
            number of vCPU: it compares machines of different sizes.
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
