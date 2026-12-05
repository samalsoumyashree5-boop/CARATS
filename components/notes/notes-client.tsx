'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bot,
  Check,
  Folder,
  Link2,
  ListChecks,
  Loader2,
  NotebookPen,
  Pin,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/shared/empty-state';
import { formatRelativeTime } from '@/lib/utils/format';
import type { Note } from '@/types/database';

interface ExtractedTaskItem {
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  estimated_minutes: number;
}

export function NotesClient({ geminiConfigured }: { geminiConfigured: boolean }) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [folderFilter, setFolderFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Editor state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [folder, setFolder] = useState('General');
  const [tagsInput, setTagsInput] = useState('');
  const [pinned, setPinned] = useState(false);
  const [saving, setSaving] = useState(false);

  // AI capabilities
  const [aiBusy, setAiBusy] = useState<string | null>(null);
  const [extractedTasks, setExtractedTasks] = useState<ExtractedTaskItem[]>([]);
  const [kbQuestion, setKbQuestion] = useState('');
  const [kbAnswer, setKbAnswer] = useState<string | null>(null);

  const applyNoteFields = useCallback((note: Note | null) => {
    setExtractedTasks([]);
    if (note) {
      setSelectedId(note.id);
      setTitle(note.title);
      setContent(note.content);
      setFolder(note.folder);
      setTagsInput((note.tags ?? []).join(', '));
      setPinned(note.pinned);
    } else {
      setSelectedId(null);
      setTitle('');
      setContent('');
      setFolder('General');
      setTagsInput('');
      setPinned(false);
    }
  }, []);

  const loadNotes = useCallback(async (preferredId?: string | null) => {
    try {
      const res = await fetch('/api/notes');
      if (res.ok) {
        const json = await res.json();
        const list: Note[] = json.notes ?? [];
        setNotes(list);
        const targetId = preferredId !== undefined ? preferredId : selectedId;
        const nextNote = list.find((n) => n.id === targetId) ?? list[0] ?? null;
        applyNoteFields(nextNote);
      }
    } finally {
      setLoading(false);
    }
  }, [applyNoteFields, selectedId]);

  useEffect(() => {
    let active = true;
    fetch('/api/notes')
      .then(async (res) => {
        if (!res.ok) return;
        const json = await res.json();
        if (!active) return;
        const list: Note[] = json.notes ?? [];
        setNotes(list);
        applyNoteFields(list[0] ?? null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    const onRefresh = () => void loadNotes();
    window.addEventListener('carats:refresh', onRefresh);
    return () => {
      active = false;
      window.removeEventListener('carats:refresh', onRefresh);
    };
  }, [applyNoteFields, loadNotes]);

  const activeNote = notes.find((n) => n.id === selectedId) ?? null;

  const folders = useMemo(() => {
    const set = new Set<string>(['General']);
    notes.forEach((n) => set.add(n.folder || 'General'));
    return Array.from(set);
  }, [notes]);

  const filteredNotes = useMemo(() => {
    return notes.filter((n) => {
      if (folderFilter === 'pinned' && !n.pinned) return false;
      if (folderFilter !== 'all' && folderFilter !== 'pinned' && n.folder !== folderFilter) {
        return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const inTags = (n.tags ?? []).some((t) => t.toLowerCase().includes(q));
        if (
          !n.title.toLowerCase().includes(q) &&
          !n.content.toLowerCase().includes(q) &&
          !inTags
        ) {
          return false;
        }
      }
      return true;
    });
  }, [notes, folderFilter, search]);

  async function createNewNote() {
    const res = await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Untitled Note',
        content: '',
        folder: folderFilter !== 'all' && folderFilter !== 'pinned' ? folderFilter : 'General',
      }),
    });
    if (res.ok) {
      const json = await res.json();
      await loadNotes(json.note.id);
      toast.success('New note created');
    }
  }

  async function saveActiveNote() {
    if (!activeNote || !title.trim()) return;
    setSaving(true);
    try {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await fetch(`/api/notes/${activeNote.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          content,
          folder: folder.trim() || 'General',
          tags,
          pinned,
        }),
      });
      if (!res.ok) throw new Error('Failed to save note');
      toast.success('Note saved');
      await loadNotes(activeNote.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save note');
    } finally {
      setSaving(false);
    }
  }

  async function deleteActiveNote() {
    if (!activeNote) return;
    const res = await fetch(`/api/notes/${activeNote.id}`, { method: 'DELETE' });
    if (res.ok) {
      toast.success('Note deleted');
      await loadNotes(null);
    }
  }

  async function runNoteAi(action: 'summarize' | 'extract_tasks' | 'connect_notes') {
    if (!activeNote) return;
    setAiBusy(action);
    try {
      const res = await fetch('/api/notes/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, noteId: activeNote.id }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.message || json.error || 'AI note analysis failed');
        return;
      }

      if (action === 'summarize') {
        toast.success('AI summary saved to note');
        await loadNotes();
      } else if (action === 'extract_tasks') {
        setExtractedTasks(json.extractedTasks ?? []);
        if (!json.extractedTasks?.length) toast.info('No actionable tasks found in this note.');
      } else if (action === 'connect_notes') {
        toast.success(`Linked ${json.relatedIds?.length ?? 0} related note(s)`);
        await loadNotes();
      }
    } finally {
      setAiBusy(null);
    }
  }

  async function addExtractedTask(item: ExtractedTaskItem) {
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: item.title,
        description: item.description,
        priority: item.priority,
        estimated_minutes: item.estimated_minutes,
        category: activeNote?.folder || 'Notes',
        ai_generated: true,
      }),
    });
    if (res.ok) {
      toast.success(`Added task "${item.title}"`);
      setExtractedTasks((prev) => prev.filter((t) => t !== item));
    }
  }

  async function askKnowledgeBase(e: React.FormEvent) {
    e.preventDefault();
    if (!kbQuestion.trim()) return;
    setAiBusy('ask_kb');
    try {
      const res = await fetch('/api/notes/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'ask_kb', question: kbQuestion.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.message || json.error || 'Unable to query notes');
        return;
      }
      setKbAnswer(json.answer);
    } finally {
      setAiBusy(null);
    }
  }

  if (loading) {
    return <Skeleton className="h-[580px] w-full" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--foreground)]">
            Smart Notes &amp; Knowledge Base
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Organize notes by folder and tags, extract tasks with AI, and query saved knowledge.
          </p>
        </div>
        <Button onClick={() => void createNewNote()}>
          <Plus className="h-4 w-4" /> New Note
        </Button>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Left Folders + Note List */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-1)] p-3.5 space-y-3">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-[var(--muted-foreground)] absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes or tags..."
                className="pl-8"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setFolderFilter('all')}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                  folderFilter === 'all'
                    ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                    : 'bg-[var(--secondary)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setFolderFilter('pinned')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                  folderFilter === 'pinned'
                    ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                    : 'bg-[var(--secondary)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                }`}
              >
                <Pin className="h-3 w-3" /> Pinned
              </button>
              {folders.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFolderFilter(f)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                    folderFilter === f
                      ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                      : 'bg-[var(--secondary)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                  }`}
                >
                  <Folder className="h-3 w-3" /> {f}
                </button>
              ))}
            </div>

            <div className="space-y-1.5 max-h-[380px] overflow-y-auto pt-1">
              {filteredNotes.length === 0 ? (
                <p className="text-xs text-[var(--muted-foreground)] py-6 text-center">
                  No notes match filter.
                </p>
              ) : (
                filteredNotes.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => applyNoteFields(n)}
                    className={`w-full rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                      n.id === selectedId
                        ? 'border-[var(--primary)]/45 bg-[var(--primary)]/[0.07]'
                        : 'border-[var(--border)] bg-[var(--surface-2)]/70 hover:bg-[var(--secondary)]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--foreground)] truncate">
                        {n.title}
                      </span>
                      {n.pinned && <Pin className="h-3 w-3 text-[#C6A36B] shrink-0" />}
                    </div>
                    <p className="text-[11px] text-[var(--muted-foreground)] line-clamp-1 mt-1">
                      {n.content || 'Empty note...'}
                    </p>
                    <p className="text-[10px] text-[var(--muted-foreground)]/75 mt-1">
                      {n.folder} · {formatRelativeTime(n.updated_at)}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Ask Knowledge Base */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs flex items-center gap-1.5 text-[var(--primary)]">
                <Bot className="h-3.5 w-3.5" />
                Ask Your Knowledge Base
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {!geminiConfigured ? (
                <p className="text-[11px] text-[var(--warning)]">
                  Set GEMINI_API_KEY to ask questions across your notes.
                </p>
              ) : (
                <form onSubmit={askKnowledgeBase} className="space-y-2">
                  <Input
                    value={kbQuestion}
                    onChange={(e) => setKbQuestion(e.target.value)}
                    placeholder="What did I note about our roadmap?"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    variant="secondary"
                    className="w-full"
                    disabled={aiBusy === 'ask_kb'}
                  >
                    {aiBusy === 'ask_kb' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Query Saved Notes
                  </Button>
                </form>
              )}
              {kbAnswer && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-3 text-xs text-[var(--foreground)] whitespace-pre-wrap leading-relaxed">
                  {kbAnswer}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Editor & AI Tools */}
        <div className="lg:col-span-8">
          {!activeNote ? (
            <EmptyState
              icon={NotebookPen}
              title="Select or create a note"
              description="Capture ideas, study summaries, or meeting takeaways and connect them with AI."
              action={
                <Button onClick={() => void createNewNote()}>
                  <Plus className="h-4 w-4" /> Create Note
                </Button>
              }
            />
          ) : (
            <Card>
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border)]">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={pinned ? 'secondary' : 'outline'}
                    onClick={() => setPinned((p) => !p)}
                  >
                    <Pin className="h-3.5 w-3.5" /> {pinned ? 'Pinned' : 'Pin'}
                  </Button>
                  {geminiConfigured && (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => void runNoteAi('summarize')}
                        disabled={aiBusy !== null}
                      >
                        {aiBusy === 'summarize' ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" />
                        )}
                        Summarize
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => void runNoteAi('extract_tasks')}
                        disabled={aiBusy !== null}
                      >
                        {aiBusy === 'extract_tasks' ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <ListChecks className="h-3.5 w-3.5 text-[var(--primary)]" />
                        )}
                        Extract Tasks
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => void runNoteAi('connect_notes')}
                        disabled={aiBusy !== null}
                      >
                        {aiBusy === 'connect_notes' ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Link2 className="h-3.5 w-3.5 text-[#C6A36B]" />
                        )}
                        Connect Related
                      </Button>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button size="sm" onClick={() => void saveActiveNote()} disabled={saving}>
                    {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Save Note
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Delete note"
                    onClick={() => {
                      if (window.confirm(`Delete note "${activeNote.title}"?`)) {
                        void deleteActiveNote();
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-[var(--danger)]" />
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="p-5 space-y-4">
                <div className="grid sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2 space-y-1">
                    <Label>Title</Label>
                    <Input value={title} onChange={(e) => setTitle(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label>Folder</Label>
                    <Input value={folder} onChange={(e) => setFolder(e.target.value)} />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="flex items-center gap-1.5">
                    <Tag className="h-3 w-3" /> Tags (comma separated)
                  </Label>
                  <Input
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="strategy, study, ideas"
                  />
                </div>

                <div className="space-y-1">
                  <Label>Content</Label>
                  <Textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Write your note here..."
                    className="min-h-[240px] font-sans leading-relaxed"
                  />
                </div>

                {activeNote.ai_summary && (
                  <div className="rounded-xl border border-[var(--primary)]/25 bg-[var(--secondary)]/55 p-3.5 space-y-1">
                    <p className="text-[11px] font-semibold text-[var(--primary)] flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5" /> Saved AI Summary
                    </p>
                    <p className="text-xs text-[var(--foreground)] leading-relaxed">
                      {activeNote.ai_summary}
                    </p>
                  </div>
                )}

                {extractedTasks.length > 0 && (
                  <div className="rounded-xl border border-[var(--primary)]/25 bg-[var(--secondary)]/45 p-3.5 space-y-2.5">
                    <p className="text-xs font-semibold text-[var(--primary)]">
                      Extracted Actionable Tasks (Approve to Add)
                    </p>
                    {extractedTasks.map((t, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface-1)] p-2.5 text-xs"
                      >
                        <div>
                          <p className="font-medium text-[var(--foreground)]">{t.title}</p>
                          <p className="text-[11px] text-[var(--muted-foreground)] capitalize">
                            {t.priority === 'critical' ? 'urgent' : t.priority} ·{' '}
                            {t.estimated_minutes}m
                          </p>
                        </div>
                        <Button size="sm" onClick={() => void addExtractedTask(t)}>
                          <Check className="h-3.5 w-3.5" /> Add Task
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {(activeNote.related_note_ids?.length ?? 0) > 0 && (
                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-medium text-[var(--muted-foreground)] flex items-center gap-1.5">
                      <Link2 className="h-3.5 w-3.5 text-[#C6A36B]" /> Connected Notes
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {activeNote.related_note_ids.map((rid) => {
                        const target = notes.find((n) => n.id === rid);
                        if (!target) return null;
                        return (
                          <Badge
                            key={rid}
                            variant="gold"
                            className="cursor-pointer py-1 px-2.5"
                            onClick={() => applyNoteFields(target)}
                          >
                            {target.title}
                          </Badge>
                        );
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
