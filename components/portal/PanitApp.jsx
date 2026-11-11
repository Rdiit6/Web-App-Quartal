'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from '../Icon';
import { Alert, Chip, Placeholder } from '../ui';
import { PinScreen, TopBar } from './shared';
import { DEMO_PIN, STAGES } from '@/lib/data';

const pad = n => String(n).padStart(2, '0');
const nowWIB = () => { const d = new Date(Date.now() + 7 * 3600e3); return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} WIB`; };

export default function PanitApp({ animals: initial }) {
  const [step, setStep] = useState('pin');
  const [animals, setAnimals] = useState(initial);
  const [animalId, setAnimalId] = useState('C-07');
  const [stage, setStage] = useState(5);
  const [media, setMedia] = useState(null); // { url, kind, mime, size, duration }
  const [result, setResult] = useState(null);

  const animal = animals.find(a => a.id === animalId);
  const unlock = useCallback(() => setStep('select'), []);
  const exit = () => { setStep('pin'); setMedia(null); };

  if (step === 'pin') return <PinScreen portal="Field Committee Portal" pin={DEMO_PIN.panit} onSuccess={unlock} />;
  if (step === 'select') return (
    <SelectStep animals={animals} animalId={animalId} setAnimalId={(id) => { setAnimalId(id); const a = animals.find(x => x.id === id); setStage(Math.min(7, a.stage + 1)); }}
      stage={stage} setStage={setStage} onNext={() => setStep('camera')} onExit={exit} />
  );
  if (step === 'camera') return (
    <CameraStep animal={animal} stage={stage} onCancel={() => setStep('select')} onCaptured={(m) => { setMedia(m); setStep('preview'); }} />
  );
  if (step === 'preview') return (
    <PreviewStep animal={animal} stage={stage} media={media}
      onRetake={() => { if (media?.url?.startsWith('blob:')) URL.revokeObjectURL(media.url); setMedia(null); setStep('camera'); }}
      onConfirm={() => setStep('upload')} />
  );
  if (step === 'upload') return (
    <UploadStep animal={animal} stage={stage} media={media} onDone={(time) => {
      setAnimals(list => list.map(a => (a.id === animalId ? { ...a, stage: Math.max(a.stage, stage) } : a)));
      setResult({ time });
      setStep('done');
    }} onExit={exit} />
  );
  return (
    <DoneStep animal={animal} stage={stage} media={media} time={result?.time} onExit={exit}
      onAnother={() => { setMedia(null); setStage(s => Math.min(7, s + 1)); setStep('select'); }}
      onList={() => { setMedia(null); setStep('select'); }} />
  );
}

// ---------------- P3 choose animal & stage ----------------
function SelectStep({ animals, animalId, setAnimalId, stage, setStage, onNext, onExit }) {
  const [q, setQ] = useState('');
  const current = animals.find(a => a.id === animalId);
  const list = animals
    .filter(a => a.stage < 7 || a.id === animalId)
    .filter(a => !q || a.id.toLowerCase().includes(q.toLowerCase()));
  const shown = q ? list.slice(0, 6) : [current, ...list.filter(a => a.id !== animalId)].slice(0, 3);

  return (
    <div className="phone">
      <TopBar title="Field Portal" onExit={onExit} />
      <div className="phone__body stack-18">
        <div className="stack-4">
          <h1 className="h2">Record a stage</h1>
          <p className="small muted">Pick the animal, then the stage you’re documenting.</p>
        </div>
        <label className="input input--search">
          <Icon name="search" size={18} />
          <input placeholder="Search animal ID (e.g. C-07)" value={q} onChange={e => setQ(e.target.value)} />
        </label>
        <div className="stack-8">
          {shown.map(a => (
            <button key={a.id} className={`opt ${a.id === animalId ? 'is-selected' : ''}`} onClick={() => setAnimalId(a.id)}>
              <Placeholder className="opt__thumb" iconSize={16} />
              <span className="opt__text">
                <strong>{a.id} · {a.type}</strong>
                <span className="caption muted">{a.location} · now: {STAGES[a.stage - 1]}</span>
              </span>
              <span className="radio" />
            </button>
          ))}
          {shown.length === 0 && <span className="small muted">No animal matches “{q}”.</span>}
        </div>
        <div className="stack-10">
          <div className="row row--between">
            <strong className="small">Stage to document</strong>
            {current.stage < 7 && <Chip tone="primary">Next: Stage {Math.min(7, current.stage + 1)}</Chip>}
          </div>
          <div className="stages">
            {STAGES.map((s, i) => {
              const n = i + 1, done = n < current.stage;
              return (
                <button key={s} className={`stage-opt ${stage === n ? 'is-selected' : ''} ${done ? 'is-done' : ''}`} onClick={() => setStage(n)} disabled={done}>
                  {done ? <Icon name="check" size={14} /> : <b>{n}</b>}{s}
                </button>
              );
            })}
          </div>
        </div>
        <span className="spacer" />
        <button className="btn btn--primary btn--lg btn--block" onClick={onNext}><Icon name="camera" size={20} />Open camera</button>
      </div>
    </div>
  );
}

// ---------------- P4 camera (US-08) ----------------
function CameraStep({ animal, stage, onCancel, onCaptured }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const recRef = useRef(null);
  const chunks = useRef([]);
  const startedAt = useRef(0);
  const [mode, setMode] = useState('photo');
  const [facing, setFacing] = useState('environment');
  const [status, setStatus] = useState('starting'); // starting | live | unavailable
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function start() {
      setStatus('starting');
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing }, audio: mode === 'video' });
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play().catch(() => {}); }
        setStatus('live');
      } catch {
        if (!cancelled) setStatus('unavailable');
      }
    }
    start();
    return () => { cancelled = true; streamRef.current?.getTracks().forEach(t => t.stop()); streamRef.current = null; };
  }, [facing, mode]);

  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => setElapsed(Math.round((Date.now() - startedAt.current) / 1000)), 250);
    return () => clearInterval(id);
  }, [recording]);

  function takePhoto() {
    const v = videoRef.current;
    if (status !== 'live' || !v?.videoWidth) { onCaptured({ kind: 'photo', demo: true, mime: 'image/jpeg', size: 0 }); return; }
    const c = document.createElement('canvas');
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);
    c.toBlob(b => onCaptured({ kind: 'photo', url: URL.createObjectURL(b), mime: b.type, size: b.size }), 'image/jpeg', 0.9);
  }

  function toggleRecord() {
    if (status !== 'live' || typeof MediaRecorder === 'undefined') {
      onCaptured({ kind: 'video', demo: true, mime: 'video/webm', size: 18.4 * 1024 * 1024, duration: 24 });
      return;
    }
    if (!recording) {
      chunks.current = [];
      const rec = new MediaRecorder(streamRef.current);
      rec.ondataavailable = e => e.data.size && chunks.current.push(e.data);
      rec.onstop = () => {
        const blob = new Blob(chunks.current, { type: rec.mimeType || 'video/webm' });
        onCaptured({ kind: 'video', url: URL.createObjectURL(blob), mime: blob.type, size: blob.size, duration: Math.round((Date.now() - startedAt.current) / 1000) });
      };
      recRef.current = rec;
      startedAt.current = Date.now();
      setElapsed(0);
      rec.start();
      setRecording(true);
    } else {
      recRef.current?.stop();
      setRecording(false);
    }
  }

  return (
    <div className="phone phone--dark camera">
      <div className="camera__top">
        <button className="round" onClick={onCancel} aria-label="Close camera"><Icon name="x" size={20} /></button>
        <div className="center stack-2">
          <strong className="small">{animal.id} · Stage {stage}</strong>
          <span className="caption on-dark-muted">{STAGES[stage - 1]}</span>
        </div>
        {recording ? <span className="rec"><i />{pad(Math.floor(elapsed / 60))}:{pad(elapsed % 60)}</span>
          : <button className="round" aria-label="Flash"><Icon name="flash" size={20} /></button>}
      </div>
      <div className="camera__view">
        <video ref={videoRef} playsInline muted className={status === 'live' ? '' : 'is-hidden'} />
        {status !== 'live' && (
          <Placeholder dark icon="camera" iconSize={32} className="camera__ph"
            label={status === 'starting' ? 'Requesting camera permission…' : 'Camera unavailable — the shutter creates a demo capture'} />
        )}
      </div>
      <div className="camera__controls">
        <div className="seg-toggle">
          {['photo', 'video'].map(m => (
            <button key={m} className={mode === m ? 'is-on' : ''} onClick={() => !recording && setMode(m)}>{m === 'photo' ? 'Photo' : 'Video'}</button>
          ))}
        </div>
        <div className="row row--between camera__row">
          <span style={{ width: 48 }} />
          <button className={`shutter ${mode === 'video' ? 'is-video' : ''} ${recording ? 'is-rec' : ''}`} onClick={mode === 'photo' ? takePhoto : toggleRecord}
            aria-label={mode === 'photo' ? 'Take photo' : recording ? 'Stop recording' : 'Start recording'}><i /></button>
          <button className="round round--lg" onClick={() => setFacing(f => (f === 'environment' ? 'user' : 'environment'))} aria-label="Switch camera"><Icon name="switchCam" size={20} /></button>
        </div>
      </div>
    </div>
  );
}

// ---------------- P5 preview ----------------
function fmtSize(b) { return b ? (b > 1024 * 1024 ? (b / 1024 / 1024).toFixed(1) + ' MB' : Math.round(b / 1024) + ' KB') : '—'; }
function extOf(mime) { return (mime || '').split('/')[1]?.split(';')[0]?.toUpperCase() || 'FILE'; }

function PreviewStep({ animal, stage, media, onRetake, onConfirm }) {
  const isVideo = media.kind === 'video';
  const needsTranscode = isVideo && !/mp4/i.test(media.mime);
  return (
    <div className="phone phone--dark preview">
      <div className="camera__top">
        <strong>Preview</strong>
        <Chip tone="dark" icon={isVideo ? 'video' : 'image'}>{isVideo ? `Video · ${pad(Math.floor((media.duration || 0) / 60))}:${pad((media.duration || 0) % 60)}` : 'Photo'}</Chip>
      </div>
      <div className="preview__media">
        {media.url
          ? (isVideo ? <video src={media.url} controls playsInline /> : <img src={media.url} alt="Captured photo" />)
          : <Placeholder dark icon={isVideo ? 'play' : 'image'} iconSize={40} label={isVideo ? 'Recorded video (demo)' : 'Captured photo (demo)'} />}
      </div>
      <div className="sheet stack-16">
        <div className="stack-4">
          <h2 className="h3">{animal.id} · Stage {stage} · {STAGES[stage - 1]}</h2>
          <span className="caption muted">{isVideo ? 'Video' : 'Photo'} · {fmtSize(media.size)} · {extOf(media.mime)}</span>
        </div>
        {needsTranscode
          ? <Alert tone="info" title="Will be converted to MP4">Non-MP4 videos are converted automatically before saving to Google Drive.</Alert>
          : <Alert tone="info" title="Ready to upload">The file will be saved to the animal’s Drive folder for this stage.</Alert>}
        <span className="spacer" />
        <div className="row gap-12">
          <button className="btn btn--secondary btn--lg btn--grow" onClick={onRetake}><Icon name="refresh" size={20} />Retake</button>
          <button className="btn btn--primary btn--lg btn--grow" onClick={onConfirm}><Icon name="upload" size={20} />Confirm upload</button>
        </div>
      </div>
    </div>
  );
}

// ---------------- upload progress (simulated) ----------------
function stepsFor(animal, stage, media) {
  const isVideo = media.kind === 'video';
  const folder = `Quartal / ${animal.id} / ${pad(stage)} ${STAGES[stage - 1]}`;
  return [
    ['Uploaded to Google Drive', folder],
    isVideo && !/mp4/i.test(media.mime) ? ['Converted to MP4', `${extOf(media.mime)} → MP4 via FFmpeg`] : null,
    ['Stage saved in Google Sheets', 'Timestamp recorded'],
    ['Push notification sent', `To subscribed donors of ${animal.id}`],
  ].filter(Boolean);
}

function UploadStep({ animal, stage, media, onDone, onExit }) {
  const steps = stepsFor(animal, stage, media);
  const [done, setDone] = useState(0);
  useEffect(() => {
    if (done >= steps.length) { const t = setTimeout(() => onDone(nowWIB()), 400); return () => clearTimeout(t); }
    const t = setTimeout(() => setDone(d => d + 1), 700);
    return () => clearTimeout(t);
  }, [done, steps.length, onDone]);
  return (
    <div className="phone">
      <TopBar title="Field Portal" onExit={onExit} />
      <div className="phone__body stack-24 center-x">
        <span className="spinner" aria-hidden="true" />
        <div className="stack-6 center">
          <h1 className="h2">Uploading…</h1>
          <p className="small muted">Keep this page open until all steps are done.</p>
        </div>
        <Checklist steps={steps} done={done} />
      </div>
    </div>
  );
}

function Checklist({ steps, done }) {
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

// ---------------- P6 done ----------------
function DoneStep({ animal, stage, media, time, onAnother, onList, onExit }) {
  const steps = stepsFor(animal, stage, media);
  return (
    <div className="phone">
      <TopBar title="Field Portal" onExit={onExit} />
      <div className="phone__body stack-24 center-x">
        <span className="badge-ok"><Icon name="check" size={40} /></span>
        <div className="stack-8 center">
          <h1 className="h1">Stage updated</h1>
          <p className="muted">{animal.id} is now at Stage {stage} · {STAGES[stage - 1]}</p>
          <Chip icon="clock">{time}</Chip>
        </div>
        <Checklist steps={steps} done={steps.length} />
        <span className="spacer" />
        <div className="stack-10 w-full">
          <button className="btn btn--primary btn--lg btn--block" onClick={onAnother} disabled={stage >= 7}><Icon name="camera" size={20} />Record another stage</button>
          <button className="btn btn--ghost btn--block" onClick={onList}>Back to animal list</button>
        </div>
      </div>
    </div>
  );
}
