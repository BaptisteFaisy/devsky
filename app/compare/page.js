import CompareTable from './compare-table.js';
import { ROWS, SCORES } from './data.js';
import { JsonLd, breadcrumbs, itemList, productOffer, webPage } from '../../lib/jsonld.js';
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
        <JsonLd
          data={{
            '@graph': [
              webPage({
                type: 'CollectionPage',
                name: 'VPS comparison · 50 providers',
                description:
                  'Price, vCPU, memory, disk, price per vCPU, price predictability, ease of launch and raw CPU/NVMe performance for 50 VPS providers.',
                path: '/compare',
              }),
              breadcrumbs('/compare', [
                { name: 'Devsky', path: '/' },
                { name: 'Comparison', path: '/compare' },
              ]),
              itemList(
                'VPS providers compared',
                ROWS.map((row) => {
                  const scores = SCORES[row.id] || {};
                  const price = row.price === null ? 'price on request' : `${row.price} USD per month`;
                  return {
                    name: `${row.name} · ${row.plan}`,
                    url: `${'https://devsky-eta.vercel.app'}/compare`,
                    description: `${price}, ${row.vcpu} vCPU, ${row.ram} GB RAM, ${row.disk ? `${row.disk} GB disk` : 'disk billed apart'}. Price predictability ${scores.predict}/5, ease of launch ${scores.ease}/5, raw performance ${scores.perf}/5.`,
                  };
                }),
              ),
              productOffer({ path: '/compare' }),
            ],
          }}
        />
        <p className="cmp-crumb">Comparison · 50 providers</p>
        <h1>Fifty VPS, one price per vCPU.</h1>
        <p className="cmp-lede">
          50 VPS offers plus Devsky, in one table. Search, filter and sort them. Besides the price,
          each offer gets three scores out of 5: predictable pricing, zero-DevOps launch and raw
          CPU/NVMe performance. Devsky gives 30 vCPU for $0.020 an hour.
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
          <p>
            <b>Predictable pricing</b> rates the bill, not the machine: 5 means a fixed monthly price
            with disk and transfer included and no promo, lower means hourly billing, add-ons sold
            apart or a promotional price that renews higher. <b>Zero DevOps</b> rates the work left
            before the machine serves you: 5 when it is ready to use, 2 when you must assemble the
            disk, the network and the image yourself. <b>CPU / NVMe</b> rates the hardware: 5 for 30
            vCPU with local NVMe, 3 for a SATA SSD, 2 for network storage or shared bursts.
          </p>
          <p>
            <b>Inside the CPU / NVMe score.</b> Four things decide it, and the “4 criteria” button on
            each row shows what the provider publishes. <b>Single-core speed</b> (Geekbench 6) decides
            how fast Node.js, Python and databases run: a recent EPYC or Ryzen core above 1,800 is
            about twice a 2016 Xeon core. <b>Disk IOPS and MB/s</b> (measured with fio) separate
            enterprise NVMe at 2,000 to 4,000 MB/s from a SATA SSD near 500 MB/s, which is what
            makes PostgreSQL and Docker builds fast. <b>Dedicated RAM</b> means the provider does not
            oversell the same memory to several customers, and memory bandwidth counts too.
            <b>Network speed and latency</b> cover the port (1 Gbps or 10 Gbps) and the round trip to
            the region. Most providers publish none of these numbers; the row then says
            “not published”, and the score rests on the disk type, the vCPU count and the billing
            model.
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
