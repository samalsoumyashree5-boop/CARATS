import { NextResponse } from 'next/server';
import {
  ensureUserSeedRecords,
  extractUserMetadataProfile,
  getAuthenticatedContext,
} from '@/lib/supabase/auth';
import { computeWeeklyProductivityScore, isTaskOverdue } from '@/lib/utils/format';
import { isGeminiConfigured } from '@/lib/env';

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;

  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);
  const next7Days = new Date(now.getTime() + 7 * 24 * 3600 * 1000);

  const [initialProfileRes, initialPrefsRes, tasksRes, eventsRes, projectsRes, notifRes] =
    await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      supabase.from('user_preferences').select('*').eq('user_id', user.id).maybeSingle(),
      supabase
        .from('tasks')
        .select('*, project:projects(id, name, color)')
        .eq('user_id', user.id)
        .order('due_date', { ascending: true, nullsFirst: false }),
      supabase
        .from('events')
        .select('*')
        .eq('user_id', user.id)
        .gte('end_time', startOfToday.toISOString())
        .lte('start_time', next7Days.toISOString())
        .order('start_time', { ascending: true }),
      supabase
        .from('projects')
        .select('*')
        .eq('user_id', user.id)
        .in('status', ['active', 'planning'])
        .order('deadline', { ascending: true, nullsFirst: false }),
      supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(12),
    ]);

  let profileRes = initialProfileRes;
  let prefsRes = initialPrefsRes;

  if (!profileRes.data || !prefsRes.data) {
    const { fullName, avatarUrl } = extractUserMetadataProfile(user);
    await ensureUserSeedRecords(user.id, user.email ?? '', fullName, avatarUrl, supabase);
    const [seededProfile, seededPrefs] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      supabase.from('user_preferences').select('*').eq('user_id', user.id).maybeSingle(),
    ]);
    profileRes = seededProfile;
    prefsRes = seededPrefs;
  }

  const tasks = tasksRes.data ?? [];
  const events = eventsRes.data ?? [];
  const projects = projectsRes.data ?? [];
  const notifications = notifRes.data ?? [];

  const todayTasks = tasks.filter((t) => {
    if (t.status === 'completed') return false;
    if (!t.due_date) return t.status === 'in_progress';
    const d = new Date(t.due_date);
    return d >= startOfToday && d <= endOfToday;
  });

  const overdueTasks = tasks.filter((t) => isTaskOverdue(t));

  const upcomingDeadlines = tasks
    .filter((t) => {
      if (t.status === 'completed' || !t.due_date) return false;
      const d = new Date(t.due_date);
      return d > endOfToday && d <= next7Days;
    })
    .slice(0, 8);

  const completedTasksCount = tasks.filter((t) => t.status === 'completed').length;
  const completionRate =
    tasks.length > 0 ? Math.round((completedTasksCount / tasks.length) * 100) : 0;

  return NextResponse.json({
    profile: profileRes.data ?? null,
    preferences: prefsRes.data ?? null,
    geminiConfigured: isGeminiConfigured(),
    stats: {
      totalTasks: tasks.length,
      completedTasks: completedTasksCount,
      pendingTasks: tasks.filter((t) => t.status !== 'completed').length,
      todayTasksCount: todayTasks.length,
      overdueCount: overdueTasks.length,
      completionRate,
      weeklyProductivityScore: computeWeeklyProductivityScore(tasks),
      activeProjectsCount: projects.length,
      upcomingEventsCount: events.length,
    },
    todayTasks,
    overdueTasks,
    upcomingDeadlines,
    upcomingEvents: events.slice(0, 8),
    activeProjects: projects.slice(0, 6),
    notifications,
  });
}
