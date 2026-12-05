'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  FolderKanban,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { formatDueDate, isTaskOverdue } from '@/lib/utils/format';
import type { Project, ProjectMilestone, ProjectStatus, Task } from '@/types/database';

interface ProjectWithCounts extends Project {
  task_count?: number;
  completed_task_count?: number;
  delayed_task_count?: number;
}

interface AiPlanPreview {
  progress_summary: string;
  delayed_risks: string[];
  recommended_milestones: Array<{ title: string; due_date: string | null }>;
  recommended_tasks: Array<{
    title: string;
    description: string;
    priority: 'low' | 'medium' | 'high' | 'critical';
    estimated_minutes: number;
    due_date: string | null;
  }>;
}

export function ProjectsClient({ geminiConfigured }: { geminiConfigured: boolean }) {
  const [projects, setProjects] = useState<ProjectWithCounts[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [linkedTasks, setLinkedTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProjectWithCounts | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [deadline, setDeadline] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('active');
  const [progress, setProgress] = useState(0);
  const [saving, setSaving] = useState(false);

  // New milestone input
  const [newMilestone, setNewMilestone] = useState('');

  // AI Plan preview
  const [aiLoading, setAiLoading] = useState(false);
  const [aiApplying, setAiApplying] = useState(false);
  const [aiPlan, setAiPlan] = useState<AiPlanPreview | null>(null);

  const loadProjects = useCallback(async () => {
    try {
      const res = await fetch('/api/projects');
      if (res.ok) {
        const json = await res.json();
        const list: ProjectWithCounts[] = json.projects ?? [];
        setProjects(list);
        setSelectedId((prev) => prev ?? list[0]?.id ?? null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadProjectDetail = useCallback(async (id: string) => {
    const res = await fetch(`/api/projects/${id}`);
    if (res.ok) {
      const json = await res.json();
      setLinkedTasks(json.tasks ?? []);
    }
  }, []);

  function selectProject(id: string | null) {
    setSelectedId(id);
    setAiPlan(null);
    if (!id) setLinkedTasks([]);
  }

  useEffect(() => {
    let active = true;
    fetch('/api/projects')
      .then(async (res) => {
        if (!res.ok) return;
        const json = await res.json();
        if (!active) return;
        const list: ProjectWithCounts[] = json.projects ?? [];
        setProjects(list);
        setSelectedId((prev) => prev ?? list[0]?.id ?? null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const onRefresh = () => void loadProjects();
    window.addEventListener('carats:refresh', onRefresh);
    return () => {
      active = false;
      window.removeEventListener('carats:refresh', onRefresh);
    };
  }, [loadProjects]);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    fetch(`/api/projects/${selectedId}`).then(async (res) => {
      if (!res.ok || !active) return;
      const json = await res.json();
      if (active) setLinkedTasks(json.tasks ?? []);
    });
    return () => {
      active = false;
    };
  }, [selectedId]);

  const selectedProject = projects.find((p) => p.id === selectedId) ?? null;

  function openNewModal() {
    setEditing(null);
    setName('');
    setDescription('');
    setStartDate('');
    setDeadline('');
    setStatus('active');
    setProgress(0);
    setModalOpen(true);
  }

  function openEditModal(p: ProjectWithCounts) {
    setEditing(p);
    setName(p.name);
    setDescription(p.description || '');
    setStartDate(p.start_date || '');
    setDeadline(p.deadline || '');
    setStatus(p.status);
    setProgress(p.progress);
    setModalOpen(true);
  }

  async function saveProject(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const url = editing ? `/api/projects/${editing.id}` : '/api/projects';
      const method = editing ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          description,
          start_date: startDate || null,
          deadline: deadline || null,
          status,
          progress: Number(progress) || 0,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save project');

      toast.success(editing ? 'Project updated' : 'Project created');
      setModalOpen(false);
      await loadProjects();
      if (!editing && json.project?.id) selectProject(json.project.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save project');
    } finally {
      setSaving(false);
    }
  }

  async function deleteProject(id: string) {
    const res = await fetch(`/api/projects/${id}`, { method: 'DELETE' });
    if (res.ok) {
      toast.success('Project deleted');
      selectProject(null);
      await loadProjects();
    }
  }

  async function toggleMilestone(milestoneId: string) {
    if (!selectedProject) return;
    const nextMilestones: ProjectMilestone[] = (selectedProject.milestones ?? []).map((m) =>
      m.id === milestoneId ? { ...m, completed: !m.completed } : m
    );
    const doneCount = nextMilestones.filter((m) => m.completed).length;
    const nextProgress =
      nextMilestones.length > 0
        ? Math.round((doneCount / nextMilestones.length) * 100)
        : selectedProject.progress;

    const res = await fetch(`/api/projects/${selectedProject.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ milestones: nextMilestones, progress: nextProgress }),
    });
    if (res.ok) {
      await loadProjects();
    }
  }

  async function addMilestone(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProject || !newMilestone.trim()) return;
    const nextMilestones: ProjectMilestone[] = [
      ...(selectedProject.milestones ?? []),
      {
        id: crypto.randomUUID(),
        title: newMilestone.trim(),
        due_date: null,
        completed: false,
      },
    ];
    const res = await fetch(`/api/projects/${selectedProject.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ milestones: nextMilestones }),
    });
    if (res.ok) {
      setNewMilestone('');
      await loadProjects();
    }
  }

  async function generateAiPlan() {
    if (!selectedProject) return;
    setAiLoading(true);
    try {
      const res = await fetch(`/api/projects/${selectedProject.id}/ai-plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'preview' }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.message || json.error || 'AI planning failed');
        return;
      }
      setAiPlan(json.plan);
    } finally {
      setAiLoading(false);
    }
  }

  async function applyAiPlan() {
    if (!selectedProject || !aiPlan) return;
    setAiApplying(true);
    try {
      const res = await fetch(`/api/projects/${selectedProject.id}/ai-plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'apply',
          milestones: aiPlan.recommended_milestones,
          tasks: aiPlan.recommended_tasks,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to apply plan');
      toast.success(
        `Added ${json.addedMilestones} milestones & ${json.addedTasks} tasks to project`
      );
      setAiPlan(null);
      await loadProjects();
      await loadProjectDetail(selectedProject.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to apply plan');
    } finally {
      setAiApplying(false);
    }
  }

  if (loading) {
    return (
      <div className="grid lg:grid-cols-12 gap-6">
        <Skeleton className="lg:col-span-4 h-96" />
        <Skeleton className="lg:col-span-8 h-96" />
      </div>
    );
  }

  const delayedTasks = linkedTasks.filter((t) => isTaskOverdue(t));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--foreground)]">
            Projects
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Organize multi-step goals with milestone tracking and AI task breakdown.
          </p>
        </div>
        <Button onClick={openNewModal}>
          <Plus className="h-4 w-4" /> New Project
        </Button>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects yet"
          description="Create your first project to organize tasks, milestones, and deadlines."
          action={
            <Button onClick={openNewModal}>
              <Plus className="h-4 w-4" /> Create First Project
            </Button>
          }
        />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Project List */}
          <div className="lg:col-span-4 space-y-3">
            {projects.map((p) => {
              const selected = p.id === selectedId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectProject(p.id)}
                  className={`w-full text-left rounded-2xl border p-4 space-y-3 transition-all cursor-pointer ${
                    selected
                      ? 'border-[var(--primary)]/45 bg-[var(--primary)]/[0.07] shadow-sm'
                      : 'border-[var(--border)] bg-[var(--surface-1)] hover:bg-[var(--secondary)]/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--foreground)] truncate">
                        {p.name}
                      </p>
                      <p className="text-[11px] text-[var(--muted-foreground)] mt-0.5">
                        {p.deadline ? `Due ${p.deadline}` : 'No deadline'}
                      </p>
                    </div>
                    <Badge variant={p.status === 'completed' ? 'emerald' : 'default'}>
                      {p.status}
                    </Badge>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-[var(--muted-foreground)]">
                      <span>
                        {p.completed_task_count ?? 0}/{p.task_count ?? 0} tasks
                      </span>
                      <span className="font-mono">{p.progress}%</span>
                    </div>
                    <Progress value={p.progress} />
                  </div>

                  {(p.delayed_task_count ?? 0) > 0 && (
                    <p className="text-[11px] text-[var(--danger)] flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" /> {p.delayed_task_count} delayed task(s)
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected Project Detail */}
          <div className="lg:col-span-8 space-y-6">
            {selectedProject && (
              <>
                <Card>
                  <CardHeader className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5">
                        <CardTitle className="text-2xl">{selectedProject.name}</CardTitle>
                        <Badge variant="default">{selectedProject.status}</Badge>
                      </div>
                      <CardDescription>
                        {selectedProject.description || 'No description provided.'}
                      </CardDescription>
                      <p className="text-[11px] text-[var(--muted-foreground)] pt-1">
                        Start: {selectedProject.start_date || 'Unset'} · Deadline:{' '}
                        {selectedProject.deadline || 'Unset'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {geminiConfigured && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => void generateAiPlan()}
                          disabled={aiLoading}
                        >
                          {aiLoading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5" />
                          )}
                          AI Breakdown &amp; Summary
                        </Button>
                      )}
                      <Button
                        size="icon"
                        variant="outline"
                        aria-label="Edit project"
                        onClick={() => openEditModal(selectedProject)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Delete project"
                        onClick={() => {
                          if (window.confirm(`Delete project "${selectedProject.name}"?`)) {
                            void deleteProject(selectedProject.id);
                          }
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-[var(--muted-foreground)]">Overall Completion</span>
                        <span className="font-mono text-[var(--foreground)] font-semibold">
                          {selectedProject.progress}%
                        </span>
                      </div>
                      <Progress value={selectedProject.progress} />
                    </div>

                    {delayedTasks.length > 0 && (
                      <div className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/[0.06] p-3 text-xs text-[var(--danger)] flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        <span>
                          {delayedTasks.length} linked task(s) are past their deadline:{' '}
                          {delayedTasks.map((t) => t.title).join(', ')}
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* AI Plan Preview Card */}
                {aiPlan && (
                  <Card className="border-[var(--primary)]/30 bg-[var(--secondary)]/45">
                    <CardHeader>
                      <CardTitle className="text-sm flex items-center gap-2 text-[var(--primary)]">
                        <Sparkles className="h-4 w-4" />
                        AI Project Breakdown &amp; Proposed Roadmap
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-xs text-[var(--foreground)] leading-relaxed">
                        {aiPlan.progress_summary}
                      </p>

                      {aiPlan.delayed_risks.length > 0 && (
                        <div className="rounded-xl border border-[var(--warning)]/30 bg-[var(--warning)]/[0.08] p-3 space-y-1">
                          <p className="text-[11px] font-semibold text-[var(--warning)]">
                            Identified Risks &amp; Bottlenecks
                          </p>
                          <ul className="text-xs text-[var(--foreground)]/85 space-y-0.5">
                            {aiPlan.delayed_risks.map((r, i) => (
                              <li key={i}>• {r}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="grid sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <p className="text-xs font-semibold text-[var(--foreground)]">
                            Proposed Milestones ({aiPlan.recommended_milestones.length})
                          </p>
                          {aiPlan.recommended_milestones.map((m, i) => (
                            <div
                              key={i}
                              className="rounded-lg border border-[var(--border)] bg-[var(--surface-1)] p-2.5 text-xs text-[var(--foreground)]"
                            >
                              {m.title}
                            </div>
                          ))}
                        </div>
                        <div className="space-y-2">
                          <p className="text-xs font-semibold text-[var(--foreground)]">
                            Proposed Tasks ({aiPlan.recommended_tasks.length})
                          </p>
                          {aiPlan.recommended_tasks.map((t, i) => (
                            <div
                              key={i}
                              className="rounded-lg border border-[var(--border)] bg-[var(--surface-1)] p-2.5 text-xs"
                            >
                              <p className="font-medium text-[var(--foreground)]">{t.title}</p>
                              <p className="text-[11px] text-[var(--muted-foreground)] capitalize">
                                {t.priority === 'critical' ? 'urgent' : t.priority} ·{' '}
                                {t.estimated_minutes}m
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <Button
                          size="sm"
                          onClick={() => void applyAiPlan()}
                          disabled={aiApplying}
                        >
                          {aiApplying ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          Approve &amp; Add to Project
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setAiPlan(null)}>
                          Dismiss
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                <div className="grid md:grid-cols-2 gap-6">
                  {/* Milestones */}
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Milestones</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <form onSubmit={addMilestone} className="flex gap-2">
                        <Input
                          value={newMilestone}
                          onChange={(e) => setNewMilestone(e.target.value)}
                          placeholder="Add milestone..."
                        />
                        <Button type="submit" size="sm" variant="secondary">
                          <Plus className="h-3.5 w-3.5" />
                        </Button>
                      </form>
                      {(selectedProject.milestones ?? []).length === 0 ? (
                        <p className="text-xs text-[var(--muted-foreground)] py-3">
                          No milestones added yet.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {selectedProject.milestones.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => void toggleMilestone(m.id)}
                              className="flex w-full items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 px-3 py-2 text-left text-xs cursor-pointer hover:bg-[var(--secondary)]/50"
                            >
                              <CheckCircle2
                                className={`h-4 w-4 shrink-0 ${
                                  m.completed
                                    ? 'text-[var(--success)]'
                                    : 'text-[var(--muted-foreground)]/50'
                                }`}
                              />
                              <span
                                className={
                                  m.completed
                                    ? 'line-through text-[var(--muted-foreground)]'
                                    : 'text-[var(--foreground)]'
                                }
                              >
                                {m.title}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Linked Tasks */}
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">
                        Project Tasks ({linkedTasks.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {linkedTasks.length === 0 ? (
                        <p className="text-xs text-[var(--muted-foreground)] py-3">
                          No tasks linked yet. Link tasks in My Tasks or use AI Breakdown above.
                        </p>
                      ) : (
                        linkedTasks.map((t) => (
                          <div
                            key={t.id}
                            className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p
                                className={`truncate font-medium ${
                                  t.status === 'completed'
                                    ? 'line-through text-[var(--muted-foreground)]'
                                    : 'text-[var(--foreground)]'
                                }`}
                              >
                                {t.title}
                              </p>
                              <p className="text-[10px] text-[var(--muted-foreground)]">
                                {t.due_date ? formatDueDate(t.due_date) : 'No due date'}
                              </p>
                            </div>
                            <Badge variant={t.status === 'completed' ? 'emerald' : 'neutral'}>
                              {t.status.replace('_', ' ')}
                            </Badge>
                          </div>
                        ))
                      )}
                    </CardContent>
                  </Card>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Project Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Project' : 'Create Project'}</DialogTitle>
            <DialogDescription>Set project timeline, status, and targets.</DialogDescription>
          </DialogHeader>
          <form onSubmit={saveProject} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label>Project Name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Portfolio Website Launch"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Objectives and key deliverables..."
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Start Date</Label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Deadline</Label>
                <Input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as ProjectStatus)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="planning">Planning</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="on_hold">On Hold</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Progress (%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={progress}
                  onChange={(e) => setProgress(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? 'Save Project' : 'Create Project'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
