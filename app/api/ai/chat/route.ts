import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedContext } from '@/lib/supabase/auth';
import { normalizeGeminiError } from '@/lib/ai/gemini';
import { runOperationsAssistant } from '@/lib/ai/assistant';

const chatSchema = z.object({
  conversationId: z.string().uuid().optional(),
  message: z.string().trim().min(1, 'Message cannot be empty').max(6000),
});

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;

  try {
    const body = await request.json();
    const parsed = chatSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    let conversationId = parsed.data.conversationId;
    if (!conversationId) {
      const autoTitle = parsed.data.message.slice(0, 48);
      const { data: createdConv, error: convErr } = await supabase
        .from('conversations')
        .insert({
          user_id: user.id,
          title: autoTitle.length < parsed.data.message.length ? `${autoTitle}...` : autoTitle,
        })
        .select('*')
        .single();
      if (convErr || !createdConv) {
        return NextResponse.json({ error: 'Failed to initialize conversation' }, { status: 500 });
      }
      conversationId = createdConv.id;
    } else {
      const { data: existingConv } = await supabase
        .from('conversations')
        .select('id')
        .eq('id', conversationId)
        .eq('user_id', user.id)
        .single();
      if (!existingConv) {
        return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
      }
    }

    const { data: history } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })
      .limit(20);

    // Save user message first
    const { data: userMsg, error: userMsgErr } = await supabase
      .from('messages')
      .insert({
        user_id: user.id,
        conversation_id: conversationId,
        role: 'user',
        content: parsed.data.message,
        action_status: 'none',
      })
      .select('*')
      .single();

    if (userMsgErr) {
      return NextResponse.json({ error: userMsgErr.message }, { status: 500 });
    }

    const aiResult = await runOperationsAssistant({
      supabase,
      userId: user.id,
      history: history ?? [],
      userMessage: parsed.data.message,
    });

    const hasActions = aiResult.proposedActions.length > 0;

    const { data: assistantMsg, error: astErr } = await supabase
      .from('messages')
      .insert({
        user_id: user.id,
        conversation_id: conversationId,
        role: 'assistant',
        content: aiResult.reply,
        proposed_actions: aiResult.proposedActions,
        action_status: hasActions ? 'pending' : 'none',
      })
      .select('*')
      .single();

    if (astErr) {
      return NextResponse.json({ error: astErr.message }, { status: 500 });
    }

    await supabase
      .from('conversations')
      .update({ last_message_at: new Date().toISOString() })
      .eq('id', conversationId)
      .eq('user_id', user.id);

    return NextResponse.json({
      conversationId,
      userMessage: userMsg,
      assistantMessage: assistantMsg,
    });
  } catch (err) {
    const normalized = normalizeGeminiError(err);
    return NextResponse.json(
      { error: normalized.code, message: normalized.message },
      { status: normalized.status }
    );
  }
}
