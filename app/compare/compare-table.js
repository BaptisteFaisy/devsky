'use client';

import { Fragment, useMemo, useState } from 'react';
import { PERF_CRITERIA, PERF_DETAIL, SCORES } from './data.js';

const money = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const RAM_FILTERS = [
  { label: 'Any RAM', value: 0 },
  { label: '1 GB +', value: 1 },
  { label: '2 GB +', value: 2 },
  { label: '4 GB +', value: 4 },
  { label: '8 GB +', value: 8 },
];

const SORTS = [
  { key: 'overall', label: 'Best overall' },
  { key: 'value', label: 'Best price per vCPU' },
  { key: 'price', label: 'Lowest price' },
  { key: 'predict', label: 'Most predictable pricing' },
  { key: 'ease', label: 'Easiest to launch' },
  { key: 'perf', label: 'Best raw performance' },
  { key: 'vcpu', label: 'Most vCPU' },
  { key: 'ram', label: 'Most RAM' },
  { key: 'disk', label: 'Most disk' },
];

/* Les trois critères hors prix, alignés sur la colonne du tableau. */
const CRITERIA = [
  { key: 'predict', label: 'Predictable pricing' },
  { key: 'ease', label: 'Zero DevOps' },
  { key: 'perf', label: 'CPU / NVMe' },
];

function pricePerVcpu(row) {
  if (!row.price) return Infinity;
  return row.price / row.vcpu;
}

/* Rang 1 = meilleur, calculé sur une colonne : plus petit pour un prix, plus
   grand pour une note. */
function rankMap(rows, value, lowerIsBetter) {
  const sorted = [...rows].sort((a, b) =>
    lowerIsBetter ? value(a) - value(b) : value(b) - value(a),
  );
  const ranks = new Map();
  sorted.forEach((row, index) => ranks.set(row.id, index + 1));
  return ranks;
}

export default function CompareTable({ rows }) {
  const [query, setQuery] = useState('');
  const [minRam, setMinRam] = useState(0);
  const [maxPrice, setMaxPrice] = useState(30);
  const [sort, setSort] = useState('overall');
  const [open, setOpen] = useState(null);

  /* Toutes les lignes reçoivent leurs trois notes, et un rang par critère pour
     le tri « Best overall ». */
  const all = useMemo(
    () =>
      rows.map((row) => {
        const scores = SCORES[row.id] || { predict: 3, ease: 3, perf: 3 };
        return { ...row, ...scores };
      }),
    [rows],
  );

  const overall = useMemo(() => {
    const price = rankMap(all, pricePerVcpu, true);
    const predict = rankMap(all, (row) => row.predict, false);
    const ease = rankMap(all, (row) => row.ease, false);
    const perf = rankMap(all, (row) => row.perf, false);
    const ranks = new Map();
    all.forEach((row) => {
      ranks.set(
        row.id,
        (price.get(row.id) + predict.get(row.id) + ease.get(row.id) + perf.get(row.id)) / 4,
      );
    });
    return ranks;
  }, [all]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all
      .filter((row) => (q ? `${row.name} ${row.plan}`.toLowerCase().includes(q) : true))
      .filter((row) => row.ram >= minRam)
      .filter((row) => row.price === null || row.price <= maxPrice)
      .sort((a, b) => {
        if (sort === 'overall') return overall.get(a.id) - overall.get(b.id);
        if (sort === 'value' || sort === 'price') {
          const av = sort === 'value' ? pricePerVcpu(a) : a.price ?? Infinity;
          const bv = sort === 'value' ? pricePerVcpu(b) : b.price ?? Infinity;
          return av - bv;
        }
        if (sort === 'predict' || sort === 'ease' || sort === 'perf') {
          return b[sort] - a[sort] || pricePerVcpu(a) - pricePerVcpu(b);
        }
        return (b[sort] ?? 0) - (a[sort] ?? 0) || pricePerVcpu(a) - pricePerVcpu(b);
      });
  }, [all, overall, query, minRam, maxPrice, sort]);

  const filtered = Boolean(query) || minRam > 0 || maxPrice < 30;

  return (
    <>
      <div className="vps-controls">
        <label className="vps-search">
          <span className="vps-sr">Search a provider</span>
          <input
            type="search"
            value={query}
            placeholder="Search: hetzner, ovh, contabo…"
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        <label className="vps-sort">
          <span className="vps-sr">Sort by</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            {SORTS.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <div className="vps-chips" role="group" aria-label="Minimum RAM">
          {RAM_FILTERS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={option.value === minRam ? 'on' : undefined}
              aria-pressed={option.value === minRam}
              onClick={() => setMinRam(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <label className="vps-range">
          <span>
            Max <b>${maxPrice}</b> / month
          </span>
          <input
            type="range"
            min="3"
            max="30"
            step="1"
            value={maxPrice}
            onChange={(event) => setMaxPrice(Number(event.target.value))}
          />
        </label>
      </div>

      <p className="vps-count">
        {visible.length} of {all.length} machines{filtered ? ' · filters on' : ''}
      </p>

      <div className="vps-wrap">
        <table className="vps-table">
          <thead>
            <tr>
              <th>Provider</th>
              <th>vCPU</th>
              <th>RAM</th>
              <th>Disk</th>
              <th>Transfer</th>
              <th>$/month</th>
              <th>$/vCPU</th>
              {CRITERIA.map((criterion) => (
                <th key={criterion.key} className="vps-score-th">
                  {criterion.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <Fragment key={row.id}>
              <tr className={row.mine ? 'mine' : undefined}>
                <td data-label="Provider">
                  <span className="vps-name">
                    {row.name}
                    {row.mine ? <em>you</em> : null}
                  </span>
                  <span className="vps-plan">{row.plan}</span>
                  {row.note ? <span className="vps-note">{row.note}</span> : null}
                </td>
                <td data-label="vCPU">{row.vcpu}</td>
                <td data-label="RAM">{row.ram >= 1 ? `${row.ram} GB` : `${Math.round(row.ram * 1024)} MB`}</td>
                <td data-label="Disk">{row.disk ? `${row.disk} GB` : 'extra'}</td>
                <td data-label="Transfer">{row.transfer}</td>
                <td data-label="$/month">{row.price === null ? '—' : `$${money.format(row.price)}`}</td>
                <td data-label="$/vCPU">{row.price === null ? '—' : `$${pricePerVcpu(row).toFixed(2)}`}</td>
                {CRITERIA.map((criterion) => (
                  <td key={criterion.key} data-label={criterion.label}>
                    <span className="vps-score" data-v={row[criterion.key]}>
                      {row[criterion.key]}
                      <i aria-hidden="true" style={{ width: `${row[criterion.key] * 5}px` }} />
                    </span>
                    {criterion.key === 'perf' ? (
                      <button
                        type="button"
                        className="vps-more"
                        aria-expanded={open === row.id}
                        onClick={() => setOpen(open === row.id ? null : row.id)}
                      >
                        {open === row.id ? 'hide' : '4 criteria'}
                      </button>
                    ) : null}
                  </td>
                ))}
              </tr>
              {open === row.id ? (
                <tr className="vps-detail">
                  <td colSpan={10}>
                    <dl>
                      {PERF_CRITERIA.map((criterion) => (
                        <div key={criterion.key}>
                          <dt>{criterion.label}</dt>
                          <dd>{PERF_DETAIL[row.id]?.[criterion.key] || 'not published'}</dd>
                        </div>
                      ))}
                    </dl>
                  </td>
                </tr>
              ) : null}
              </Fragment>
            ))}
            {visible.length === 0 ? (
              <tr>
                <td className="vps-empty" colSpan={10}>
                  No provider matches these filters.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </>
  );
}
