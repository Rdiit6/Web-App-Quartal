import Link from 'next/link';
import { Logo } from './ui';
import { MOSQUE } from '@/lib/data';

const COLS = [
  ['Explore', [['Qurban tracking', '/#animals'], ['About qurban', '/#about']]],
  ['Account', [['Log in', '/login'], ['Register', '/register'], ['My animals', '/dashboard']]],
  ['Halal monitor', [['Slaughterhouses', '/halal#sites'], ['Verify a batch', '/halal#verify'], ['What we check', '/halal#checklist']]],
  ['Committee', [['Field portal (/panit)', '/panit'], ['Event scanner (/acara)', '/acara'], ['Inspector portal', '/halal/inspeksi']]],
];

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__fade" aria-hidden="true" />
      <div className="footer__body">
        <div className="container">
          <div className="footer__top">
            <div className="footer__brand">
              <Logo onDark sub="Qurban Digital" />
              <p>Real-time qurban tracking for {MOSQUE} during Idul Adha, and year-round halal monitoring for partner slaughterhouses.</p>
            </div>
            <div className="footer__cols">
              {COLS.map(([title, items]) => (
                <div key={title} className="footer__col">
                  <span className="overline">{title}</span>
                  {items.map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}
                </div>
              ))}
            </div>
          </div>
          <div className="footer__bottom">
            <span>© 2026 Quartal · {MOSQUE}</span>
            <span>Data refreshes every 60 seconds</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
