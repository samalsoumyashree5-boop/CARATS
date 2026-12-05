'use client';

import { useState } from 'react';
import { Calendar, Check, FileSearch, FolderKanban, Pencil, Sparkles, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const scenarios = [
  {
    id: 'study',
    label: 'Multi-Day Goal Planning',
    icon: Calendar,
    prompt: '"Create a 5-day study plan for my upcoming exam."',
    response:
      'I organized 5 structured daily milestones across the next five days—balancing core topics, practice sets, and spaced review.',
    proposalTitle: 'Create 5 Daily Tasks: Exam Preparation Plan',
    proposalMeta: 'Adds 5 prioritized tasks with realistic daily time estimates',
  },
  {
    id: 'rebalance',
    label: 'Prioritization & Rebalance',
    icon: Sparkles,
    prompt: '"Summarize my pending tasks and tell me what to focus on first."',
    response:
      'You have two Urgent commitments due tomorrow and three flexible items. Tackling your top deliverable first frees your afternoon.',
    proposalTitle: 'Prioritize Top 2 Urgent Tasks First',
    proposalMeta: 'Highlights high-impact tasks and shifts low-urgency follow-ups',
  },
  {
    id: 'goal',
    label: 'Goal Breakdown',
    icon: FolderKanban,
    prompt: '"Break down launching a portfolio website into steps."',
    response:
      'Created a clear 4-step workflow from content curation and visual layout to responsive polish and deployment checks.',
    proposalTitle: 'Create Project Plan: Portfolio Launch Roadmap',
    proposalMeta: 'Adds structured tasks and milestones ready to edit or approve',
  },
  {
    id: 'document',
    label: 'Notes & Document Answers',
    icon: FileSearch,
    prompt: '"Extract all key deadlines from my uploaded project brief."',
    response:
      'Scanned your uploaded document and identified 3 concrete deadlines with suggested priorities ready for your task list.',
    proposalTitle: 'Create 3 Deadline Tasks from Brief',
    proposalMeta: 'Draft proposal, Stakeholder review, Final presentation',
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
        <Badge variant="default">Human-in-the-Loop AI</Badge>
        <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--foreground)] sm:text-4xl">
          AI that proposes clear plans, never guesswork
        </h2>
        <p className="text-sm text-[var(--muted-foreground)]">
          Ask naturally in plain English. Review structured tasks, schedules, and priorities—then
          approve, adjust, or dismiss in one click.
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
                    ? 'border-[var(--primary)]/40 bg-[var(--primary)]/[0.07] shadow-[0_12px_28px_-16px_rgba(84,19,38,0.35)]'
                    : 'border-[var(--border)] bg-[var(--card)] hover:bg-[var(--secondary)]/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                      selected
                        ? 'border-[var(--primary)]/35 bg-[var(--primary)] text-[var(--primary-foreground)]'
                        : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted-foreground)]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--foreground)]">{item.label}</p>
                    <p className="text-xs text-[var(--muted-foreground)] line-clamp-1 mt-0.5">
                      {item.prompt}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-5 shadow-[0_20px_50px_-28px_rgba(38,13,23,0.16)]">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
            <div className="text-xs font-medium text-[var(--muted-foreground)]">
              Interactive AI Preview
            </div>
            <Badge variant="gold">Workspace-Aware</Badge>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-sm text-[var(--foreground)]">
            {active.prompt}
          </div>

          <div className="rounded-2xl border border-[var(--primary)]/20 bg-[var(--primary)]/[0.04] p-5 space-y-4">
            <p className="text-sm text-[var(--foreground)] leading-relaxed">{active.response}</p>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-1)] p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--primary)]">
                  {active.proposalTitle}
                </span>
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
                    ? 'Saved to Workspace'
                    : demoState === 'cancelled'
                      ? 'Dismissed'
                      : 'Ready for Review'}
                </Badge>
              </div>
              <p className="text-xs text-[var(--muted-foreground)]">{active.proposalMeta}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                type="button"
                size="sm"
                onClick={() => setDemoState('confirmed')}
                disabled={demoState === 'confirmed'}
              >
                <Check className="h-3.5 w-3.5" />
                {demoState === 'confirmed' ? 'Approved & Saved' : 'Approve'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setDemoState('pending')}
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Details
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setDemoState('cancelled')}
              >
                <X className="h-3.5 w-3.5" />
                Dismiss
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
