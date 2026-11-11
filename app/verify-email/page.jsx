import AuthShell from '@/components/AuthShell';
import { VerifyForm } from '@/components/forms';

export const metadata = { title: 'Verify email' };

export default function Page() {
  return (
    <AuthShell>
      <VerifyForm />
    </AuthShell>
  );
}
