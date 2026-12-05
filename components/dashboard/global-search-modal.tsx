'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, CheckSquare, FileText, FolderKanban, Loader2, NotebookPen, Search } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

interface SearchResults {
  tasks: Array<{ id: string; title: string; status: string; priority: string }>;
  projects: Array<{ id: string; name: string; status: string; progress: number }>;
  events: Array<{ id: string; title: string; start_time: string }>;
  notes: Array<{ id: string; title: string; folder: string }>;
  documents: Array<{ id: string; file_name: string }>;
}

interface GlobalSearchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GlobalSearchModal({ open, onOpenChange }: GlobalSearchModalProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResults>({
    tasks: [],
    projects: [],
    events: [],
    notes: [],
    documents: [],
  });

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) return;

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          setResults(await res.json());
        }
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query, open]);

  function handleQueryChange(next: string) {
    setQuery(next);
    if (!next.trim()) {
      setResults({ tasks: [], projects: [], events: [], notes: [], documents: [] });
    }
  }

  function navigateTo(href: string) {
    onOpenChange(false);
    router.push(href);
  }

  const totalCount =
    results.tasks.length +
    results.projects.length +
    results.events.length +
    results.notes.length +
    results.documents.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl p-0 overflow-hidden">
        <DialogHeader className="sr-only">
          <DialogTitle>Global Workspace Search</DialogTitle>
        </DialogHeader>
        <div className="flex items-center border-b border-white/[0.08] px-4 py-3 gap-2.5">
          <Search className="h-4 w-4 text-zinc-400 shrink-0" />
          <Input
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Search tasks, projects, events, notes, or documents..."
            className="border-0 bg-transparent focus-visible:ring-0 px-0 h-8"
            autoFocus
          />
          {loading && <Loader2 className="h-4 w-4 animate-spin text-blue-400 shrink-0" />}
        </div>

        <div className="max-h-96 overflow-y-auto p-3 space-y-4">
          {!query.trim() ? (
            <div className="py-8 text-center text-xs text-zinc-500">
              Type to search across your entire CARATS workspace. Press{' '}
              <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-zinc-300">
                ⌘K
              </kbd>{' '}
              anytime.
            </div>
          ) : totalCount === 0 && !loading ? (
            <div className="py-8 text-center text-xs text-zinc-500">
              No matching records found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <>
              {results.tasks.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[11px] font-medium text-zinc-500 uppercase tracking-wider">
                    Tasks
                  </p>
                  {results.tasks.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => navigateTo('/dashboard/tasks')}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-zinc-200 hover:bg-white/[0.06] cursor-pointer"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <CheckSquare className="h-3.5 w-3.5 text-blue-400 shrink-0" />
                        {t.title}
                      </span>
                      <span className="text-[11px] text-zinc-500 capitalize">{t.status}</span>
                    </button>
                  ))}
                </div>
              )}

              {results.projects.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[11px] font-medium text-zinc-500 uppercase tracking-wider">
                    Projects
                  </p>
                  {results.projects.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => navigateTo('/dashboard/projects')}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-zinc-200 hover:bg-white/[0.06] cursor-pointer"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <FolderKanban className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                        {p.name}
                      </span>
                      <span className="text-[11px] text-zinc-500">{p.progress}%</span>
                    </button>
                  ))}
                </div>
              )}

              {results.events.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[11px] font-medium text-zinc-500 uppercase tracking-wider">
                    Calendar Events
                  </p>
                  {results.events.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => navigateTo('/dashboard/calendar')}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-zinc-200 hover:bg-white/[0.06] cursor-pointer"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Calendar className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                        {ev.title}
                      </span>
                      <span className="text-[11px] text-zinc-500">
                        {new Date(ev.start_time).toLocaleDateString()}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {results.notes.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[11px] font-medium text-zinc-500 uppercase tracking-wider">
                    Smart Notes
                  </p>
                  {results.notes.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => navigateTo('/dashboard/notes')}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-zinc-200 hover:bg-white/[0.06] cursor-pointer"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <NotebookPen className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        {n.title}
                      </span>
                      <span className="text-[11px] text-zinc-500">{n.folder}</span>
                    </button>
                  ))}
                </div>
              )}

              {results.documents.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[11px] font-medium text-zinc-500 uppercase tracking-wider">
                    Documents
                  </p>
                  {results.documents.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => navigateTo('/dashboard/documents')}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-zinc-200 hover:bg-white/[0.06] cursor-pointer"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <FileText className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                        {d.file_name}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
