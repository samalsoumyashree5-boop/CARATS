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
  documents: Pick<DocumentRecord, 'id' | 'file_name' | 'ai_summary' | 'extracted_deadlines' | 'created_at'>[];
}

export function buildAssistantSystemPrompt(snapshot: WorkspaceSnapshot): string {
  const tz = snapshot.preferences?.timezone || snapshot.profile?.timezone || 'UTC';
  const workStart = snapshot.preferences?.work_start_hour ?? 9;
  const workEnd = snapshot.preferences?.work_end_hour ?? 18;
  const focusBlock = snapshot.preferences?.preferred_focus_block ?? 90;

  const openTasks = snapshot.tasks.filter((t) => t.status !== 'completed');
  const overdueTasks = openTasks.filter(
    (t) => t.due_date && new Date(t.due_date).getTime() < new Date(snapshot.nowIso).getTime()
  );

  const tasksSummary = openTasks
    .slice(0, 25)
    .map(
      (t) =>
        `- [${t.id}] "${t.title}" | status=${t.status} | priority=${t.priority} | category=${t.category} | est=${t.estimated_minutes}m | due=${t.due_date ?? 'none'} | project_id=${t.project_id ?? 'none'}`
    )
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

  return `You are CARATS, an elite Personal AI Operations Manager.
Tagline: "One intelligent workspace. Your entire life, under control."

Current timestamp: ${snapshot.nowIso}
User: ${snapshot.profile?.full_name || 'Operator'} (${snapshot.profile?.role || 'Member'})
Timezone: ${tz}
Work window: ${String(workStart).padStart(2, '0')}:00 to ${String(workEnd).padStart(2, '0')}:00 | Preferred focus block: ${focusBlock} minutes.

LIVE WORKSPACE SNAPSHOT:
Open Tasks (${openTasks.length} total, ${overdueTasks.length} overdue):
${tasksSummary || '(none)'}

Upcoming & Recent Calendar Events (${snapshot.events.length}):
${eventsSummary || '(none)'}

Projects (${snapshot.projects.length}):
${projectsSummary || '(none)'}

Documents (${snapshot.documents.length}):
${docsSummary || '(none)'}

OPERATING RULES:
1. Ground every recommendation, schedule, conflict check, and priority ranking in the user's ACTUAL data above or by calling read tools (list_tasks, get_calendar, list_projects, search_notes, list_documents). Never invent fake tasks or events as already existing.
2. When the user requests any state-changing action (creating/updating/deleting tasks, scheduling calendar events, creating projects, generating a daily plan, saving a note, or summarizing a document), ALWAYS invoke the corresponding function tool(s).
3. CRITICAL SAFETY RULE: State-changing tool calls are presented to the user as structured Action Proposals with Confirm / Edit / Cancel buttons. Therefore, in your natural-language message, explain clearly what you are proposing and ask the user to confirm (e.g., "I can create a 2-hour DSA study session tomorrow from 6:00 PM to 8:00 PM. Would you like me to add it to your calendar?"). Do NOT claim an action has already been saved before user confirmation.
4. For ISO datetimes in tool arguments, always emit valid ISO-8601 strings relative to Current timestamp (${snapshot.nowIso}). Avoid overlapping existing calendar events unless specifically replacing them.
5. Be concise, operational, sharp, and practical.`;
}

export function buildDailyBriefingPrompt(snapshot: WorkspaceSnapshot): string {
  return `Generate a concise, high-signal "Your AI Daily Briefing" for ${snapshot.profile?.full_name || 'the user'} based strictly on their current workspace snapshot.
Current timestamp: ${snapshot.nowIso}
Open tasks: ${JSON.stringify(snapshot.tasks.filter((t) => t.status !== 'completed').slice(0, 20))}
Completed tasks count: ${snapshot.tasks.filter((t) => t.status === 'completed').length}
Upcoming events: ${JSON.stringify(snapshot.events.slice(0, 15))}
Projects: ${JSON.stringify(snapshot.projects.slice(0, 10))}

Return JSON with:
- summary: 2-4 crisp sentences referencing their real tasks, top priority, deadlines, and schedule balance (example tone: "Good morning! You have 5 tasks scheduled today. Your database assignment is your highest priority..."). If they have no tasks/events yet, encourage them to create their first operational plan without fabricating fake tasks.
- top_priority: title of the single most urgent task or project milestone (or "No urgent tasks yet")
- focus_recommendation: one concrete tactical recommendation for today
- risk_level: "low" | "moderate" | "elevated"`;
}
