import { format, formatDistanceToNow, isPast, isToday, isTomorrow, parseISO } from 'date-fns';
import type { CalendarEvent, Task, TaskPriority } from '@/types/database';

export function getGreeting(hour = new Date().getHours()): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatDueDate(dateString: string | null): string {
  if (!dateString) return 'No due date';
  try {
    const parsed = parseISO(dateString);
    if (isToday(parsed)) return `Today, ${format(parsed, 'h:mm a')}`;
    if (isTomorrow(parsed)) return `Tomorrow, ${format(parsed, 'h:mm a')}`;
    return format(parsed, 'MMM d, yyyy');
  } catch {
    return dateString;
  }
}

export function formatRelativeTime(dateString: string): string {
  try {
    return formatDistanceToNow(parseISO(dateString), { addSuffix: true });
  } catch {
    return dateString;
  }
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export function isTaskOverdue(task: Pick<Task, 'due_date' | 'status'>): boolean {
  if (!task.due_date || task.status === 'completed') return false;
  try {
    return isPast(parseISO(task.due_date));
  } catch {
    return false;
  }
}

export function computeWeeklyProductivityScore(tasks: Task[]): number {
  if (tasks.length === 0) return 0;
  const completed = tasks.filter((t) => t.status === 'completed').length;
  const overdue = tasks.filter((t) => isTaskOverdue(t)).length;
  const inProgress = tasks.filter((t) => t.status === 'in_progress').length;

  const completionRatio = completed / tasks.length;
  const progressBonus = (inProgress / tasks.length) * 0.25;
  const overduePenalty = (overdue / tasks.length) * 0.4;

  const raw = Math.round((completionRatio * 0.85 + progressBonus - overduePenalty + 0.1) * 100);
  return Math.max(0, Math.min(100, raw));
}

export function detectEventConflicts(events: CalendarEvent[]): Array<[CalendarEvent, CalendarEvent]> {
  const sorted = [...events]
    .filter((e) => !e.all_day)
    .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());

  const conflicts: Array<[CalendarEvent, CalendarEvent]> = [];
  for (let i = 0; i < sorted.length; i++) {
    const current = sorted[i];
    const currentEnd = new Date(current.end_time).getTime();
    for (let j = i + 1; j < sorted.length; j++) {
      const next = sorted[j];
      const nextStart = new Date(next.start_time).getTime();
      if (nextStart < currentEnd) {
        conflicts.push([current, next]);
      } else {
        break;
      }
    }
  }
  return conflicts;
}

export const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  urgent: 4,
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

export function formatPriorityLabel(priority: TaskPriority | string): string {
  if (priority === 'critical' || priority === 'urgent') return 'Urgent';
  if (priority === 'high') return 'High';
  if (priority === 'medium') return 'Medium';
  return 'Low';
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
