'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from '../Icon';
import { Chip } from '../ui';
import { PinScreen, TopBar } from './shared';
import { DEMO_PIN } from '@/lib/data';
import { fmtDayTimeWIB, fmtTimeWIB, fmtWeekWIB, isSameWeekWIB, weekRangeWIB } from '@/lib/week';

const KEY = 'quartal.redemptions';

// Redemption log = the "Redemptions" sheet tab in production.
function loadLog() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (v) return v;
  } catch {}
  // Seed: KPN-0311 already redeemed on Monday of the current week (demo of US-12)
  const monday = weekRangeWIB().start.getTime() + (11 * 60 + 20) * 60e3;
  return [{ id: 'KPN-0311', ts: Math.min(monday, Date.now() - 60e3) }];
}
function saveLog(log) { try { localStorage.setItem(KEY, JSON.stringify(log)); } catch {} }

function chime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    [880, 1320].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.12);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + i * 0.12 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.12 + 0.35);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.12); o.stop(ctx.currentTime + i * 0.12 + 0.4);
    });
  } catch {}
}

export default function AcaraApp() {
  const [step, setStep] = useState('pin');
  const logRef = useRef([]);
  const [recent, setRecent] = useState([]);
  const [result, setResult] = useState(null);

  useEffect(() => { logRef.current = loadLog(); }, []);
  const unlock = useCallback(() => setStep('scan'), []);

  // US-11 + US-12: validate and record, or reject duplicates within the Mon–Sun WIB week
  const handleCode = useCallback((raw) => {
    const id = raw.trim().toUpperCase();
    if (!id) return;
    const now = new Date();
    const log = logRef.current;
    const prev = log.find(r => r.id === id && isSameWeekWIB(new Date(r.ts), now));
    if (prev) {
      setResult({ ok: false, id, at: new Date(prev.ts) });
    } else {
      const next = [...log, { id, ts: now.getTime() }];
      logRef.current = next; saveLog(next);
      chime();
      setResult({ ok: true, id, at: now });
    }
    setRecent(r => [{ id, at: now, ok: !prev }, ...r].slice(0, 5));
    setStep('result');
  }, []);

  if (step === 'pin') return <PinScreen portal="Event & Consumption Scanner" pin={DEMO_PIN.acara} onSuccess={unlock} />;
  if (step === 'result') return <ResultScreen result={result} onNext={() => setStep('scan')} />;
  return <ScannerScreen recent={recent} onCode={handleCode} onExit={() => setStep('pin')} />;
}

function ScannerScreen({ recent, onCode, onExit }) {
  const videoRef = useRef(null);
  const [status, setStatus] = useState('starting'); // starting | live | manual
  const [manual, setManual] = useState('');

  useEffect(() => {
    let stream, timer, cancelled = false;
    async function start() {
      try {
        if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
        const detector = new window.BarcodeDetector({ formats: ['qr_code', 'code_128', 'ean_13', 'code_39'] });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
        setStatus('live');
        // continuous scanning, no capture button (US-11)
        timer = setInterval(async () => {
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes[0]?.rawValue) { clearInterval(timer); onCode(codes[0].rawValue); }
          } catch {}
        }, 400);
      } catch {
        if (!cancelled) setStatus('manual');
      }
    }
    start();
    return () => { cancelled = true; clearInterval(timer); stream?.getTracks().forEach(t => t.stop()); };
  }, [onCode]);

  return (
    <div className="phone phone--dark scanner">
      <TopBar title="Coupon Scanner" dark onExit={onExit} />
      <div className="scanner__view">
        <video ref={videoRef} playsInline muted className={status === 'live' ? '' : 'is-hidden'} />
        <div className="scanner__overlay">
          <div className="scanframe"><Icon name="qr" size={72} /></div>
          <strong className="small">Point the camera at a coupon QR code</strong>
          <Chip tone="dark" dot>{status === 'live' ? 'Scanning continuously…' : status === 'starting' ? 'Starting camera…' : 'Camera scanning unavailable'}</Chip>
        </div>
      </div>
      <div className="sheet stack-6">
        {status !== 'live' && (
          <form className="manual" onSubmit={e => { e.preventDefault(); onCode(manual); setManual(''); }}>
            <label className="input">
              <Icon name="qr" size={18} />
              <input placeholder="Type coupon ID (e.g. KPN-0457)" value={manual} onChange={e => setManual(e.target.value)} />
            </label>
            <button className="btn btn--primary" type="submit">Check</button>
          </form>
        )}
        <div className="row row--between sheet__head">
          <h2 className="h3">Recent scans</h2>
          <Chip icon="calendar">Week {fmtWeekWIB()}</Chip>
        </div>
        {recent.length === 0 && <p className="small muted">No scans yet this session. Try <b>KPN-0457</b> (valid) or <b>KPN-0311</b> (already used this week).</p>}
        {recent.map((r, i) => (
          <div key={i} className="scanrow">
            <span className={`tile tile--round tile--${r.ok ? 'success' : 'danger'}`} style={{ width: 32, height: 32 }}><Icon name={r.ok ? 'check' : 'x'} size={16} /></span>
            <div className="stack-2 grow"><strong className="small">{r.id}</strong><span className="caption muted">{fmtTimeWIB(r.at)} · today</span></div>
            <Chip tone={r.ok ? 'success' : 'danger'}>{r.ok ? 'Redeemed' : 'Already used'}</Chip>
          </div>
        ))}
      </div>
    </div>
  );
}

function ResultScreen({ result, onNext }) {
  const [left, setLeft] = useState(3);
  useEffect(() => {
    if (left <= 0) { onNext(); return; }
    const t = setTimeout(() => setLeft(l => l - 1), 1000);
    return () => clearTimeout(t);
  }, [left, onNext]);
  const ok = result.ok;
  return (
    <div className={`phone result result--${ok ? 'ok' : 'bad'}`}>
      <div className="phone__body stack-24 center-x">
        <span className="result__icon"><Icon name={ok ? 'check' : 'x'} size={52} /></span>
        <div className="stack-8 center">
          <h1 className="h1">{ok ? 'Coupon valid' : 'Already used this week'}</h1>
          <p>{ok ? 'Meal redeemed — entry saved to Google Sheets.' : 'This QR code has already been used this week.'}</p>
        </div>
        <dl className="card result__card dl">
          <div><dt>Coupon ID</dt><dd>{result.id}</dd></div>
          <div><dt>{ok ? 'Redeemed at' : 'First redeemed'}</dt><dd>{fmtDayTimeWIB(result.at)}</dd></div>
          <div><dt>Week (Mon–Sun, WIB)</dt><dd>{fmtWeekWIB()}</dd></div>
          <div><dt>Result</dt><dd>{ok ? 'New entry recorded' : 'Rejected · no entry added'}</dd></div>
        </dl>
        <span className="pill-note"><Icon name={ok ? 'volume' : 'bellOff'} size={16} />{ok ? 'Success chime played' : 'No chime · not counted'}</span>
        <span className="spacer" />
        <div className="stack-10 w-full center">
          <button className="btn btn--light btn--lg btn--block" onClick={onNext}><Icon name="scan" size={20} />Scan next coupon</button>
          <span className="caption">Scanner resumes automatically in {left}s</span>
        </div>
      </div>
    </div>
  );
}
