'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, BarChart3, CheckCircle2, FolderKanban, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/shared/empty-state';

interface AnalyticsPayload {
  summary: {
    totalTasks: number;
    completedTasks: number;
    completionPercentage: number;
    overdueCount: number;
    overdueRate: number;
    weeklyScore: number;
    scheduledEventsCount: number;
    activeProjectsCount: number;
  };
  dailyCompletion: Array<{ date: string; completed: number; created: number }>;
  weeklyTrends: Array<{ week: string; score: number; completed: number; total: number }>;
  timePerCategory: Array<{ category: string; hours: number; tasks: number }>;
  statusBreakdown: Array<{ name: string; value: number; color: string }>;
  projectProgress: Array<{
    name: string;
    progress: number;
    tasksDone: number;
    tasksTotal: number;
  }>;
}

const tooltipStyle = {
  backgroundColor: '#260D17',
  border: '1px solid rgba(198,163,107,0.35)',
  borderRadius: '12px',
  fontSize: '12px',
  color: '#F8F3EF',
};

export function AnalyticsClient() {
  const [days, setDays] = useState<7 | 14 | 30>(14);
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = useCallback(async (targetDays: 7 | 14 | 30) => {
    const res = await fetch(`/api/analytics?days=${targetDays}`);
    if (res.ok) {
      return (await res.json()) as AnalyticsPayload;
    }
    return null;
  }, []);

  useEffect(() => {
    let active = true;
    void fetchAnalytics(days).then((payload) => {
      if (!active) return;
      if (payload) setData(payload);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [days, fetchAnalytics]);

  function handleDaysChange(nextDays: 7 | 14 | 30) {
    if (nextDays === days) return;
    setLoading(true);
    setDays(nextDays);
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid sm:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  const hasData = (data?.summary.totalTasks ?? 0) > 0 || (data?.projectProgress.length ?? 0) > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--foreground)]">
            Productivity Analytics
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Live metrics computed from your workspace tasks, calendar blocks, and projects.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-1)] p-1 self-start">
          {([7, 14, 30] as const).map((d) => (
            <Button
              key={d}
              size="sm"
              variant={days === d ? 'secondary' : 'ghost'}
              onClick={() => handleDaysChange(d)}
            >
              {d} Days
            </Button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--muted-foreground)]">Completion Rate</span>
              <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
            </div>
            <p className="mt-2 font-display text-3xl font-semibold text-[var(--foreground)] tabular-nums">
              {data?.summary.completionPercentage ?? 0}%
            </p>
            <p className="mt-1 text-[11px] text-[var(--muted-foreground)]">
              {data?.summary.completedTasks ?? 0} / {data?.summary.totalTasks ?? 0} tasks done
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--muted-foreground)]">Weekly Productivity</span>
              <TrendingUp className="h-4 w-4 text-[#C6A36B]" />
            </div>
            <p className="mt-2 font-display text-3xl font-semibold text-[var(--foreground)] tabular-nums">
              {data?.summary.weeklyScore ?? 0}%
            </p>
            <p className="mt-1 text-[11px] text-[var(--muted-foreground)]">
              Weighted completion &amp; on-time score
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--muted-foreground)]">Overdue Task Rate</span>
              <AlertCircle className="h-4 w-4 text-[var(--danger)]" />
            </div>
            <p className="mt-2 font-display text-3xl font-semibold text-[var(--foreground)] tabular-nums">
              {data?.summary.overdueCount ?? 0} ({data?.summary.overdueRate ?? 0}%)
            </p>
            <p className="mt-1 text-[11px] text-[var(--muted-foreground)]">
              Open tasks past due date
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--muted-foreground)]">Projects &amp; Blocks</span>
              <FolderKanban className="h-4 w-4 text-[var(--primary)]" />
            </div>
            <p className="mt-2 font-display text-3xl font-semibold text-[var(--foreground)] tabular-nums">
              {data?.summary.activeProjectsCount ?? 0} / {data?.summary.scheduledEventsCount ?? 0}
            </p>
            <p className="mt-1 text-[11px] text-[var(--muted-foreground)]">
              Projects / Calendar blocks
            </p>
          </CardContent>
        </Card>
      </div>

      {!hasData ? (
        <EmptyState
          icon={BarChart3}
          title="No analytics data recorded yet"
          description="Create and complete tasks or projects in CARATS to view productivity trends."
        />
      ) : (
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Tasks Completed Per Day */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Tasks Completed vs Created Per Day</CardTitle>
              <CardDescription>Last {days} days daily throughput</CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.dailyCompletion ?? []}>
                  <defs>
                    <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#821E3B" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#821E3B" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(182,106,124,0.18)" />
                  <XAxis dataKey="date" stroke="#7A5A63" fontSize={11} />
                  <YAxis stroke="#7A5A63" fontSize={11} allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area
                    type="monotone"
                    dataKey="completed"
                    name="Completed"
                    stroke="#821E3B"
                    fillOpacity={1}
                    fill="url(#completedGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="created"
                    name="Created"
                    stroke="#C6A36B"
                    fillOpacity={0.18}
                    fill="#C6A36B"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Weekly Productivity Trends */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Weekly Productivity Score Trend</CardTitle>
              <CardDescription>4-week momentum trajectory</CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data?.weeklyTrends ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(182,106,124,0.18)" />
                  <XAxis dataKey="week" stroke="#7A5A63" fontSize={11} />
                  <YAxis stroke="#7A5A63" fontSize={11} domain={[0, 100]} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line
                    type="monotone"
                    dataKey="score"
                    name="Score (%)"
                    stroke="#541326"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#C6A36B' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Time Spent Per Category */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Estimated Hours Per Category</CardTitle>
              <CardDescription>Workload allocation by task category</CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.timePerCategory ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(182,106,124,0.18)" />
                  <XAxis dataKey="category" stroke="#7A5A63" fontSize={11} />
                  <YAxis stroke="#7A5A63" fontSize={11} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="hours" name="Hours" fill="#821E3B" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Status & Overdue Breakdown + Project Progress */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Task Status &amp; Overdue Distribution</CardTitle>
              <CardDescription>Current backlog health</CardDescription>
            </CardHeader>
            <CardContent className="h-72 flex items-center justify-center">
              {(data?.statusBreakdown.length ?? 0) === 0 ? (
                <p className="text-xs text-[var(--muted-foreground)]">No tasks recorded.</p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data?.statusBreakdown ?? []}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={88}
                      paddingAngle={4}
                    >
                      {(data?.statusBreakdown ?? []).map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {(data?.projectProgress.length ?? 0) > 0 && (
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-sm">Project Progress Comparison</CardTitle>
                <CardDescription>Completion percentage across active initiatives</CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.projectProgress ?? []} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(182,106,124,0.18)" />
                    <XAxis type="number" domain={[0, 100]} stroke="#7A5A63" fontSize={11} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={130}
                      stroke="#7A5A63"
                      fontSize={11}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar
                      dataKey="progress"
                      name="Progress (%)"
                      fill="#541326"
                      radius={[0, 6, 6, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
