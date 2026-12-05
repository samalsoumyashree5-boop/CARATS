import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ensureUserSeedRecords, getAuthenticatedContext } from '@/lib/supabase/auth';
import { updateAutomationSchema } from '@/lib/validations/schemas';

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;

  await ensureUserSeedRecords(user.id, user.email ?? '');

  const { data, error } = await supabase
    .from('automations')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ automations: data ?? [] });
}

const patchBodySchema = updateAutomationSchema.extend({
  id: z.string().uuid(),
});

export async function PATCH(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;

  try {
    const body = await request.json();
    const parsed = patchBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { id, ...updates } = parsed.data;
    const { data, error } = await supabase
      .from('automations')
      .update(updates)
      .eq('id', id)
      .eq('user_id', user.id)
      .select('*')
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || 'Automation not found' },
        { status: error ? 500 : 404 }
      );
    }

    return NextResponse.json({ automation: data });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
