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
    name: 'Starter',
    price: '$0',
    period: '/month',
    description: 'Core tasks, calendar, and smart notes for focused solo operators.',
    features: [
      'Unlimited tasks, Kanban & calendar views',
      'Smart Notes with folder organization',
      'Up to 10 AI assistant actions / day',
      'Basic daily schedule overview',
    ],
    cta: 'Start Free',
    href: '/signup',
    highlighted: false,
  },
  {
    name: 'CARATS Pro',
    price: '$19',
    period: '/month',
    description: 'Full Personal AI Operations Manager with document intelligence & automations.',
    features: [
      'Unlimited Gemini AI Operations Assistant',
      'Automated Daily Briefing & Workload Radar',
      'PDF & TXT Document Intelligence + Q&A',
      'Smart time-slot recommendation & conflict detection',
      'Full Recharts productivity analytics suite',
    ],
    cta: 'Launch Pro Workspace',
    href: '/signup',
    highlighted: true,
  },
  {
    name: 'Executive Team',
    price: '$49',
    period: '/month',
    description: 'High-throughput operations workspace for founders, leads, and research groups.',
    features: [
      'Everything in CARATS Pro',
      'Priority Gemini 2.5 reasoning throughput',
      'Custom cron automation thresholds',
      'Dedicated workspace security & audit trail',
    ],
    cta: 'Get Executive Plan',
    href: '/signup',
    highlighted: false,
  },
];

const faqs = [
  {
    q: 'How is CARATS different from a regular chatbot or to-do list?',
    a: 'Chatbots only output text, and to-do lists wait for manual entry. CARATS unifies your persistent PostgreSQL database with Gemini function calling so the AI understands your actual tasks, projects, calendar conflicts, and documents—then proposes structured actions you approve in one click.',
  },
  {
    q: 'Does the AI ever modify or delete my tasks without asking?',
    a: 'Never. Every state-changing tool call (creating tasks, rescheduling deadlines, blocking calendar hours, deleting records) is intercepted as a Proposed Action card with Confirm, Edit, and Cancel controls.',
  },
  {
    q: 'Are my documents and notes private?',
    a: 'Yes. Every table and Supabase Storage bucket enforces strict PostgreSQL Row Level Security (RLS) scoped to your authenticated user ID, and API keys remain strictly server-side.',
  },
  {
    q: 'How do scheduled automations run reliably?',
    a: 'CARATS uses server-side Vercel Cron (and optional Supabase pg_cron) endpoints secured by CRON_SECRET rather than fragile browser timers, running briefings, deadline alerts, and workload checks automatically.',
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
      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center space-y-3 mb-12">
          <Badge variant="default">Transparent Pricing</Badge>
          <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Built for individual clarity and operational scale
          </h2>
          <p className="text-sm text-zinc-400">
            Start free and upgrade when you want automated briefings, document intelligence, and
            unlimited AI coordination.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {tiers.map((tier) => (
            <div
              key={tier.name}
              className={`rounded-2xl border p-6 flex flex-col justify-between ${
                tier.highlighted
                  ? 'border-blue-500/40 bg-gradient-to-b from-blue-500/[0.1] via-[#0d111c] to-[#0a0d14] shadow-[0_0_50px_-18px_rgba(59,130,246,0.55)]'
                  : 'border-white/[0.08] bg-[#0b0e15]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-white">{tier.name}</h3>
                  {tier.highlighted && <Badge variant="cyan">Most Popular</Badge>}
                </div>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-white tabular-nums">{tier.price}</span>
                  <span className="text-xs text-zinc-400">{tier.period}</span>
                </div>
                <p className="mt-2 text-xs text-zinc-400 leading-relaxed">{tier.description}</p>

                <ul className="mt-6 space-y-2.5">
                  {tier.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2 text-xs text-zinc-300">
                      <Check className="h-3.5 w-3.5 text-cyan-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Button
                asChild
                variant={tier.highlighted ? 'default' : 'secondary'}
                className="mt-8 w-full"
              >
                <Link href={tier.href}>{tier.cta}</Link>
              </Button>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center space-y-3 mb-10">
          <Badge variant="neutral">FAQ</Badge>
          <h2 className="text-3xl font-semibold tracking-tight text-white">
            Frequently asked questions
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="rounded-2xl border border-white/[0.08] bg-[#0b0e15] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-medium text-white hover:bg-white/[0.02] cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-zinc-400 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs text-zinc-400 leading-relaxed border-t border-white/[0.05] pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.07] bg-[#050609]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <CaratsLogo href="/" />
            <p className="text-xs text-zinc-400">
              One intelligent workspace. Your entire life, under control.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-zinc-400">
            <Link href="/dashboard" className="hover:text-white transition-colors">
              Dashboard
            </Link>
            <Link href="/login" className="hover:text-white transition-colors">
              Sign In
            </Link>
            <Link href="/signup" className="hover:text-white transition-colors">
              Create Account
            </Link>
            <span className="text-zinc-600">© {currentYear} CARATS AI</span>
          </div>
        </div>
      </footer>
    </>
  );
}
