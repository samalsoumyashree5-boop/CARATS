'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2, LogIn } from 'lucide-react';
import { toast } from 'sonner';
import type { z } from 'zod';
import { loginSchema } from '@/lib/validations/schemas';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GoogleAuthButton } from '@/components/auth/google-auth-button';

type LoginValues = z.infer<typeof loginSchema>;

function formatAuthError(code: string | null): string | null {
  if (!code) return null;
  if (code === 'auth_callback_failed') {
    return 'Google sign-in could not be completed. Please try again.';
  }
  if (code === 'missing_auth_code') {
    return 'Authentication code was missing in the callback response.';
  }
  if (code === 'supabase_not_configured') {
    return 'Supabase credentials are not configured on this server.';
  }
  return code;
}

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/dashboard';
  const callbackError = formatAuthError(searchParams.get('error'));

  const [submitting, setSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null | undefined>(undefined);
  const displayedError = authError === undefined ? callbackError : authError;

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  async function onSubmit(values: LoginValues) {
    setSubmitting(true);
    setAuthError(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (error) {
        setAuthError(error.message);
        toast.error(error.message);
        return;
      }

      toast.success('Welcome back to CARATS.');
      router.push(nextPath.startsWith('/') ? nextPath : '/dashboard');
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to sign in';
      setAuthError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  const busy = submitting || oauthLoading;

  return (
    <div className="space-y-5">
      {displayedError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/10 px-3.5 py-2.5 text-xs text-[var(--danger)]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{displayedError}</span>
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
          or continue with email
        </span>
        <div className="flex-grow border-t border-[var(--border)]" />
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@domain.com"
            autoComplete="email"
            disabled={busy}
            {...form.register('email')}
          />
          {form.formState.errors.email && (
            <p className="text-xs text-[var(--danger)]">{form.formState.errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-[var(--primary)] hover:underline transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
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
            <LogIn className="h-4 w-4" />
          )}
          Sign In to Workspace
        </Button>

        <p className="text-center text-xs text-[var(--muted-foreground)] pt-1">
          Don&apos;t have an account?{' '}
          <Link href="/signup" className="text-[var(--primary)] hover:underline font-semibold">
            Create your workspace
          </Link>
        </p>
      </form>
    </div>
  );
}

export function LoginForm() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-[var(--secondary)]" />}>
      <LoginFormInner />
    </Suspense>
  );
}
