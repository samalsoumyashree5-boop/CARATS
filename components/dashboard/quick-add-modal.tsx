'use client';

import { useState } from 'react';
import { Calendar, CheckSquare, FolderKanban, Loader2, NotebookPen } from 'lucide-react';
import { toast } from 'sonner';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export type QuickAddKind = 'task' | 'event' | 'project' | 'note';

interface QuickAddModalProps {
  open: boolean;
  defaultTab?: QuickAddKind;
  onOpenChange: (open: boolean) => void;
}

export function QuickAddModal({
  open,
  defaultTab = 'task',
  onOpenChange,
}: QuickAddModalProps) {
  const [tab, setTab] = useState<QuickAddKind>(defaultTab);
  const [saving, setSaving] = useState(false);

  // Task state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState('medium');
  const [taskDue, setTaskDue] = useState('');

  // Event state
  const [eventTitle, setEventTitle] = useState('');
  const [eventStart, setEventStart] = useState('');
  const [eventEnd, setEventEnd] = useState('');

  // Project state
  const [projName, setProjName] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projDeadline, setProjDeadline] = useState('');

  // Note state
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteFolder, setNoteFolder] = useState('General');

  function notifyCreated() {
    window.dispatchEvent(new CustomEvent('carats:refresh'));
    onOpenChange(false);
  }

  async function submitTask(e: React.FormEvent) {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: taskTitle.trim(),
          description: taskDesc,
          priority: taskPriority,
          due_date: taskDue ? new Date(taskDue).toISOString() : null,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error || 'Failed to create task');
      toast.success('Task added');
      setTaskTitle('');
      setTaskDesc('');
      setTaskDue('');
      notifyCreated();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error creating task');
    } finally {
      setSaving(false);
    }
  }

  async function submitEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!eventTitle.trim() || !eventStart || !eventEnd) return;
    setSaving(true);
    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: eventTitle.trim(),
          start_time: new Date(eventStart).toISOString(),
          end_time: new Date(eventEnd).toISOString(),
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error || 'Failed to create event');
      toast.success('Event scheduled');
      setEventTitle('');
      setEventStart('');
      setEventEnd('');
      notifyCreated();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error scheduling event');
    } finally {
      setSaving(false);
    }
  }

  async function submitProject(e: React.FormEvent) {
    e.preventDefault();
    if (!projName.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: projName.trim(),
          description: projDesc,
          deadline: projDeadline || null,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error || 'Failed to create project');
      toast.success('Project created');
      setProjName('');
      setProjDesc('');
      setProjDeadline('');
      notifyCreated();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error creating project');
    } finally {
      setSaving(false);
    }
  }

  async function submitNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: noteTitle.trim(),
          content: noteContent,
          folder: noteFolder || 'General',
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error || 'Failed to save note');
      toast.success('Smart Note saved');
      setNoteTitle('');
      setNoteContent('');
      notifyCreated();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error saving note');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Quick Add to Workspace</DialogTitle>
          <DialogDescription>
            Capture a task, time block, project, or note from anywhere in CARATS.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(v) => setTab(v as QuickAddKind)}>
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="task">
              <CheckSquare className="h-3.5 w-3.5" /> Task
            </TabsTrigger>
            <TabsTrigger value="event">
              <Calendar className="h-3.5 w-3.5" /> Event
            </TabsTrigger>
            <TabsTrigger value="project">
              <FolderKanban className="h-3.5 w-3.5" /> Project
            </TabsTrigger>
            <TabsTrigger value="note">
              <NotebookPen className="h-3.5 w-3.5" /> Note
            </TabsTrigger>
          </TabsList>

          <TabsContent value="task">
            <form onSubmit={submitTask} className="space-y-3">
              <div className="space-y-1.5">
                <Label>Task title</Label>
                <Input
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Complete architecture specification"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Priority</Label>
                  <Select value={taskPriority} onValueChange={setTaskPriority}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="critical">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Due date & time</Label>
                  <Input
                    type="datetime-local"
                    value={taskDue}
                    onChange={(e) => setTaskDue(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Notes / details</Label>
                <Textarea
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  placeholder="Optional details..."
                />
              </div>
              <Button type="submit" className="w-full" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Create Task
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="event">
            <form onSubmit={submitEvent} className="space-y-3">
              <div className="space-y-1.5">
                <Label>Event title</Label>
                <Input
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="Deep Work Block"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Start time</Label>
                  <Input
                    type="datetime-local"
                    value={eventStart}
                    onChange={(e) => setEventStart(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>End time</Label>
                  <Input
                    type="datetime-local"
                    value={eventEnd}
                    onChange={(e) => setEventEnd(e.target.value)}
                    required
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Schedule Event
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="project">
            <form onSubmit={submitProject} className="space-y-3">
              <div className="space-y-1.5">
                <Label>Project name</Label>
                <Input
                  value={projName}
                  onChange={(e) => setProjName(e.target.value)}
                  placeholder="Q4 Product Launch"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Deadline</Label>
                <Input
                  type="date"
                  value={projDeadline}
                  onChange={(e) => setProjDeadline(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Description</Label>
                <Textarea
                  value={projDesc}
                  onChange={(e) => setProjDesc(e.target.value)}
                  placeholder="Scope, goals, or deliverables..."
                />
              </div>
              <Button type="submit" className="w-full" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Create Project
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="note">
            <form onSubmit={submitNote} className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2 space-y-1.5">
                  <Label>Note title</Label>
                  <Input
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    placeholder="Meeting Takeaways"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Folder</Label>
                  <Input
                    value={noteFolder}
                    onChange={(e) => setNoteFolder(e.target.value)}
                    placeholder="General"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Content</Label>
                <Textarea
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Write markdown or plain notes..."
                  className="min-h-[120px]"
                />
              </div>
              <Button type="submit" className="w-full" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Note
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
