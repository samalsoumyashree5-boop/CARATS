'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2, Loader2, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import type { z } from 'zod';
import { signupSchema } from '@/lib/validations/schemas';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GoogleAuthButton } from '@/components/auth/google-auth-button';

type SignupValues = z.infer<typeof signupSchema>;

export function SignupForm() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState<string | null>(null);

  const form = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { fullName: '', email: '', password: '' },
  });

  async function onSubmit(values: SignupValues) {
    setSubmitting(true);
    setAuthError(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const origin = window.location.origin;
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          data: { full_name: values.fullName },
          emailRedirectTo: `${origin}/auth/callback`,
        },
      });

      if (error) {
        setAuthError(error.message);
        toast.error(error.message);
        return;
      }

      if (data.session) {
        toast.success('Workspace provisioned. Welcome to CARATS!');
        router.push('/dashboard');
        router.refresh();
        return;
      }

      setVerificationSent(values.email);
      toast.success('Confirmation link sent to your email.');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to create account';
      setAuthError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  if (verificationSent) {
    return (
      <div className="space-y-4 text-center py-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--success)]/15 border border-[var(--success)]/30 text-[var(--success)]">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h3 className="font-display text-lg font-semibold text-[var(--foreground)]">
          Verify your email
        </h3>
        <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
          We sent a verification link to{' '}
          <span className="font-medium text-[var(--foreground)]">{verificationSent}</span>. Click
          the link in your inbox to activate your CARATS workspace.
        </p>
        <Button asChild variant="secondary" className="w-full">
          <Link href="/login">Return to Sign In</Link>
        </Button>
      </div>
    );
  }

  const busy = submitting || oauthLoading;

  return (
    <div className="space-y-5">
      {authError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/10 px-3.5 py-2.5 text-xs text-[var(--danger)]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{authError}</span>
        </div>
      )}

      <GoogleAuthButton
        disabled={submitting}
        onLoadingChange={setOauthLoading}
        onError={setAuthError}
      />

      <div className="relative flex items-center py-0.5">
        <div className="flex-grow border-t border-[var(--border)]" />
        <span className="mx-3 shrink text-[11px] uppercase tracking-wider text-[var(--muted-foreground)]">
          or register with email
        </span>
        <div className="flex-grow border-t border-[var(--border)]" />
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="fullName">Full name</Label>
          <Input
            id="fullName"
            placeholder="Elena Vance"
            autoComplete="name"
            disabled={busy}
            {...form.register('fullName')}
          />
          {form.formState.errors.fullName && (
            <p className="text-xs text-[var(--danger)]">{form.formState.errors.fullName.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email">Work or personal email</Label>
          <Input
            id="email"
            type="email"
            placeholder="elena@domain.com"
            autoComplete="email"
            disabled={busy}
            {...form.register('email')}
          />
          {form.formState.errors.email && (
            <p className="text-xs text-[var(--danger)]">{form.formState.errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            placeholder="Min 8 chars, letter + number"
            autoComplete="new-password"
            disabled={busy}
            {...form.register('password')}
          />
          {form.formState.errors.password && (
            <p className="text-xs text-[var(--danger)]">{form.formState.errors.password.message}</p>
          )}
        </div>

        <Button type="submit" className="w-full" disabled={busy}>
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <UserPlus className="h-4 w-4" />
          )}
          Create CARATS Account
        </Button>

        <p className="text-center text-xs text-[var(--muted-foreground)] pt-1">
          Already have an account?{' '}
          <Link href="/login" className="text-[var(--primary)] hover:underline font-semibold">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
