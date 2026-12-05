'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Check, ChevronDown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CaratsLogo } from '@/components/shared/logo';

const emptySubscribe = () => () => {};

const tiers = [
  {
    name: 'Personal',
    price: '$0',
    period: '/month',
    description: 'Clean everyday task management, calendar view, and smart notes.',
    features: [
      'Tasks with Urgent, High, Medium & Low priorities',
      'Today, Upcoming & Completed focused queues',
      'Calendar time-blocking & project milestones',
      'Smart Notes & Workspace search',
    ],
    cta: 'Get Started Free',
    href: '/signup',
    highlighted: false,
  },
  {
    name: 'CARATS Plus',
    price: '$19',
    period: '/month',
    description: 'Full intelligent workspace combining tasks, AI planning, and document insights.',
    features: [
      'Workspace-aware Gemini AI Assistant',
      'Multi-day goal breakdown & daily planning',
      'Approval-gated task & schedule creation',
      'PDF & TXT Document summaries & Q&A',
      'Light Luxury & Black Cherry Dark themes',
    ],
    cta: 'Start With Plus',
    href: '/signup',
    highlighted: true,
  },
  {
    name: 'Studio',
    price: '$49',
    period: '/month',
    description: 'Designed for founders, creators, and busy operators managing multiple streams.',
    features: [
      'Everything in CARATS Plus',
      'Scheduled daily briefings & deadline alerts',
      'Extended project & analytics tracking',
      'Row-level security & priority support',
    ],
    cta: 'Explore Studio',
    href: '/signup',
    highlighted: false,
  },
];

const faqs = [
  {
    q: 'Who is CARATS built for?',
    a: 'CARATS is built for everyone—students organizing study plans, professionals managing deliverables, creators balancing launches, and anyone who wants calm control over everyday tasks.',
  },
  {
    q: 'Does the AI assistant modify my tasks without asking?',
    a: 'Never. Whenever CARATS AI proposes new tasks, schedule blocks, or project milestones, you see a clear preview card with Approve, Edit, and Dismiss controls before anything saves.',
  },
  {
    q: 'Can I switch between Light and Dark mode?',
    a: 'Yes. CARATS opens in Warm Ivory Light Luxury by default and lets you toggle seamlessly into Black Cherry Dark Mode anytime from the sidebar or Settings.',
  },
  {
    q: 'How is my workspace data kept private?',
    a: 'Your account is authenticated via Supabase (email/password or Google OAuth) and protected with PostgreSQL Row-Level Security so only you can read or modify your records.',
  },
];

export function PricingFaqFooter() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const currentYear = useSyncExternalStore(
    emptySubscribe,
    () => String(new Date().getFullYear()),
    () => '2026'
  );

  return (
    <>
      {/* Plans */}
      <section
        id="pricing"
        className="border-t border-[var(--border)] bg-[var(--surface-2)]/70 py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center space-y-3 mb-12">
            <Badge variant="default">Flexible Plans</Badge>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--foreground)] sm:text-4xl">
              Elegance and structure for every stage
            </h2>
            <p className="text-sm text-[var(--muted-foreground)]">
              Start organizing for free, then unlock automated briefings and extended AI workflows
              as your ambitions grow.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {tiers.map((tier) => (
              <div
                key={tier.name}
                className={`rounded-2xl border p-6 flex flex-col justify-between transition-shadow ${
                  tier.highlighted
                    ? 'border-[var(--primary)]/45 bg-[var(--card)] shadow-[0_24px_60px_-28px_rgba(84,19,38,0.3)] ring-1 ring-[var(--primary)]/15'
                    : 'border-[var(--border)] bg-[var(--card)]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-xl font-semibold text-[var(--foreground)]">
                      {tier.name}
                    </h3>
                    {tier.highlighted && <Badge variant="gold">Recommended</Badge>}
                  </div>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="font-display text-4xl font-semibold text-[var(--foreground)] tabular-nums">
                      {tier.price}
                    </span>
                    <span className="text-xs text-[var(--muted-foreground)]">{tier.period}</span>
                  </div>
                  <p className="mt-2 text-xs text-[var(--muted-foreground)] leading-relaxed">
                    {tier.description}
                  </p>

                  <ul className="mt-6 space-y-2.5">
                    {tier.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-2 text-xs text-[var(--foreground)]/90"
                      >
                        <Check className="h-3.5 w-3.5 text-[var(--primary)] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Button
                  asChild
                  variant={tier.highlighted ? 'default' : 'outline'}
                  className="mt-8 w-full"
                >
                  <Link href={tier.href}>{tier.cta}</Link>
                </Button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center space-y-3 mb-10">
          <Badge variant="neutral">FAQ</Badge>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--foreground)]">
            Questions, answered clearly
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]/45 cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[var(--muted-foreground)] transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs text-[var(--muted-foreground)] leading-relaxed border-t border-[var(--border)] pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Luxury Black Cherry Footer */}
      <footer className="border-t border-[#3E1C28] bg-[#260D17] text-[#F8F3EF]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <CaratsLogo href="/" variant="light" />
            <p className="text-xs text-[#E9D8D5]/75">
              One intelligent workspace. Your entire life, under control.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#E9D8D5]/80">
            <Link href="/dashboard" className="hover:text-[#F8F3EF] transition-colors">
              Workspace
            </Link>
            <Link href="/login" className="hover:text-[#F8F3EF] transition-colors">
              Sign In
            </Link>
            <Link href="/signup" className="hover:text-[#F8F3EF] transition-colors">
              Get Started
            </Link>
            <Link href="/privacy" className="hover:text-[#F8F3EF] transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-[#F8F3EF] transition-colors">
              Terms of Service
            </Link>
            <span className="text-[#E9D8D5]/50">© {currentYear} CARATS</span>
          </div>
        </div>
      </footer>
    </>
  );
}
