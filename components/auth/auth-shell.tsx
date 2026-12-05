import Link from 'next/link';
import { ArrowLeft, ShieldCheck, Sparkles } from 'lucide-react';
import { CaratsLogo } from '@/components/shared/logo';
import { ConfigRequiredScreen } from '@/components/shared/config-required';

interface AuthShellProps {
  title: string;
  subtitle: string;
  supabaseConfigured: boolean;
  geminiConfigured: boolean;
  children: React.ReactNode;
}

export function AuthShell({
  title,
  subtitle,
  supabaseConfigured,
  geminiConfigured,
  children,
}: AuthShellProps) {
  return (
    <div className="min-h-screen bg-[#06070a] text-zinc-100 grid lg:grid-cols-2">
      {/* Left Narrative Column */}
      <div className="hidden lg:flex flex-col justify-between border-r border-white/[0.06] bg-[#080a10] p-10 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-blue-600/15 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-violet-600/15 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between">
          <CaratsLogo href="/" />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to overview
          </Link>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs text-blue-300">
            <Sparkles className="h-3.5 w-3.5" />
            Personal AI Operations Manager
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-white leading-tight">
            One intelligent workspace. Your entire life, under control.
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            CARATS coordinates tasks, time-blocked schedules, projects, knowledge notes, and
            document intelligence through an approval-gated AI command layer.
          </p>

          <div className="space-y-3 pt-2">
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-white mb-1">
                <ShieldCheck className="h-4 w-4 text-cyan-400" />
                Approval-Gated AI Execution
              </div>
              <p className="text-xs text-zinc-400">
                CARATS proposes structured schedule blocks, task breakdowns, and updates—never
                modifying your data without explicit confirmation.
              </p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-zinc-500">
          Row-level security enforced via Supabase PostgreSQL · Credentials kept strictly server-side
        </p>
      </div>

      {/* Right Form Column */}
      <div className="flex flex-col justify-center px-6 py-12 sm:px-10">
        <div className="mx-auto w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center justify-between">
            <CaratsLogo href="/" />
            <Link href="/" className="text-xs text-zinc-400 hover:text-white">
              Home
            </Link>
          </div>

          {!supabaseConfigured ? (
            <ConfigRequiredScreen
              compact
              title="Connect Supabase to Enable Auth"
              description="Authentication requires NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to be configured in your environment."
              supabaseConfigured={supabaseConfigured}
              geminiConfigured={geminiConfigured}
            />
          ) : (
            <div className="rounded-2xl border border-white/[0.08] bg-[#0b0e15] p-6 sm:p-8 shadow-2xl space-y-6">
              <div className="space-y-1.5">
                <h2 className="text-xl font-semibold tracking-tight text-white">{title}</h2>
                <p className="text-xs text-zinc-400">{subtitle}</p>
              </div>
              {children}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
