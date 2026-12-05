import { NextResponse } from 'next/server';
import { ensureUserSeedRecords, getAuthenticatedContext } from '@/lib/supabase/auth';
import { updateSettingsSchema } from '@/lib/validations/schemas';
import { getEnvConfigStatus } from '@/lib/env';

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;

  await ensureUserSeedRecords(user.id, user.email ?? '');

  const [profileRes, prefsRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase.from('user_preferences').select('*').eq('user_id', user.id).single(),
  ]);

  return NextResponse.json({
    profile: profileRes.data ?? null,
    preferences: prefsRes.data ?? null,
    integrations: getEnvConfigStatus(),
  });
}

export async function PATCH(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;

  try {
    const body = await request.json();
    const parsed = updateSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const profileUpdates: Record<string, unknown> = {};
    if (d.full_name !== undefined) profileUpdates.full_name = d.full_name;
    if (d.role !== undefined) profileUpdates.role = d.role;
    if (d.avatar_url !== undefined) profileUpdates.avatar_url = d.avatar_url || null;
    if (d.timezone !== undefined) profileUpdates.timezone = d.timezone;

    const prefUpdates: Record<string, unknown> = {};
    if (d.theme !== undefined) prefUpdates.theme = d.theme;
    if (d.work_start_hour !== undefined) prefUpdates.work_start_hour = d.work_start_hour;
    if (d.work_end_hour !== undefined) prefUpdates.work_end_hour = d.work_end_hour;
    if (d.preferred_focus_block !== undefined) {
      prefUpdates.preferred_focus_block = d.preferred_focus_block;
    }
    if (d.daily_briefing_enabled !== undefined) {
      prefUpdates.daily_briefing_enabled = d.daily_briefing_enabled;
    }
    if (d.briefing_hour !== undefined) prefUpdates.briefing_hour = d.briefing_hour;
    if (d.email_alerts !== undefined) prefUpdates.email_alerts = d.email_alerts;
    if (d.ai_auto_categorize !== undefined) prefUpdates.ai_auto_categorize = d.ai_auto_categorize;
    if (d.timezone !== undefined) prefUpdates.timezone = d.timezone;

    if (Object.keys(profileUpdates).length > 0) {
      const { error } = await supabase
        .from('profiles')
        .update(profileUpdates)
        .eq('id', user.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (Object.keys(prefUpdates).length > 0) {
      let { error } = await supabase
        .from('user_preferences')
        .update(prefUpdates)
        .eq('user_id', user.id);

      if (error?.code === '23514' && prefUpdates.theme === 'light') {
        const retry = await supabase
          .from('user_preferences')
          .update({ ...prefUpdates, theme: 'system' })
          .eq('user_id', user.id);
        error = retry.error;
      }

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const [profileRes, prefsRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).single(),
      supabase.from('user_preferences').select('*').eq('user_id', user.id).single(),
    ]);

    return NextResponse.json({
      profile: profileRes.data,
      preferences: prefsRes.data,
    });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400 });
  }
}
