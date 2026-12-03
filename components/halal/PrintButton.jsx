'use client';
import Icon from '../Icon';

export default function PrintButton({ label = 'Print certificate' }) {
  return (
    <button className="btn btn--secondary no-print" onClick={() => window.print()}>
      <Icon name="printer" size={18} />{label}
    </button>
  );
}
