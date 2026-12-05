'use client';

import { useState } from 'react';
import { Calendar, Check, FileSearch, FolderKanban, Pencil, Sparkles, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const scenarios = [
  {
    id: 'schedule',
    label: 'Natural Language Scheduling',
    icon: Calendar,
    prompt: '"I have an exam in 5 days. Create a preparation schedule."',
    response:
      'I reviewed your 5-day calendar and identified 4 conflict-free 90-minute study blocks aligned with your evening focus preference.',
    proposalTitle: 'Apply Schedule Plan: 5-Day Exam Sprint',
    proposalMeta: 'Creates 4 time-blocked sessions + 4 linked revision tasks',
  },
  {
    id: 'overload',
    label: 'Workload Rebalancing',
    icon: Sparkles,
    prompt: '"I am overloaded today. Rearrange my schedule."',
    response:
      'Today has 7.5 hours of commitments exceeding your 6-hour threshold. I recommend moving two low-urgency tasks to Thursday morning.',
    proposalTitle: 'Update 2 Task Deadlines & Move 1 Block',
    proposalMeta: 'Reduces today load from 7.5h → 4.5h while preserving critical milestones',
  },
  {
    id: 'project',
    label: 'Goal Decomposition',
    icon: FolderKanban,
    prompt: '"Break this SaaS launch project into milestones and smaller tasks."',
    response:
      'Generated 4 sequential milestones and 6 granular engineering tasks with estimated durations and priorities.',
    proposalTitle: 'Create Project Plan: Q4 Launch Blueprint',
    proposalMeta: 'Adds 4 milestones + 6 estimated tasks linked to project',
  },
  {
    id: 'document',
    label: 'Document Intelligence',
    icon: FileSearch,
    prompt: '"Extract all deadlines from the uploaded syllabus PDF."',
    response:
      'Parsed 12 pages of PDF text and identified 3 graded deliverable deadlines ready to sync with My Tasks.',
    proposalTitle: 'Create 3 Tasks from Syllabus PDF',
    proposalMeta: 'Midterm Deliverable, Lab Report #4, Final Capstone Submission',
  },
];

export function CapabilitiesShowcase() {
  const [activeId, setActiveId] = useState(scenarios[0].id);
  const [demoState, setDemoState] = useState<'pending' | 'confirmed' | 'cancelled'>('pending');

  const active = scenarios.find((s) => s.id === activeId) ?? scenarios[0];

  function handleSelect(id: string) {
    setActiveId(id);
    setDemoState('pending');
  }

  return (
    <section id="ai-capabilities" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center space-y-3 mb-12">
        <Badge variant="violet">Human-in-the-Loop AI</Badge>
        <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          AI that proposes actions, not just paragraphs
        </h2>
        <p className="text-sm text-zinc-400">
          CARATS connects Gemini function-calling directly to your tasks, projects, calendar, and
          documents—always awaiting your explicit confirmation before changing data.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-2.5">
          {scenarios.map((item) => {
            const Icon = item.icon;
            const selected = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                  selected
                    ? 'border-blue-500/40 bg-blue-500/[0.08] shadow-[0_0_25px_-10px_rgba(59,130,246,0.5)]'
                    : 'border-white/[0.07] bg-white/[0.02] hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                      selected
                        ? 'border-blue-400/40 bg-blue-500/20 text-blue-300'
                        : 'border-white/10 bg-white/[0.04] text-zinc-400'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">{item.label}</p>
                    <p className="text-xs text-zinc-400 line-clamp-1 mt-0.5">{item.prompt}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#0b0e16] p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
            <div className="text-xs font-medium text-zinc-400">Instruction Simulation</div>
            <Badge variant="cyan">Structured Function Calling</Badge>
          </div>

          <div className="rounded-xl bg-white/[0.05] px-4 py-3 text-sm text-zinc-100">
            {active.prompt}
          </div>

          <div className="rounded-xl border border-violet-500/25 bg-violet-500/[0.05] p-5 space-y-4">
            <p className="text-sm text-zinc-200 leading-relaxed">{active.response}</p>

            <div className="rounded-xl border border-white/10 bg-[#07090e] p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-blue-300">{active.proposalTitle}</span>
                <Badge
                  variant={
                    demoState === 'confirmed'
                      ? 'emerald'
                      : demoState === 'cancelled'
                        ? 'neutral'
                        : 'amber'
                  }
                >
                  {demoState === 'confirmed'
                    ? 'Executed'
                    : demoState === 'cancelled'
                      ? 'Cancelled'
                      : 'Awaiting Approval'}
                </Badge>
              </div>
              <p className="text-xs text-zinc-400">{active.proposalMeta}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                type="button"
                size="sm"
                onClick={() => setDemoState('confirmed')}
                disabled={demoState === 'confirmed'}
              >
                <Check className="h-3.5 w-3.5" />
                {demoState === 'confirmed' ? 'Approved & Synced' : 'Confirm'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setDemoState('pending')}
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Parameters
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setDemoState('cancelled')}
              >
                <X className="h-3.5 w-3.5" />
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
