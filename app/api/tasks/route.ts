import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/supabase/auth';
import { createTaskSchema } from '@/lib/validations/schemas';

export async function GET(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status');
  const priority = searchParams.get('priority');
  const projectId = searchParams.get('project_id');
  const search = searchParams.get('search');

  let query = supabase
    .from('tasks')
    .select('*, project:projects(id, name, color)')
    .eq('user_id', user.id);

  if (status && status !== 'all') query = query.eq('status', status);
  if (priority && priority !== 'all') query = query.eq('priority', priority);
  if (projectId && projectId !== 'all') query = query.eq('project_id', projectId);
  if (search && search.trim()) {
    query = query.or(`title.ilike.%${search.trim()}%,description.ilike.%${search.trim()}%`);
  }

  const { data, error } = await query
    .order('position', { ascending: true })
    .order('due_date', { ascending: true, nullsFirst: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ tasks: data ?? [] });
}

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;

  try {
    const body = await request.json();
    const parsed = createTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const taskPayload = {
      user_id: user.id,
      title: input.title,
      description: input.description,
      due_date: input.due_date || null,
      priority: input.priority,
      status: input.status,
      category: input.category,
      estimated_minutes: input.estimated_minutes,
      project_id: input.project_id || null,
      subtasks: input.subtasks,
      ai_generated: input.ai_generated,
      completed_at: input.status === 'completed' ? new Date().toISOString() : null,
    };

    let { data, error } = await supabase
      .from('tasks')
      .insert(taskPayload)
      .select('*, project:projects(id, name, color)')
      .single();

    if (error?.code === '23514' && taskPayload.priority === 'urgent') {
      const retry = await supabase
        .from('tasks')
        .insert({ ...taskPayload, priority: 'critical' })
        .select('*, project:projects(id, name, color)')
        .single();
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ task: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400 });
  }
}
