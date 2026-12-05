import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { Type } from '@google/genai';
import { z } from 'zod';
import { getAuthenticatedContext } from '@/lib/supabase/auth';
import { generateStructuredJson, normalizeGeminiError } from '@/lib/ai/gemini';

const planActionSchema = z.object({
  mode: z.enum(['preview', 'apply']).default('preview'),
  milestones: z
    .array(
      z.object({
        title: z.string().min(1),
        due_date: z.string().nullable().optional(),
      })
    )
    .optional(),
  tasks: z
    .array(
      z.object({
        title: z.string().min(1),
        description: z.string().optional().default(''),
        priority: z.enum(['low', 'medium', 'high', 'urgent', 'critical']).default('medium'),
        estimated_minutes: z.number().int().min(5).max(1440).default(45),
        due_date: z.string().nullable().optional(),
      })
    )
    .optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;
  const { id } = await context.params;

  const { data: project, error: projErr } = await supabase
    .from('projects')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single();

  if (projErr || !project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  const { data: existingTasks } = await supabase
    .from('tasks')
    .select('*')
    .eq('project_id', id)
    .eq('user_id', user.id);

  try {
    const body = await request.json().catch(() => ({}));
    const parsed = planActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    if (parsed.data.mode === 'apply') {
      const nextMilestones = [
        ...(Array.isArray(project.milestones) ? project.milestones : []),
        ...(parsed.data.milestones ?? []).map((m) => ({
          id: randomUUID(),
          title: m.title,
          due_date: m.due_date || null,
          completed: false,
        })),
      ];

      if (nextMilestones.length > 0) {
        await supabase
          .from('projects')
          .update({ milestones: nextMilestones })
          .eq('id', id)
          .eq('user_id', user.id);
      }

      const taskInserts = (parsed.data.tasks ?? []).map((t) => ({
        user_id: user.id,
        project_id: id,
        title: t.title,
        description: t.description ?? '',
        priority: t.priority,
        status: 'pending',
        category: project.name.slice(0, 60),
        estimated_minutes: t.estimated_minutes,
        due_date: t.due_date || null,
        ai_generated: true,
      }));

      if (taskInserts.length > 0) {
        const { error: insertErr } = await supabase.from('tasks').insert(taskInserts);
        if (insertErr?.code === '23514') {
          await supabase.from('tasks').insert(
            taskInserts.map((t) => ({
              ...t,
              priority: t.priority === 'urgent' ? 'critical' : t.priority,
            }))
          );
        }
      }

      return NextResponse.json({
        applied: true,
        addedTasks: taskInserts.length,
        addedMilestones: parsed.data.milestones?.length ?? 0,
      });
    }

    const plan = await generateStructuredJson<{
      progress_summary: string;
      delayed_risks: string[];
      recommended_milestones: Array<{ title: string; due_date: string | null }>;
      recommended_tasks: Array<{
        title: string;
        description: string;
        priority: 'low' | 'medium' | 'high' | 'urgent';
        estimated_minutes: number;
        due_date: string | null;
      }>;
    }>({
      systemInstruction:
        'You are CARATS AI Project Strategist. Analyze the project details, timeline, and existing tasks. Summarize current progress, flag delayed or risky items, generate 3-4 sequential milestones, and break the goal into 4-6 concrete actionable tasks.',
      prompt: `Current date: ${new Date().toISOString()}
Project: ${JSON.stringify(project)}
Existing Tasks: ${JSON.stringify(existingTasks ?? [])}`,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          progress_summary: { type: Type.STRING },
          delayed_risks: { type: Type.ARRAY, items: { type: Type.STRING } },
          recommended_milestones: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                due_date: { type: Type.STRING, nullable: true },
              },
              required: ['title'],
            },
          },
          recommended_tasks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                priority: { type: Type.STRING },
                estimated_minutes: { type: Type.INTEGER },
                due_date: { type: Type.STRING, nullable: true },
              },
              required: ['title', 'description', 'priority', 'estimated_minutes'],
            },
          },
        },
        required: [
          'progress_summary',
          'delayed_risks',
          'recommended_milestones',
          'recommended_tasks',
        ],
      },
    });

    return NextResponse.json({ plan });
  } catch (err) {
    const normalized = normalizeGeminiError(err);
    return NextResponse.json(
      { error: normalized.code, message: normalized.message },
      { status: normalized.status }
    );
  }
}
