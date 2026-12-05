import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/supabase/auth';
import { createNoteSchema } from '@/lib/validations/schemas';

export async function GET(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;

  const { searchParams } = new URL(request.url);
  const folder = searchParams.get('folder');
  const tag = searchParams.get('tag');
  const search = searchParams.get('search');

  let query = supabase.from('notes').select('*').eq('user_id', user.id);
  if (folder && folder !== 'all') query = query.eq('folder', folder);
  if (tag) query = query.contains('tags', [tag]);
  if (search && search.trim()) {
    query = query.or(`title.ilike.%${search.trim()}%,content.ilike.%${search.trim()}%`);
  }

  const { data, error } = await query
    .order('pinned', { ascending: false })
    .order('updated_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ notes: data ?? [] });
}

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;

  try {
    const body = await request.json();
    const parsed = createNoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const { data, error } = await supabase
      .from('notes')
      .insert({
        user_id: user.id,
        title: input.title,
        content: input.content,
        folder: input.folder,
        tags: input.tags,
        pinned: input.pinned,
        project_id: input.project_id || null,
        ai_summary: input.ai_summary || null,
        related_note_ids: input.related_note_ids,
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ note: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400 });
  }
}
