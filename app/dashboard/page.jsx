import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Dashboard from '@/components/Dashboard';
import { getAnimals } from '@/lib/repository';

export const metadata = { title: 'My animals' };
export const revalidate = 60;

export default async function DashboardPage() {
  const animals = await getAnimals();
  return (
    <div className="page page--tint">
      <Navbar active="mine" />
      <Dashboard animals={animals} />
      <Footer />
    </div>
  );
}
