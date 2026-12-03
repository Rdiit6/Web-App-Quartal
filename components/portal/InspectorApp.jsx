'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Icon from '../Icon';
import { Alert, Chip, IconTile } from '../ui';
import { PinScreen, TopBar } from './shared';
import { ResultMark } from '../halal/parts';
import { DEMO_PIN } from '@/lib/data';
import { CHECKPOINTS, SEVERITY, VERDICTS, batchCode, julehaValid, nowWIB, verdictOf } from '@/lib/halal-data';
import { listInspections, saveInspection } from '@/lib/inspections';

// Halal inspector portal (mobile-first, one control point per screen so it
// can be used with gloves on the slaughter floor).
export default function InspectorApp({ rphs }) {
  const [step, setStep] = useState('pin'); // pin | setup | check | review | upload | done
  const [rphId, setRphId] = useState(rphs.find(r => !r.suspended)?.id);
  const [slId, setSlId] = useState(null);
  const [species, setSpecies] = useState(null);
  const [heads, setHeads] = useState(10);
  const [inspector, setInspector] = useState('');
  const [answers, setAnswers] = useState({}); // id -> { result, note, photos }
  const [index, setIndex] = useState(0);
  const [saved, setSaved] = useState(null);

  const rph = rphs.find(r => r.id === rphId);
  const sl = rph?.slaughterers.find(s => s.id === slId);

  // Pre-select a slaughterhouse from /halal/inspeksi?rph=RPH-01
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get('rph');
    if (want && rphs.some(r => r.id === want && !r.suspended)) setRphId(want);
  }, [rphs]);

  // Reset dependent choices when the slaughterhouse changes.
  useEffect(() => {
    if (!rph) return;
    setSlId(rph.slaughterers.find(julehaValid)?.id || rph.slaughterers[0].id);
    setSpecies(rph.species[0]);
    setHeads(rph.kind === 'poultry' ? 1000 : 10);
    setInspector(rph.inspectors[0]);
  }, [rphId]); // eslint-disable-line react-hooks/exhaustive-deps

  const unlock = useCallback(() => setStep('setup'), []);
  const exit = () => { setStep('pin'); setAnswers({}); setIndex(0); };

  function start() {
    // Prefill what the system already knows; the inspector still confirms each point.
    const pre = {};
    if (!rph.stunning) pre.stunning = { result: 'na', note: 'No stunning used at this site.', auto: true };
    if (sl && !julehaValid(sl)) pre.slaughterer = { result: 'fail', note: `Juleha certificate ${sl.juleha} has expired.`, auto: true };
    setAnswers(pre);
    setIndex(0);
    setStep('check');
  }

  function submit() {
    const now = nowWIB();
    const existing = listInspections().filter(b => b.rphId === rph.id && b.date === now.iso).length;
    const results = Object.fromEntries(CHECKPOINTS.map(c => [c.id, answers[c.id]?.result || 'pass']));
    const notes = Object.fromEntries(CHECKPOINTS.filter(c => answers[c.id]?.note && results[c.id] === 'fail').map(c => [c.id, answers[c.id].note]));
    const photos = CHECKPOINTS.reduce((s, c) => s + (answers[c.id]?.photos || 0), 0);
    const batch = {
      code: batchCode(rph.code, now.iso, 50 + existing + 1),
      rphId: rph.id, date: now.iso, time: now.time,
      species, heads: Number(heads) || 0, slaughtererId: slId, inspector,
      results, notes, evidence: { photos, videos: 0 },
      verdict: verdictOf(results), local: true,
    };
    saveInspection(batch);
    setSaved(batch);
    setStep('upload');
  }

  if (step === 'pin') return <PinScreen portal="Halal Inspector Portal" pin={DEMO_PIN.inspeksi} onSuccess={unlock} />;

  if (step === 'setup') return (
    <SetupStep rphs={rphs} rph={rph} setRphId={setRphId} slId={slId} setSlId={setSlId}
      species={species} setSpecies={setSpecies} heads={heads} setHeads={setHeads}
      inspector={inspector} setInspector={setInspector} onStart={start} onExit={exit} />
  );

  if (step === 'check') return (
    <CheckStep rph={rph} index={index} answers={answers}
      setAnswer={(id, a) => setAnswers(x => ({ ...x, [id]: { ...x[id], ...a, auto: false } }))}
      onBack={() => (index === 0 ? setStep('setup') : setIndex(i => i - 1))}
      onNext={() => (index === CHECKPOINTS.length - 1 ? setStep('review') : setIndex(i => i + 1))}
      onExit={exit} />
  );

  if (step === 'review') return (
    <ReviewStep rph={rph} sl={sl} species={species} heads={heads} answers={answers}
      onEdit={(i) => { setIndex(i); setStep('check'); }} onSubmit={submit} onExit={exit} />
  );

  if (step === 'upload') return <UploadStep batch={saved} rph={rph} onDone={() => setStep('done')} onExit={exit} />;

  return (
    <DoneStep batch={saved} rph={rph} onExit={exit}
      onAnother={() => { setAnswers({}); setIndex(0); setSaved(null); setStep('setup'); }} />
  );
}

// ---------------- 1 · batch setup ----------------
function SetupStep({ rphs, rph, setRphId, slId, setSlId, species, setSpecies, heads, setHeads, inspector, setInspector, onStart, onExit }) {
  const [recent, setRecent] = useState([]);
  useEffect(() => { setRecent(listInspections().slice(0, 3)); }, []);
  const sl = rph.slaughterers.find(s => s.id === slId);
  const now = nowWIB();

  return (
    <div className="phone">
      <TopBar title="Inspector Portal" onExit={onExit} />
      <div className="phone__body stack-18">
        <div className="stack-4">
          <h1 className="h2">New batch inspection</h1>
          <p className="small muted">Today · {now.time} WIB. Choose the site, slaughterer and batch size.</p>
        </div>

        <div className="stack-8">
          <strong className="small">Slaughterhouse</strong>
          {rphs.map(r => (
            <button key={r.id} className={`opt ${r.id === rph.id ? 'is-selected' : ''}`} onClick={() => setRphId(r.id)} disabled={!!r.suspended}>
              <IconTile icon={r.kind === 'poultry' ? 'feather' : 'building'} size={40} tone={r.suspended ? 'danger' : 'primary'} />
              <span className="opt__text">
                <strong>{r.name}</strong>
                <span className="caption muted">{r.city} · {r.suspended ? 'Suspended — no slaughter allowed' : r.certInfo.label}</span>
              </span>
              <span className="radio" />
            </button>
          ))}
        </div>

        <div className="stack-8">
          <strong className="small">Slaughterer on duty</strong>
          {rph.slaughterers.map(s => (
            <button key={s.id} className={`opt ${s.id === slId ? 'is-selected' : ''}`} onClick={() => setSlId(s.id)}>
              <IconTile icon="user" size={40} tone={julehaValid(s) ? 'primary' : 'danger'} />
              <span className="opt__text">
                <strong>{s.name}</strong>
                <span className="caption muted">Juleha {s.juleha}</span>
              </span>
              <Chip tone={julehaValid(s) ? 'success' : 'danger'}>{julehaValid(s) ? 'Valid' : 'Expired'}</Chip>
            </button>
          ))}
          {sl && !julehaValid(sl) && (
            <Alert tone="danger" title="This slaughterer’s Juleha certificate has expired">Control point 2 will be marked as failed, which rejects the batch.</Alert>
          )}
        </div>

        <div className="stack-8">
          <strong className="small">Species</strong>
          <div className="chips-select">
            {rph.species.map(sp => (
              <button key={sp} className={`stage-opt ${species === sp ? 'is-selected' : ''}`} onClick={() => setSpecies(sp)}>{sp}</button>
            ))}
          </div>
        </div>

        <div className="row gap-12">
          <label className="field grow">
            <span className="field__label">{rph.kind === 'poultry' ? 'Birds in batch' : 'Head in batch'}</span>
            <span className="stepper">
              <button onClick={() => setHeads(h => Math.max(1, Number(h) - (rph.kind === 'poultry' ? 100 : 1)))} aria-label="Decrease"><Icon name="minus" size={18} /></button>
              <input inputMode="numeric" value={heads} onChange={e => setHeads(e.target.value.replace(/\D/g, ''))} aria-label="Number of animals" />
              <button onClick={() => setHeads(h => Number(h) + (rph.kind === 'poultry' ? 100 : 1))} aria-label="Increase"><span aria-hidden="true">+</span></button>
            </span>
          </label>
          <label className="field grow">
            <span className="field__label">Inspector</span>
            <label className="select select--full">
              <select value={inspector} onChange={e => setInspector(e.target.value)}>
                {rph.inspectors.map(n => <option key={n}>{n}</option>)}
              </select>
              <Icon name="chevronDown" size={18} />
            </label>
          </label>
        </div>

        {recent.length > 0 && (
          <div className="stack-8">
            <strong className="small">Recent on this device</strong>
            {recent.map(b => (
              <Link key={b.code} href={`/halal/batch/${b.code}`} className="scanrow">
                <ResultMark result={b.verdict === 'rejected' ? 'fail' : 'pass'} />
                <span className="stack-2 grow"><strong className="small">{b.code}</strong><span className="caption muted">{b.time} WIB · {VERDICTS[b.verdict].label}</span></span>
                <Icon name="chevronRight" size={16} />
              </Link>
            ))}
          </div>
        )}

        <span className="spacer" />
        <button className="btn btn--primary btn--lg btn--block" onClick={onStart} disabled={!heads || !species}>
          <Icon name="clipboard" size={20} />Start checklist · {CHECKPOINTS.length} points
        </button>
      </div>
    </div>
  );
}

// ---------------- 2 · one control point per screen ----------------
function CheckStep({ rph, index, answers, setAnswer, onBack, onNext, onExit }) {
  const cp = CHECKPOINTS[index];
  const a = answers[cp.id] || {};
  const sev = SEVERITY[cp.severity];
  const canNA = cp.allowNA;
  const needsNote = a.result === 'fail' && !(a.note || '').trim();
  const running = verdictOf(Object.fromEntries(CHECKPOINTS.map(c => [c.id, answers[c.id]?.result || 'pass'])));
  const v = VERDICTS[running];

  return (
    <div className="phone">
      <TopBar title="Inspector Portal" onExit={onExit} />
      <div className="phone__body stack-18">
        <div className="stack-8">
          <div className="row row--between">
            <span className="caption muted">Control point {index + 1} of {CHECKPOINTS.length} · {rph.code}</span>
            <Chip tone={v.tone} icon={v.icon}>{v.short}</Chip>
          </div>
          <div className="seg">
            {CHECKPOINTS.map((c, i) => {
              const r = answers[c.id]?.result;
              return <span key={c.id} style={{ height: 6 }} className={`seg__item ${r === 'fail' ? 'is-fail' : r ? 'is-on' : i === index ? 'is-current' : ''}`} />;
            })}
          </div>
        </div>

        <div className="cpfocus">
          <div className="row row--between">
            <IconTile icon={cp.icon} size={52} tone={cp.severity === 'critical' ? 'danger' : cp.severity === 'major' ? 'accent' : 'primary'} />
            <Chip tone={sev.tone} large>{sev.label}</Chip>
          </div>
          <h1 className="h2">{cp.title}</h1>
          <p className="muted">{cp.detail}</p>
          <span className="caption subtle">{cp.ref}</span>
          {cp.id === 'stunning' && rph.stunning && <Chip icon="flash">Site method: {rph.stunMethod}</Chip>}
        </div>

        <div className={`verdict-pick ${canNA ? 'has-na' : ''}`} role="radiogroup" aria-label="Result">
          <button role="radio" aria-checked={a.result === 'pass'} className={`vp vp--pass ${a.result === 'pass' ? 'is-on' : ''}`} onClick={() => setAnswer(cp.id, { result: 'pass' })}>
            <Icon name="check" size={26} />Pass
          </button>
          <button role="radio" aria-checked={a.result === 'fail'} className={`vp vp--fail ${a.result === 'fail' ? 'is-on' : ''}`} onClick={() => setAnswer(cp.id, { result: 'fail' })}>
            <Icon name="x" size={26} />Fail
          </button>
          {canNA && (
            <button role="radio" aria-checked={a.result === 'na'} className={`vp vp--na ${a.result === 'na' ? 'is-on' : ''}`} onClick={() => setAnswer(cp.id, { result: 'na' })}>
              <Icon name="minus" size={26} />N/A
            </button>
          )}
        </div>

        {a.auto && <Alert tone="info" title="Pre-filled from site records">{a.note} Confirm or change it.</Alert>}

        {a.result === 'fail' && (
          <div className="stack-10">
            <Alert tone={sev.tone === 'info' ? 'info' : sev.tone} title={cp.severity === 'critical' ? 'This batch will be marked NOT HALAL' : cp.severity === 'major' ? 'Finding: corrective action due in 7 days' : 'Recorded as an observation'}>
              {sev.effect}
            </Alert>
            <label className="field">
              <span className="field__label">What did you observe? <span className="text-danger">*</span></span>
              <textarea className="textarea" rows={3} value={a.note || ''} placeholder="e.g. jugular vein left intact on 1 head"
                onChange={e => setAnswer(cp.id, { note: e.target.value })} />
            </label>
            <label className="btn btn--secondary btn--block filepick">
              <Icon name="camera" size={18} />{a.photos ? `${a.photos} photo${a.photos > 1 ? 's' : ''} attached · add more` : 'Attach photo evidence'}
              <input type="file" accept="image/*" capture="environment" multiple
                onChange={e => setAnswer(cp.id, { photos: (a.photos || 0) + (e.target.files?.length || 0) })} />
            </label>
          </div>
        )}

        <span className="spacer" />
        <div className="row gap-12">
          <button className="btn btn--secondary btn--lg btn--grow" onClick={onBack}><Icon name="arrowLeft" size={20} />Back</button>
          <button className="btn btn--primary btn--lg btn--grow" onClick={onNext} disabled={!a.result || needsNote}>
            {index === CHECKPOINTS.length - 1 ? 'Review' : 'Next'}<Icon name="arrowRight" size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------- 3 · review & submit ----------------
function ReviewStep({ rph, sl, species, heads, answers, onEdit, onSubmit, onExit }) {
  const results = useMemo(() => Object.fromEntries(CHECKPOINTS.map(c => [c.id, answers[c.id]?.result || 'pass'])), [answers]);
  const verdict = verdictOf(results);
  const v = VERDICTS[verdict];
  return (
    <div className="phone">
      <TopBar title="Inspector Portal" onExit={onExit} />
      <div className="phone__body stack-18">
        <div className={`verdict verdict--${v.tone} verdict--compact`}>
          <span className="verdict__icon"><Icon name={v.icon} size={28} /></span>
          <div className="stack-2"><span className="overline">Verdict</span><strong className="h3">{v.label}</strong><span className="small">{v.desc}</span></div>
        </div>
        <div className="card checklist">
          <div className="stack-2">
            <strong>{rph.name}</strong>
            <span className="caption muted">{Number(heads).toLocaleString('en-US')} {species.toLowerCase()} · {sl?.name}</span>
          </div>
          <hr />
          {CHECKPOINTS.map((c, i) => (
            <button key={c.id} className="review-row" onClick={() => onEdit(i)}>
              <ResultMark result={results[c.id]} />
              <span className="stack-2 grow">
                <strong className="small">{c.no}. {c.short}</strong>
                {results[c.id] === 'fail' && <span className="caption text-danger">{answers[c.id]?.note}</span>}
              </span>
              <Icon name="chevronRight" size={16} />
            </button>
          ))}
        </div>
        <span className="caption muted center">Tap any point to change it. Submitting signs the record with your name and the time.</span>
        <button className={`btn btn--lg btn--block ${verdict === 'rejected' ? 'btn--danger' : 'btn--primary'}`} onClick={onSubmit}>
          <Icon name="upload" size={20} />{verdict === 'rejected' ? 'Submit & hold batch' : 'Submit verdict'}
        </button>
      </div>
    </div>
  );
}

// ---------------- 4 · upload (simulated) ----------------
function stepsFor(batch, rph) {
  return [
    ['Inspection saved to Google Sheets', `Tab “Batches” · ${batch.code}`],
    ['Evidence uploaded to Google Drive', batch.evidence.photos ? `${batch.evidence.photos} photo(s) · ${rph.name}` : 'No photos attached'],
    ['Batch QR label generated', `/halal/batch/${batch.code}`],
    batch.verdict === 'rejected'
      ? ['Halal supervisor & authority alerted', 'WhatsApp + email · batch on hold']
      : ['Halal supervisor notified', `WhatsApp · ${rph.supervisor}`],
  ];
}

function UploadStep({ batch, rph, onDone, onExit }) {
  const steps = stepsFor(batch, rph);
  const [done, setDone] = useState(0);
  useEffect(() => {
    if (done >= steps.length) { const t = setTimeout(onDone, 400); return () => clearTimeout(t); }
    const t = setTimeout(() => setDone(d => d + 1), 650);
    return () => clearTimeout(t);
  }, [done, steps.length, onDone]);
  return (
    <div className="phone">
      <TopBar title="Inspector Portal" onExit={onExit} />
      <div className="phone__body stack-24 center-x">
        <span className="spinner" aria-hidden="true" />
        <div className="stack-6 center"><h1 className="h2">Submitting…</h1><p className="small muted">Keep this page open until all steps are done.</p></div>
        <Steps steps={steps} done={done} />
      </div>
    </div>
  );
}

function Steps({ steps, done }) {
  return (
    <div className="card checklist">
      {steps.map(([t, sub], i) => (
        <div key={t} className={`check ${i < done ? 'is-done' : i === done ? 'is-active' : ''}`}>
          <span className="check__dot">{i < done ? <Icon name="check" size={14} /> : null}</span>
          <div className="stack-2"><strong className="small">{t}</strong><span className="caption muted">{sub}</span></div>
        </div>
      ))}
    </div>
  );
}

// ---------------- 5 · done ----------------
function DoneStep({ batch, rph, onAnother, onExit }) {
  const v = VERDICTS[batch.verdict];
  return (
    <div className="phone">
      <TopBar title="Inspector Portal" onExit={onExit} />
      <div className="phone__body stack-24 center-x">
        <span className={`badge-ok badge-ok--${v.tone}`}><Icon name={v.icon} size={40} /></span>
        <div className="stack-8 center">
          <h1 className="h1">{v.label}</h1>
          <p className="muted">{rph.name} · {batch.time} WIB</p>
        </div>
        <div className="label-preview">
          <span className="label-preview__qr" aria-hidden="true"><Icon name="qr" size={56} /></span>
          <div className="stack-2">
            <span className="overline">Batch label</span>
            <strong className="h3">{batch.code}</strong>
            <span className="caption muted">Scan to verify · quartal / halal / batch</span>
          </div>
        </div>
        <span className="spacer" />
        <div className="stack-10 w-full">
          <Link href={`/halal/batch/${batch.code}`} className="btn btn--primary btn--lg btn--block"><Icon name="external" size={20} />Open public verification page</Link>
          <button className="btn btn--secondary btn--lg btn--block" onClick={onAnother}><Icon name="clipboard" size={20} />Inspect another batch</button>
        </div>
      </div>
    </div>
  );
}
