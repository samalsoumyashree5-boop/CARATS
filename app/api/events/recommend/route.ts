import { NextResponse } from 'next/server';
import { Type } from '@google/genai';
import { z } from 'zod';
import { getAuthenticatedContext } from '@/lib/supabase/auth';
import { generateStructuredJson, normalizeGeminiError } from '@/lib/ai/gemini';

const recommendSchema = z.object({
  instruction: z.string().trim().min(3).max(500),
});

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;

  try {
    const body = await request.json();
    const parsed = recommendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Instruction is required' }, { status: 400 });
    }

    const now = new Date();
    const twoWeeks = new Date(now.getTime() + 14 * 24 * 3600 * 1000);

    const [eventsRes, prefsRes] = await Promise.all([
      supabase
        .from('events')
        .select('id, title, start_time, end_time, category')
        .eq('user_id', user.id)
        .gte('end_time', now.toISOString())
        .lte('start_time', twoWeeks.toISOString())
        .order('start_time', { ascending: true }),
      supabase.from('user_preferences').select('*').eq('user_id', user.id).maybeSingle(),
    ]);

    const result = await generateStructuredJson<{
      rationale: string;
      recommended_slots: Array<{
        title: string;
        start_time: string;
        end_time: string;
        category: string;
        reason: string;
      }>;
    }>({
      systemInstruction:
        'You are CARATS Smart Scheduler. Recommend 2 to 4 concrete conflict-free time slots as valid ISO-8601 timestamps honoring existing events and user preferences.',
      prompt: `Current timestamp: ${now.toISOString()}
User Request: "${parsed.data.instruction}"
User Preferences: ${JSON.stringify(prefsRes.data ?? {})}
Existing Calendar Events (DO NOT OVERLAP): ${JSON.stringify(eventsRes.data ?? [])}`,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          rationale: { type: Type.STRING },
          recommended_slots: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                start_time: { type: Type.STRING },
                end_time: { type: Type.STRING },
                category: { type: Type.STRING },
                reason: { type: Type.STRING },
              },
              required: ['title', 'start_time', 'end_time', 'category', 'reason'],
            },
          },
        },
        required: ['rationale', 'recommended_slots'],
      },
    });

    return NextResponse.json(result);
  } catch (err) {
    const normalized = normalizeGeminiError(err);
    return NextResponse.json(
      { error: normalized.code, message: normalized.message },
      { status: normalized.status }
    );
  }
}
