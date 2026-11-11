import AuthShell from '@/components/AuthShell';
import { RegisterForm } from '@/components/forms';

export const metadata = { title: 'Register' };

export default function Page() {
  return (
    <AuthShell>
      <RegisterForm />
    </AuthShell>
  );
}
