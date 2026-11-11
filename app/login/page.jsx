import AuthShell from '@/components/AuthShell';
import { LoginForm } from '@/components/forms';

export const metadata = { title: 'Log in' };

export default function Page() {
  return (
    <AuthShell>
      <LoginForm />
    </AuthShell>
  );
}
