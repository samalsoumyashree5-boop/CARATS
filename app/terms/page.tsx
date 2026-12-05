import Link from 'next/link';
import { ArrowLeft, FileCheck2 } from 'lucide-react';
import { CaratsLogo } from '@/components/shared/logo';

export const metadata = {
  title: 'Terms of Service — CARATS',
  description: 'Terms governing use of the CARATS intelligent productivity workspace.',
};

export default function TermsOfServicePage() {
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
            <FileCheck2 className="h-3.5 w-3.5" />
            Workspace Terms
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--foreground)]">
            CARATS Terms of Service
          </h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            Last updated: December 2026 · CARATS Intelligent Workspace
          </p>
        </div>

        <section className="space-y-3 text-sm leading-relaxed text-[var(--muted-foreground)]">
          <h2 className="font-display text-xl font-semibold text-[var(--foreground)]">
            1. Acceptance of Terms
          </h2>
          <p>
            By accessing or using CARATS, you agree to be bound by these Terms of Service and our
            Privacy Policy. CARATS provides intelligent task organization, scheduling, project
            planning, and AI-assisted productivity tools for personal and professional use.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-[var(--muted-foreground)]">
          <h2 className="font-display text-xl font-semibold text-[var(--foreground)]">
            2. User Accounts &amp; Responsibilities
          </h2>
          <p>
            You are responsible for safeguarding your login credentials and for any content you
            create or upload in your CARATS workspace. You retain full ownership of your tasks,
            notes, calendar schedules, and documents.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-[var(--muted-foreground)]">
          <h2 className="font-display text-xl font-semibold text-[var(--foreground)]">
            3. AI Suggestions &amp; Approval Control
          </h2>
          <p>
            CARATS AI features generate planning suggestions, schedules, and task breakdowns to help
            you stay organized. AI outputs may occasionally require review; CARATS provides preview
            and approval controls so you can verify or adjust suggestions before saving changes.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-[var(--muted-foreground)]">
          <h2 className="font-display text-xl font-semibold text-[var(--foreground)]">
            4. Service Availability
          </h2>
          <p>
            We strive to keep CARATS responsive and dependable. Features backed by external AI
            providers depend on configured API availability and usage quotas.
          </p>
        </section>

        <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--muted-foreground)]">
          <span>Your workspace remains under your control.</span>
          <Link href="/privacy" className="font-medium text-[var(--primary)] hover:underline">
            Read Privacy Policy →
          </Link>
        </div>
      </main>
    </div>
  );
}
