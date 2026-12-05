'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Loader2, Mail } from 'lucide-react';
import { toast } from 'sonner';
import type { z } from 'zod';
import { forgotPasswordSchema } from '@/lib/validations/schemas';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type ForgotValues = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordForm() {
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const form = useForm<ForgotValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  async function onSubmit(values: ForgotValues) {
    setSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      setSentTo(values.email);
      toast.success('Password recovery link sent.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to send reset email');
    } finally {
      setSubmitting(false);
    }
  }

  if (sentTo) {
    return (
      <div className="space-y-4 text-center py-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--primary)]/12 border border-[var(--primary)]/25 text-[var(--primary)]">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h3 className="font-display text-lg font-semibold text-[var(--foreground)]">
          Recovery email dispatched
        </h3>
        <p className="text-xs text-[var(--muted-foreground)]">
          If an account exists for <span className="font-medium text-[var(--foreground)]">{sentTo}</span>, follow the
          recovery link inside to set a new password.
        </p>
        <Button asChild variant="secondary" className="w-full">
          <Link href="/login">Back to Sign In</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="email">Account email</Label>
        <Input
          id="email"
          type="email"
          placeholder="you@domain.com"
          {...form.register('email')}
        />
        {form.formState.errors.email && (
          <p className="text-xs text-[var(--danger)]">{form.formState.errors.email.message}</p>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
        Send Recovery Link
      </Button>

      <p className="text-center text-xs text-[var(--muted-foreground)]">
        Remembered your password?{' '}
        <Link href="/login" className="text-[var(--primary)] hover:underline font-semibold">
          Sign in
        </Link>
      </p>
    </form>
  );
}
