import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/supabase/auth';

export async function GET(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;

  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q')?.trim() ?? '';
  if (!q) {
    return NextResponse.json({ tasks: [], projects: [], events: [], notes: [], documents: [] });
  }

  const pattern = `%${q}%`;

  const [tasksRes, projectsRes, eventsRes, notesRes, docsRes] = await Promise.all([
    supabase
      .from('tasks')
      .select('id, title, status, priority, due_date')
      .eq('user_id', user.id)
      .ilike('title', pattern)
      .limit(6),
    supabase
      .from('projects')
      .select('id, name, status, progress')
      .eq('user_id', user.id)
      .ilike('name', pattern)
      .limit(6),
    supabase
      .from('events')
      .select('id, title, start_time')
      .eq('user_id', user.id)
      .ilike('title', pattern)
      .limit(6),
    supabase
      .from('notes')
      .select('id, title, folder')
      .eq('user_id', user.id)
      .or(`title.ilike.${pattern},content.ilike.${pattern}`)
      .limit(6),
    supabase
      .from('documents')
      .select('id, file_name, created_at')
      .eq('user_id', user.id)
      .ilike('file_name', pattern)
      .limit(6),
  ]);

  return NextResponse.json({
    tasks: tasksRes.data ?? [],
    projects: projectsRes.data ?? [],
    events: eventsRes.data ?? [],
    notes: notesRes.data ?? [],
    documents: docsRes.data ?? [],
  });
}
