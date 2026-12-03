import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Icon from '@/components/Icon';
import { Chip, IconTile } from '@/components/ui';
import RphExplorer from '@/components/halal/RphExplorer';
import VerifyBox from '@/components/halal/VerifyBox';
import { ComplianceRing, DemoNote, VerdictChip } from '@/components/halal/parts';
import { CHECKPOINTS, SEVERITY, SLAUGHTERHOUSES, VERDICTS, relDay, scoreTone } from '@/lib/halal-data';
import { getBatches, getHalalStats, getSlaughterhouses } from '@/lib/halal-repository';

export const revalidate = 60;
export const metadata = { title: 'Halal Monitor', description: 'Year-round halal slaughter monitoring: compliance scores, batch verification and inspector findings for partner slaughterhouses.' };

const STEPS = [
  ['building', 'Slaughterhouse joins', 'Each RPH registers its BPJPH certificate, halal supervisor and certified slaughterers (Juleha).'],
  ['clipboard', 'Inspector checks each batch', 'On a phone, the inspector passes or fails 10 halal control points, with photo evidence.'],
  ['tag', 'Batch gets a verdict + QR', 'Verified, finding or rejected. The verdict is printed as a QR on carcass tags and crates.'],
  ['shield', 'Anyone can verify', 'Buyers scan the QR; findings stay open until corrective action is recorded.'],
];

export default async function HalalPage() {
  const [rphs, stats, recent] = await Promise.all([getSlaughterhouses(), getHalalStats(), getBatches({ limit: 6 })]);
  const tone = scoreTone(stats.networkScore);
  const samples = Array.from(new Set(['verified', 'finding', 'rejected']
    .map(v => recent.find(b => b.verdict === v)?.code || null))).filter(Boolean);
  // make sure the samples show all three verdicts when possible
  if (samples.length < 3) {
    const all = await getBatches();
    for (const v of ['finding', 'rejected']) {
      const hit = all.find(b => b.verdict === v);
      if (hit && !samples.includes(hit.code)) samples.push(hit.code);
    }
  }
  const nameOf = id => SLAUGHTERHOUSES.find(r => r.id === id)?.name;

  return (
    <div className="page page--home">
      <Navbar active="halal" />
      <main>
        <section className="hero container">
          <div className="hero__split">
            <div className="hero__text">
              <Chip tone="success" icon="shield" large>Halal Monitor · year-round</Chip>
              <h1 className="display">Halal you can verify, every day of the year.</h1>
              <p className="lead">Between qurban seasons, Quartal keeps watching. Partner slaughterhouses are inspected batch by batch against 10 halal control points, and every verdict is public.</p>
              <div className="row gap-12 wrap">
                <Link href="#sites" className="btn btn--primary btn--lg"><Icon name="building" size={20} />Browse slaughterhouses</Link>
                <Link href="/halal/inspeksi" className="btn btn--secondary btn--lg"><Icon name="clipboard" size={20} />Inspector portal</Link>
              </div>
            </div>
            <VerifyBox samples={samples.slice(0, 3)} rphIds={rphs.map(r => r.id)} />
          </div>

          <div className="bento">
            <div className="bento__hero bento__hero--split">
              <div className="stack-16 grow">
                <span className="bento__label">Network compliance score</span>
                <div className="bento__pct">{stats.networkScore}</div>
                <p className="bento__note">Average of {stats.sites} slaughterhouses over 30 days. A rejected batch scores 0, a major finding 70, a clean batch 100; open findings lower the score until they are closed.</p>
              </div>
              <ComplianceRing score={stats.networkScore} tone={tone.tone} size={148} stroke={14} label={tone.label} />
            </div>
            <div className="bento__side">
              <Stat label="Batches inspected" value={stats.batches30} sub={`${stats.heads30.toLocaleString('en-US')} animals · last 30 days`} icon="clipboard" tone="primary" />
              <Stat label="Slaughterhouses" value={stats.sites} sub={`${stats.certified} certified · ${stats.suspended} suspended`} icon="building" tone="accent" />
              <div className="bento__wide">
                <div className="stat glass">
                  <div className="row row--between"><span className="stat__label">Verdicts, last 30 days</span><IconTile icon="chart" size={36} tone="success" /></div>
                  <div className="verdict-bar" role="img" aria-label={`${stats.verified30} verified, ${stats.finding30} with finding, ${stats.rejected30} rejected`}>
                    <span className="is-verified" style={{ flex: stats.verified30 }} />
                    <span className="is-finding" style={{ flex: stats.finding30 }} />
                    <span className="is-rejected" style={{ flex: stats.rejected30 }} />
                  </div>
                  <div className="row gap-16 wrap caption">
                    <span className="legend is-verified">{stats.verified30} {VERDICTS.verified.short.toLowerCase()}</span>
                    <span className="legend is-finding">{stats.finding30} with finding</span>
                    <span className="legend is-rejected">{stats.rejected30} rejected</span>
                    <span className="muted">· {stats.openFindings} findings open</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="sites" className="section container">
          <div className="list-head">
            <div>
              <h2 className="h2">Partner slaughterhouses</h2>
              <p className="muted">Sorted with the sites that need attention first, so problems are never buried.</p>
            </div>
            <DemoNote />
          </div>
          <RphExplorer rphs={rphs} />
        </section>

        <section className="section container section--tight">
          <div className="list-head">
            <h2 className="h2">Latest verdicts</h2>
            <span className="meta"><Icon name="refresh" size={14} />Refreshes every 60 seconds</span>
          </div>
          <div className="card table-card">
            <table className="table">
              <thead><tr><th>Batch</th><th>Slaughterhouse</th><th>When</th><th>Animals</th><th>Verdict</th><th /></tr></thead>
              <tbody>
                {recent.map(b => (
                  <tr key={b.code}>
                    <td><strong>{b.code}</strong></td>
                    <td>{nameOf(b.rphId)}</td>
                    <td className="muted">{relDay(b.date)} · {b.time}</td>
                    <td className="muted">{b.heads.toLocaleString('en-US')} {b.species.toLowerCase()}</td>
                    <td><VerdictChip verdict={b.verdict} /></td>
                    <td><Link className="link small" href={`/halal/batch/${b.code}`}>Open <Icon name="arrowRight" size={14} /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="checklist" className="about">
          <div className="container about__grid">
            <div className="about__text">
              <span className="overline text-primary">What we check</span>
              <h2 className="h1">10 halal control points, the same for every batch</h2>
              <p className="muted">The checklist follows Fatwa MUI No. 12/2009 on halal slaughter, SNI 99003:2018 for ruminants and BPJPH’s 2026 guideline for the halal assurance system in slaughter. Each point has a severity that decides the batch verdict.</p>
              <ul className="features">
                {Object.entries(SEVERITY).map(([k, s]) => (
                  <li key={k}>
                    <span className={`sev-dot sev-dot--${s.tone}`} />
                    <div><strong>{s.label}</strong><span className="muted">{s.effect}</span></div>
                  </li>
                ))}
              </ul>
              <ol className="howto">
                {STEPS.map(([icon, title, desc], i) => (
                  <li key={title}>
                    <IconTile icon={icon} size={40} solid />
                    <div><span className="caption muted">Step {i + 1}</span><strong>{title}</strong><span className="muted small">{desc}</span></div>
                  </li>
                ))}
              </ol>
            </div>
            <ol className="cpgrid">
              {CHECKPOINTS.map(cp => (
                <li key={cp.id} className="card cpcard">
                  <div className="row row--between">
                    <IconTile icon={cp.icon} size={36} tone={cp.severity === 'critical' ? 'danger' : cp.severity === 'major' ? 'accent' : 'primary'} />
                    <Chip tone={SEVERITY[cp.severity].tone}>{SEVERITY[cp.severity].label}</Chip>
                  </div>
                  <strong>{cp.no}. {cp.title}</strong>
                  <span className="small muted">{cp.detail}</span>
                  <span className="caption subtle">{cp.ref}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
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
