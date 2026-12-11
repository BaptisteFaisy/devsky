'use client';

import { useMemo, useState } from 'react';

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
  { key: 'value', label: 'Best price per vCPU' },
  { key: 'price', label: 'Lowest price' },
  { key: 'vcpu', label: 'Most vCPU' },
  { key: 'ram', label: 'Most RAM' },
  { key: 'disk', label: 'Most disk' },
];

/* Le prix par vCPU compare des machines de tailles très différentes :
   c'est le chiffre qui dit combien coûte la puissance. */
function value(row) {
  if (!row.price) return Infinity;
  return row.price / row.vcpu;
}

function sortValue(row, key) {
  if (key === 'value') return value(row);
  if (key === 'price') return row.price ?? Infinity;
  return -(row[key] ?? 0);
}

export default function CompareTable({ rows }) {
  const [query, setQuery] = useState('');
  const [minRam, setMinRam] = useState(0);
  const [maxPrice, setMaxPrice] = useState(30);
  const [sort, setSort] = useState('value');

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows
      .filter((row) => (q ? `${row.name} ${row.plan}`.toLowerCase().includes(q) : true))
      .filter((row) => row.ram >= minRam)
      .filter((row) => row.price === null || row.price <= maxPrice)
      .sort((a, b) => sortValue(a, sort) - sortValue(b, sort));
  }, [rows, query, minRam, maxPrice, sort]);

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
        {visible.length} of {rows.length} machines
        {query || minRam || maxPrice < 30 ? ' · filters on' : ''}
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
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr className={row.mine ? 'mine' : undefined} key={row.id}>
                <td>
                  <span className="vps-name">
                    {row.name}
                    {row.mine ? <em>you</em> : null}
                  </span>
                  <span className="vps-plan">{row.plan}</span>
                  {row.note ? <span className="vps-note">{row.note}</span> : null}
                </td>
                <td>{row.vcpu}</td>
                <td>{row.ram >= 1 ? `${row.ram} GB` : `${Math.round(row.ram * 1024)} MB`}</td>
                <td>{row.disk ? `${row.disk} GB` : 'extra'}</td>
                <td>{row.transfer}</td>
                <td>{row.price === null ? '—' : `$${money.format(row.price)}`}</td>
                <td>{row.price === null ? '—' : `$${value(row).toFixed(2)}`}</td>
              </tr>
            ))}
            {visible.length === 0 ? (
              <tr>
                <td className="vps-empty" colSpan={7}>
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
