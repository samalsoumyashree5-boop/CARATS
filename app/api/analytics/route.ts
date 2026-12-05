import { NextResponse } from 'next/server';
import { eachDayOfInterval, format, startOfWeek, subDays } from 'date-fns';
import { getAuthenticatedContext } from '@/lib/supabase/auth';
import { computeWeeklyProductivityScore, isTaskOverdue } from '@/lib/utils/format';

export async function GET(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;

  const { searchParams } = new URL(request.url);
  const daysParam = Number(searchParams.get('days') || 14);
  const days = daysParam === 30 ? 30 : daysParam === 7 ? 7 : 14;

  const [tasksRes, projectsRes, eventsRes] = await Promise.all([
    supabase.from('tasks').select('*').eq('user_id', user.id),
    supabase.from('projects').select('*').eq('user_id', user.id),
    supabase.from('events').select('*').eq('user_id', user.id),
  ]);

  const tasks = tasksRes.data ?? [];
  const projects = projectsRes.data ?? [];
  const events = eventsRes.data ?? [];

  const now = new Date();
  const start = subDays(now, days - 1);
  const intervalDays = eachDayOfInterval({ start, end: now });

  // Tasks completed & created per day
  const dailyCompletion = intervalDays.map((day) => {
    const key = format(day, 'yyyy-MM-dd');
    const label = format(day, 'MMM d');
    const completed = tasks.filter(
      (t) => t.completed_at && t.completed_at.slice(0, 10) === key
    ).length;
    const created = tasks.filter((t) => t.created_at.slice(0, 10) === key).length;
    return { date: label, completed, created };
  });

  // Weekly productivity trends (last 4 weeks)
  const weeklyTrends = Array.from({ length: 4 }, (_, idx) => {
    const weekOffset = 3 - idx;
    const weekStart = startOfWeek(subDays(now, weekOffset * 7), { weekStartsOn: 1 });
    const weekEnd = new Date(weekStart.getTime() + 7 * 24 * 3600 * 1000);
    const weekTasks = tasks.filter((t) => {
      const created = new Date(t.created_at);
      const completed = t.completed_at ? new Date(t.completed_at) : null;
      return (
        (created >= weekStart && created < weekEnd) ||
        (completed && completed >= weekStart && completed < weekEnd)
      );
    });
    const completedCount = weekTasks.filter((t) => t.status === 'completed').length;
    const score =
      weekTasks.length > 0 ? computeWeeklyProductivityScore(weekTasks) : 0;

    return {
      week: `Wk of ${format(weekStart, 'MMM d')}`,
      score,
      completed: completedCount,
      total: weekTasks.length,
    };
  });

  // Time spent / estimated minutes per category
  const categoryMap = new Map<string, { minutes: number; count: number }>();
  for (const t of tasks) {
    const cat = t.category || 'General';
    const curr = categoryMap.get(cat) ?? { minutes: 0, count: 0 };
    curr.minutes += t.estimated_minutes || 30;
    curr.count += 1;
    categoryMap.set(cat, curr);
  }
  const timePerCategory = Array.from(categoryMap.entries()).map(([category, val]) => ({
    category,
    hours: Math.round((val.minutes / 60) * 10) / 10,
    tasks: val.count,
  }));

  // Status & overdue breakdown
  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const inProgressCount = tasks.filter((t) => t.status === 'in_progress').length;
  const overdueCount = tasks.filter((t) => isTaskOverdue(t)).length;
  const pendingOnTrackCount = Math.max(
    0,
    tasks.filter((t) => t.status === 'pending').length -
      tasks.filter((t) => t.status === 'pending' && isTaskOverdue(t)).length
  );

  const statusBreakdown = [
    { name: 'Completed', value: completedCount, color: '#2E6F54' },
    { name: 'In Progress', value: inProgressCount, color: '#821E3B' },
    { name: 'Pending', value: pendingOnTrackCount, color: '#C6A36B' },
    { name: 'Overdue', value: overdueCount, color: '#991B1B' },
  ].filter((item) => item.value > 0);

  const projectProgress = projects.map((p) => {
    const linked = tasks.filter((t) => t.project_id === p.id);
    const done = linked.filter((t) => t.status === 'completed').length;
    return {
      name: p.name.length > 20 ? `${p.name.slice(0, 18)}…` : p.name,
      progress: p.progress,
      tasksDone: done,
      tasksTotal: linked.length,
    };
  });

  const completionPercentage =
    tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  return NextResponse.json({
    summary: {
      totalTasks: tasks.length,
      completedTasks: completedCount,
      completionPercentage,
      overdueCount,
      overdueRate: tasks.length > 0 ? Math.round((overdueCount / tasks.length) * 100) : 0,
      weeklyScore: computeWeeklyProductivityScore(tasks),
      scheduledEventsCount: events.length,
      activeProjectsCount: projects.filter((p) => p.status === 'active').length,
    },
    dailyCompletion,
    weeklyTrends,
    timePerCategory,
    statusBreakdown,
    projectProgress,
  });
}
