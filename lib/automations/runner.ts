import 'server-only';
import { Type } from '@google/genai';
import type { SupabaseClient } from '@supabase/supabase-js';
import { isGeminiConfigured } from '@/lib/env';
import { generateStructuredJson } from '@/lib/ai/gemini';
import { loadWorkspaceSnapshot } from '@/lib/ai/assistant';
import { buildDailyBriefingPrompt } from '@/lib/ai/prompts';
import type { Automation } from '@/types/database';

export async function runSingleAutomation(
  supabase: SupabaseClient,
  automation: Automation
): Promise<{ status: 'success' | 'error' | 'skipped'; output: string }> {
  const userId = automation.user_id;
  const now = new Date();
  const nowIso = now.toISOString();

  try {
    let status: 'success' | 'error' | 'skipped' = 'success';
    let output = '';

    switch (automation.trigger_type) {
      case 'daily_briefing': {
        if (!isGeminiConfigured()) {
          status = 'skipped';
          output = 'Skipped AI Daily Briefing because GEMINI_API_KEY is not configured.';
          break;
        }
        const snapshot = await loadWorkspaceSnapshot(supabase, userId);
        const briefing = await generateStructuredJson<{
          summary: string;
          top_priority: string;
          focus_recommendation: string;
          risk_level: string;
        }>({
          systemInstruction:
            'You are CARATS AI Operations Manager creating a concise morning executive briefing.',
          prompt: buildDailyBriefingPrompt(snapshot),
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              top_priority: { type: Type.STRING },
              focus_recommendation: { type: Type.STRING },
              risk_level: { type: Type.STRING },
            },
            required: ['summary', 'top_priority', 'focus_recommendation', 'risk_level'],
          },
        });

        await supabase.from('notifications').insert({
          user_id: userId,
          title: 'Your AI Daily Briefing',
          message: `${briefing.summary} Top priority: ${briefing.top_priority}.`,
          type: 'briefing',
          category: 'automation',
          action_url: '/dashboard',
          metadata: briefing,
        });

        output = briefing.summary;
        break;
      }

      case 'deadline_alert': {
        const windowHours = Number(automation.config?.window_hours ?? 48);
        const cutoff = new Date(now.getTime() + windowHours * 3600 * 1000).toISOString();

        const { data: dueSoon } = await supabase
          .from('tasks')
          .select('id, title, due_date, priority')
          .eq('user_id', userId)
          .neq('status', 'completed')
          .gte('due_date', nowIso)
          .lte('due_date', cutoff)
          .order('due_date', { ascending: true });

        if (!dueSoon || dueSoon.length === 0) {
          output = `No tasks due within the next ${windowHours} hours.`;
          break;
        }

        const preview = dueSoon
          .slice(0, 3)
          .map((t) => `"${t.title}"`)
          .join(', ');

        await supabase.from('notifications').insert({
          user_id: userId,
          title: `${dueSoon.length} Upcoming Deadline${dueSoon.length > 1 ? 's' : ''}`,
          message: `Tasks due in the next ${windowHours}h: ${preview}${dueSoon.length > 3 ? ` +${dueSoon.length - 3} more` : ''}.`,
          type: 'warning',
          category: 'deadline',
          action_url: '/dashboard/tasks',
        });

        output = `Alerted on ${dueSoon.length} upcoming task deadline(s).`;
        break;
      }

      case 'overdue_alert': {
        const { data: overdue } = await supabase
          .from('tasks')
          .select('id, title, due_date, priority')
          .eq('user_id', userId)
          .neq('status', 'completed')
          .lt('due_date', nowIso);

        if (!overdue || overdue.length === 0) {
          output = 'Zero overdue tasks detected.';
          break;
        }

        const preview = overdue
          .slice(0, 3)
          .map((t) => `"${t.title}"`)
          .join(', ');

        await supabase.from('notifications').insert({
          user_id: userId,
          title: `${overdue.length} Overdue Task${overdue.length > 1 ? 's' : ''} Need Attention`,
          message: `Overdue items: ${preview}. Open AI Assistant to reschedule cleanly.`,
          type: 'critical',
          category: 'overdue',
          action_url: '/dashboard/tasks',
        });

        output = `Escalated ${overdue.length} overdue task(s).`;
        break;
      }

      case 'weekly_summary': {
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 3600 * 1000).toISOString();
        const { data: tasks } = await supabase
          .from('tasks')
          .select('id, status, completed_at, estimated_minutes')
          .eq('user_id', userId);

        const all = tasks ?? [];
        const completedLastWeek = all.filter(
          (t) => t.status === 'completed' && t.completed_at && t.completed_at >= sevenDaysAgo
        );
        const totalMins = completedLastWeek.reduce((acc, t) => acc + (t.estimated_minutes || 0), 0);

        const summaryText = `Completed ${completedLastWeek.length} task(s) (${Math.round((totalMins / 60) * 10) / 10}h estimated focus) in the past 7 days.`;

        await supabase.from('notifications').insert({
          user_id: userId,
          title: 'Weekly Productivity Digest',
          message: summaryText,
          type: 'info',
          category: 'analytics',
          action_url: '/dashboard/analytics',
        });

        output = summaryText;
        break;
      }

      case 'workload_rebalance': {
        const maxDailyMinutes = Number(automation.config?.max_daily_minutes ?? 360);
        const startOfDay = new Date(now);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(now);
        endOfDay.setHours(23, 59, 59, 999);

        const { data: todayTasks } = await supabase
          .from('tasks')
          .select('estimated_minutes')
          .eq('user_id', userId)
          .neq('status', 'completed')
          .gte('due_date', startOfDay.toISOString())
          .lte('due_date', endOfDay.toISOString());

        const plannedMins = (todayTasks ?? []).reduce(
          (sum, t) => sum + (t.estimated_minutes || 30),
          0
        );

        if (plannedMins <= maxDailyMinutes) {
          output = `Daily workload balanced (${plannedMins}m / ${maxDailyMinutes}m capacity).`;
          break;
        }

        await supabase.from('notifications').insert({
          user_id: userId,
          title: 'Workload Capacity Exceeded',
          message: `You have ${Math.round((plannedMins / 60) * 10) / 10}h of tasks due today (above your ${Math.round((maxDailyMinutes / 60) * 10) / 10}h threshold). Ask CARATS AI to rebalance your schedule.`,
          type: 'warning',
          category: 'workload',
          action_url: '/dashboard/assistant',
        });

        output = `Detected overload (${plannedMins}m scheduled vs ${maxDailyMinutes}m limit).`;
        break;
      }
    }

    await supabase
      .from('automations')
      .update({
        last_run_at: nowIso,
        last_run_status: status,
        last_run_output: output,
      })
      .eq('id', automation.id)
      .eq('user_id', userId);

    return { status, output };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Automation execution failed';
    await supabase
      .from('automations')
      .update({
        last_run_at: nowIso,
        last_run_status: 'error',
        last_run_output: errMsg,
      })
      .eq('id', automation.id)
      .eq('user_id', userId);

    return { status: 'error', output: errMsg };
  }
}
