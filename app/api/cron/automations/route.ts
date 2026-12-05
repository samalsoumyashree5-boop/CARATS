import { NextResponse } from 'next/server';
import { isSupabaseAdminConfigured } from '@/lib/env';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { runSingleAutomation } from '@/lib/automations/runner';
import type { Automation } from '@/types/database';

function shouldRunThisHour(automation: Automation, utcHour: number, utcDay: number): boolean {
  switch (automation.trigger_type) {
    case 'daily_briefing': {
      const targetHour = Number(automation.config?.hour ?? 8);
      return utcHour === targetHour;
    }
    case 'deadline_alert':
      return utcHour % 4 === 0;
    case 'overdue_alert':
      return utcHour === 9;
    case 'weekly_summary':
      return utcDay === 0 && utcHour === 18;
    case 'workload_rebalance':
      return utcHour === 10;
    default:
      return false;
  }
}

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get('authorization');

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized cron caller' }, { status: 401 });
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      {
        error: 'CRON_NOT_CONFIGURED',
        message: 'SUPABASE_SERVICE_ROLE_KEY is required for background scheduled automations.',
      },
      { status: 503 }
    );
  }

  const admin = createSupabaseAdminClient();
  const { data: automations, error } = await admin
    .from('automations')
    .select('*')
    .eq('enabled', true);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const now = new Date();
  const utcHour = now.getUTCHours();
  const utcDay = now.getUTCDay();
  const { searchParams } = new URL(request.url);
  const forceAll = searchParams.get('force') === 'true';

  const eligible = (automations ?? []).filter((a) =>
    forceAll ? true : shouldRunThisHour(a as Automation, utcHour, utcDay)
  );

  const summary = await Promise.all(
    eligible.map(async (auto) => {
      const res = await runSingleAutomation(admin, auto as Automation);
      return { id: auto.id, trigger: auto.trigger_type, ...res };
    })
  );

  return NextResponse.json({
    executedAt: now.toISOString(),
    checkedTotal: automations?.length ?? 0,
    triggeredCount: summary.length,
    results: summary,
  });
}
