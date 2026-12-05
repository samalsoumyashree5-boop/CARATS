import 'server-only';
import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function getAuthenticatedContext() {
  if (!isSupabaseConfigured()) {
    return {
      configured: false as const,
      user: null,
      supabase: null,
      errorResponse: NextResponse.json(
        {
          error: 'SUPABASE_NOT_CONFIGURED',
          message:
            'Supabase environment variables are missing. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.',
        },
        { status: 503 }
      ),
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      configured: true as const,
      user: null,
      supabase,
      errorResponse: NextResponse.json(
        { error: 'UNAUTHORIZED', message: 'Authentication required' },
        { status: 401 }
      ),
    };
  }

  return {
    configured: true as const,
    user,
    supabase,
    errorResponse: null,
  };
}

export async function ensureUserSeedRecords(userId: string, email: string, fullName?: string) {
  const supabase = await createSupabaseServerClient();

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', userId)
    .maybeSingle();

  if (!profile) {
    await supabase.from('profiles').insert({
      id: userId,
      email,
      full_name: fullName || email.split('@')[0] || 'Operator',
    });
  }

  const { data: prefs } = await supabase
    .from('user_preferences')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();

  if (!prefs) {
    await supabase.from('user_preferences').insert({ user_id: userId });
  }

  const { count } = await supabase
    .from('automations')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId);

  if (!count || count === 0) {
    await supabase.from('automations').insert([
      {
        user_id: userId,
        name: 'Daily Morning Briefing',
        description:
          'Synthesizes tasks, calendar events, and top priorities into an AI executive briefing every morning.',
        trigger_type: 'daily_briefing',
        schedule_cron: '0 8 * * *',
        enabled: true,
        config: { hour: 8 },
      },
      {
        user_id: userId,
        name: 'Upcoming Deadline Radar',
        description:
          'Monitors tasks and project milestones due within the next 48 hours and triggers proactive alerts.',
        trigger_type: 'deadline_alert',
        schedule_cron: '0 */4 * * *',
        enabled: true,
        config: { window_hours: 48 },
      },
      {
        user_id: userId,
        name: 'Overdue Task Escalation',
        description:
          'Flags overdue tasks each morning so high-priority commitments never slip silently.',
        trigger_type: 'overdue_alert',
        schedule_cron: '0 9 * * *',
        enabled: true,
        config: {},
      },
      {
        user_id: userId,
        name: 'Weekly Productivity Digest',
        description:
          'Compiles completion velocity, focus time, and category metrics every Sunday evening.',
        trigger_type: 'weekly_summary',
        schedule_cron: '0 18 * * 0',
        enabled: true,
        config: { day: 'sunday' },
      },
      {
        user_id: userId,
        name: 'Workload Rebalance Advisor',
        description:
          'Detects daily over-capacity (> 6 hours scheduled) and generates an AI rescheduling proposal.',
        trigger_type: 'workload_rebalance',
        schedule_cron: '0 10 * * *',
        enabled: true,
        config: { max_daily_minutes: 360 },
      },
    ]);
  }
}
