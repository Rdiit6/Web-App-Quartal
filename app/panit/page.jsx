import PanitApp from '@/components/portal/PanitApp';
import { getAnimals } from '@/lib/repository';

export const metadata = { title: 'Field Committee Portal' };

export default async function PanitPage() {
  const animals = await getAnimals();
  return <PanitApp animals={animals} />;
}
