'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';

interface GoogleAuthButtonProps {
  disabled?: boolean;
  onLoadingChange?: (loading: boolean) => void;
  onError?: (message: string | null) => void;
}

export function GoogleAuthButton({
  disabled = false,
  onLoadingChange,
  onError,
}: GoogleAuthButtonProps) {
  const [loading, setLoading] = useState(false);

  async function handleGoogleSignIn() {
    if (loading || disabled) return;
    setLoading(true);
    onLoadingChange?.(true);
    onError?.(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback`;

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            access_type: 'offline',
            prompt: 'select_account',
          },
        },
      });

      if (error) {
        const message = error.message || 'Unable to connect to Google authentication.';
        onError?.(message);
        toast.error(message);
        setLoading(false);
        onLoadingChange?.(false);
        return;
      }

      if (!data?.url) {
        const fallback = 'Google sign-in did not return an authorization URL.';
        onError?.(fallback);
        toast.error(fallback);
        setLoading(false);
        onLoadingChange?.(false);
      }
      // Browser navigates to Google OAuth consent screen via Supabase SDK when data.url is present.
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unexpected error starting Google sign-in.';
      onError?.(message);
      toast.error(message);
      setLoading(false);
      onLoadingChange?.(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      onClick={handleGoogleSignIn}
      disabled={loading || disabled}
      className="w-full h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-1)] hover:bg-[var(--secondary)] text-[var(--foreground)] font-medium shadow-sm"
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin text-[var(--primary)]" />
      ) : (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            fill="#EA4335"
          />
        </svg>
      )}
      <span>{loading ? 'Redirecting to Google...' : 'Continue with Google'}</span>
    </Button>
  );
}
