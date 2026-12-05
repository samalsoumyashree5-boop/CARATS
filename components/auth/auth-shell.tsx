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
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] grid lg:grid-cols-2">
      {/* Left Narrative Column — Black Cherry & Deep Wine Luxury Panel */}
      <div className="hidden lg:flex flex-col justify-between border-r border-[#3E1C28] bg-[#260D17] text-[#F8F3EF] p-10 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-28 -left-24 h-96 w-96 rounded-full bg-[#821E3B]/30 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-[#B66A7C]/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between">
          <CaratsLogo href="/" variant="light" />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#E9D8D5]/80 hover:text-[#F8F3EF] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to overview
          </Link>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#C6A36B]/35 bg-[#541326]/60 px-3.5 py-1 text-xs font-medium text-[#E9D8D5]">
            <Sparkles className="h-3.5 w-3.5 text-[#C6A36B]" />
            Intelligent Personal Workspace
          </div>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-[#F8F3EF] leading-[1.15]">
            Your life. Your goals. Your command.
          </h1>
          <p className="text-sm text-[#E9D8D5]/80 leading-relaxed">
            CARATS brings your tasks, daily planning, and AI assistant together inside one calm,
            decisive workspace built for clarity and momentum.
          </p>

          <div className="space-y-3 pt-2">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#F8F3EF] mb-1">
                <ShieldCheck className="h-4 w-4 text-[#C6A36B]" />
                Approval-Gated AI Assistance
              </div>
              <p className="text-xs text-[#E9D8D5]/75 leading-relaxed">
                Preview, adjust, and approve AI-suggested tasks and schedules before anything
                changes in your workspace.
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-[#E9D8D5]/60">
          <span>Protected with Row-Level Security</span>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-[#F8F3EF] transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-[#F8F3EF] transition-colors">
              Terms
            </Link>
          </div>
        </div>
      </div>

      {/* Right Form Column — Warm Ivory Canvas */}
      <div className="flex flex-col justify-center px-6 py-12 sm:px-10">
        <div className="mx-auto w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center justify-between">
            <CaratsLogo href="/" />
            <Link
              href="/"
              className="text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            >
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
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 sm:p-8 shadow-[0_24px_60px_-28px_rgba(38,13,23,0.18)] space-y-6">
              <div className="space-y-1.5">
                <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--foreground)]">
                  {title}
                </h2>
                <p className="text-xs text-[var(--muted-foreground)]">{subtitle}</p>
              </div>
              {children}
            </div>
          )}

          <div className="flex items-center justify-center gap-4 text-[11px] text-[var(--muted-foreground)]">
            <Link href="/privacy" className="hover:text-[var(--foreground)] transition-colors">
              Privacy Policy
            </Link>
            <span>·</span>
            <Link href="/terms" className="hover:text-[var(--foreground)] transition-colors">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
