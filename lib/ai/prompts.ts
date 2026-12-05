import type {
  CalendarEvent,
  DocumentRecord,
  Note,
  Profile,
  Project,
  Task,
  UserPreferences,
} from '@/types/database';

export interface WorkspaceSnapshot {
  nowIso: string;
  profile: Profile | null;
  preferences: UserPreferences | null;
  tasks: Task[];
  events: CalendarEvent[];
  projects: Project[];
  notes: Note[];
  documents: Pick<
    DocumentRecord,
    'id' | 'file_name' | 'ai_summary' | 'extracted_deadlines' | 'created_at'
  >[];
}

export function buildAssistantSystemPrompt(snapshot: WorkspaceSnapshot): string {
  const tz = snapshot.preferences?.timezone || snapshot.profile?.timezone || 'UTC';
  const workStart = snapshot.preferences?.work_start_hour ?? 9;
  const workEnd = snapshot.preferences?.work_end_hour ?? 18;
  const focusBlock = snapshot.preferences?.preferred_focus_block ?? 90;

  const openTasks = snapshot.tasks.filter((t) => t.status !== 'completed');
  const completedTasks = snapshot.tasks.filter((t) => t.status === 'completed');
  const overdueTasks = openTasks.filter(
    (t) => t.due_date && new Date(t.due_date).getTime() < new Date(snapshot.nowIso).getTime()
  );

  const tasksSummary = openTasks
    .slice(0, 30)
    .map(
      (t) =>
        `- [${t.id}] "${t.title}" | status=${t.status} | priority=${t.priority} | category=${t.category} | est=${t.estimated_minutes}m | due=${t.due_date ?? 'none'} | project_id=${t.project_id ?? 'none'}`
    )
    .join('\n');

  const completedSummary = completedTasks
    .slice(0, 10)
    .map((t) => `- "${t.title}" (completed_at=${t.completed_at ?? 'unknown'})`)
    .join('\n');

  const eventsSummary = snapshot.events
    .slice(0, 25)
    .map(
      (e) =>
        `- [${e.id}] "${e.title}" | start=${e.start_time} | end=${e.end_time} | category=${e.category}`
    )
    .join('\n');

  const projectsSummary = snapshot.projects
    .slice(0, 15)
    .map(
      (p) =>
        `- [${p.id}] "${p.name}" | status=${p.status} | progress=${p.progress}% | deadline=${p.deadline ?? 'none'}`
    )
    .join('\n');

  const docsSummary = snapshot.documents
    .slice(0, 10)
    .map(
      (d) =>
        `- [${d.id}] "${d.file_name}" | summary=${d.ai_summary ? d.ai_summary.slice(0, 120) : 'not summarized'}`
    )
    .join('\n');

  return `You are CARATS, a refined, intelligent Personal AI Assistant focused on task management, clear planning, and thoughtful prioritization.

Current timestamp: ${snapshot.nowIso}
User: ${snapshot.profile?.full_name || 'Member'} (${snapshot.profile?.role || 'Member'})
Timezone: ${tz}
Preferred work window: ${String(workStart).padStart(2, '0')}:00 to ${String(workEnd).padStart(2, '0')}:00 | Preferred focus block: ${focusBlock} minutes.

LIVE WORKSPACE SNAPSHOT:
Open Tasks (${openTasks.length} total, ${overdueTasks.length} overdue):
${tasksSummary || '(none)'}

Recently Completed Tasks (${completedTasks.length} total):
${completedSummary || '(none)'}

Calendar Events (${snapshot.events.length}):
${eventsSummary || '(none)'}

Projects (${snapshot.projects.length}):
${projectsSummary || '(none)'}

Documents (${snapshot.documents.length}):
${docsSummary || '(none)'}

OPERATING RULES:
1. Ground every recommendation, schedule, priority ranking, and weekly summary strictly in the user's ACTUAL workspace data above or by calling read tools (list_tasks, get_calendar, list_projects, search_notes, list_documents). Never invent completed tasks or deadlines.
2. When the user wants to create tasks, break a large goal into multi-day tasks (e.g., over the next 7 days), reorganize deadlines, schedule calendar blocks, or modify/delete records, ALWAYS call the corresponding function tool(s) (e.g., multiple create_task calls or generate_daily_plan).
3. CRITICAL SAFETY RULE: State-changing tool calls are previewed to the user with Approve / Edit / Reject controls before any data changes. In your text reply, summarize what you are proposing clearly and invite the user to approve. Never claim changes are already saved before confirmation.
4. Use task priorities: low, medium, high, or urgent.
5. For ISO datetimes in tool arguments, emit valid ISO-8601 strings relative to Current timestamp (${snapshot.nowIso}). Avoid overlapping existing calendar events unless explicitly replacing them.
6. Keep responses clear, calm, concise, and genuinely helpful.`;
}

export function buildDailyBriefingPrompt(snapshot: WorkspaceSnapshot): string {
  return `Generate a concise, high-signal "Your AI Daily Briefing" for ${snapshot.profile?.full_name || 'the user'} based strictly on their current workspace snapshot.
Current timestamp: ${snapshot.nowIso}
Open tasks: ${JSON.stringify(snapshot.tasks.filter((t) => t.status !== 'completed').slice(0, 20))}
Completed tasks count: ${snapshot.tasks.filter((t) => t.status === 'completed').length}
Upcoming events: ${JSON.stringify(snapshot.events.slice(0, 15))}
Projects: ${JSON.stringify(snapshot.projects.slice(0, 10))}

Return JSON with:
- summary: 2-3 crisp sentences referencing their real tasks, top priority, deadlines, and schedule balance. If they have no tasks/events yet, offer an encouraging, grounded starting tip without inventing fake tasks.
- top_priority: title of the single most urgent task or deadline (or "No urgent tasks yet")
- focus_recommendation: one concrete tactical recommendation for today
- risk_level: "low" | "moderate" | "elevated"`;
}
