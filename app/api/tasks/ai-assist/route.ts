import { NextResponse } from 'next/server';
import { Type } from '@google/genai';
import { z } from 'zod';
import { getAuthenticatedContext } from '@/lib/supabase/auth';
import { generateStructuredJson, normalizeGeminiError } from '@/lib/ai/gemini';

const assistRequestSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(4000).optional().default(''),
});

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;

  try {
    const body = await request.json();
    const parsed = assistRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Task title is required' }, { status: 400 });
    }

    const result = await generateStructuredJson<{
      category: string;
      priority: 'low' | 'medium' | 'high' | 'critical';
      estimated_minutes: number;
      subtasks: string[];
    }>({
      systemInstruction:
        'You are CARATS AI Task Strategist. Given a task title and description, suggest the best category, priority level (low, medium, high, or critical), realistic duration in minutes (15 to 240), and 3-5 concrete subtasks.',
      prompt: `Task Title: ${parsed.data.title}\nDescription: ${parsed.data.description || '(none)'}`,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          category: { type: Type.STRING },
          priority: { type: Type.STRING },
          estimated_minutes: { type: Type.INTEGER },
          subtasks: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['category', 'priority', 'estimated_minutes', 'subtasks'],
      },
    });

    const validPriorities = ['low', 'medium', 'high', 'critical'] as const;
    const priority = validPriorities.includes(result.priority) ? result.priority : 'medium';

    return NextResponse.json({
      category: result.category || 'General',
      priority,
      estimated_minutes: Math.max(10, Math.min(480, Number(result.estimated_minutes || 45))),
      subtasks: (result.subtasks ?? []).slice(0, 6),
    });
  } catch (err) {
    const normalized = normalizeGeminiError(err);
    return NextResponse.json(
      { error: normalized.code, message: normalized.message },
      { status: normalized.status }
    );
  }
}
