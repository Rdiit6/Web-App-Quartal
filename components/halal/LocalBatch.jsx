'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Icon from '../Icon';
import BatchView from './BatchView';
import { SLAUGHTERHOUSES } from '@/lib/halal-data';
import { findInspection } from '@/lib/inspections';

// Fallback for /halal/batch/[code] when the code is not in the server data:
// in the demo, inspections submitted from /halal/inspeksi live in localStorage.
export default function LocalBatch({ code }) {
  const [state, setState] = useState({ loading: true, batch: null });
  useEffect(() => { setState({ loading: false, batch: findInspection(code) }); }, [code]);

  if (state.loading) return <main className="container detail"><div className="dash__loading" /></main>;
  const rph = state.batch && SLAUGHTERHOUSES.find(r => r.id === state.batch.rphId);
  if (state.batch && rph) return <BatchView batch={state.batch} rph={rph} local />;

  return (
    <main className="container notfound">
      <span className="tile tile--danger" style={{ width: 56, height: 56 }}><Icon name="alertTriangle" size={28} /></span>
      <h1 className="h1">Batch {String(code).toUpperCase()} is not on record</h1>
      <p className="muted">Check the code on the label. If it is correct and the label says halal, the label may not be genuine; please report it to the slaughterhouse’s halal supervisor.</p>
      <div className="row gap-12 wrap" style={{ justifyContent: 'center' }}>
        <Link href="/halal#verify" className="btn btn--primary">Try another code</Link>
        <Link href="/halal" className="btn btn--secondary">Halal monitor</Link>
      </div>
    </main>
  );
}
