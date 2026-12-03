// Presentational building blocks for the Halal Monitor. No hooks, so they
// work in both server and client components.
import Link from 'next/link';
import Icon from '../Icon';
import { Chip, IconTile } from '../ui';
import { CHECKPOINTS, KIND_LABEL, SEVERITY, VERDICTS, fmtDate, relDay } from '@/lib/halal-data';

export function ComplianceRing({ score, tone = 'primary', size = 96, stroke = 9, label }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = score == null ? 0 : Math.max(0, Math.min(100, score)) / 100;
  return (
    <div className={`ring ring--${tone}`} style={{ width: size, height: size }} role="img" aria-label={`Compliance score ${score ?? 'not available'}`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} className="ring__track" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} className="ring__value" strokeWidth={stroke} fill="none"
          strokeDasharray={`${c * pct} ${c}`} strokeLinecap="round" transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <span className="ring__text">
        <strong style={{ fontSize: Math.round(size * 0.26) }}>{score == null ? '—' : Math.round(score)}</strong>
        {label && <span className="caption">{label}</span>}
      </span>
    </div>
  );
}

// 14-day bar chart: bar height = day score, colour = worst verdict that day.
export function TrendBars({ series, height = 72 }) {
  return (
    <div className="trend" style={{ height }} role="img" aria-label="Daily batch score, last 14 days">
      {series.map(d => (
        <span key={d.date} className="trend__col" title={`${fmtDate(d.date)} · ${d.score == null ? 'no batches' : `score ${d.score}`}`}>
          <span className={`trend__bar ${d.verdict ? `is-${d.verdict}` : 'is-empty'}`} style={{ height: `${d.score == null ? 6 : Math.max(8, d.score)}%` }} />
        </span>
      ))}
    </div>
  );
}

export function VerdictChip({ verdict, large }) {
  const v = VERDICTS[verdict];
  return <Chip tone={v.tone} icon={v.icon} large={large}>{v.short}</Chip>;
}

export function CertChip({ info, large }) {
  return <Chip tone={info.tone} icon={info.icon} large={large}>{info.label}</Chip>;
}

export function ResultMark({ result }) {
  if (result === 'pass') return <span className="mark mark--pass" title="Passed"><Icon name="check" size={14} /></span>;
  if (result === 'fail') return <span className="mark mark--fail" title="Failed"><Icon name="x" size={14} /></span>;
  return <span className="mark mark--na" title="Not applicable"><Icon name="minus" size={14} /></span>;
}

// Checklist rows used on batch pages and on the qurban animal page.
export function CheckpointResults({ results, notes = {}, compact }) {
  return (
    <ol className={`cplist ${compact ? 'cplist--compact' : ''}`}>
      {CHECKPOINTS.map(cp => {
        const r = results[cp.id];
        return (
          <li key={cp.id} className={`cprow is-${r}`}>
            <ResultMark result={r} />
            <div className="cprow__text">
              <div className="row gap-8 wrap">
                <strong className="small">{cp.no}. {compact ? cp.short : cp.title}</strong>
                {!compact && <Chip tone={SEVERITY[cp.severity].tone}>{SEVERITY[cp.severity].label}</Chip>}
              </div>
              {!compact && <span className="caption muted">{cp.ref}</span>}
              {r === 'fail' && notes[cp.id] && <span className="cprow__note"><Icon name="alert" size={14} />{notes[cp.id]}</span>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function RphCard({ rph }) {
  const last = rph.lastBatch;
  return (
    <Link href={`/halal/rph/${rph.id}`} className="rcard" aria-label={`${rph.name}, compliance score ${rph.score ?? 'not available'}`}>
      <div className="rcard__head">
        <IconTile icon={rph.kind === 'poultry' ? 'feather' : 'building'} size={40} />
        <div className="stack-2 grow">
          <strong className="rcard__name">{rph.name}</strong>
          <span className="meta"><Icon name="mapPin" size={14} />{rph.city}, {rph.province}</span>
        </div>
        <ComplianceRing score={rph.score} tone={rph.scoreTone.tone} size={60} stroke={6} />
      </div>
      <div className="row gap-6 wrap">
        <Chip>{KIND_LABEL[rph.kind]}</Chip>
        <CertChip info={rph.certInfo} />
      </div>
      <TrendBars series={rph.series} height={44} />
      <div className="rcard__stats">
        <div><strong>{rph.batches30}</strong><span className="caption muted">batches / 30d</span></div>
        <div><strong>{rph.verifiedRate ?? '—'}%</strong><span className="caption muted">clean</span></div>
        <div className={rph.openFindings ? 'is-warn' : ''}><strong>{rph.openFindings}</strong><span className="caption muted">open findings</span></div>
      </div>
      <div className="acard__foot">
        <span className="meta subtle"><Icon name="clock" size={14} />{last ? `Last batch ${relDay(last.date).toLowerCase()} · ${last.time} WIB` : 'No batches yet'}</span>
        <Icon name="arrowRight" size={16} className="acard__arrow" />
      </div>
    </Link>
  );
}

export function DemoNote({ children }) {
  return (
    <div className="demo-note"><Icon name="info" size={16} />
      <span>{children || 'Demo data: every slaughterhouse, person and certificate number shown here is fictional.'}</span>
    </div>
  );
}
