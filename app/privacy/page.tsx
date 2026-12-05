import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { CaratsLogo } from '@/components/shared/logo';

export const metadata = {
  title: 'Privacy Policy — CARATS',
  description: 'How CARATS handles your account, tasks, calendar, and AI workspace data.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface-1)]/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <CaratsLogo href="/" />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to CARATS
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-8">
        <div className="space-y-3 border-b border-[var(--border)] pb-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--primary)]/20 bg-[var(--primary)]/8 px-3 py-1 text-xs font-medium text-[var(--primary)]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Privacy &amp; Data Protection
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--foreground)]">
            CARATS Privacy Policy
          </h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            Last updated: December 2026 · CARATS Personal Productivity &amp; AI Operations Workspace
          </p>
        </div>

        <section className="space-y-3 text-sm leading-relaxed text-[var(--muted-foreground)]">
          <h2 className="font-display text-xl font-semibold text-[var(--foreground)]">
            1. Information We Collect
          </h2>
          <p>
            When you create an account on CARATS using email/password or Google OAuth, we store your
            account identifier, email address, display name, and optional profile avatar URL so your
            personal workspace can be provisioned and secured.
          </p>
          <p>
            Inside CARATS, you may create tasks, calendar time blocks, projects, notes, and uploaded
            documents. These records belong exclusively to your account and are protected by
            PostgreSQL Row-Level Security (RLS).
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-[var(--muted-foreground)]">
          <h2 className="font-display text-xl font-semibold text-[var(--foreground)]">
            2. How Google OAuth Data Is Used
          </h2>
          <p>
            When you click &ldquo;Continue with Google&rdquo;, CARATS requests only basic sign-in
            identity information (your email address, name, and profile picture) via Supabase Auth.
            We never sell your information, share it with advertisers, or access external Google
            services beyond what is required to authenticate your session.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-[var(--muted-foreground)]">
          <h2 className="font-display text-xl font-semibold text-[var(--foreground)]">
            3. AI Assistant Processing
          </h2>
          <p>
            When you submit prompts to the CARATS AI Assistant, relevant workspace context (such as
            your current tasks, calendar blocks, or notes required to answer your prompt) is sent
            server-side to the configured Google Gemini API to generate responses and proposed
            actions. Proposed changes require your explicit approval before updating your workspace.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-[var(--muted-foreground)]">
          <h2 className="font-display text-xl font-semibold text-[var(--foreground)]">
            4. Security, Retention &amp; Control
          </h2>
          <p>
            All API keys (including Gemini credentials) are stored strictly on the server and never
            exposed to client browsers. You can edit your profile information or remove tasks,
            notes, events, projects, and documents directly from your CARATS workspace at any time.
          </p>
        </section>

        <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--muted-foreground)]">
          <span>Questions about privacy? Review your workspace settings anytime.</span>
          <Link href="/terms" className="font-medium text-[var(--primary)] hover:underline">
            Read Terms of Service →
          </Link>
        </div>
      </main>
    </div>
  );
}
