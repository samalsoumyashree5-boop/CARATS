import { NextResponse } from 'next/server';
import { Type } from '@google/genai';
import { getAuthenticatedContext } from '@/lib/supabase/auth';
import { generateStructuredJson, normalizeGeminiError } from '@/lib/ai/gemini';
import type { TaskPriority } from '@/types/database';

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;
  const { id } = await context.params;

  const { data: doc, error } = await supabase
    .from('documents')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single();

  if (error || !doc) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  }

  try {
    const intel = await generateStructuredJson<{
      summary: string;
      key_points: string[];
      deadlines: Array<{ title: string; date: string; priority: TaskPriority }>;
    }>({
      systemInstruction:
        'Extract a crisp executive summary, 3-6 key insights, and any explicit dates/deadlines from this document.',
      prompt: `Filename: ${doc.file_name}\n\nText:\n${String(doc.extracted_text || '').slice(0, 24000)}`,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          key_points: { type: Type.ARRAY, items: { type: Type.STRING } },
          deadlines: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                date: { type: Type.STRING },
                priority: { type: Type.STRING },
              },
              required: ['title', 'date', 'priority'],
            },
          },
        },
        required: ['summary', 'key_points', 'deadlines'],
      },
    });

    const { data: updated, error: updErr } = await supabase
      .from('documents')
      .update({
        ai_summary: intel.summary,
        key_points: intel.key_points,
        extracted_deadlines: intel.deadlines,
      })
      .eq('id', id)
      .eq('user_id', user.id)
      .select('*')
      .single();

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    return NextResponse.json({ document: updated });
  } catch (err) {
    const normalized = normalizeGeminiError(err);
    return NextResponse.json(
      { error: normalized.code, message: normalized.message },
      { status: normalized.status }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;
  const { id } = await context.params;

  const { data: doc } = await supabase
    .from('documents')
    .select('storage_path')
    .eq('id', id)
    .eq('user_id', user.id)
    .single();

  if (doc?.storage_path && !doc.storage_path.startsWith('inline:')) {
    await supabase.storage.from('documents').remove([doc.storage_path]);
  }

  const { error } = await supabase
    .from('documents')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}
