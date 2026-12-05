import 'server-only';
import { NextResponse } from 'next/server';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { isSupabaseConfigured } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export function extractUserMetadataProfile(user: Pick<User, 'email' | 'user_metadata'>) {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const rawName =
    (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
    (typeof meta.name === 'string' && meta.name.trim()) ||
    '';
  const rawAvatar =
    (typeof meta.avatar_url === 'string' && meta.avatar_url.trim()) ||
    (typeof meta.picture === 'string' && meta.picture.trim()) ||
    null;

  return {
    fullName: rawName || user.email?.split('@')[0] || 'Operator',
    avatarUrl: rawAvatar,
  };
}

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

const DEFAULT_AUTOMATIONS = [
  {
    name: 'Daily Morning Briefing',
    description:
      'Synthesizes tasks, calendar events, and top priorities into an AI executive briefing every morning.',
    trigger_type: 'daily_briefing',
    schedule_cron: '0 8 * * *',
    enabled: true,
    config: { hour: 8 },
  },
  {
    name: 'Upcoming Deadline Radar',
    description:
      'Monitors tasks and project milestones due within the next 48 hours and triggers proactive alerts.',
    trigger_type: 'deadline_alert',
    schedule_cron: '0 */4 * * *',
    enabled: true,
    config: { window_hours: 48 },
  },
  {
    name: 'Overdue Task Escalation',
    description:
      'Flags overdue tasks each morning so high-priority commitments never slip silently.',
    trigger_type: 'overdue_alert',
    schedule_cron: '0 9 * * *',
    enabled: true,
    config: {},
  },
  {
    name: 'Weekly Productivity Digest',
    description:
      'Compiles completion velocity, focus time, and category metrics every Sunday evening.',
    trigger_type: 'weekly_summary',
    schedule_cron: '0 18 * * 0',
    enabled: true,
    config: { day: 'sunday' },
  },
  {
    name: 'Workload Rebalance Advisor',
    description:
      'Detects daily over-capacity (> 6 hours scheduled) and generates an AI rescheduling proposal.',
    trigger_type: 'workload_rebalance',
    schedule_cron: '0 10 * * *',
    enabled: true,
    config: { max_daily_minutes: 360 },
  },
] as const;

export async function ensureUserSeedRecords(
  userId: string,
  email: string,
  fullName?: string,
  avatarUrl?: string | null,
  client?: SupabaseClient
) {
  const supabase = client ?? (await createSupabaseServerClient());
  const resolvedName = fullName?.trim() || email.split('@')[0] || 'Operator';

  // 1. Idempotent profile creation — avoids duplicate profile insertion on concurrent OAuth/page requests
  const { data: existingProfile } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url')
    .eq('id', userId)
    .maybeSingle();

  if (!existingProfile) {
    await supabase.from('profiles').upsert(
      {
        id: userId,
        email,
        full_name: resolvedName,
        avatar_url: avatarUrl || null,
      },
      { onConflict: 'id', ignoreDuplicates: true }
    );
  } else {
    const profilePatch: Record<string, string> = {};
    if (!existingProfile.full_name && resolvedName) {
      profilePatch.full_name = resolvedName;
    }
    if (!existingProfile.avatar_url && avatarUrl) {
      profilePatch.avatar_url = avatarUrl;
    }
    if (Object.keys(profilePatch).length > 0) {
      await supabase.from('profiles').update(profilePatch).eq('id', userId);
    }
  }

  // 2. Idempotent user preferences creation
  await supabase
    .from('user_preferences')
    .upsert({ user_id: userId }, { onConflict: 'user_id', ignoreDuplicates: true });

  // 3. Idempotent default automations creation (only inserts missing trigger_types)
  const { data: existingAutos } = await supabase
    .from('automations')
    .select('trigger_type')
    .eq('user_id', userId);

  const existingTypes = new Set((existingAutos ?? []).map((a) => a.trigger_type));
  const missingAutos = DEFAULT_AUTOMATIONS.filter((a) => !existingTypes.has(a.trigger_type)).map(
    (a) => ({
      user_id: userId,
      ...a,
    })
  );

  if (missingAutos.length > 0) {
    const { error } = await supabase
      .from('automations')
      .upsert(missingAutos, { onConflict: 'user_id,trigger_type', ignoreDuplicates: true });

    // Fallback for databases where migration 003 unique index hasn't been applied yet
    if (error) {
      await supabase.from('automations').insert(missingAutos);
    }
  }
}
