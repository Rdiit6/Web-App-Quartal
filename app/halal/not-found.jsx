import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Icon from '@/components/Icon';

export default function HalalNotFound() {
  return (
    <div className="page page--tint">
      <Navbar active="halal" />
      <main className="container notfound">
        <span className="tile tile--primary" style={{ width: 56, height: 56 }}><Icon name="building" size={28} /></span>
        <h1 className="h1">Slaughterhouse not found</h1>
        <p className="muted">We couldn’t find a slaughterhouse with that ID. It may not be a Quartal partner yet.</p>
        <Link href="/halal#sites" className="btn btn--primary">Back to all slaughterhouses</Link>
      </main>
      <Footer />
    </div>
  );
}
