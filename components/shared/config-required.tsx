import Link from 'next/link';
import { AlertTriangle, CheckCircle2, KeyRound, Terminal } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CaratsLogo } from '@/components/shared/logo';

interface ConfigRequiredProps {
  title?: string;
  description?: string;
  supabaseConfigured: boolean;
  geminiConfigured: boolean;
  compact?: boolean;
}

export function ConfigRequiredScreen({
  title = 'Environment Configuration Required',
  description = 'CARATS requires active Supabase and Google Gemini credentials before authenticating users or running AI assistance.',
  supabaseConfigured,
  geminiConfigured,
  compact = false,
}: ConfigRequiredProps) {
  const body = (
    <Card className="w-full max-w-2xl border-[#821E3B]/25">
      <CardHeader className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <Badge variant="amber">
            <AlertTriangle className="h-3 w-3" />
            Configuration Check
          </Badge>
          {!compact && <CaratsLogo />}
        </div>
        <CardTitle className="font-display text-2xl text-[var(--text-primary)]">{title}</CardTitle>
        <CardDescription className="text-sm">{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-[var(--text-primary)]">
                Supabase Auth & PostgreSQL
              </span>
              {supabaseConfigured ? (
                <Badge variant="emerald">
                  <CheckCircle2 className="h-3 w-3" /> Connected
                </Badge>
              ) : (
                <Badge variant="red">Missing Keys</Badge>
              )}
            </div>
            <p className="text-[11px] text-[var(--text-muted)] font-mono">
              NEXT_PUBLIC_SUPABASE_URL
              <br />
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-[var(--text-primary)]">
                Google Gemini AI
              </span>
              {geminiConfigured ? (
                <Badge variant="emerald">
                  <CheckCircle2 className="h-3 w-3" /> Connected
                </Badge>
              ) : (
                <Badge variant="amber">Not Set</Badge>
              )}
            </div>
            <p className="text-[11px] text-[var(--text-muted)] font-mono">
              GEMINI_API_KEY
              <br />
              GEMINI_MODEL=gemini-3.8-flash
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
            <Terminal className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Quick Setup Steps
          </div>
          <ol className="list-decimal list-inside space-y-1.5 text-xs text-[var(--text-secondary)]">
            <li>
              Copy <code className="font-mono text-[var(--text-primary)]">.env.example</code> to{' '}
              <code className="font-mono text-[var(--text-primary)]">.env.local</code> (or set
              Environment Variables in Vercel).
            </li>
            <li>
              Run the SQL migrations in{' '}
              <code className="font-mono text-[var(--text-primary)]">supabase/migrations/</code>{' '}
              inside your Supabase SQL Editor.
            </li>
            <li>
              Restart <code className="font-mono text-[var(--text-primary)]">npm run dev</code> after
              saving your credentials.
            </li>
          </ol>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button asChild variant="secondary" size="sm">
            <Link href="/">
              <KeyRound className="h-3.5 w-3.5" />
              Return to Home
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/settings">Open Settings Diagnostics</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  if (compact) return body;

  return (
    <div className="min-h-screen flex items-center justify-center p-6 carats-grid-bg">
      {body}
    </div>
  );
}
