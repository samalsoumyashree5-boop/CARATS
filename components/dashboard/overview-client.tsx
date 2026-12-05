'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { format, parseISO } from 'date-fns';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  FolderKanban,
  KeyRound,
  ListTodo,
  Loader2,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/shared/empty-state';
import {
  formatDueDate,
  formatDuration,
  formatPriorityLabel,
  getGreeting,
} from '@/lib/utils/format';
import type {
  CalendarEvent,
  Notification,
  Profile,
  Project,
  Task,
  TaskPriority,
} from '@/types/database';

interface DashboardData {
  profile: Profile | null;
  geminiConfigured: boolean;
  stats: {
    totalTasks: number;
    completedTasks: number;
    pendingTasks: number;
    todayTasksCount: number;
    overdueCount: number;
    completionRate: number;
    weeklyProductivityScore: number;
    activeProjectsCount: number;
    upcomingEventsCount: number;
  };
  todayTasks: Task[];
  overdueTasks: Task[];
  upcomingDeadlines: Task[];
  upcomingEvents: CalendarEvent[];
  activeProjects: Project[];
  notifications: Notification[];
}

interface BriefingResult {
  summary: string;
  top_priority: string;
  focus_recommendation: string;
  risk_level: 'low' | 'moderate' | 'elevated';
}

const emptySubscribe = () => () => {};

const QUICK_AI_PROMPTS = [
  'Plan my day',
  'Summarize my pending tasks',
  'Create a 5-day study plan',
];

function priorityBadgeVariant(priority: TaskPriority) {
  if (priority === 'urgent' || priority === 'critical') return 'urgent' as const;
  if (priority === 'high') return 'amber' as const;
  if (priority === 'medium') return 'default' as const;
  return 'neutral' as const;
}

export function OverviewClient() {
  const router = useRouter();
  const formattedToday = useSyncExternalStore(
    emptySubscribe,
    () => format(new Date(), 'EEEE, MMMM d, yyyy'),
    () => ''
  );

  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [briefing, setBriefing] = useState<BriefingResult | null>(null);
  const [briefingLoading, setBriefingLoading] = useState(false);
  const [briefingError, setBriefingError] = useState<string | null>(null);

  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const [quickTaskPriority, setQuickTaskPriority] = useState<TaskPriority>('medium');
  const [addingTask, setAddingTask] = useState(false);
  const [quickPrompt, setQuickPrompt] = useState('');

  const loadDashboard = useCallback(async () => {
    try {
      const res = await fetch('/api/dashboard');
      if (!res.ok) throw new Error('Failed to load dashboard');
      const json: DashboardData = await res.json();
      setData(json);
      return json;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load dashboard');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const generateBriefing = useCallback(async () => {
    setBriefingLoading(true);
    setBriefingError(null);
    try {
      const res = await fetch('/api/ai/briefing', { method: 'POST' });
      const json = await res.json();
      if (!res.ok) {
        setBriefingError(json.message || 'Unable to generate AI briefing right now.');
        return;
      }
      setBriefing(json.briefing);
    } catch (err) {
      setBriefingError(err instanceof Error ? err.message : 'Network error generating briefing');
    } finally {
      setBriefingLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/dashboard')
      .then(async (res) => {
        if (!res.ok) throw new Error('Failed to load dashboard');
        return (await res.json()) as DashboardData;
      })
      .then((json) => {
        if (!active) return;
        setData(json);
        setLoading(false);
        if (json.geminiConfigured) {
          setBriefingLoading(true);
          fetch('/api/ai/briefing', { method: 'POST' })
            .then(async (bRes) => ({ ok: bRes.ok, body: await bRes.json() }))
            .then(({ ok, body }) => {
              if (!active) return;
              if (!ok) {
                setBriefingError(body.message || 'Unable to generate AI briefing right now.');
              } else {
                setBriefing(body.briefing);
              }
            })
            .catch(() => {
              if (active) setBriefingError('Network error loading briefing');
            })
            .finally(() => {
              if (active) setBriefingLoading(false);
            });
        }
      })
      .catch((err) => {
        if (!active) return;
        toast.error(err instanceof Error ? err.message : 'Unable to load dashboard');
        setLoading(false);
      });

    const onRefresh = () => void loadDashboard();
    window.addEventListener('carats:refresh', onRefresh);
    return () => {
      active = false;
      window.removeEventListener('carats:refresh', onRefresh);
    };
  }, [loadDashboard]);

  async function handleQuickAddTask(e: React.FormEvent) {
    e.preventDefault();
    const title = quickTaskTitle.trim();
    if (!title || addingTask) return;

    setAddingTask(true);
    try {
      const dueToday = new Date();
      dueToday.setHours(18, 0, 0, 0);

      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          priority: quickTaskPriority,
          status: 'pending',
          due_date: dueToday.toISOString(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not add task');

      setQuickTaskTitle('');
      toast.success('Added to Today’s Tasks');
      await loadDashboard();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create task');
    } finally {
      setAddingTask(false);
    }
  }

  async function toggleTaskStatus(task: Task) {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error('Failed to update task');
      toast.success(nextStatus === 'completed' ? 'Task completed' : 'Task reopened');
      await loadDashboard();
    } catch {
      toast.error('Could not update task');
    }
  }

  function handleAskAssistant(e: React.FormEvent) {
    e.preventDefault();
    if (!quickPrompt.trim()) {
      router.push('/dashboard/assistant');
      return;
    }
    router.push(`/dashboard/assistant?prompt=${encodeURIComponent(quickPrompt.trim())}`);
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-32 w-full" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      </div>
    );
  }

  const firstName =
    data?.profile?.full_name?.split(' ')[0] ||
    data?.profile?.email?.split('@')[0] ||
    'there';

  return (
    <div className="space-y-6">
      {/* 1. Greeting + Date */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          {formattedToday && (
            <p className="text-xs font-medium uppercase tracking-widest text-[var(--primary)]">
              {formattedToday}
            </p>
          )}
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--foreground)]">
            {getGreeting()}, {firstName}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--muted-foreground)]">
            Your workspace at a glance — tasks, priorities, and calm AI guidance.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/tasks">Open My Tasks</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/dashboard/assistant">
              <Bot className="h-3.5 w-3.5" />
              AI Assistant
            </Link>
          </Button>
        </div>
      </div>

      {/* 2 & 3. Quick Add Task + AI Assistant Command Bar */}
      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2.5">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Plus className="h-4 w-4 text-[var(--primary)]" />
              Quick Add Task
            </CardTitle>
            <CardDescription>Capture a task directly into today&apos;s queue</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleQuickAddTask} className="flex flex-col sm:flex-row gap-2">
              <Input
                value={quickTaskTitle}
                onChange={(e) => setQuickTaskTitle(e.target.value)}
                placeholder="What needs your focus today?"
                disabled={addingTask}
                className="flex-1"
              />
              <div className="flex gap-2">
                <Select
                  value={quickTaskPriority}
                  onValueChange={(v) => setQuickTaskPriority(v as TaskPriority)}
                >
                  <SelectTrigger className="w-[116px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
                <Button type="submit" disabled={addingTask || !quickTaskTitle.trim()}>
                  {addingTask ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Add
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="border-[var(--primary)]/20 bg-gradient-to-br from-[var(--secondary)]/55 via-[var(--card)] to-[var(--card)]">
          <CardHeader className="pb-2.5">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Sparkles className="h-4 w-4 text-[var(--primary)]" />
              Ask CARATS AI Assistant
            </CardTitle>
            <CardDescription>Plan your schedule, prioritize tasks, or break down goals</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <form onSubmit={handleAskAssistant} className="flex gap-2">
              <Input
                value={quickPrompt}
                onChange={(e) => setQuickPrompt(e.target.value)}
                placeholder="Ask CARATS AI anything..."
              />
              <Button type="submit" className="shrink-0">
                <Send className="h-3.5 w-3.5" />
                Ask AI
              </Button>
            </form>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_AI_PROMPTS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() =>
                    router.push(`/dashboard/assistant?prompt=${encodeURIComponent(chip)}`)
                  }
                  className="rounded-full border border-[var(--border)] bg-[var(--surface-1)] px-2.5 py-1 text-[11px] text-[var(--muted-foreground)] hover:border-[var(--primary)]/35 hover:text-[var(--primary)] transition-colors cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 4. AI Daily Briefing */}
      <Card className="border-[var(--primary)]/20 bg-gradient-to-br from-[var(--secondary)]/60 via-[var(--surface-1)] to-[var(--surface-1)]">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-[var(--primary)]" />
              Daily Executive Briefing
            </CardTitle>
            <CardDescription>
              Real-time Gemini overview of your tasks, priorities, and upcoming deadlines
            </CardDescription>
          </div>
          {data?.geminiConfigured && (
            <Button
              variant="outline"
              size="sm"
              onClick={generateBriefing}
              disabled={briefingLoading}
            >
              {briefingLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Refresh
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {!data?.geminiConfigured ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--warning)]/30 bg-[var(--warning)]/10 p-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[var(--warning)] flex items-center gap-1.5">
                  <KeyRound className="h-3.5 w-3.5" />
                  GEMINI_API_KEY Not Configured
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Add <code className="text-[var(--foreground)] font-medium">GEMINI_API_KEY</code>{' '}
                  to your environment variables to activate live daily briefings.
                </p>
              </div>
              <Button asChild size="sm" variant="outline">
                <Link href="/dashboard/settings">Check Diagnostics</Link>
              </Button>
            </div>
          ) : briefingLoading && !briefing ? (
            <div className="flex items-center gap-3 py-3 text-xs text-[var(--muted-foreground)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--primary)]" />
              Preparing your daily briefing...
            </div>
          ) : briefingError ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/10 p-3.5 text-xs text-[var(--danger)]">
              <span>{briefingError}</span>
              <Button size="sm" variant="outline" onClick={generateBriefing}>
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Briefing
              </Button>
            </div>
          ) : briefing ? (
            <div className="space-y-3">
              <p className="text-sm text-[var(--foreground)] leading-relaxed">{briefing.summary}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Badge variant="default">Top Focus: {briefing.top_priority}</Badge>
                <Badge
                  variant={
                    briefing.risk_level === 'elevated'
                      ? 'urgent'
                      : briefing.risk_level === 'moderate'
                        ? 'amber'
                        : 'emerald'
                  }
                >
                  Load: {briefing.risk_level}
                </Badge>
                <span className="text-xs text-[var(--muted-foreground)]">
                  {briefing.focus_recommendation}
                </span>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* 5, 6, 7, 8, 9 Metric Strip: Pending, Completed, Upcoming Deadlines & Weekly Productivity Overview */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--muted-foreground)]">
                Pending Tasks
              </span>
              <ListTodo className="h-4 w-4 text-[var(--primary)]" />
            </div>
            <p className="mt-2 font-display text-3xl font-semibold text-[var(--foreground)] tabular-nums">
              {data?.stats.pendingTasks ?? 0}
            </p>
            <p className="mt-1 text-[11px] text-[var(--muted-foreground)]">
              {data?.stats.todayTasksCount ?? 0} scheduled for today
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--muted-foreground)]">
                Completed Tasks
              </span>
              <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
            </div>
            <p className="mt-2 font-display text-3xl font-semibold text-[var(--foreground)] tabular-nums">
              {data?.stats.completedTasks ?? 0}
            </p>
            <p className="mt-1 text-[11px] text-[var(--muted-foreground)]">
              of {data?.stats.totalTasks ?? 0} total ({data?.stats.completionRate ?? 0}% complete)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--muted-foreground)]">
                Upcoming &amp; Overdue
              </span>
              <AlertCircle
                className={`h-4 w-4 ${
                  (data?.stats.overdueCount ?? 0) > 0
                    ? 'text-[var(--danger)]'
                    : 'text-[var(--success)]'
                }`}
              />
            </div>
            <p className="mt-2 font-display text-3xl font-semibold text-[var(--foreground)] tabular-nums">
              {data?.upcomingDeadlines.length ?? 0}
            </p>
            <p className="mt-1 text-[11px] text-[var(--muted-foreground)]">
              {(data?.stats.overdueCount ?? 0) > 0
                ? `${data?.stats.overdueCount} overdue need attention`
                : 'No overdue commitments'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--muted-foreground)]">
                Weekly Productivity
              </span>
              <TrendingUp className="h-4 w-4 text-[#C6A36B]" />
            </div>
            <p className="mt-2 font-display text-3xl font-semibold text-[var(--foreground)] tabular-nums">
              {data?.stats.weeklyProductivityScore ?? 0}%
            </p>
            <Progress value={data?.stats.weeklyProductivityScore ?? 0} className="mt-2" />
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Today's Tasks + Overdue + Upcoming Deadlines */}
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle>Today&apos;s Tasks</CardTitle>
                <CardDescription>Due today or actively in progress</CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/dashboard/tasks">
                  View All <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {!data?.todayTasks.length ? (
                <EmptyState
                  icon={CheckCircle2}
                  title="No tasks scheduled for today"
                  description="Use Quick Add above or ask CARATS AI to plan your day."
                  action={
                    <Button asChild size="sm" variant="secondary">
                      <Link href="/dashboard/assistant?prompt=Plan%20my%20day">
                        <Bot className="h-3.5 w-3.5" /> Plan My Day with AI
                      </Link>
                    </Button>
                  }
                />
              ) : (
                data.todayTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 px-3.5 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => toggleTaskStatus(task)}
                      className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <span
                        className={`h-4 w-4 rounded-full border shrink-0 flex items-center justify-center transition-colors ${
                          task.status === 'completed'
                            ? 'border-[var(--success)] bg-[var(--success)]/15 text-[var(--success)]'
                            : 'border-[var(--muted-foreground)]/50 hover:border-[var(--primary)]'
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-[var(--foreground)] truncate">
                          {task.title}
                        </p>
                        <p className="text-[11px] text-[var(--muted-foreground)] flex items-center gap-2">
                          <span>{task.category}</span>
                          <span>·</span>
                          <span>{formatDuration(task.estimated_minutes)}</span>
                          {task.due_date && (
                            <>
                              <span>·</span>
                              <span>{formatDueDate(task.due_date)}</span>
                            </>
                          )}
                        </p>
                      </div>
                    </button>
                    <Badge variant={priorityBadgeVariant(task.priority)}>
                      {formatPriorityLabel(task.priority)}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <div className="grid sm:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <AlertCircle className="h-4 w-4 text-[var(--danger)]" />
                  Needs Attention
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {!data?.overdueTasks.length ? (
                  <p className="text-xs text-[var(--muted-foreground)] py-4">
                    Zero overdue tasks. Everything is on track.
                  </p>
                ) : (
                  data.overdueTasks.slice(0, 5).map((t) => (
                    <div
                      key={t.id}
                      className="rounded-xl border border-[var(--danger)]/25 bg-[var(--danger)]/[0.06] p-2.5"
                    >
                      <p className="text-xs font-medium text-[var(--foreground)] truncate">
                        {t.title}
                      </p>
                      <p className="text-[11px] text-[var(--danger)] mt-0.5">
                        Due {formatDueDate(t.due_date)}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Clock className="h-4 w-4 text-[#C6A36B]" />
                  Upcoming Deadlines
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {!data?.upcomingDeadlines.length ? (
                  <p className="text-xs text-[var(--muted-foreground)] py-4">
                    No upcoming deadlines in the next 7 days.
                  </p>
                ) : (
                  data.upcomingDeadlines.slice(0, 5).map((t) => (
                    <div
                      key={t.id}
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-2.5"
                    >
                      <p className="text-xs font-medium text-[var(--foreground)] truncate">
                        {t.title}
                      </p>
                      <p className="text-[11px] text-[var(--muted-foreground)] mt-0.5">
                        {formatDueDate(t.due_date)}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Right Column: Weekly Productivity Summary, Upcoming Schedule, Active Projects, Alerts */}
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-[var(--primary)]" />
                Upcoming Schedule
              </CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/dashboard/calendar">Open Calendar</Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {!data?.upcomingEvents.length ? (
                <p className="text-xs text-[var(--muted-foreground)] py-4">
                  No upcoming events scheduled. Block focus time in Calendar or ask CARATS AI.
                </p>
              ) : (
                data.upcomingEvents.slice(0, 5).map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[var(--foreground)] truncate">
                        {ev.title}
                      </p>
                      <p className="text-[11px] text-[var(--muted-foreground)]">
                        {format(parseISO(ev.start_time), 'EEE, MMM d · h:mm a')}
                      </p>
                    </div>
                    <Badge variant="default">{ev.category}</Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <FolderKanban className="h-4 w-4 text-[var(--primary)]" />
                Active Projects
              </CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/dashboard/projects">Manage</Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {!data?.activeProjects.length ? (
                <p className="text-xs text-[var(--muted-foreground)] py-4">
                  No active projects created yet.
                </p>
              ) : (
                data.activeProjects.slice(0, 4).map((p) => (
                  <div key={p.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[var(--foreground)] truncate">
                        {p.name}
                      </span>
                      <span className="font-mono text-[var(--muted-foreground)] tabular-nums">
                        {p.progress}%
                      </span>
                    </div>
                    <Progress value={p.progress} />
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Bell className="h-4 w-4 text-[#C6A36B]" />
                Recent Alerts
              </CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/dashboard/automations">Automations</Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {!data?.notifications.length ? (
                <p className="text-xs text-[var(--muted-foreground)] py-4">No recent alerts.</p>
              ) : (
                data.notifications.slice(0, 4).map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-[var(--foreground)] truncate">
                        {n.title}
                      </p>
                      <Badge
                        variant={
                          n.type === 'critical'
                            ? 'urgent'
                            : n.type === 'warning'
                              ? 'amber'
                              : 'gold'
                        }
                      >
                        {n.type}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--muted-foreground)] line-clamp-2">
                      {n.message}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
