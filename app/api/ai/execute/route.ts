import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/supabase/auth';
import { executeActionsSchema } from '@/lib/validations/schemas';
import { executeApprovedActions } from '@/lib/ai/action-parser';
import type { ProposedAction } from '@/types/database';

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;

  try {
    const body = await request.json();
    const parsed = executeActionsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid action approval payload', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { messageId, decision, actions: editedActions } = parsed.data;

    const { data: msg, error: msgErr } = await supabase
      .from('messages')
      .select('*')
      .eq('id', messageId)
      .eq('user_id', user.id)
      .single();

    if (msgErr || !msg) {
      return NextResponse.json({ error: 'Message not found' }, { status: 404 });
    }

    if (msg.action_status !== 'pending') {
      return NextResponse.json(
        { error: `Actions already resolved with status: ${msg.action_status}` },
        { status: 409 }
      );
    }

    if (decision === 'reject') {
      const { data: updated } = await supabase
        .from('messages')
        .update({ action_status: 'rejected' })
        .eq('id', messageId)
        .eq('user_id', user.id)
        .select('*')
        .single();

      return NextResponse.json({ status: 'rejected', message: updated, results: [] });
    }

    const actionsToRun: ProposedAction[] =
      editedActions && editedActions.length > 0
        ? editedActions
        : ((msg.proposed_actions ?? []) as ProposedAction[]);

    if (actionsToRun.length === 0) {
      return NextResponse.json({ error: 'No actions to execute' }, { status: 400 });
    }

    const results = await executeApprovedActions(supabase, user.id, actionsToRun);
    const anyFailed = results.some((r) => !r.ok);
    const nextStatus = anyFailed && results.every((r) => !r.ok) ? 'failed' : 'executed';

    const { data: updated } = await supabase
      .from('messages')
      .update({
        proposed_actions: actionsToRun,
        action_status: nextStatus,
        metadata: {
          ...(typeof msg.metadata === 'object' && msg.metadata ? msg.metadata : {}),
          executionResults: results,
          executedAt: new Date().toISOString(),
        },
      })
      .eq('id', messageId)
      .eq('user_id', user.id)
      .select('*')
      .single();

    return NextResponse.json({
      status: nextStatus,
      results,
      message: updated,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Action execution failed' },
      { status: 500 }
    );
  }
}
