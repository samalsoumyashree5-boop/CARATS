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
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className="relative mx-auto mt-14 max-w-6xl"
    >
      {/* Subtle aura */}
      <div
        className="pointer-events-none absolute -inset-x-8 -top-10 h-64 rounded-full bg-gradient-to-r from-blue-600/20 via-violet-600/20 to-cyan-500/20 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative overflow-hidden rounded-2xl border border-white/12 bg-[#0a0d14]/95 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.9)]">
        {/* Window bar */}
        <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#0d111a] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
            <span className="ml-3 rounded-md bg-white/[0.04] px-2.5 py-0.5 font-mono text-[11px] text-zinc-400">
              carats.app/dashboard
            </span>
          </div>
          <Badge variant="cyan">
            <Sparkles className="h-3 w-3" />
            Interactive Workspace Preview
          </Badge>
        </div>

        {/* Mock workspace layout */}
        <div className="grid lg:grid-cols-12">
          {/* Mini sidebar */}
          <div className="hidden lg:flex lg:col-span-2 flex-col justify-between border-r border-white/[0.06] bg-[#080a10] p-4">
            <div className="space-y-1.5 text-xs">
              {[
                { label: 'Overview', active: true },
                { label: 'My Tasks', active: false },
                { label: 'AI Assistant', active: false },
                { label: 'Calendar', active: false },
                { label: 'Projects', active: false },
                { label: 'Smart Notes', active: false },
                { label: 'Documents', active: false },
                { label: 'Analytics', active: false },
                { label: 'Automations', active: false },
              ].map((item) => (
                <div
                  key={item.label}
                  className={`rounded-lg px-2.5 py-1.5 font-medium ${
                    item.active
                      ? 'bg-blue-500/15 text-blue-300 border border-blue-500/25'
                      : 'text-zinc-500'
                  }`}
                >
                  {item.label}
                </div>
              ))}
            </div>
            <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-2.5">
              <p className="text-[11px] font-medium text-zinc-200">Pro Operations</p>
              <p className="text-[10px] text-zinc-500">Gemini Tool Layer Active</p>
            </div>
          </div>

          {/* Center workspace content */}
          <div className="lg:col-span-6 p-5 sm:p-6 space-y-5 border-b lg:border-b-0 lg:border-r border-white/[0.06]">
            {/* Briefing card */}
            <div className="rounded-xl border border-blue-500/20 bg-gradient-to-br from-blue-500/[0.08] via-violet-500/[0.05] to-transparent p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Your AI Daily Briefing
                </span>
                <span className="text-[11px] text-zinc-400">Live Operations Sync</span>
              </div>
              <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
                Good morning! You have 5 tasks scheduled today. Your{' '}
                <span className="text-white font-medium">distributed database architecture</span>{' '}
                milestone is your highest priority with a deadline in 48 hours. Two open afternoon
                blocks are clear for deep work.
              </p>
            </div>

            {/* KPI row */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Focus Score', value: '91%', sub: '+8% vs last wk' },
                { label: 'Today Queue', value: '5 tasks', sub: '3h 45m est.' },
                { label: 'Projects Active', value: '4', sub: '1 deadline soon' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3"
                >
                  <p className="text-[11px] text-zinc-400">{stat.label}</p>
                  <p className="mt-1 text-lg font-semibold text-white tabular-nums">{stat.value}</p>
                  <p className="text-[10px] text-cyan-400">{stat.sub}</p>
                </div>
              ))}
            </div>

            {/* Task rows */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span className="font-medium text-zinc-200">Priority Execution Queue</span>
                <span>Kanban · List · Calendar</span>
              </div>
              {[
                {
                  title: 'Finalize Distributed Systems Schema & RLS Policies',
                  tag: 'Critical',
                  time: '90m',
                  done: false,
                },
                {
                  title: 'Review Q4 Product Roadmap PDF & Extract Deadlines',
                  tag: 'High',
                  time: '45m',
                  done: false,
                },
                {
                  title: 'Morning System Design Sprint',
                  tag: 'Completed',
                  time: '60m',
                  done: true,
                },
              ].map((t) => (
                <div
                  key={t.title}
                  className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        t.done ? 'text-emerald-400' : 'text-zinc-600'
                      }`}
                    />
                    <span
                      className={`truncate ${
                        t.done ? 'line-through text-zinc-500' : 'text-zinc-200'
                      }`}
                    >
                      {t.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    <span className="text-[10px] text-zinc-400 font-mono">{t.time}</span>
                    <Badge
                      variant={
                        t.tag === 'Critical'
                          ? 'red'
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
          <div className="lg:col-span-4 p-5 sm:p-6 bg-[#080b11] flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-500/20 text-violet-300 border border-violet-500/30">
                  <Bot className="h-3.5 w-3.5" />
                </div>
                AI Operations Assistant
              </div>

              <div className="rounded-xl bg-white/[0.05] px-3.5 py-2.5 text-xs text-zinc-200 ml-6">
                &ldquo;Schedule 2 hours for DSA preparation tomorrow evening without overlapping
                my team sync.&rdquo;
              </div>

              <div className="rounded-xl border border-violet-500/25 bg-violet-500/[0.06] p-3.5 space-y-3">
                <p className="text-xs text-zinc-200 leading-relaxed">
                  I found an open 2-hour window tomorrow from 6:30 PM to 8:30 PM after your sync.
                  Would you like me to add it to your calendar?
                </p>

                <div className="rounded-lg border border-white/10 bg-[#0b0e16] p-2.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-cyan-300">
                    <CalendarClock className="h-3.5 w-3.5" />
                    Proposed Calendar Block
                  </div>
                  <p className="text-xs font-medium text-white">DSA Deep Study Session</p>
                  <p className="text-[11px] text-zinc-400 flex items-center gap-1">
                    <Clock className="h-3 w-3" /> Tomorrow · 6:30 PM – 8:30 PM
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-medium text-white">
                    <Check className="h-3 w-3" /> Confirm
                  </span>
                  <span className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1.5 text-[11px] text-zinc-300">
                    <Pencil className="h-3 w-3" /> Edit
                  </span>
                  <span className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-zinc-400">
                    <X className="h-3 w-3" /> Cancel
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/[0.06] text-[11px] text-zinc-400">
              <div className="flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-cyan-400" />
                PDF Intelligence
              </div>
              <div className="flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-violet-400" />
                Zero-Conflict Plans
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
