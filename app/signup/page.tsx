import { AuthShell } from '@/components/auth/auth-shell';
import { SignupForm } from '@/components/auth/signup-form';
import { isGeminiConfigured, isSupabaseConfigured } from '@/lib/env';

export default function SignupPage() {
  return (
    <AuthShell
      title="Create your workspace"
      subtitle="Launch your personal AI operations command center in seconds."
      supabaseConfigured={isSupabaseConfigured()}
      geminiConfigured={isGeminiConfigured()}
    >
      <SignupForm />
    </AuthShell>
  );
}
