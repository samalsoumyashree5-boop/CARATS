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
  isTaskOverdue,
} from '@/lib/utils/format';
import type { Project, Task, TaskStatus } from '@/types/database';

const COLUMNS: Array<{ id: TaskStatus; title: string; accent: string }> = [
  { id: 'pending', title: 'Pending', accent: 'text-zinc-300' },
  { id: 'in_progress', title: 'In Progress', accent: 'text-blue-400' },
  { id: 'completed', title: 'Completed', accent: 'text-emerald-400' },
];

function PriorityBadge({ priority }: { priority: Task['priority'] }) {
  const variant =
    priority === 'critical'
      ? 'red'
      : priority === 'high'
        ? 'amber'
        : priority === 'medium'
          ? 'default'
          : 'neutral';
  return <Badge variant={variant}>{priority}</Badge>;
}

function DraggableKanbanCard({
  task,
  onToggleComplete,
  onEdit,
  onDelete,
}: {
  task: Task;
  onToggleComplete: (t: Task) => void;
  onEdit: (t: Task) => void;
  onDelete: (id: string) => void;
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
        isDragging ? 'opacity-80 shadow-2xl border-blue-500/50 bg-[#141928]' : 'bg-[#0d111a]'
      } ${overdue ? 'border-red-500/35' : 'border-white/[0.08]'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0">
          <button
            type="button"
            {...listeners}
            {...attributes}
            aria-label="Drag task"
            className="mt-0.5 text-zinc-600 hover:text-zinc-300 cursor-grab active:cursor-grabbing shrink-0"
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
                task.status === 'completed' ? 'line-through text-zinc-500' : 'text-zinc-100'
              }`}
            >
              {task.title}
            </p>
          </button>
        </div>
        <PriorityBadge priority={task.priority} />
      </div>

      {task.description && (
        <p className="text-[11px] text-zinc-400 line-clamp-2 pl-6">{task.description}</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pl-6 pt-1">
        <div className="flex flex-wrap items-center gap-2 text-[10px] text-zinc-400">
          <span className="rounded bg-white/[0.06] px-1.5 py-0.5">{task.category}</span>
          <span className="flex items-center gap-1 font-mono">
            <Clock className="h-3 w-3" /> {formatDuration(task.estimated_minutes)}
          </span>
          {task.due_date && (
            <span className={overdue ? 'text-red-400 font-medium' : ''}>
              {formatDueDate(task.due_date)}
            </span>
          )}
          {(task.subtasks?.length ?? 0) > 0 && (
            <span className="text-cyan-400">
              {doneSubtasks}/{task.subtasks.length} steps
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(task)}
            aria-label="Edit task"
            className="rounded p-1 text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200 cursor-pointer"
          >
            <Pencil className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            aria-label="Delete task"
            className="rounded p-1 text-zinc-500 hover:bg-red-500/15 hover:text-red-300 cursor-pointer"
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
  onDelete,
}: {
  id: TaskStatus;
  title: string;
  accent: string;
  tasks: Task[];
  onToggleComplete: (t: Task) => void;
  onEdit: (t: Task) => void;
  onDelete: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={`rounded-2xl border p-4 flex flex-col gap-3 min-h-[420px] transition-colors ${
        isOver
          ? 'border-blue-500/50 bg-blue-500/[0.05]'
          : 'border-white/[0.08] bg-[#0a0d14]'
      }`}
    >
      <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
        <span className={`text-xs font-semibold uppercase tracking-wider ${accent}`}>
          {title}
        </span>
        <Badge variant="neutral">{tasks.length}</Badge>
      </div>
      <div className="space-y-2.5 flex-1">
        {tasks.length === 0 ? (
          <div className="py-12 text-center text-xs text-zinc-600">
            Drop tasks here
          </div>
        ) : (
          tasks.map((task) => (
            <DraggableKanbanCard
              key={task.id}
              task={task}
              onToggleComplete={onToggleComplete}
              onEdit={onEdit}
              onDelete={onDelete}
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
  const [view, setView] = useState<'kanban' | 'list' | 'calendar'>('kanban');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'deadline' | 'priority' | 'created'>('deadline');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(new Date());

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

  const filteredTasks = useMemo(() => {
    return tasks
      .filter((t) => {
        if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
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
  }, [tasks, priorityFilter, statusFilter, search, sortBy]);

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

  async function handleDelete(id: string) {
    const res = await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setTasks((prev) => prev.filter((t) => t.id !== id));
      toast.success('Task deleted');
    } else {
      toast.error('Unable to delete task');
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-white">My Tasks</h1>
            {overdueCount > 0 && (
              <Badge variant="red">
                <AlertCircle className="h-3 w-3" /> {overdueCount} Overdue
              </Badge>
            )}
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Drag-and-drop Kanban, sortable List, and deadline Calendar with AI subtask estimation.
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

      {/* Controls Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#0b0e15] p-3.5">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="pl-8"
            />
          </div>

          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-[130px]">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priorities</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]">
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

        {/* View Switcher */}
        <div className="inline-flex rounded-xl border border-white/[0.08] bg-[#07090e] p-1 self-start">
          <button
            type="button"
            onClick={() => setView('kanban')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
              view === 'kanban' ? 'bg-white/10 text-white' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Kanban className="h-3.5 w-3.5" /> Kanban
          </button>
          <button
            type="button"
            onClick={() => setView('list')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
              view === 'list' ? 'bg-white/10 text-white' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <List className="h-3.5 w-3.5" /> List
          </button>
          <button
            type="button"
            onClick={() => setView('calendar')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
              view === 'calendar' ? 'bg-white/10 text-white' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <CalendarIcon className="h-3.5 w-3.5" /> Calendar
          </button>
        </div>
      </div>

      {/* Views */}
      {tasks.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No tasks yet"
          description="Create your first task manually or ask CARATS AI Assistant to break down a goal."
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
                onDelete={(id) => void handleDelete(id)}
              />
            ))}
          </div>
        </DndContext>
      ) : view === 'list' ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#0b0e15] overflow-hidden">
          <div className="divide-y divide-white/[0.06]">
            {filteredTasks.map((task) => {
              const overdue = isTaskOverdue(task);
              return (
                <div
                  key={task.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 hover:bg-white/[0.02]"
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
                      className="mt-1 h-4 w-4 rounded cursor-pointer"
                    />
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          task.status === 'completed'
                            ? 'line-through text-zinc-500'
                            : 'text-zinc-100'
                        }`}
                      >
                        {task.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                        <span>{task.category}</span>
                        <span>·</span>
                        <span>{formatDuration(task.estimated_minutes)}</span>
                        {task.project && (
                          <>
                            <span>·</span>
                            <span className="text-blue-300">{task.project.name}</span>
                          </>
                        )}
                        {task.due_date && (
                          <>
                            <span>·</span>
                            <span className={overdue ? 'text-red-400 font-medium' : ''}>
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
                      onClick={() => void handleDelete(task.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-400" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Calendar View */
        <div className="rounded-2xl border border-white/[0.08] bg-[#0b0e15] p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">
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

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-zinc-500">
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
                      ? 'border-blue-500/40 bg-blue-500/[0.06]'
                      : inMonth
                        ? 'border-white/[0.07] bg-[#080a10]'
                        : 'border-white/[0.03] bg-[#06070a] opacity-50'
                  }`}
                >
                  <div className="text-[11px] font-mono text-zinc-400">{format(day, 'd')}</div>
                  {dayTasks.slice(0, 3).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setEditingTask(t);
                        setModalOpen(true);
                      }}
                      className={`w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] cursor-pointer ${
                        t.status === 'completed'
                          ? 'bg-emerald-500/15 text-emerald-300 line-through'
                          : isTaskOverdue(t)
                            ? 'bg-red-500/20 text-red-300'
                            : 'bg-blue-500/20 text-blue-200'
                      }`}
                    >
                      {t.title}
                    </button>
                  ))}
                  {dayTasks.length > 3 && (
                    <p className="text-[10px] text-zinc-500">+{dayTasks.length - 3} more</p>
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
    </div>
  );
}
