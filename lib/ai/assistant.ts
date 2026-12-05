import 'server-only';
import type { Content, FunctionCall } from '@google/genai';
import type { SupabaseClient } from '@supabase/supabase-js';
import { generateContentWithFallback } from '@/lib/ai/gemini';
import { buildAssistantSystemPrompt, type WorkspaceSnapshot } from '@/lib/ai/prompts';
import { caratsFunctionDeclarations, READ_ONLY_TOOLS } from '@/lib/ai/tools';
import { functionCallsToProposedActions } from '@/lib/ai/action-parser';
import type { Message, ProposedAction } from '@/types/database';

export async function loadWorkspaceSnapshot(
  supabase: SupabaseClient,
  userId: string
): Promise<WorkspaceSnapshot> {
  const [profileRes, prefsRes, tasksRes, eventsRes, projectsRes, notesRes, docsRes] =
    await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('user_preferences').select('*').eq('user_id', userId).maybeSingle(),
      supabase
        .from('tasks')
        .select('*')
        .eq('user_id', userId)
        .order('due_date', { ascending: true, nullsFirst: false })
        .limit(60),
      supabase
        .from('events')
        .select('*')
        .eq('user_id', userId)
        .order('start_time', { ascending: true })
        .limit(50),
      supabase
        .from('projects')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(25),
      supabase
        .from('notes')
        .select('*')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
        .limit(20),
      supabase
        .from('documents')
        .select('id, file_name, ai_summary, extracted_deadlines, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(15),
    ]);

  return {
    nowIso: new Date().toISOString(),
    profile: profileRes.data ?? null,
    preferences: prefsRes.data ?? null,
    tasks: tasksRes.data ?? [],
    events: eventsRes.data ?? [],
    projects: projectsRes.data ?? [],
    notes: notesRes.data ?? [],
    documents: docsRes.data ?? [],
  };
}

async function runReadOnlyTool(
  supabase: SupabaseClient,
  userId: string,
  call: FunctionCall
): Promise<Record<string, unknown>> {
  const args = (call.args ?? {}) as Record<string, unknown>;

  switch (call.name) {
    case 'list_tasks': {
      let query = supabase.from('tasks').select('*').eq('user_id', userId);
      if (typeof args.status === 'string') query = query.eq('status', args.status);
      if (typeof args.priority === 'string') query = query.eq('priority', args.priority);
      if (typeof args.project_id === 'string') query = query.eq('project_id', args.project_id);
      const { data } = await query.order('due_date', { ascending: true }).limit(40);
      return { tasks: data ?? [] };
    }
    case 'get_calendar': {
      let query = supabase.from('events').select('*').eq('user_id', userId);
      if (typeof args.start_date === 'string') query = query.gte('end_time', args.start_date);
      if (typeof args.end_date === 'string') query = query.lte('start_time', args.end_date);
      const { data } = await query.order('start_time', { ascending: true }).limit(40);
      return { events: data ?? [] };
    }
    case 'list_projects': {
      let query = supabase.from('projects').select('*').eq('user_id', userId);
      if (typeof args.status === 'string') query = query.eq('status', args.status);
      const { data } = await query.order('deadline', { ascending: true }).limit(25);
      return { projects: data ?? [] };
    }
    case 'search_notes': {
      let query = supabase
        .from('notes')
        .select('id, title, folder, tags, content, ai_summary')
        .eq('user_id', userId);
      if (typeof args.folder === 'string') query = query.eq('folder', args.folder);
      if (typeof args.query === 'string' && args.query.trim()) {
        query = query.or(`title.ilike.%${args.query}%,content.ilike.%${args.query}%`);
      }
      const { data } = await query.limit(15);
      return { notes: data ?? [] };
    }
    case 'list_documents': {
      let query = supabase
        .from('documents')
        .select('id, file_name, ai_summary, extracted_deadlines, key_points, created_at')
        .eq('user_id', userId);
      if (typeof args.query === 'string' && args.query.trim()) {
        query = query.ilike('file_name', `%${args.query}%`);
      }
      const { data } = await query.limit(15);
      return { documents: data ?? [] };
    }
    default:
      return { error: `Unknown read tool ${call.name}` };
  }
}

export async function runOperationsAssistant({
  supabase,
  userId,
  history,
  userMessage,
}: {
  supabase: SupabaseClient;
  userId: string;
  history: Message[];
  userMessage: string;
}): Promise<{
  reply: string;
  proposedActions: ProposedAction[];
  modelUsed: string;
}> {
  const snapshot = await loadWorkspaceSnapshot(supabase, userId);
  const systemInstruction = buildAssistantSystemPrompt(snapshot);

  const sanitizedHistory = history
    .slice(-12)
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && m.content.trim().length > 0)
    .map((m) => ({
      role: m.role === 'assistant' ? ('model' as const) : ('user' as const),
      parts: [{ text: m.content.trim() }],
    }));

  const contents: Content[] = [
    ...sanitizedHistory,
    {
      role: 'user' as const,
      parts: [{ text: userMessage.trim() }],
    },
  ];

  const allProposedCalls: FunctionCall[] = [];
  let finalReply = '';
  let lastModelUsed = '';

  // Allow up to 3 read-tool resolution rounds before returning reply + proposed mutating actions
  for (let hop = 0; hop < 3; hop++) {
    const { response, modelUsed } = await generateContentWithFallback({
      contents,
      config: {
        systemInstruction,
        tools: [{ functionDeclarations: caratsFunctionDeclarations }],
      },
    });

    lastModelUsed = modelUsed;
    const calls = response.functionCalls ?? [];
    const readCalls = calls.filter((c) => c.name && READ_ONLY_TOOLS.has(c.name));
    const mutatingCalls = calls.filter((c) => c.name && !READ_ONLY_TOOLS.has(c.name));

    if (mutatingCalls.length > 0) {
      allProposedCalls.push(...mutatingCalls);
    }

    if (response.text?.trim()) {
      finalReply = response.text.trim();
    }

    if (readCalls.length === 0) {
      break;
    }

    const modelParts = response.candidates?.[0]?.content?.parts ?? [];
    contents.push({
      role: 'model',
      parts: modelParts,
    });

    const responseParts = await Promise.all(
      readCalls.map(async (call) => ({
        functionResponse: {
          name: call.name!,
          response: await runReadOnlyTool(supabase, userId, call),
        },
      }))
    );

    contents.push({
      role: 'user',
      parts: responseParts,
    });
  }

  const proposedActions = functionCallsToProposedActions(allProposedCalls);

  if (!finalReply && proposedActions.length > 0) {
    finalReply = `I prepared ${proposedActions.length} proposed action${
      proposedActions.length > 1 ? 's' : ''
    } based on your request and current tasks. Review the preview below and approve or reject.`;
  }

  if (!finalReply) {
    finalReply =
      'I reviewed your workspace. Let me know what task, daily plan, or priority breakdown you would like to prepare next.';
  }

  return {
    reply: finalReply,
    proposedActions,
    modelUsed: lastModelUsed,
  };
}
