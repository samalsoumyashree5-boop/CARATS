import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/supabase/auth';
import { createProjectSchema } from '@/lib/validations/schemas';

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;

  const [projectsRes, tasksRes] = await Promise.all([
    supabase
      .from('projects')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('tasks')
      .select('id, project_id, title, status, priority, due_date')
      .eq('user_id', user.id),
  ]);

  if (projectsRes.error) {
    return NextResponse.json({ error: projectsRes.error.message }, { status: 500 });
  }

  const tasks = tasksRes.data ?? [];
  const projects = (projectsRes.data ?? []).map((p) => {
    const linked = tasks.filter((t) => t.project_id === p.id);
    const completed = linked.filter((t) => t.status === 'completed').length;
    const delayed = linked.filter(
      (t) => t.status !== 'completed' && t.due_date && new Date(t.due_date) < new Date()
    ).length;

    return {
      ...p,
      task_count: linked.length,
      completed_task_count: completed,
      delayed_task_count: delayed,
    };
  });

  return NextResponse.json({ projects });
}

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;

  try {
    const body = await request.json();
    const parsed = createProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const { data, error } = await supabase
      .from('projects')
      .insert({
        user_id: user.id,
        name: input.name,
        description: input.description,
        start_date: input.start_date || null,
        deadline: input.deadline || null,
        status: input.status,
        progress: input.progress,
        color: input.color,
        milestones: input.milestones,
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ project: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400 });
  }
}
