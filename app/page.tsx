import Link from 'next/link';
import {
  ArrowRight,
  Bot,
  CalendarClock,
  CheckSquare,
  FileText,
  FolderKanban,
  Layers,
  NotebookPen,
  ShieldCheck,
  Sparkles,
  Target,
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
    title: 'Capture Everything Effortlessly',
    description:
      'Add everyday to-dos, set Urgent to Low priorities, organize deadlines, and keep notes and projects side by side.',
  },
  {
    step: '02',
    title: 'Ask Your AI Assistant',
    description:
      'Turn broad goals into concrete daily plans, ask questions about your schedule, or summarize your workload in plain language.',
  },
  {
    step: '03',
    title: 'Approve & Move Forward',
    description:
      'Review every AI-proposed task or time block before saving so you always stay in calm, effortless command.',
  },
];

const featureCards = [
  {
    icon: CheckSquare,
    title: 'Focused Task Command',
    description:
      'Organize life effortlessly across All Tasks, Today, Upcoming, and Completed views with Urgent, High, Medium, and Low priorities.',
  },
  {
    icon: Bot,
    title: 'Intelligent AI Assistant',
    description:
      'Chat naturally to create tasks, plan multi-day study or launch schedules, and prioritize what actually matters today.',
  },
  {
    icon: Sparkles,
    title: 'Daily Planning & Briefings',
    description:
      'Start every morning with a concise summary of your priorities, upcoming deadlines, and conflict-free deep work windows.',
  },
  {
    icon: CalendarClock,
    title: 'Smart Calendar Time-Blocking',
    description:
      'Visual daily, weekly, and monthly schedules with overlap awareness and clean focus blocks aligned to your routine.',
  },
  {
    icon: FolderKanban,
    title: 'Projects & Milestones',
    description:
      'Break ambitious goals into trackable milestones and actionable steps so big projects never feel overwhelming.',
  },
  {
    icon: NotebookPen,
    title: 'Smart Notes & Takeaways',
    description:
      'Keep structured notes by folder, extract action items cleanly, and surface relevant answers whenever you need them.',
  },
  {
    icon: FileText,
    title: 'Document Insights',
    description:
      'Upload PDF or text files to extract key points and deadlines, then ask grounded follow-up questions anytime.',
  },
  {
    icon: ShieldCheck,
    title: 'Private by Architecture',
    description:
      'Backed by Supabase PostgreSQL Row-Level Security and Google OAuth—your data stays strictly yours.',
  },
];

const pillars = [
  {
    icon: Target,
    title: 'Task Management',
    subtitle: 'Clear Today, Upcoming & Completed views built for momentum.',
  },
  {
    icon: Sparkles,
    title: 'AI Guidance',
    subtitle: 'Natural language planning, goal breakdown & smart prioritization.',
  },
  {
    icon: Layers,
    title: 'Connected Workspace',
    subtitle: 'Calendar, projects, notes, and documents aligned in one place.',
  },
  {
    icon: ShieldCheck,
    title: 'Human Control',
    subtitle: 'Every AI-proposed change waits for your explicit approval.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <LandingNavbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden carats-grid-bg">
        <div
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-[380px] w-[760px] rounded-full bg-gradient-to-b from-[#E9D8D5]/80 via-[#821E3B]/10 to-transparent blur-3xl dark:from-[#541326]/40"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-7xl px-4 pt-16 pb-20 sm:px-6 lg:px-8 lg:pt-24">
          <div className="mx-auto max-w-3xl text-center space-y-6">
            <Badge variant="default" className="px-3.5 py-1 text-xs">
              <Sparkles className="h-3.5 w-3.5" />
              CARATS — Your Intelligent Workspace
            </Badge>

            <h1 className="font-display text-4xl font-semibold tracking-tight text-[var(--foreground)] sm:text-5xl lg:text-6xl leading-[1.08]">
              Your life. Your goals. Your command.
            </h1>

            <p className="mx-auto max-w-2xl text-base text-[var(--muted-foreground)] sm:text-lg leading-relaxed">
              One intelligent workspace to organize your tasks, plan your days and turn your
              ambitions into action.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button asChild size="lg">
                <Link href="/signup">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/dashboard">Explore CARATS</Link>
              </Button>
            </div>
          </div>

          <HeroProductPreview />
        </div>
      </section>

      {/* Core Pillars Strip */}
      <section className="border-y border-[var(--border)] bg-[var(--surface-2)]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {pillars.map((p) => {
              const Icon = p.icon;
              return (
                <div key={p.title} className="space-y-1.5">
                  <div className="flex items-center gap-2 text-[var(--primary)]">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="font-display text-lg font-semibold text-[var(--foreground)]">
                      {p.title}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
                    {p.subtitle}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center space-y-3 mb-12">
          <Badge variant="gold">How It Works</Badge>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--foreground)] sm:text-4xl">
            Designed around calm, decisive execution
          </h2>
          <p className="text-sm text-[var(--muted-foreground)]">
            No noisy dashboards or clutter—just clear priorities, thoughtful AI planning, and smooth
            daily momentum.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {workflowSteps.map((s) => (
            <div
              key={s.step}
              className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-3 shadow-[0_14px_34px_-24px_rgba(38,13,23,0.16)]"
            >
              <span className="inline-block font-mono text-xs font-semibold text-[var(--primary)]">
                STEP {s.step}
              </span>
              <h3 className="font-display text-xl font-semibold text-[var(--foreground)]">
                {s.title}
              </h3>
              <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
                {s.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Features Grid */}
      <section
        id="features"
        className="border-y border-[var(--border)] bg-[var(--surface-2)]/75 py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center space-y-3 mb-12">
            <Badge variant="default">Complete Suite</Badge>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--foreground)] sm:text-4xl">
              Everything you need to run your day with poise
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featureCards.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-3 transition-all hover:border-[var(--primary)]/35 hover:shadow-[0_16px_38px_-24px_rgba(84,19,38,0.22)]"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--primary)]/20 bg-[var(--primary)]/10 text-[var(--primary)]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--foreground)]">{f.title}</h3>
                  <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
                    {f.description}
                  </p>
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
