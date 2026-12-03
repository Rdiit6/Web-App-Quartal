import InspectorApp from '@/components/portal/InspectorApp';
import { SLAUGHTERHOUSES, certInfo } from '@/lib/halal-data';

export const metadata = { title: 'Halal Inspector Portal' };

export default function InspectorPage() {
  const rphs = SLAUGHTERHOUSES.map(r => ({ ...r, certInfo: certInfo(r) }));
  return <InspectorApp rphs={rphs} />;
}
