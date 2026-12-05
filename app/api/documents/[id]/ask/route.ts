import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedContext } from '@/lib/supabase/auth';
import { DEFAULT_GEMINI_MODEL, getGeminiClient, normalizeGeminiError } from '@/lib/ai/gemini';

const askSchema = z.object({
  question: z.string().trim().min(2).max(1500),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;
  const { id } = await context.params;

  try {
    const body = await request.json();
    const parsed = askSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Question is required' }, { status: 400 });
    }

    const { data: doc, error } = await supabase
      .from('documents')
      .select('id, file_name, extracted_text')
      .eq('id', id)
      .eq('user_id', user.id)
      .single();

    if (error || !doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: DEFAULT_GEMINI_MODEL,
      contents: `Document (${doc.file_name}):\n${String(doc.extracted_text || '').slice(0, 30000)}\n\nUser Question: ${parsed.data.question}`,
      config: {
        systemInstruction:
          'Answer the question accurately using only the provided document text. If the information is absent from the document, explicitly state that.',
        temperature: 0.2,
      },
    });

    return NextResponse.json({
      answer: response.text || 'Unable to generate an answer.',
    });
  } catch (err) {
    const normalized = normalizeGeminiError(err);
    return NextResponse.json(
      { error: normalized.code, message: normalized.message },
      { status: normalized.status }
    );
  }
}
