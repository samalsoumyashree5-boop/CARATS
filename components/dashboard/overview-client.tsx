'use client';

import { useCallback, useEffect, useState } from 'react';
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
  Loader2,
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
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/shared/empty-state';
import { formatDueDate, formatDuration, getGreeting } from '@/lib/utils/format';
import type { CalendarEvent, Notification, Profile, Project, Task } from '@/types/database';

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

export function OverviewClient() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [briefing, setBriefing] = useState<BriefingResult | null>(null);
  const [briefingLoading, setBriefingLoading] = useState(false);
  const [briefingError, setBriefingError] = useState<string | null>(null);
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
        setBriefingError(json.message || 'Unable to generate AI briefing');
        return;
      }
      setBriefing(json.briefing);
    } catch (err) {
      setBriefingError(err instanceof Error ? err.message : 'Network error');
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
                setBriefingError(body.message || 'Unable to generate AI briefing');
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
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-36 w-full" />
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
    'Operator';

  return (
    <div className="space-y-6">
      {/* Header + Quick AI Command Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            {getGreeting()}, {firstName}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-zinc-400">
            Here is your live operational overview across tasks, schedules, and projects.
          </p>
        </div>

        <form onSubmit={handleAskAssistant} className="flex w-full lg:w-[440px] gap-2">
          <Input
            value={quickPrompt}
            onChange={(e) => setQuickPrompt(e.target.value)}
            placeholder="Command CARATS AI (e.g., Plan my day)..."
            className="bg-[#0b0e16]"
          />
          <Button type="submit" size="default" className="shrink-0">
            <Send className="h-3.5 w-3.5" />
            Ask AI
          </Button>
        </form>
      </div>

      {/* Your AI Daily Briefing */}
      <Card className="border-blue-500/25 bg-gradient-to-br from-blue-600/[0.09] via-violet-600/[0.05] to-[#0b0e15]">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base text-white">
              <Sparkles className="h-4 w-4 text-cyan-400" />
              Your AI Daily Briefing
            </CardTitle>
            <CardDescription>
              Real-time Gemini synthesis of your tasks, deadlines, priorities, and calendar
            </CardDescription>
          </div>
          {data?.geminiConfigured && (
            <Button
              variant="secondary"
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
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                  <KeyRound className="h-3.5 w-3.5" />
                  GEMINI_API_KEY Not Configured
                </p>
                <p className="text-xs text-zinc-400">
                  Add <code className="text-zinc-200">GEMINI_API_KEY</code> to your server
                  environment to enable live AI Daily Briefings.
                </p>
              </div>
              <Button asChild size="sm" variant="outline">
                <Link href="/dashboard/settings">Check Diagnostics</Link>
              </Button>
            </div>
          ) : briefingLoading && !briefing ? (
            <div className="flex items-center gap-3 py-3 text-xs text-zinc-300">
              <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
              Analyzing your tasks, priorities, and upcoming calendar events...
            </div>
          ) : briefingError ? (
            <div className="rounded-xl border border-red-500/25 bg-red-500/10 p-3.5 text-xs text-red-300">
              {briefingError}
            </div>
          ) : briefing ? (
            <div className="space-y-3">
              <p className="text-sm text-zinc-100 leading-relaxed">{briefing.summary}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Badge variant="default">Top Priority: {briefing.top_priority}</Badge>
                <Badge
                  variant={
                    briefing.risk_level === 'elevated'
                      ? 'red'
                      : briefing.risk_level === 'moderate'
                        ? 'amber'
                        : 'emerald'
                  }
                >
                  Workload Risk: {briefing.risk_level}
                </Badge>
                <span className="text-xs text-cyan-300">{briefing.focus_recommendation}</span>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-400">Weekly Productivity Score</span>
              <TrendingUp className="h-4 w-4 text-cyan-400" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-white tabular-nums">
              {data?.stats.weeklyProductivityScore ?? 0}%
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              {data?.stats.completedTasks ?? 0} of {data?.stats.totalTasks ?? 0} tasks completed (
              {data?.stats.completionRate ?? 0}%)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-400">Today&apos;s Queue</span>
              <CheckCircle2 className="h-4 w-4 text-blue-400" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-white tabular-nums">
              {data?.stats.todayTasksCount ?? 0}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              {data?.stats.pendingTasks ?? 0} total open tasks
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-400">Overdue Alerts</span>
              <AlertCircle
                className={`h-4 w-4 ${
                  (data?.stats.overdueCount ?? 0) > 0 ? 'text-red-400' : 'text-emerald-400'
                }`}
              />
            </div>
            <p className="mt-2 text-2xl font-semibold text-white tabular-nums">
              {data?.stats.overdueCount ?? 0}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              {(data?.stats.overdueCount ?? 0) > 0
                ? 'Requires immediate triage'
                : 'All active deadlines on track'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-400">Active Projects</span>
              <FolderKanban className="h-4 w-4 text-violet-400" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-white tabular-nums">
              {data?.stats.activeProjectsCount ?? 0}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              {data?.stats.upcomingEventsCount ?? 0} events in the next 7 days
            </p>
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
                <CardDescription>Due today or currently in progress</CardDescription>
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
                  description="Use Quick Add or ask CARATS AI to plan your day."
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
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => toggleTaskStatus(task)}
                      className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <span
                        className={`h-4 w-4 rounded-full border shrink-0 flex items-center justify-center ${
                          task.status === 'completed'
                            ? 'border-emerald-500 bg-emerald-500/20 text-emerald-400'
                            : 'border-zinc-600 hover:border-blue-400'
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-zinc-100 truncate">
                          {task.title}
                        </p>
                        <p className="text-[11px] text-zinc-500 flex items-center gap-2">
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
                    <Badge
                      variant={
                        task.priority === 'critical'
                          ? 'red'
                          : task.priority === 'high'
                            ? 'amber'
                            : task.priority === 'medium'
                              ? 'default'
                              : 'neutral'
                      }
                    >
                      {task.priority}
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
                  <AlertCircle className="h-4 w-4 text-red-400" />
                  Overdue Tasks
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {!data?.overdueTasks.length ? (
                  <p className="text-xs text-zinc-500 py-4">Zero overdue tasks.</p>
                ) : (
                  data.overdueTasks.slice(0, 5).map((t) => (
                    <div
                      key={t.id}
                      className="rounded-xl border border-red-500/20 bg-red-500/[0.04] p-2.5"
                    >
                      <p className="text-xs font-medium text-zinc-100 truncate">{t.title}</p>
                      <p className="text-[11px] text-red-300 mt-0.5">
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
                  <Clock className="h-4 w-4 text-amber-400" />
                  Upcoming Deadlines
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {!data?.upcomingDeadlines.length ? (
                  <p className="text-xs text-zinc-500 py-4">No deadlines in the next 7 days.</p>
                ) : (
                  data.upcomingDeadlines.slice(0, 5).map((t) => (
                    <div
                      key={t.id}
                      className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-2.5"
                    >
                      <p className="text-xs font-medium text-zinc-100 truncate">{t.title}</p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        {formatDueDate(t.due_date)}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Right Column: Upcoming Events, Active Projects, Notifications */}
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-violet-400" />
                  Upcoming Events
                </CardTitle>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/dashboard/calendar">Open Calendar</Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {!data?.upcomingEvents.length ? (
                <p className="text-xs text-zinc-500 py-4">
                  No upcoming events scheduled. Block focus time in Calendar or via AI Assistant.
                </p>
              ) : (
                data.upcomingEvents.slice(0, 5).map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-white truncate">{ev.title}</p>
                      <p className="text-[11px] text-zinc-400">
                        {format(parseISO(ev.start_time), 'EEE, MMM d · h:mm a')}
                      </p>
                    </div>
                    <Badge variant="violet">{ev.category}</Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <FolderKanban className="h-4 w-4 text-blue-400" />
                Active Projects
              </CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/dashboard/projects">Manage</Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {!data?.activeProjects.length ? (
                <p className="text-xs text-zinc-500 py-4">No active projects created yet.</p>
              ) : (
                data.activeProjects.slice(0, 4).map((p) => (
                  <div key={p.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-zinc-200 truncate">{p.name}</span>
                      <span className="font-mono text-zinc-400 tabular-nums">{p.progress}%</span>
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
                <Bell className="h-4 w-4 text-cyan-400" />
                Important Notifications
              </CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/dashboard/automations">Automations</Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {!data?.notifications.length ? (
                <p className="text-xs text-zinc-500 py-4">No recent alerts.</p>
              ) : (
                data.notifications.slice(0, 4).map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-white truncate">{n.title}</p>
                      <Badge
                        variant={
                          n.type === 'critical'
                            ? 'red'
                            : n.type === 'warning'
                              ? 'amber'
                              : 'cyan'
                        }
                      >
                        {n.type}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-zinc-400 line-clamp-2">{n.message}</p>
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
