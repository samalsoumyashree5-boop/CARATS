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
  description = 'CARATS requires active Supabase and Google Gemini credentials before authenticating users or executing live AI operations.',
  supabaseConfigured,
  geminiConfigured,
  compact = false,
}: ConfigRequiredProps) {
  const body = (
    <Card className="w-full max-w-2xl border-amber-500/20 bg-[#0b0e16]/95">
      <CardHeader className="space-y-3">
        <div className="flex items-center justify-between">
          <Badge variant="amber">
            <AlertTriangle className="h-3 w-3" />
            Configuration Check
          </Badge>
          {!compact && <CaratsLogo />}
        </div>
        <CardTitle className="text-xl text-white">{title}</CardTitle>
        <CardDescription className="text-sm text-zinc-400">{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3.5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-zinc-200">Supabase Auth & PostgreSQL</span>
              {supabaseConfigured ? (
                <Badge variant="emerald">
                  <CheckCircle2 className="h-3 w-3" /> Connected
                </Badge>
              ) : (
                <Badge variant="red">Missing Keys</Badge>
              )}
            </div>
            <p className="text-[11px] text-zinc-500 font-mono">
              NEXT_PUBLIC_SUPABASE_URL
              <br />
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </p>
          </div>
          <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3.5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-zinc-200">Google Gemini AI</span>
              {geminiConfigured ? (
                <Badge variant="emerald">
                  <CheckCircle2 className="h-3 w-3" /> Connected
                </Badge>
              ) : (
                <Badge variant="amber">Not Set</Badge>
              )}
            </div>
            <p className="text-[11px] text-zinc-500 font-mono">
              GEMINI_API_KEY
              <br />
              (server-only credential)
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#07090e] p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-zinc-300">
            <Terminal className="h-3.5 w-3.5 text-cyan-400" />
            Quick Setup Steps
          </div>
          <ol className="list-decimal list-inside space-y-1.5 text-xs text-zinc-400">
            <li>
              Copy <code className="text-zinc-200">.env.example</code> to{' '}
              <code className="text-zinc-200">.env.local</code> (or set Environment Variables in Vercel).
            </li>
            <li>
              Run the SQL migrations in <code className="text-zinc-200">supabase/migrations/</code> inside your Supabase SQL Editor.
            </li>
            <li>
              Restart <code className="text-zinc-200">npm run dev</code> after saving your credentials.
            </li>
          </ol>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button asChild variant="secondary" size="sm">
            <Link href="/">
              <KeyRound className="h-3.5 w-3.5" />
              Return to Landing Page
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
