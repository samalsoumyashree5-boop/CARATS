import { NextResponse } from 'next/server';
import { Type } from '@google/genai';
import { getAuthenticatedContext } from '@/lib/supabase/auth';
import { generateStructuredJson, normalizeGeminiError } from '@/lib/ai/gemini';
import { loadWorkspaceSnapshot } from '@/lib/ai/assistant';
import { buildDailyBriefingPrompt } from '@/lib/ai/prompts';

export async function POST() {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;

  try {
    const snapshot = await loadWorkspaceSnapshot(supabase, user.id);

    const briefing = await generateStructuredJson<{
      summary: string;
      top_priority: string;
      focus_recommendation: string;
      risk_level: 'low' | 'moderate' | 'elevated';
    }>({
      systemInstruction:
        'You are CARATS AI Operations Manager. Produce an accurate, personalized daily briefing grounded strictly in the user data provided.',
      prompt: buildDailyBriefingPrompt(snapshot),
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          top_priority: { type: Type.STRING },
          focus_recommendation: { type: Type.STRING },
          risk_level: { type: Type.STRING },
        },
        required: ['summary', 'top_priority', 'focus_recommendation', 'risk_level'],
      },
    });

    return NextResponse.json({
      briefing,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    const normalized = normalizeGeminiError(err);
    return NextResponse.json(
      { error: normalized.code, message: normalized.message },
      { status: normalized.status }
    );
  }
}
