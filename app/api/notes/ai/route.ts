import { NextResponse } from 'next/server';
import { Type } from '@google/genai';
import { z } from 'zod';
import { getAuthenticatedContext } from '@/lib/supabase/auth';
import { DEFAULT_GEMINI_MODEL, generateStructuredJson, getGeminiClient, normalizeGeminiError } from '@/lib/ai/gemini';

const noteAiSchema = z.object({
  action: z.enum(['summarize', 'extract_tasks', 'connect_notes', 'ask_kb']),
  noteId: z.string().uuid().optional(),
  question: z.string().max(1000).optional(),
});

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;

  try {
    const body = await request.json();
    const parsed = noteAiSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    const { action, noteId, question } = parsed.data;

    if (action === 'ask_kb') {
      if (!question?.trim()) {
        return NextResponse.json({ error: 'Question is required' }, { status: 400 });
      }
      const { data: notes } = await supabase
        .from('notes')
        .select('id, title, folder, tags, content, ai_summary')
        .eq('user_id', user.id)
        .limit(40);

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: DEFAULT_GEMINI_MODEL,
        contents: `Question: ${question}\n\nUser Notes:\n${JSON.stringify(notes ?? [])}`,
        config: {
          systemInstruction:
            'Answer strictly based on the provided user notes. Cite note titles when answering. If the notes do not contain the answer, say so clearly.',
          temperature: 0.2,
        },
      });

      return NextResponse.json({ answer: response.text || 'No response generated.' });
    }

    if (!noteId) {
      return NextResponse.json({ error: 'noteId is required' }, { status: 400 });
    }

    const { data: note, error } = await supabase
      .from('notes')
      .select('*')
      .eq('id', noteId)
      .eq('user_id', user.id)
      .single();

    if (error || !note) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    }

    if (action === 'summarize') {
      const result = await generateStructuredJson<{
        summary: string;
        suggested_tags: string[];
      }>({
        systemInstruction:
          'Summarize this personal knowledge note into a concise 2-4 sentence executive takeaway and suggest up to 4 concise tags.',
        prompt: `Title: ${note.title}\nFolder: ${note.folder}\nContent:\n${note.content}`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            suggested_tags: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['summary', 'suggested_tags'],
        },
      });

      const mergedTags = Array.from(new Set([...(note.tags ?? []), ...result.suggested_tags])).slice(0, 12);
      const { data: updated } = await supabase
        .from('notes')
        .update({ ai_summary: result.summary, tags: mergedTags })
        .eq('id', noteId)
        .eq('user_id', user.id)
        .select('*')
        .single();

      return NextResponse.json({ summary: result.summary, note: updated });
    }

    if (action === 'extract_tasks') {
      const result = await generateStructuredJson<{
        tasks: Array<{
          title: string;
          description: string;
          priority: 'low' | 'medium' | 'high' | 'critical';
          estimated_minutes: number;
        }>;
      }>({
        systemInstruction:
          'Extract actionable next-step tasks from the user note. Return only genuine action items present in the text.',
        prompt: `Title: ${note.title}\nContent:\n${note.content}`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  priority: { type: Type.STRING },
                  estimated_minutes: { type: Type.INTEGER },
                },
                required: ['title', 'description', 'priority', 'estimated_minutes'],
              },
            },
          },
          required: ['tasks'],
        },
      });

      return NextResponse.json({ extractedTasks: result.tasks });
    }

    // connect_notes
    const { data: allNotes } = await supabase
      .from('notes')
      .select('id, title, folder, tags, content')
      .eq('user_id', user.id)
      .neq('id', noteId)
      .limit(35);

    const related = await generateStructuredJson<{
      related_ids: string[];
      rationale: string;
    }>({
      systemInstruction:
        'Identify up to 5 note IDs from the candidate list that are most semantically related to the target note.',
      prompt: `Target Note: ${JSON.stringify({ id: note.id, title: note.title, content: note.content })}\nCandidates: ${JSON.stringify(allNotes ?? [])}`,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          related_ids: { type: Type.ARRAY, items: { type: Type.STRING } },
          rationale: { type: Type.STRING },
        },
        required: ['related_ids', 'rationale'],
      },
    });

    const validIds = new Set((allNotes ?? []).map((n) => n.id));
    const filteredIds = related.related_ids.filter((id) => validIds.has(id));

    const { data: updated } = await supabase
      .from('notes')
      .update({ related_note_ids: filteredIds })
      .eq('id', noteId)
      .eq('user_id', user.id)
      .select('*')
      .single();

    return NextResponse.json({
      relatedIds: filteredIds,
      rationale: related.rationale,
      note: updated,
    });
  } catch (err) {
    const normalized = normalizeGeminiError(err);
    return NextResponse.json(
      { error: normalized.code, message: normalized.message },
      { status: normalized.status }
    );
  }
}
