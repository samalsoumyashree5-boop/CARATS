'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CalendarClock,
  Check,
  FileText,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/shared/empty-state';
import { formatBytes, formatRelativeTime } from '@/lib/utils/format';
import type { DocumentRecord, ExtractedDeadline } from '@/types/database';

export function DocumentsClient({ geminiConfigured }: { geminiConfigured: boolean }) {
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [reanalyzing, setReanalyzing] = useState(false);
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [qaHistory, setQaHistory] = useState<Array<{ q: string; a: string }>>([]);

  const loadDocuments = useCallback(async () => {
    try {
      const res = await fetch('/api/documents');
      if (res.ok) {
        const json = await res.json();
        const list: DocumentRecord[] = json.documents ?? [];
        setDocuments(list);
        setSelectedId((prev) => prev ?? list[0]?.id ?? null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/documents')
      .then(async (res) => {
        if (!res.ok) return;
        const json = await res.json();
        if (!active) return;
        const list: DocumentRecord[] = json.documents ?? [];
        setDocuments(list);
        setSelectedId((prev) => prev ?? list[0]?.id ?? null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function selectDocument(id: string | null) {
    setSelectedId(id);
    setQaHistory([]);
    setQuestion('');
  }

  const activeDoc = documents.find((d) => d.id === selectedId) ?? null;

  async function handleFileUpload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/documents', {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Upload failed');
        return;
      }

      if (json.storageWarning) {
        toast.warning(json.storageWarning);
      } else {
        toast.success(`Processed "${file.name}"`);
      }
      await loadDocuments();
      if (json.document?.id) selectDocument(json.document.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  async function reanalyzeDocument() {
    if (!activeDoc) return;
    setReanalyzing(true);
    try {
      const res = await fetch(`/api/documents/${activeDoc.id}`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.message || json.error || 'Analysis failed');
        return;
      }
      toast.success('Document intelligence updated');
      await loadDocuments();
    } finally {
      setReanalyzing(false);
    }
  }

  async function deleteDocument(id: string) {
    const res = await fetch(`/api/documents/${id}`, { method: 'DELETE' });
    if (res.ok) {
      toast.success('Document deleted');
      selectDocument(null);
      await loadDocuments();
    }
  }

  async function askDocument(e: React.FormEvent) {
    e.preventDefault();
    if (!activeDoc || !question.trim()) return;
    const q = question.trim();
    setAsking(true);
    setQuestion('');
    try {
      const res = await fetch(`/api/documents/${activeDoc.id}/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.message || json.error || 'Question failed');
        return;
      }
      setQaHistory((prev) => [...prev, { q, a: json.answer }]);
    } finally {
      setAsking(false);
    }
  }

  async function addDeadlineAsTask(dl: ExtractedDeadline) {
    const parsedDate = new Date(dl.date);
    const dueIso = !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : null;
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: dl.title,
        description: `Extracted from document "${activeDoc?.file_name || ''}"`,
        due_date: dueIso,
        priority: dl.priority || 'high',
        category: 'Documents',
        ai_generated: true,
      }),
    });
    if (res.ok) {
      toast.success(`Added task "${dl.title}"`);
    }
  }

  if (loading) {
    return <Skeleton className="h-[560px] w-full" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--foreground)]">
            Document Intelligence
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Upload PDF or TXT files for text extraction, summaries, deadline extraction, and AI
            Q&amp;A.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#541326] to-[#821E3B] px-4 py-2 text-xs font-medium text-[#F8F3EF] cursor-pointer hover:brightness-110 border border-[#541326]/20 shadow-sm">
          {uploading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <UploadCloud className="h-4 w-4" />
          )}
          {uploading ? 'Extracting & Analyzing...' : 'Upload PDF / TXT'}
          <input
            type="file"
            accept=".pdf,.txt,application/pdf,text/plain"
            className="hidden"
            disabled={uploading}
            onChange={(e) => {
              void handleFileUpload(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </label>
      </div>

      {documents.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No documents uploaded yet"
          description="Upload a syllabus, project brief, contract, or text document (PDF/TXT up to 15MB) to extract summaries and deadlines."
        />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Document List */}
          <div className="lg:col-span-4 space-y-2.5">
            {documents.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => selectDocument(doc.id)}
                className={`w-full text-left rounded-2xl border p-3.5 transition-all cursor-pointer ${
                  doc.id === selectedId
                    ? 'border-[var(--primary)]/45 bg-[var(--primary)]/[0.07] shadow-sm'
                    : 'border-[var(--border)] bg-[var(--surface-1)] hover:bg-[var(--secondary)]/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="h-4 w-4 text-[var(--primary)] shrink-0" />
                    <span className="text-xs font-semibold text-[var(--foreground)] truncate">
                      {doc.file_name}
                    </span>
                  </div>
                  <Badge variant="neutral">{formatBytes(doc.file_size)}</Badge>
                </div>
                <p className="text-[11px] text-[var(--muted-foreground)] line-clamp-2 mt-1.5">
                  {doc.ai_summary || `${doc.extracted_text.slice(0, 90)}...`}
                </p>
                <p className="text-[10px] text-[var(--muted-foreground)]/75 mt-1.5">
                  Uploaded {formatRelativeTime(doc.created_at)}
                </p>
              </button>
            ))}
          </div>

          {/* Document Inspector & Q&A */}
          <div className="lg:col-span-8 space-y-6">
            {activeDoc && (
              <>
                <Card>
                  <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border)]">
                    <div>
                      <CardTitle className="text-base">{activeDoc.file_name}</CardTitle>
                      <CardDescription>
                        {activeDoc.file_type} · {formatBytes(activeDoc.file_size)}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      {geminiConfigured && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => void reanalyzeDocument()}
                          disabled={reanalyzing}
                        >
                          {reanalyzing ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5" />
                          )}
                          Re-Analyze
                        </Button>
                      )}
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Delete document"
                        onClick={() => {
                          if (window.confirm(`Delete "${activeDoc.file_name}"?`)) {
                            void deleteDocument(activeDoc.id);
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-[var(--danger)]" />
                      </Button>
                    </div>
                  </CardHeader>

                  <CardContent className="p-5 space-y-5">
                    {activeDoc.ai_summary ? (
                      <div className="rounded-xl border border-[var(--primary)]/20 bg-[var(--secondary)]/55 p-4 space-y-1.5">
                        <p className="text-xs font-semibold text-[var(--primary)]">
                          Executive Summary
                        </p>
                        <p className="text-xs sm:text-sm text-[var(--foreground)] leading-relaxed">
                          {activeDoc.ai_summary}
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-[var(--muted-foreground)]">
                        {geminiConfigured
                          ? 'Click Re-Analyze to generate an AI summary and extract deadlines.'
                          : 'Configure GEMINI_API_KEY to generate summaries and extract deadlines.'}
                      </p>
                    )}

                    {(activeDoc.key_points?.length ?? 0) > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-[var(--foreground)]">
                          Key Insights
                        </p>
                        <ul className="space-y-1.5 text-xs text-[var(--foreground)]/90">
                          {activeDoc.key_points.map((pt, i) => (
                            <li
                              key={i}
                              className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)]/70 px-3 py-2"
                            >
                              • {pt}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {(activeDoc.extracted_deadlines?.length ?? 0) > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-[var(--foreground)] flex items-center gap-1.5">
                          <CalendarClock className="h-3.5 w-3.5 text-[#C6A36B]" />
                          Extracted Deadlines
                        </p>
                        <div className="space-y-2">
                          {activeDoc.extracted_deadlines.map((dl, i) => (
                            <div
                              key={i}
                              className="flex items-center justify-between gap-3 rounded-xl border border-[#C6A36B]/30 bg-[#C6A36B]/10 px-3.5 py-2.5 text-xs"
                            >
                              <div>
                                <p className="font-medium text-[var(--foreground)]">{dl.title}</p>
                                <p className="text-[11px] text-[var(--primary)] font-mono capitalize">
                                  {dl.date} · {dl.priority === 'critical' ? 'urgent' : dl.priority}
                                </p>
                              </div>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => void addDeadlineAsTask(dl)}
                              >
                                <Check className="h-3.5 w-3.5" /> Add Task
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Document Q&A */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Ask Questions About This Document</CardTitle>
                    <CardDescription>
                      Answers are strictly grounded in extracted document text.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {qaHistory.length > 0 && (
                      <div className="space-y-3 max-h-64 overflow-y-auto">
                        {qaHistory.map((item, i) => (
                          <div key={i} className="space-y-1.5">
                            <p className="text-xs font-medium text-[var(--primary)]">Q: {item.q}</p>
                            <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-3 text-xs text-[var(--foreground)] whitespace-pre-wrap leading-relaxed">
                              {item.a}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    <form onSubmit={askDocument} className="flex gap-2">
                      <Input
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                        placeholder="What are the key deliverables or deadlines?"
                        disabled={!geminiConfigured || asking}
                      />
                      <Button type="submit" disabled={!geminiConfigured || asking || !question.trim()}>
                        {asking ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                        Ask
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
