'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('CARATS application error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex items-center justify-center px-6 py-12">
      <div className="max-w-md w-full rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 text-center space-y-5 shadow-[0_24px_60px_-28px_rgba(38,13,23,0.18)]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--danger)]/25 bg-[var(--danger)]/10 text-[var(--danger)]">
          <AlertCircle className="h-6 w-6" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-semibold text-[var(--foreground)]">
            Something interrupted CARATS
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
            An unexpected error occurred while rendering this view. Try refreshing or returning to
            your workspace overview.
          </p>
        </div>
        <div className="flex items-center justify-center gap-2.5 pt-1">
          <Button type="button" onClick={reset}>
            <RefreshCw className="h-3.5 w-3.5" />
            Try Again
          </Button>
          <Button asChild variant="outline">
            <Link href="/">Back Home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
