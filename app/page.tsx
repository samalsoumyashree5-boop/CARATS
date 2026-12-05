import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  Bot,
  CalendarClock,
  CheckSquare,
  Clock,
  FileText,
  FolderKanban,
  NotebookPen,
  ShieldCheck,
  Sparkles,
  Workflow,
  Zap,
} from 'lucide-react';
import { LandingNavbar } from '@/components/landing/navbar';
import { HeroProductPreview } from '@/components/landing/hero-preview';
import { CapabilitiesShowcase } from '@/components/landing/capabilities-showcase';
import { PricingFaqFooter } from '@/components/landing/pricing-faq';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const workflowSteps = [
  {
    step: '01',
    title: 'Centralize Your Operations',
    description:
      'Capture tasks, project deadlines, calendar blocks, smart notes, and PDFs inside one unified workspace backed by PostgreSQL.',
  },
  {
    step: '02',
    title: 'Coordinate via Natural Language',
    description:
      'Ask CARATS AI to plan your day, detect schedule conflicts, break down projects, or rebalance an overloaded queue.',
  },
  {
    step: '03',
    title: 'Approve & Execute Safely',
    description:
      'Review every AI-proposed task, time block, or plan with Confirm, Edit, and Cancel controls before writing to your workspace.',
  },
];

const featureCards = [
  {
    icon: Sparkles,
    title: 'AI Daily Briefing',
    description:
      'Morning executive synthesis prioritizing today’s commitments, critical deadlines, and focus windows from real workspace data.',
  },
  {
    icon: Bot,
    title: 'Operations Command Assistant',
    description:
      'Gemini-powered assistant using structured tool declarations to inspect your workspace and propose multi-step schedules.',
  },
  {
    icon: CheckSquare,
    title: 'Kanban, List & Calendar Tasks',
    description:
      'Drag-and-drop workflow boards, priority filters, subtasks, and AI auto-categorization with duration estimation.',
  },
  {
    icon: CalendarClock,
    title: 'Conflict-Aware Smart Calendar',
    description:
      'Monthly, weekly, and daily time-blocking with automatic overlap detection and AI slot recommendations.',
  },
  {
    icon: FolderKanban,
    title: 'Project Milestones & Risk Radar',
    description:
      'Track project completion progress, generate milestone roadmaps, and catch delayed deliverables early.',
  },
  {
    icon: NotebookPen,
    title: 'Smart Knowledge Base',
    description:
      'Organize notes in folders and tags, summarize notes automatically, extract action items, and query your notes with AI.',
  },
  {
    icon: FileText,
    title: 'Document Intelligence',
    description:
      'Upload PDF or TXT files for instant text extraction, executive summaries, deadline detection, and grounded Q&A.',
  },
  {
    icon: Workflow,
    title: 'Backend Smart Automations',
    description:
      'Scheduled morning briefings, deadline alerts, overdue escalations, and workload advisors powered by Vercel Cron.',
  },
];

const benefits = [
  {
    icon: Clock,
    metric: '4.5 hrs/wk',
    label: 'Saved on manual planning & rescheduling',
  },
  {
    icon: ShieldCheck,
    metric: '100% RLS',
    label: 'Row-level data isolation & approval-gated AI',
  },
  {
    icon: BarChart3,
    metric: 'Real-Time',
    label: 'Velocity, category focus & overdue analytics',
  },
  {
    icon: Zap,
    metric: '1 Workspace',
    label: 'Tasks, calendar, notes & documents connected',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#06070a] text-zinc-100">
      <LandingNavbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden carats-grid-bg">
        <div
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-[420px] w-[780px] rounded-full bg-gradient-to-b from-blue-600/20 via-violet-600/12 to-transparent blur-3xl"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-7xl px-4 pt-20 pb-20 sm:px-6 lg:px-8 lg:pt-28">
          <div className="mx-auto max-w-3xl text-center space-y-6">
            <Badge variant="default" className="px-3 py-1 text-xs">
              <Sparkles className="h-3.5 w-3.5" />
              CARATS — Personal AI Operations Manager
            </Badge>

            <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.08]">
              Your life has a lot going on. Let AI handle the coordination.
            </h1>

            <p className="mx-auto max-w-2xl text-base text-zinc-400 sm:text-lg leading-relaxed">
              CARATS brings your tasks, projects, schedules and knowledge together in one
              intelligent workspace.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button asChild size="lg">
                <Link href="/signup">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/dashboard">Explore Dashboard</Link>
              </Button>
            </div>
          </div>

          <HeroProductPreview />
        </div>
      </section>

      {/* Productivity Benefits Strip */}
      <section className="border-y border-white/[0.06] bg-[#080a10]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {benefits.map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.label} className="space-y-1.5">
                  <div className="flex items-center gap-2 text-cyan-400">
                    <Icon className="h-4 w-4" />
                    <span className="text-xl font-semibold text-white tabular-nums">
                      {b.metric}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">{b.label}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center space-y-3 mb-12">
          <Badge variant="cyan">How It Works</Badge>
          <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Designed around deliberate execution
          </h2>
          <p className="text-sm text-zinc-400">
            No clutter, no blind auto-edits—just a tight operational loop from intent to action.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {workflowSteps.map((s) => (
            <div
              key={s.step}
              className="rounded-2xl border border-white/[0.08] bg-[#0b0e15] p-6 space-y-3"
            >
              <span className="inline-block font-mono text-xs font-semibold text-blue-400">
                STEP {s.step}
              </span>
              <h3 className="text-lg font-semibold text-white">{s.title}</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">{s.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features Grid */}
      <section
        id="features"
        className="border-y border-white/[0.06] bg-[#080a10]/60 py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center space-y-3 mb-12">
            <Badge variant="default">Complete Suite</Badge>
            <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Every module wired to one persistent intelligence layer
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featureCards.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-white/[0.08] bg-[#0b0e15] p-5 space-y-3 transition-colors hover:border-white/15"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-500/25 bg-blue-500/10 text-blue-400">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-white">{f.title}</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">{f.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <CapabilitiesShowcase />
      <PricingFaqFooter />
    </div>
  );
}
