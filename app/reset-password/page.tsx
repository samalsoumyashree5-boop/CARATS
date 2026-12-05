import { AuthShell } from '@/components/auth/auth-shell';
import { ResetPasswordForm } from '@/components/auth/reset-password-form';
import { isGeminiConfigured, isSupabaseConfigured } from '@/lib/env';

export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="Set a new password"
      subtitle="Choose a strong password for your CARATS account."
      supabaseConfigured={isSupabaseConfigured()}
      geminiConfigured={isGeminiConfigured()}
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}
