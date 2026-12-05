import 'server-only';
import { randomUUID } from 'node:crypto';
import type { FunctionCall } from '@google/genai';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { ProposedAction, ProposedActionType, TaskPriority } from '@/types/database';
import { generateStructuredJson } from '@/lib/ai/gemini';
import { Type } from '@google/genai';

const MUTATING_TYPES = new Set<string>([
  'create_task',
  'update_task',
  'delete_task',
  'create_event',
  'update_event',
  'delete_event',
  'create_project',
  'generate_daily_plan',
  'create_note',
  'summarize_document',
]);

function normalizePriority(value: unknown): TaskPriority {
  if (
    value === 'low' ||
    value === 'medium' ||
    value === 'high' ||
    value === 'urgent' ||
    value === 'critical'
  ) {
    return value;
  }
  return 'medium';
}

export function functionCallsToProposedActions(calls: FunctionCall[]): ProposedAction[] {
  const proposals: ProposedAction[] = [];

  for (const call of calls) {
    if (!call.name || !MUTATING_TYPES.has(call.name)) continue;
    const args = (call.args ?? {}) as Record<string, unknown>;
    const type = call.name as ProposedActionType;

    let label = `Execute ${type}`;
    let description = 'Proposed operation';
    let destructive = false;

    switch (type) {
      case 'create_task':
        label = `Create Task: ${String(args.title || 'Untitled Task')}`;
        description = `Priority: ${String(args.priority || 'medium')} · Est: ${String(args.estimated_minutes || 30)}m${args.due_date ? ` · Due: ${String(args.due_date)}` : ''}`;
        break;
      case 'update_task':
        label = `Update Task${args.title ? `: ${String(args.title)}` : ''}`;
        description = `Updates task ${String(args.task_id || '')}${args.status ? ` → status=${String(args.status)}` : ''}${args.due_date ? ` · due=${String(args.due_date)}` : ''}`;
        break;
      case 'delete_task':
        label = `Delete Task`;
        description = `Permanently remove task ${String(args.task_id || '')}${args.reason ? ` (${String(args.reason)})` : ''}`;
        destructive = true;
        break;
      case 'create_event':
        label = `Schedule Event: ${String(args.title || 'Focus Block')}`;
        description = `${String(args.start_time || '')} → ${String(args.end_time || '')}`;
        break;
      case 'update_event':
        label = `Update Event${args.title ? `: ${String(args.title)}` : ''}`;
        description = `Reschedule event ${String(args.event_id || '')}`;
        break;
      case 'delete_event':
        label = `Cancel Calendar Event`;
        description = `Remove event ${String(args.event_id || '')}`;
        destructive = true;
        break;
      case 'create_project':
        label = `Create Project: ${String(args.name || 'New Project')}`;
        description = `${args.deadline ? `Deadline: ${String(args.deadline)}` : 'Active workspace project'}`;
        break;
      case 'generate_daily_plan': {
        const blocks = Array.isArray(args.blocks) ? args.blocks : [];
        label = `Apply Schedule Plan: ${String(args.plan_title || 'Daily Plan')}`;
        description = `Schedules ${blocks.length} time block(s)${args.date ? ` on ${String(args.date)}` : ''}`;
        break;
      }
      case 'create_note':
        label = `Save Smart Note: ${String(args.title || 'Note')}`;
        description = `Folder: ${String(args.folder || 'General')}`;
        break;
      case 'summarize_document':
        label = `Analyze & Summarize Document`;
        description = `Generate summary & extract deadlines for document ${String(args.document_id || '')}`;
        break;
    }

    proposals.push({
      id: randomUUID(),
      type,
      label,
      description,
      destructive,
      payload: args,
    });
  }

  return proposals;
}

export interface ActionExecutionSummary {
  actionId: string;
  type: ProposedActionType;
  ok: boolean;
  message: string;
  recordId?: string;
}

export async function executeApprovedActions(
  supabase: SupabaseClient,
  userId: string,
  actions: ProposedAction[]
): Promise<ActionExecutionSummary[]> {
  const results: ActionExecutionSummary[] = [];

  for (const action of actions) {
    const p = action.payload;
    try {
      switch (action.type) {
        case 'create_task': {
          const rawSubtasks = Array.isArray(p.subtasks) ? p.subtasks : [];
          const subtasks = rawSubtasks
            .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
            .map((title) => ({ id: randomUUID(), title: title.trim(), completed: false }));

          const priority = normalizePriority(p.priority);
          const taskInsert = {
            user_id: userId,
            title: String(p.title || 'Untitled Task').slice(0, 200),
            description: String(p.description || ''),
            due_date: p.due_date ? String(p.due_date) : null,
            priority,
            status: 'pending',
            category: String(p.category || 'General').slice(0, 60),
            estimated_minutes: Math.max(5, Math.min(1440, Number(p.estimated_minutes || 30))),
            project_id: typeof p.project_id === 'string' && p.project_id ? p.project_id : null,
            subtasks,
            ai_generated: true,
          };

          let { data, error } = await supabase
            .from('tasks')
            .insert(taskInsert)
            .select('id, title')
            .single();

          if (error?.code === '23514' && priority === 'urgent') {
            const retry = await supabase
              .from('tasks')
              .insert({ ...taskInsert, priority: 'critical' })
              .select('id, title')
              .single();
            data = retry.data;
            error = retry.error;
          }

          if (error || !data) throw error ?? new Error('Unable to create task');
          results.push({
            actionId: action.id,
            type: action.type,
            ok: true,
            message: `Created task "${data.title}"`,
            recordId: data.id,
          });
          break;
        }

        case 'update_task': {
          const taskId = String(p.task_id || '');
          const updates: Record<string, unknown> = {};
          if (p.title !== undefined) updates.title = String(p.title);
          if (p.description !== undefined) updates.description = String(p.description);
          if (p.due_date !== undefined) updates.due_date = p.due_date ? String(p.due_date) : null;
          if (p.priority !== undefined) updates.priority = normalizePriority(p.priority);
          if (p.status === 'pending' || p.status === 'in_progress' || p.status === 'completed') {
            updates.status = p.status;
            updates.completed_at = p.status === 'completed' ? new Date().toISOString() : null;
          }
          if (p.category !== undefined) updates.category = String(p.category);
          if (p.estimated_minutes !== undefined) {
            updates.estimated_minutes = Math.max(5, Math.min(1440, Number(p.estimated_minutes)));
          }

          let { data, error } = await supabase
            .from('tasks')
            .update(updates)
            .eq('id', taskId)
            .eq('user_id', userId)
            .select('id, title')
            .single();

          if (error?.code === '23514' && updates.priority === 'urgent') {
            const retry = await supabase
              .from('tasks')
              .update({ ...updates, priority: 'critical' })
              .eq('id', taskId)
              .eq('user_id', userId)
              .select('id, title')
              .single();
            data = retry.data;
            error = retry.error;
          }

          if (error || !data) throw error ?? new Error('Unable to update task');
          results.push({
            actionId: action.id,
            type: action.type,
            ok: true,
            message: `Updated task "${data.title}"`,
            recordId: data.id,
          });
          break;
        }

        case 'delete_task': {
          const taskId = String(p.task_id || '');
          const { error } = await supabase
            .from('tasks')
            .delete()
            .eq('id', taskId)
            .eq('user_id', userId);
          if (error) throw error;
          results.push({
            actionId: action.id,
            type: action.type,
            ok: true,
            message: `Deleted task ${taskId}`,
            recordId: taskId,
          });
          break;
        }

        case 'create_event': {
          const start = new Date(String(p.start_time));
          const end = new Date(String(p.end_time));
          if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
            throw new Error('Invalid start_time or end_time for calendar event');
          }

          const { data, error } = await supabase
            .from('events')
            .insert({
              user_id: userId,
              title: String(p.title || 'Focus Block').slice(0, 200),
              description: String(p.description || ''),
              start_time: start.toISOString(),
              end_time: end.toISOString(),
              category: String(p.category || 'Focus').slice(0, 60),
              location: String(p.location || ''),
              color: '#821E3B',
              project_id: typeof p.project_id === 'string' && p.project_id ? p.project_id : null,
              task_id: typeof p.task_id === 'string' && p.task_id ? p.task_id : null,
            })
            .select('id, title')
            .single();

          if (error) throw error;
          results.push({
            actionId: action.id,
            type: action.type,
            ok: true,
            message: `Scheduled "${data.title}"`,
            recordId: data.id,
          });
          break;
        }

        case 'update_event': {
          const eventId = String(p.event_id || '');
          const updates: Record<string, unknown> = {};
          if (p.title !== undefined) updates.title = String(p.title);
          if (p.start_time !== undefined) updates.start_time = new Date(String(p.start_time)).toISOString();
          if (p.end_time !== undefined) updates.end_time = new Date(String(p.end_time)).toISOString();
          if (p.category !== undefined) updates.category = String(p.category);

          const { data, error } = await supabase
            .from('events')
            .update(updates)
            .eq('id', eventId)
            .eq('user_id', userId)
            .select('id, title')
            .single();

          if (error) throw error;
          results.push({
            actionId: action.id,
            type: action.type,
            ok: true,
            message: `Updated event "${data.title}"`,
            recordId: data.id,
          });
          break;
        }

        case 'delete_event': {
          const eventId = String(p.event_id || '');
          const { error } = await supabase
            .from('events')
            .delete()
            .eq('id', eventId)
            .eq('user_id', userId);
          if (error) throw error;
          results.push({
            actionId: action.id,
            type: action.type,
            ok: true,
            message: `Deleted event ${eventId}`,
            recordId: eventId,
          });
          break;
        }

        case 'create_project': {
          const rawMilestones = Array.isArray(p.milestones) ? p.milestones : [];
          const milestones = rawMilestones
            .filter((m): m is string => typeof m === 'string' && m.trim().length > 0)
            .map((title) => ({
              id: randomUUID(),
              title: title.trim(),
              due_date: null,
              completed: false,
            }));

          const { data, error } = await supabase
            .from('projects')
            .insert({
              user_id: userId,
              name: String(p.name || 'New Project').slice(0, 150),
              description: String(p.description || ''),
              start_date: p.start_date ? String(p.start_date).slice(0, 10) : null,
              deadline: p.deadline ? String(p.deadline).slice(0, 10) : null,
              status: p.status === 'planning' ? 'planning' : 'active',
              milestones,
              color: '#541326',
            })
            .select('id, name')
            .single();

          if (error) throw error;
          results.push({
            actionId: action.id,
            type: action.type,
            ok: true,
            message: `Created project "${data.name}"`,
            recordId: data.id,
          });
          break;
        }

        case 'generate_daily_plan': {
          const blocks = Array.isArray(p.blocks)
            ? (p.blocks as Array<Record<string, unknown>>)
            : [];
          const inserts = blocks
            .map((b) => {
              const start = new Date(String(b.start_time));
              const end = new Date(String(b.end_time));
              if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
                return null;
              }
              return {
                user_id: userId,
                title: String(b.title || 'Planned Focus Block').slice(0, 200),
                description: `Part of plan: ${String(p.plan_title || 'Daily Plan')}`,
                start_time: start.toISOString(),
                end_time: end.toISOString(),
                category: String(b.category || 'Focus').slice(0, 60),
                color: '#821E3B',
                task_id: typeof b.task_id === 'string' && b.task_id ? b.task_id : null,
              };
            })
            .filter((item): item is NonNullable<typeof item> => item !== null);

          if (inserts.length === 0) {
            throw new Error('No valid time blocks were provided in plan');
          }

          const { error } = await supabase.from('events').insert(inserts);
          if (error) throw error;
          results.push({
            actionId: action.id,
            type: action.type,
            ok: true,
            message: `Applied ${inserts.length} time block(s) for "${String(p.plan_title || 'Daily Plan')}"`,
          });
          break;
        }

        case 'create_note': {
          const tags = Array.isArray(p.tags)
            ? p.tags.filter((t): t is string => typeof t === 'string')
            : [];
          const { data, error } = await supabase
            .from('notes')
            .insert({
              user_id: userId,
              title: String(p.title || 'AI Note').slice(0, 200),
              content: String(p.content || ''),
              folder: String(p.folder || 'General').slice(0, 80),
              tags,
            })
            .select('id, title')
            .single();
          if (error) throw error;
          results.push({
            actionId: action.id,
            type: action.type,
            ok: true,
            message: `Saved note "${data.title}"`,
            recordId: data.id,
          });
          break;
        }

        case 'summarize_document': {
          const docId = String(p.document_id || '');
          const { data: doc, error: docErr } = await supabase
            .from('documents')
            .select('*')
            .eq('id', docId)
            .eq('user_id', userId)
            .single();
          if (docErr || !doc) throw new Error('Document not found');

          const intel = await generateStructuredJson<{
            summary: string;
            key_points: string[];
            deadlines: Array<{ title: string; date: string; priority: TaskPriority }>;
          }>({
            systemInstruction:
              'Analyze the document text accurately. Extract concise summary, key insights, and any explicit deadlines.',
            prompt: `Filename: ${doc.file_name}\n\nDocument Content:\n${String(doc.extracted_text || '').slice(0, 24000)}`,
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

          const { error: updErr } = await supabase
            .from('documents')
            .update({
              ai_summary: intel.summary,
              key_points: intel.key_points,
              extracted_deadlines: intel.deadlines,
            })
            .eq('id', docId)
            .eq('user_id', userId);

          if (updErr) throw updErr;
          results.push({
            actionId: action.id,
            type: action.type,
            ok: true,
            message: `Summarized "${doc.file_name}"`,
            recordId: docId,
          });
          break;
        }
      }
    } catch (err) {
      results.push({
        actionId: action.id,
        type: action.type,
        ok: false,
        message: err instanceof Error ? err.message : 'Execution failed',
      });
    }
  }

  return results;
}
