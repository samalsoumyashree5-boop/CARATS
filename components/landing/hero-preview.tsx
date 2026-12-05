'use client';

import { motion } from 'framer-motion';
import {
  Bot,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Layers,
  Pencil,
  Sparkles,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export function HeroProductPreview() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: 'easeOut' }}
      className="relative mx-auto mt-14 max-w-6xl"
    >
      {/* Warm luxury aura */}
      <div
        className="pointer-events-none absolute -inset-x-8 -top-10 h-64 rounded-full bg-gradient-to-r from-[#541326]/14 via-[#821E3B]/12 to-[#C6A36B]/14 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-[0_30px_90px_-30px_rgba(38,13,23,0.22)]">
        {/* Window bar */}
        <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-2)] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#B66A7C]/45" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#C6A36B]/55" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#541326]/55" />
            <span className="ml-3 rounded-lg border border-[var(--border)] bg-[var(--surface-1)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--muted-foreground)]">
              carats.workspace/dashboard
            </span>
          </div>
          <Badge variant="gold">
            <Sparkles className="h-3 w-3" />
            Workspace Preview
          </Badge>
        </div>

        {/* Workspace layout */}
        <div className="grid lg:grid-cols-12 text-left">
          {/* Mini Deep Wine Sidebar */}
          <div className="hidden lg:flex lg:col-span-2 flex-col justify-between bg-[#260D17] text-[#F8F3EF] p-4 border-r border-[#3E1C28]">
            <div className="space-y-1.5 text-xs">
              {[
                { label: 'Overview', active: true },
                { label: 'My Tasks', active: false },
                { label: 'AI Assistant', active: false },
                { label: 'Calendar', active: false },
                { label: 'Projects', active: false },
                { label: 'Settings', active: false },
              ].map((item) => (
                <div
                  key={item.label}
                  className={`rounded-xl px-2.5 py-1.5 font-medium ${
                    item.active
                      ? 'bg-[#821E3B] text-[#F8F3EF] shadow-sm'
                      : 'text-[#E9D8D5]/70'
                  }`}
                >
                  {item.label}
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.05] p-2.5">
              <p className="text-[11px] font-medium text-[#F8F3EF]">CARATS Workspace</p>
              <p className="text-[10px] text-[#E9D8D5]/65">AI Assistant Ready</p>
            </div>
          </div>

          {/* Center workspace content */}
          <div className="lg:col-span-6 p-5 sm:p-6 space-y-5 border-b lg:border-b-0 lg:border-r border-[var(--border)] bg-[var(--surface-1)]">
            {/* Briefing card */}
            <div className="rounded-2xl border border-[#821E3B]/20 bg-gradient-to-br from-[#E9D8D5]/45 via-[#F8F3EF] to-[#FAF6F4] p-4 dark:from-[#541326]/35 dark:via-[#30232A] dark:to-[#260D17]">
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Daily Executive Briefing
                </span>
                <span className="text-[11px] text-[var(--muted-foreground)]">Today&apos;s Focus</span>
              </div>
              <p className="text-xs sm:text-sm text-[var(--foreground)] leading-relaxed">
                Good morning. You have 4 focused priorities today. Your{' '}
                <span className="font-semibold text-[var(--primary)]">
                  Q4 launch strategy review
                </span>{' '}
                is marked Urgent, with two open afternoon windows ideal for uninterrupted execution.
              </p>
            </div>

            {/* KPI row */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Today Queue', value: '4 tasks', sub: '2h 45m planned' },
                { label: 'Completed', value: '12', sub: 'This week' },
                { label: 'Upcoming', value: '3', sub: 'Next 7 days' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3"
                >
                  <p className="text-[11px] text-[var(--muted-foreground)]">{stat.label}</p>
                  <p className="mt-1 font-display text-xl font-semibold text-[var(--foreground)] tabular-nums">
                    {stat.value}
                  </p>
                  <p className="text-[10px] text-[var(--primary)]">{stat.sub}</p>
                </div>
              ))}
            </div>

            {/* Task rows */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[var(--muted-foreground)]">
                <span className="font-semibold text-[var(--foreground)]">Priority Queue</span>
                <span>Urgent · High · Medium · Low</span>
              </div>
              {[
                {
                  title: 'Finalize Q4 Launch Strategy Deck & KPIs',
                  tag: 'Urgent',
                  time: '90m',
                  done: false,
                },
                {
                  title: 'Review Client Onboarding Checklist & Schedule',
                  tag: 'High',
                  time: '45m',
                  done: false,
                },
                {
                  title: 'Morning Inbox Triage & Daily Reset',
                  tag: 'Done',
                  time: '30m',
                  done: true,
                },
              ].map((t) => (
                <div
                  key={t.title}
                  className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        t.done ? 'text-[var(--success)]' : 'text-[var(--muted-foreground)]/55'
                      }`}
                    />
                    <span
                      className={`truncate ${
                        t.done
                          ? 'line-through text-[var(--muted-foreground)]'
                          : 'text-[var(--foreground)] font-medium'
                      }`}
                    >
                      {t.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    <span className="text-[10px] text-[var(--muted-foreground)] font-mono">
                      {t.time}
                    </span>
                    <Badge
                      variant={
                        t.tag === 'Urgent'
                          ? 'urgent'
                          : t.tag === 'High'
                            ? 'amber'
                            : 'emerald'
                      }
                    >
                      {t.tag}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right AI Assistant Approval Panel */}
          <div className="lg:col-span-4 p-5 sm:p-6 bg-[var(--surface-2)] flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--foreground)]">
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--primary)]/12 text-[var(--primary)] border border-[var(--primary)]/20">
                  <Bot className="h-3.5 w-3.5" />
                </div>
                CARATS AI Assistant
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-1)] px-3.5 py-2.5 text-xs text-[var(--foreground)] ml-6">
                &ldquo;Break down my product launch into tasks and block focused prep time.&rdquo;
              </div>

              <div className="rounded-2xl border border-[var(--primary)]/20 bg-[var(--surface-1)] p-3.5 space-y-3 shadow-sm">
                <p className="text-xs text-[var(--foreground)] leading-relaxed">
                  I prepared a 90-minute focus block for tomorrow morning right before your review.
                  Approve to add it to your schedule.
                </p>

                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--primary)]">
                    <CalendarClock className="h-3.5 w-3.5" />
                    Proposed Focus Session
                  </div>
                  <p className="text-xs font-semibold text-[var(--foreground)]">
                    Q4 Launch Readiness Sprint
                  </p>
                  <p className="text-[11px] text-[var(--muted-foreground)] flex items-center gap-1">
                    <Clock className="h-3 w-3" /> Tomorrow · 9:30 AM – 11:00 AM
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[var(--primary)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--primary-foreground)]">
                    <Check className="h-3 w-3" /> Approve
                  </span>
                  <span className="inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-[11px] text-[var(--foreground)]">
                    <Pencil className="h-3 w-3" /> Edit
                  </span>
                  <span className="inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--border)] px-2.5 py-1.5 text-[11px] text-[var(--muted-foreground)]">
                    <X className="h-3 w-3" /> Dismiss
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border)] text-[11px] text-[var(--muted-foreground)]">
              <div className="flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-[var(--primary)]" />
                Notes &amp; Doc Q&amp;A
              </div>
              <div className="flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-[#C6A36B]" />
                Approval-Gated
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
