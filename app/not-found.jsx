import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Icon from '@/components/Icon';

export default function NotFound() {
  return (
    <div className="page page--tint">
      <Navbar />
      <main className="container notfound">
        <span className="tile tile--primary" style={{ width: 56, height: 56 }}><Icon name="search" size={28} /></span>
        <h1 className="h1">Animal not found</h1>
        <p className="muted">We couldn’t find that page or animal ID. Check the ID and try again.</p>
        <Link href="/#animals" className="btn btn--primary">Back to all animals</Link>
      </main>
      <Footer />
    </div>
  );
}
