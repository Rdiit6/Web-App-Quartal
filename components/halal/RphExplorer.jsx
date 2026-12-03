'use client';
import { useMemo, useState } from 'react';
import Icon from '../Icon';
import { RphCard } from './parts';

const SORTS = {
  score: (a, b) => (b.score ?? -1) - (a.score ?? -1),
  risk: (a, b) => (a.score ?? 101) - (b.score ?? 101),
  name: (a, b) => a.name.localeCompare(b.name),
};

export default function RphExplorer({ rphs }) {
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('');
  const [cert, setCert] = useState('');
  const [sort, setSort] = useState('risk');

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rphs
      .filter(r => (!t || `${r.name} ${r.city} ${r.province} ${r.id}`.toLowerCase().includes(t))
        && (!kind || r.kind === kind)
        && (!cert || r.certInfo.status === cert))
      .sort(SORTS[sort]);
  }, [rphs, q, kind, cert, sort]);

  const reset = () => { setQ(''); setKind(''); setCert(''); setSort('risk'); };

  return (
    <>
      <div className="filters">
        <label className="input input--search">
          <Icon name="search" size={18} />
          <input type="search" placeholder="Search slaughterhouse, city or ID" value={q} onChange={e => setQ(e.target.value)} aria-label="Search slaughterhouses" />
        </label>
        <Select label="Type" value={kind} onChange={setKind} options={[['ruminant', 'Ruminant (RPH-R)'], ['poultry', 'Poultry (RPH-U)']]} />
        <Select label="Certificate" value={cert} onChange={setCert} options={[['active', 'Active'], ['expiring', 'Expiring ≤ 60 days'], ['pending', 'Pending'], ['suspended', 'Suspended'], ['expired', 'Expired']]} />
        <label className="select">
          <span className="sr-only">Sort</span>
          <select value={sort} onChange={e => setSort(e.target.value)}>
            <option value="risk">Sort: needs attention first</option>
            <option value="score">Sort: highest score</option>
            <option value="name">Sort: name A–Z</option>
          </select>
          <Icon name="chevronDown" size={18} />
        </label>
      </div>
      {list.length ? (
        <div className="grid3">{list.map(r => <RphCard key={r.id} rph={r} />)}</div>
      ) : (
        <div className="empty">
          <Icon name="search" size={28} />
          <strong>No slaughterhouses match your filters</strong>
          <button className="btn btn--secondary" onClick={reset}>Reset filters</button>
        </div>
      )}
    </>
  );
}

function Select({ label, value, onChange, options }) {
  return (
    <label className="select">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={e => onChange(e.target.value)}>
        <option value="">{label}: All</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <Icon name="chevronDown" size={18} />
    </label>
  );
}
