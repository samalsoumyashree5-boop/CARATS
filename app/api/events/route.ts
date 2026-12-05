import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/supabase/auth';
import { createEventSchema } from '@/lib/validations/schemas';
import { detectEventConflicts } from '@/lib/utils/format';

export async function GET(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;

  const { searchParams } = new URL(request.url);
  const start = searchParams.get('start');
  const end = searchParams.get('end');

  let query = supabase.from('events').select('*').eq('user_id', user.id);
  if (start) query = query.gte('end_time', start);
  if (end) query = query.lte('start_time', end);

  const { data, error } = await query.order('start_time', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const events = data ?? [];
  const conflicts = detectEventConflicts(events).map(([a, b]) => ({
    firstId: a.id,
    secondId: b.id,
    message: `"${a.title}" overlaps with "${b.title}"`,
  }));

  return NextResponse.json({ events, conflicts });
}

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;

  try {
    const body = await request.json();
    const parsed = createEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const start = new Date(input.start_time);
    const end = new Date(input.end_time);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      return NextResponse.json(
        { error: 'End time must be after start time' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from('events')
      .insert({
        user_id: user.id,
        title: input.title,
        description: input.description,
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        all_day: input.all_day,
        category: input.category,
        location: input.location,
        color: input.color,
        reminder_minutes: input.reminder_minutes,
        project_id: input.project_id || null,
        task_id: input.task_id || null,
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ event: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400 });
  }
}
