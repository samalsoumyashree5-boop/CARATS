'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function DashboardErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('CARATS dashboard error:', error);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg py-16">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 text-center space-y-5 shadow-sm">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--danger)]/25 bg-[var(--danger)]/10 text-[var(--danger)]">
          <AlertCircle className="h-5 w-5" />
        </div>
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-semibold text-[var(--foreground)]">
            Unable to load workspace view
          </h2>
          <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
            There was a temporary issue loading this section. Your data remains safe.
          </p>
        </div>
        <div className="flex items-center justify-center gap-2.5">
          <Button type="button" onClick={reset}>
            <RefreshCw className="h-3.5 w-3.5" />
            Retry View
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard">Go to Overview</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
