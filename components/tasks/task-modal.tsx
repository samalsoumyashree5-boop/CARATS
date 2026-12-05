'use client';

import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { z } from 'zod';
import { createTaskSchema } from '@/lib/validations/schemas';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Project, Task, TaskPriority, TaskStatus, TaskSubtask } from '@/types/database';

type TaskFormValues = z.input<typeof createTaskSchema>;

interface TaskModalProps {
  open: boolean;
  task: Task | null;
  projects: Project[];
  geminiConfigured: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function TaskModal({
  open,
  task,
  projects,
  geminiConfigured,
  onOpenChange,
  onSaved,
}: TaskModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{task ? 'Edit Task' : 'Create Task'}</DialogTitle>
          <DialogDescription>
            Configure task details or let Gemini AI classify priority, duration, and subtasks.
          </DialogDescription>
        </DialogHeader>

        {open && (
          <TaskModalForm
            key={task?.id ?? 'new'}
            task={task}
            projects={projects}
            geminiConfigured={geminiConfigured}
            onClose={() => onOpenChange(false)}
            onSaved={onSaved}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function TaskModalForm({
  task,
  projects,
  geminiConfigured,
  onClose,
  onSaved,
}: {
  task: Task | null;
  projects: Project[];
  geminiConfigured: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [subtasks, setSubtasks] = useState<TaskSubtask[]>(() => task?.subtasks ?? []);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  const form = useForm<TaskFormValues>({
    resolver: zodResolver(createTaskSchema),
    defaultValues: task
        ? {
            title: task.title,
            description: task.description || '',
            due_date: task.due_date ? new Date(task.due_date).toISOString().slice(0, 16) : '',
            priority: task.priority === 'critical' ? 'urgent' : task.priority,
            status: task.status,
            category: task.category || 'General',
            estimated_minutes: task.estimated_minutes || 30,
            project_id: task.project_id,
          }
      : {
          title: '',
          description: '',
          due_date: '',
          priority: 'medium',
          status: 'pending',
          category: 'General',
          estimated_minutes: 30,
          project_id: null,
        },
  });

  const watchedPriority = useWatch({ control: form.control, name: 'priority' });
  const watchedStatus = useWatch({ control: form.control, name: 'status' });
  const watchedProjectId = useWatch({ control: form.control, name: 'project_id' });

  async function runAiAssist() {
    const title = form.getValues('title');
    const description = form.getValues('description');
    if (!title.trim()) {
      toast.error('Enter a task title first so AI can analyze it.');
      return;
    }

    setAiBusy(true);
    try {
      const res = await fetch('/api/tasks/ai-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.message || json.error || 'AI assist failed');
        return;
      }

      form.setValue('category', json.category);
      form.setValue('priority', json.priority as TaskPriority);
      form.setValue('estimated_minutes', json.estimated_minutes);
      if (Array.isArray(json.subtasks) && json.subtasks.length > 0) {
        setSubtasks(
          json.subtasks.map((s: string) => ({
            id: crypto.randomUUID(),
            title: s,
            completed: false,
          }))
        );
      }
      toast.success('AI enriched category, priority, duration & subtasks');
    } finally {
      setAiBusy(false);
    }
  }

  function addSubtask() {
    if (!newSubtaskTitle.trim()) return;
    setSubtasks((prev) => [
      ...prev,
      { id: crypto.randomUUID(), title: newSubtaskTitle.trim(), completed: false },
    ]);
    setNewSubtaskTitle('');
  }

  async function onSubmit(values: TaskFormValues) {
    setSaving(true);
    try {
      const payload = {
        ...values,
        estimated_minutes: Number(values.estimated_minutes) || 30,
        due_date: values.due_date ? new Date(values.due_date).toISOString() : null,
        project_id: values.project_id || null,
        subtasks,
      };

      const url = task ? `/api/tasks/${task.id}` : '/api/tasks';
      const method = task ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save task');

      toast.success(task ? 'Task updated' : 'Task created');
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="task-title">Task Title</Label>
              {geminiConfigured && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={runAiAssist}
                  disabled={aiBusy}
                  className="h-7 px-2.5 text-[11px]"
                >
                  {aiBusy ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Sparkles className="h-3 w-3" />
                  )}
                  AI Auto-Fill &amp; Subtasks
                </Button>
              )}
            </div>
            <Input
              id="task-title"
              placeholder="Prepare architecture milestone & review"
              {...form.register('title')}
            />
            {form.formState.errors.title && (
              <p className="text-xs text-[var(--danger)]">
                {form.formState.errors.title.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-desc">Description</Label>
            <Textarea
              id="task-desc"
              placeholder="Notes, links, or checklist details..."
              {...form.register('description')}
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select
                value={watchedPriority}
                onValueChange={(v) => form.setValue('priority', v as TaskPriority)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={watchedStatus}
                onValueChange={(v) => form.setValue('status', v as TaskStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="est-mins">Duration (min)</Label>
              <Input
                id="est-mins"
                type="number"
                min={5}
                max={1440}
                {...form.register('estimated_minutes')}
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="task-cat">Category</Label>
              <Input id="task-cat" placeholder="General" {...form.register('category')} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="task-due">Due Date</Label>
              <Input id="task-due" type="datetime-local" {...form.register('due_date')} />
            </div>

            <div className="space-y-1.5">
              <Label>Project</Label>
              <Select
                value={watchedProjectId || 'none'}
                onValueChange={(v) => form.setValue('project_id', v === 'none' ? null : v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Project</SelectItem>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Subtasks */}
          <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-3">
            <Label>Subtasks ({subtasks.length})</Label>
            <div className="flex gap-2">
              <Input
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
                placeholder="Add a step..."
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSubtask();
                  }
                }}
              />
              <Button type="button" variant="secondary" size="sm" onClick={addSubtask}>
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>
            {subtasks.length > 0 && (
              <div className="space-y-1.5 max-h-36 overflow-y-auto pt-1">
                {subtasks.map((st) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface-1)] px-2.5 py-1.5 text-xs"
                  >
                    <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={st.completed}
                        onChange={() =>
                          setSubtasks((prev) =>
                            prev.map((x) =>
                              x.id === st.id ? { ...x, completed: !x.completed } : x
                            )
                          )
                        }
                      />
                      <span
                        className={
                          st.completed
                            ? 'line-through text-[var(--muted-foreground)] truncate'
                            : 'text-[var(--foreground)] truncate'
                        }
                      >
                        {st.title}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setSubtasks((prev) => prev.filter((x) => x.id !== st.id))}
                      className="text-[var(--muted-foreground)] hover:text-[var(--danger)] ml-2 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {task ? 'Save Changes' : 'Create Task'}
            </Button>
          </div>
    </form>
  );
}
