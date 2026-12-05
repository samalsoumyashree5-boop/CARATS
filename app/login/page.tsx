import { AuthShell } from '@/components/auth/auth-shell';
import { LoginForm } from '@/components/auth/login-form';
import { isGeminiConfigured, isSupabaseConfigured } from '@/lib/env';

export default function LoginPage() {
  return (
    <AuthShell
      title="Sign in to CARATS"
      subtitle="Access your tasks, calendar, knowledge base, and AI Operations Manager."
      supabaseConfigured={isSupabaseConfigured()}
      geminiConfigured={isGeminiConfigured()}
    >
      <LoginForm />
    </AuthShell>
  );
}
