import { AuthShell } from '@/components/auth/auth-shell';
import { ForgotPasswordForm } from '@/components/auth/forgot-password-form';
import { isGeminiConfigured, isSupabaseConfigured } from '@/lib/env';

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your email address and we will send a secure recovery link."
      supabaseConfigured={isSupabaseConfigured()}
      geminiConfigured={isGeminiConfigured()}
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
