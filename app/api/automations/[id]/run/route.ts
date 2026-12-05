import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/supabase/auth';
import { runSingleAutomation } from '@/lib/automations/runner';
import type { Automation } from '@/types/database';

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;
  const { id } = await context.params;

  const { data: automation, error } = await supabase
    .from('automations')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single();

  if (error || !automation) {
    return NextResponse.json({ error: 'Automation not found' }, { status: 404 });
  }

  const result = await runSingleAutomation(supabase, automation as Automation);
  const { data: updated } = await supabase
    .from('automations')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single();

  return NextResponse.json({
    result,
    automation: updated,
  });
}
