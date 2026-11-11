'use client';
import { useEffect, useRef, useState } from 'react';
import { Chip, IconTile } from './ui';

function useCountUp(target, duration = 1200) {
  const [v, setV] = useState(target);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    let raf; const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setV(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    setV(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return v;
}

function useSecondsAgo() {
  const [s, setS] = useState(32);
  useEffect(() => {
    const id = setInterval(() => setS(x => (x >= 59 ? 0 : x + 1)), 1000);
    return () => clearInterval(id);
  }, []);
  return s;
}

function Stat({ label, value, sub, icon, tone }) {
  return (
    <div className="stat glass">
      <div className="row row--between">
        <span className="stat__label">{label}</span>
        <IconTile icon={icon} size={36} tone={tone} />
      </div>
      <div>
        <div className="stat__value">{value}</div>
        <div className="caption muted">{sub}</div>
      </div>
    </div>
  );
}

export default function StatsBento({ stats }) {
  const pct = useCountUp(stats.percent);
  const done = useCountUp(stats.completed);
  const total = useCountUp(stats.total);
  const weight = useCountUp(stats.weight);
  const ago = useSecondsAgo();
  const t = stats.byType;

  return (
    <div className="bento">
      <div className="bento__hero">
        <div className="row row--between">
          <span className="bento__label">Overall completion</span>
          <Chip tone="dark" dot>Updated {ago}s ago</Chip>
        </div>
        <div>
          <div className="bento__pct">{pct}%</div>
          <div className="bar"><span className="bar__fill" style={{ width: `${pct}%` }} /></div>
          <p className="bento__note">Average progress of all {stats.total} animals across the 7 stages</p>
        </div>
      </div>
      <div className="bento__side">
        <Stat label="Animals completed" value={done} sub="Reached stage 7 · Completed" icon="checkCircle" tone="success" />
        <Stat label="Total animals registered" value={total} sub={`${t.Cattle || 0} cattle · ${t.Goat || 0} goats · ${t.Sheep || 0} sheep`} icon="layers" tone="primary" />
        <div className="bento__wide">
          <Stat label="Estimated cumulative weight" value={`${weight.toLocaleString('en-US')} kg`} sub="Sum of live-weight estimates for all registered animals" icon="weight" tone="accent" />
        </div>
      </div>
    </div>
  );
}

