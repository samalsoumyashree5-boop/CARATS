'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import {
  AlertCircle,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  GripVertical,
  Kanban,
  List,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/shared/empty-state';
import { TaskModal } from '@/components/tasks/task-modal';
import {
  PRIORITY_WEIGHT,
  formatDueDate,
  formatDuration,
  formatPriorityLabel,
  isTaskOverdue,
} from '@/lib/utils/format';
import type { Project, Task, TaskPriority, TaskStatus } from '@/types/database';

type TaskScopeTab = 'all' | 'today' | 'upcoming' | 'completed';

const COLUMNS: Array<{ id: TaskStatus; title: string; accent: string }> = [
  { id: 'pending', title: 'Pending', accent: 'text-[var(--muted-foreground)]' },
  { id: 'in_progress', title: 'In Progress', accent: 'text-[var(--primary)]' },
  { id: 'completed', title: 'Completed', accent: 'text-[var(--success)]' },
];

function PriorityBadge({ priority }: { priority: Task['priority'] }) {
  const variant =
    priority === 'urgent' || priority === 'critical'
      ? 'urgent'
      : priority === 'high'
        ? 'amber'
        : priority === 'medium'
          ? 'default'
          : 'neutral';
  return <Badge variant={variant}>{formatPriorityLabel(priority)}</Badge>;
}

function DraggableKanbanCard({
  task,
  onToggleComplete,
  onEdit,
  onRequestDelete,
}: {
  task: Task;
  onToggleComplete: (t: Task) => void;
  onEdit: (t: Task) => void;
  onRequestDelete: (t: Task) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
  });

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  const overdue = isTaskOverdue(task);
  const doneSubtasks = (task.subtasks ?? []).filter((s) => s.completed).length;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-xl border p-3.5 space-y-2.5 transition-shadow ${
        isDragging
          ? 'opacity-85 shadow-2xl border-[var(--primary)]/50 bg-[var(--surface-1)]'
          : 'bg-[var(--surface-1)]'
      } ${overdue ? 'border-[var(--danger)]/40' : 'border-[var(--border)]'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0">
          <button
            type="button"
            {...listeners}
            {...attributes}
            aria-label="Drag task"
            className="mt-0.5 text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-grab active:cursor-grabbing shrink-0"
          >
            <GripVertical className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onToggleComplete(task)}
            className="text-left min-w-0 cursor-pointer"
          >
            <p
              className={`text-xs font-medium leading-snug ${
                task.status === 'completed'
                  ? 'line-through text-[var(--muted-foreground)]'
                  : 'text-[var(--foreground)]'
              }`}
            >
              {task.title}
            </p>
          </button>
        </div>
        <PriorityBadge priority={task.priority} />
      </div>

      {task.description && (
        <p className="text-[11px] text-[var(--muted-foreground)] line-clamp-2 pl-6">
          {task.description}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pl-6 pt-1">
        <div className="flex flex-wrap items-center gap-2 text-[10px] text-[var(--muted-foreground)]">
          <span className="rounded bg-[var(--secondary)] px-1.5 py-0.5 text-[var(--foreground)]/80">
            {task.category}
          </span>
          <span className="flex items-center gap-1 font-mono">
            <Clock className="h-3 w-3" /> {formatDuration(task.estimated_minutes)}
          </span>
          {task.due_date && (
            <span className={overdue ? 'text-[var(--danger)] font-medium' : ''}>
              {formatDueDate(task.due_date)}
            </span>
          )}
          {(task.subtasks?.length ?? 0) > 0 && (
            <span className="text-[var(--primary)] font-medium">
              {doneSubtasks}/{task.subtasks.length} steps
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(task)}
            aria-label="Edit task"
            className="rounded p-1 text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)] cursor-pointer"
          >
            <Pencil className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => onRequestDelete(task)}
            aria-label="Delete task"
            className="rounded p-1 text-[var(--muted-foreground)] hover:bg-[var(--danger)]/15 hover:text-[var(--danger)] cursor-pointer"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
}

function KanbanColumn({
  id,
  title,
  accent,
  tasks,
  onToggleComplete,
  onEdit,
  onRequestDelete,
}: {
  id: TaskStatus;
  title: string;
  accent: string;
  tasks: Task[];
  onToggleComplete: (t: Task) => void;
  onEdit: (t: Task) => void;
  onRequestDelete: (t: Task) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={`rounded-2xl border p-4 flex flex-col gap-3 min-h-[420px] transition-colors ${
        isOver
          ? 'border-[var(--primary)]/45 bg-[var(--primary)]/[0.04]'
          : 'border-[var(--border)] bg-[var(--surface-2)]/70'
      }`}
    >
      <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
        <span className={`text-xs font-semibold uppercase tracking-wider ${accent}`}>{title}</span>
        <Badge variant="neutral">{tasks.length}</Badge>
      </div>
      <div className="space-y-2.5 flex-1">
        {tasks.length === 0 ? (
          <div className="py-12 text-center text-xs text-[var(--muted-foreground)]">
            No tasks here
          </div>
        ) : (
          tasks.map((task) => (
            <DraggableKanbanCard
              key={task.id}
              task={task}
              onToggleComplete={onToggleComplete}
              onEdit={onEdit}
              onRequestDelete={onRequestDelete}
            />
          ))
        )}
      </div>
    </div>
  );
}

export function TasksClient({ geminiConfigured }: { geminiConfigured: boolean }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [scopeTab, setScopeTab] = useState<TaskScopeTab>('all');
  const [view, setView] = useState<'kanban' | 'list' | 'calendar'>('kanban');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'deadline' | 'priority' | 'created'>('deadline');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(new Date());

  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState<TaskPriority>('medium');
  const [addingQuick, setAddingQuick] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const loadData = useCallback(async () => {
    try {
      const [tasksRes, projectsRes] = await Promise.all([
        fetch('/api/tasks'),
        fetch('/api/projects'),
      ]);
      if (tasksRes.ok) {
        const tj = await tasksRes.json();
        setTasks(tj.tasks ?? []);
      }
      if (projectsRes.ok) {
        const pj = await projectsRes.json();
        setProjects(pj.projects ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
    const onRefresh = () => void loadData();
    window.addEventListener('carats:refresh', onRefresh);
    return () => window.removeEventListener('carats:refresh', onRefresh);
  }, [loadData]);

  const tabCounts = useMemo(() => {
    const now = new Date();
    const startToday = new Date(now);
    startToday.setHours(0, 0, 0, 0);
    const endToday = new Date(now);
    endToday.setHours(23, 59, 59, 999);

    const todayCount = tasks.filter((t) => {
      if (t.status === 'completed') return false;
      if (!t.due_date) return t.status === 'in_progress';
      const d = new Date(t.due_date);
      return d >= startToday && d <= endToday;
    }).length;

    const upcomingCount = tasks.filter((t) => {
      if (t.status === 'completed' || !t.due_date) return false;
      return new Date(t.due_date) > endToday;
    }).length;

    const completedCount = tasks.filter((t) => t.status === 'completed').length;

    return {
      all: tasks.length,
      today: todayCount,
      upcoming: upcomingCount,
      completed: completedCount,
    };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const now = new Date();
    const startToday = new Date(now);
    startToday.setHours(0, 0, 0, 0);
    const endToday = new Date(now);
    endToday.setHours(23, 59, 59, 999);

    return tasks
      .filter((t) => {
        if (scopeTab === 'today') {
          if (t.status === 'completed') return false;
          if (!t.due_date) {
            if (t.status !== 'in_progress') return false;
          } else {
            const d = new Date(t.due_date);
            if (d < startToday || d > endToday) return false;
          }
        } else if (scopeTab === 'upcoming') {
          if (t.status === 'completed' || !t.due_date) return false;
          if (new Date(t.due_date) <= endToday) return false;
        } else if (scopeTab === 'completed') {
          if (t.status !== 'completed') return false;
        }

        if (priorityFilter !== 'all') {
          if (priorityFilter === 'urgent') {
            if (t.priority !== 'urgent' && t.priority !== 'critical') return false;
          } else if (t.priority !== priorityFilter) {
            return false;
          }
        }

        if (statusFilter === 'overdue') return isTaskOverdue(t);
        if (statusFilter !== 'all' && t.status !== statusFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          if (
            !t.title.toLowerCase().includes(q) &&
            !t.description.toLowerCase().includes(q) &&
            !t.category.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'priority') {
          return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
        }
        if (sortBy === 'created') {
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        }
        if (!a.due_date && !b.due_date) return 0;
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
      });
  }, [tasks, scopeTab, priorityFilter, statusFilter, search, sortBy]);

  async function handleQuickAdd(e: React.FormEvent) {
    e.preventDefault();
    const title = quickTitle.trim();
    if (!title || addingQuick) return;
    setAddingQuick(true);
    try {
      let dueDate: string | null = null;
      if (scopeTab === 'today') {
        const d = new Date();
        d.setHours(18, 0, 0, 0);
        dueDate = d.toISOString();
      } else if (scopeTab === 'upcoming') {
        const d = new Date();
        d.setDate(d.getDate() + 2);
        d.setHours(18, 0, 0, 0);
        dueDate = d.toISOString();
      }

      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          priority: quickPriority,
          status: scopeTab === 'completed' ? 'completed' : 'pending',
          due_date: dueDate,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not add task');
      setQuickTitle('');
      toast.success('Task added');
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create task');
    } finally {
      setAddingQuick(false);
    }
  }

  async function updateTaskStatus(taskId: string, status: TaskStatus) {
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status } : t)));
    const res = await fetch(`/api/tasks/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      toast.error('Failed to update task status');
      await loadData();
    } else {
      toast.success(`Moved to ${status.replace('_', ' ')}`);
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;
    const taskId = String(active.id);
    const nextStatus = over.id as TaskStatus;
    const current = tasks.find((t) => t.id === taskId);
    if (current && current.status !== nextStatus) {
      await updateTaskStatus(taskId, nextStatus);
    }
  }

  async function confirmDeleteTask() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/tasks/${deleteTarget.id}`, { method: 'DELETE' });
      if (res.ok) {
        setTasks((prev) => prev.filter((t) => t.id !== deleteTarget.id));
        toast.success('Task deleted');
        setDeleteTarget(null);
      } else {
        toast.error('Unable to delete task');
      }
    } finally {
      setDeleting(false);
    }
  }

  const overdueCount = tasks.filter((t) => isTaskOverdue(t)).length;

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(calendarMonth), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(calendarMonth), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [calendarMonth]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <div className="grid md:grid-cols-3 gap-4">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--foreground)]">
              My Tasks
            </h1>
            {overdueCount > 0 && (
              <Badge variant="urgent">
                <AlertCircle className="h-3 w-3" /> {overdueCount} Overdue
              </Badge>
            )}
          </div>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Organize everyday goals and priorities across Today, Upcoming, and Completed queues.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingTask(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New Task
        </Button>
      </div>

      {/* Inline Quick Add Bar */}
      <form
        onSubmit={handleQuickAdd}
        className="flex flex-col sm:flex-row gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-1)] p-3"
      >
        <Input
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="Quick add a task (e.g., Prepare presentation outline)..."
          disabled={addingQuick}
          className="flex-1"
        />
        <div className="flex items-center gap-2">
          <Select
            value={quickPriority}
            onValueChange={(v) => setQuickPriority(v as TaskPriority)}
          >
            <SelectTrigger className="w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="urgent">Urgent</SelectItem>
            </SelectContent>
          </Select>
          <Button type="submit" disabled={addingQuick || !quickTitle.trim()}>
            {addingQuick ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            Add Task
          </Button>
        </div>
      </form>

      {/* Queue Tabs + View Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-1 gap-1 self-start">
          {(
            [
              { id: 'all', label: 'All Tasks', count: tabCounts.all },
              { id: 'today', label: 'Today', count: tabCounts.today },
              { id: 'upcoming', label: 'Upcoming', count: tabCounts.upcoming },
              { id: 'completed', label: 'Completed', count: tabCounts.completed },
            ] as const
          ).map((t) => {
            const active = scopeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setScopeTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm'
                    : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                    active ? 'bg-white/20 text-white' : 'bg-[var(--surface-1)] text-[var(--muted-foreground)]'
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-1 self-start">
          <button
            type="button"
            onClick={() => setView('kanban')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
              view === 'kanban'
                ? 'bg-[var(--surface-1)] text-[var(--foreground)] shadow-sm'
                : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
            }`}
          >
            <Kanban className="h-3.5 w-3.5" /> Board
          </button>
          <button
            type="button"
            onClick={() => setView('list')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
              view === 'list'
                ? 'bg-[var(--surface-1)] text-[var(--foreground)] shadow-sm'
                : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
            }`}
          >
            <List className="h-3.5 w-3.5" /> List
          </button>
          <button
            type="button"
            onClick={() => setView('calendar')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
              view === 'calendar'
                ? 'bg-[var(--surface-1)] text-[var(--foreground)] shadow-sm'
                : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
            }`}
          >
            <CalendarIcon className="h-3.5 w-3.5" /> Calendar
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-1)] p-3.5">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="h-3.5 w-3.5 text-[var(--muted-foreground)] absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
            className="pl-8"
          />
        </div>

        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            <SelectItem value="urgent">Urgent</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[145px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="overdue">Overdue Only</SelectItem>
          </SelectContent>
        </Select>

        <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
          <SelectTrigger className="w-[145px]">
            <SelectValue placeholder="Sort" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="deadline">Sort: Deadline</SelectItem>
            <SelectItem value="priority">Sort: Priority</SelectItem>
            <SelectItem value="created">Sort: Created</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Views */}
      {tasks.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No tasks yet"
          description="Use Quick Add above, click New Task, or ask CARATS AI Assistant to turn goals into clear steps."
          action={
            <Button
              onClick={() => {
                setEditingTask(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> Add First Task
            </Button>
          }
        />
      ) : view === 'kanban' ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <div className="grid md:grid-cols-3 gap-4">
            {COLUMNS.map((col) => (
              <KanbanColumn
                key={col.id}
                id={col.id}
                title={col.title}
                accent={col.accent}
                tasks={filteredTasks.filter((t) => t.status === col.id)}
                onToggleComplete={(t) =>
                  void updateTaskStatus(t.id, t.status === 'completed' ? 'pending' : 'completed')
                }
                onEdit={(t) => {
                  setEditingTask(t);
                  setModalOpen(true);
                }}
                onRequestDelete={(t) => setDeleteTarget(t)}
              />
            ))}
          </div>
        </DndContext>
      ) : view === 'list' ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-1)] overflow-hidden">
          {filteredTasks.length === 0 ? (
            <div className="py-12 text-center text-xs text-[var(--muted-foreground)]">
              No tasks match your active filters.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {filteredTasks.map((task) => {
                const overdue = isTaskOverdue(task);
                return (
                  <div
                    key={task.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 hover:bg-[var(--secondary)]/35 transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={task.status === 'completed'}
                        onChange={() =>
                          void updateTaskStatus(
                            task.id,
                            task.status === 'completed' ? 'pending' : 'completed'
                          )
                        }
                        className="mt-1 h-4 w-4 rounded cursor-pointer accent-[var(--primary)]"
                      />
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium ${
                            task.status === 'completed'
                              ? 'line-through text-[var(--muted-foreground)]'
                              : 'text-[var(--foreground)]'
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[var(--muted-foreground)]">
                          <span>{task.category}</span>
                          <span>·</span>
                          <span>{formatDuration(task.estimated_minutes)}</span>
                          {task.project && (
                            <>
                              <span>·</span>
                              <span className="text-[var(--primary)] font-medium">
                                {task.project.name}
                              </span>
                            </>
                          )}
                          {task.due_date && (
                            <>
                              <span>·</span>
                              <span className={overdue ? 'text-[var(--danger)] font-medium' : ''}>
                                {formatDueDate(task.due_date)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <PriorityBadge priority={task.priority} />
                      <Badge variant="neutral">{task.status.replace('_', ' ')}</Badge>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Edit task"
                        onClick={() => {
                          setEditingTask(task);
                          setModalOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Delete task"
                        onClick={() => setDeleteTarget(task)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Calendar View */
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-1)] p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[var(--foreground)]">
              {format(calendarMonth, 'MMMM yyyy')} — Task Deadlines
            </h2>
            <div className="flex items-center gap-1.5">
              <Button
                size="icon"
                variant="outline"
                onClick={() => setCalendarMonth((m) => subMonths(m, 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setCalendarMonth(new Date())}>
                Today
              </Button>
              <Button
                size="icon"
                variant="outline"
                onClick={() => setCalendarMonth((m) => addMonths(m, 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-[var(--muted-foreground)]">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map((day) => {
              const dayTasks = filteredTasks.filter(
                (t) => t.due_date && isSameDay(parseISO(t.due_date), day)
              );
              const inMonth = isSameMonth(day, calendarMonth);
              const today = isSameDay(day, new Date());

              return (
                <div
                  key={day.toISOString()}
                  className={`min-h-[92px] rounded-xl border p-2 space-y-1 ${
                    today
                      ? 'border-[var(--primary)]/45 bg-[var(--primary)]/[0.06]'
                      : inMonth
                        ? 'border-[var(--border)] bg-[var(--surface-2)]/60'
                        : 'border-[var(--border)]/40 bg-[var(--background)] opacity-55'
                  }`}
                >
                  <div className="text-[11px] font-mono text-[var(--muted-foreground)]">
                    {format(day, 'd')}
                  </div>
                  {dayTasks.slice(0, 3).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setEditingTask(t);
                        setModalOpen(true);
                      }}
                      className={`w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] font-medium cursor-pointer ${
                        t.status === 'completed'
                          ? 'bg-[var(--success)]/15 text-[var(--success)] line-through'
                          : isTaskOverdue(t)
                            ? 'bg-[var(--danger)]/15 text-[var(--danger)]'
                            : 'bg-[var(--primary)]/12 text-[var(--primary)]'
                      }`}
                    >
                      {t.title}
                    </button>
                  ))}
                  {dayTasks.length > 3 && (
                    <p className="text-[10px] text-[var(--muted-foreground)]">
                      +{dayTasks.length - 3} more
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <TaskModal
        open={modalOpen}
        task={editingTask}
        projects={projects}
        geminiConfigured={geminiConfigured}
        onOpenChange={setModalOpen}
        onSaved={() => void loadData()}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Task</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &ldquo;{deleteTarget?.title}&rdquo;? This cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void confirmDeleteTask()}
              disabled={deleting}
            >
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete Task
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
