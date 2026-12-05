'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  Bot,
  KeyRound,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ActionProposalCard } from '@/components/assistant/action-proposal-card';
import { formatRelativeTime } from '@/lib/utils/format';
import type { Conversation, Message, ProposedAction } from '@/types/database';

const STARTER_COMMANDS = [
  'Plan my day.',
  'Create a 5-day study plan for my upcoming exam.',
  'Add a task to finalize my presentation by Friday.',
  'What are my most important tasks right now?',
  'Summarize my pending tasks.',
  'Break down launching a portfolio project into steps.',
  'I am overloaded today. Rearrange my priorities.',
  'Summarize my weekly productivity so far.',
];

interface AssistantClientProps {
  geminiConfigured: boolean;
}

export function AssistantClient({ geminiConfigured }: AssistantClientProps) {
  const searchParams = useSearchParams();
  const initialPrompt = searchParams.get('prompt');

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingConv, setLoadingConv] = useState(false);
  const [lastError, setLastError] = useState<{ prompt: string; message: string } | null>(null);
  const autoSentPromptRef = useRef(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadConversations = useCallback(async () => {
    const res = await fetch('/api/ai/conversations');
    if (res.ok) {
      const json = await res.json();
      setConversations(json.conversations ?? []);
      return (json.conversations ?? []) as Conversation[];
    }
    return [];
  }, []);

  const loadMessages = useCallback(async (convId: string) => {
    setLoadingConv(true);
    setLastError(null);
    try {
      const res = await fetch(`/api/ai/conversations/${convId}`);
      if (res.ok) {
        const json = await res.json();
        setMessages(json.messages ?? []);
        setActiveConvId(convId);
      }
    } finally {
      setLoadingConv(false);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      const convs = await loadConversations();
      if (!initialPrompt && convs.length > 0) {
        await loadMessages(convs[0].id);
      }
    })();
  }, [loadConversations, loadMessages, initialPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = useCallback(
    async (text: string, convOverride?: string | null) => {
      const trimmed = text.trim();
      if (!trimmed || sending) return;
      if (!geminiConfigured) {
        toast.error('Configure GEMINI_API_KEY first to use the AI Assistant.');
        return;
      }

      setSending(true);
      setLastError(null);
      setInput('');

      const optimisticId = `temp-${Date.now()}`;
      const optimisticUser: Message = {
        id: optimisticId,
        user_id: '',
        conversation_id: convOverride ?? activeConvId ?? '',
        role: 'user',
        content: trimmed,
        proposed_actions: [],
        action_status: 'none',
        metadata: {},
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, optimisticUser]);

      try {
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            conversationId:
              convOverride !== undefined ? convOverride || undefined : activeConvId || undefined,
            message: trimmed,
          }),
        });
        const json = await res.json();

        if (!res.ok) {
          const msg = json.message || json.error || 'AI Assistant could not respond right now.';
          toast.error(msg);
          setLastError({ prompt: trimmed, message: msg });
          setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
          return;
        }

        setActiveConvId(json.conversationId);
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== optimisticId),
          json.userMessage,
          json.assistantMessage,
        ]);
        void loadConversations();
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Network error connecting to AI.';
        toast.error(msg);
        setLastError({ prompt: trimmed, message: msg });
        setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
      } finally {
        setSending(false);
      }
    },
    [activeConvId, geminiConfigured, loadConversations, sending]
  );

  useEffect(() => {
    if (initialPrompt && geminiConfigured && !autoSentPromptRef.current) {
      autoSentPromptRef.current = true;
      void sendMessage(initialPrompt, null);
    }
  }, [initialPrompt, geminiConfigured, sendMessage]);

  async function handleActionDecision(
    messageId: string,
    decision: 'confirm' | 'reject',
    editedActions?: ProposedAction[]
  ) {
    const res = await fetch('/api/ai/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messageId,
        decision,
        actions: editedActions,
      }),
    });
    const json = await res.json();

    if (!res.ok) {
      toast.error(json.error || 'Action decision failed');
      return;
    }

    setMessages((prev) => prev.map((m) => (m.id === messageId ? json.message : m)));

    if (decision === 'confirm') {
      toast.success('Approved actions saved to your workspace');
      window.dispatchEvent(new CustomEvent('carats:refresh'));
    } else {
      toast.info('Proposed actions dismissed');
    }
  }

  async function deleteConversation(id: string) {
    const res = await fetch(`/api/ai/conversations/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConvId === id) {
        setActiveConvId(null);
        setMessages([]);
      }
      toast.success('Conversation deleted');
    }
  }

  function startNewSession() {
    setActiveConvId(null);
    setMessages([]);
    setLastError(null);
  }

  return (
    <div className="grid lg:grid-cols-12 gap-5 h-[calc(100vh-8.5rem)] min-h-[560px]">
      {/* Conversation Sidebar */}
      <div className="lg:col-span-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-1)] flex flex-col overflow-hidden">
        <div className="p-3.5 border-b border-[var(--border)] flex items-center justify-between">
          <span className="text-xs font-semibold text-[var(--foreground)]">Conversations</span>
          <Button size="sm" variant="secondary" onClick={startNewSession}>
            <MessageSquarePlus className="h-3.5 w-3.5" />
            New Chat
          </Button>
        </div>

        <ScrollArea className="flex-1 p-2.5">
          {conversations.length === 0 ? (
            <p className="text-xs text-[var(--muted-foreground)] p-4 text-center">
              Start an AI conversation to build your planning history.
            </p>
          ) : (
            <div className="space-y-1">
              {conversations.map((conv) => (
                <div
                  key={conv.id}
                  className={`group flex items-center justify-between rounded-xl px-3 py-2 text-xs transition-colors border ${
                    activeConvId === conv.id
                      ? 'bg-[var(--primary)]/10 text-[var(--primary)] border-[var(--primary)]/25'
                      : 'text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)] border-transparent'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => void loadMessages(conv.id)}
                    className="flex-1 text-left truncate cursor-pointer"
                  >
                    <p className="truncate font-medium">{conv.title}</p>
                    <p className="text-[10px] opacity-75 mt-0.5">
                      {formatRelativeTime(conv.last_message_at)}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteConversation(conv.id)}
                    aria-label="Delete conversation"
                    className="opacity-0 group-hover:opacity-100 p-1 text-[var(--muted-foreground)] hover:text-[var(--danger)] transition-opacity cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Main Chat Canvas */}
      <div className="lg:col-span-9 rounded-2xl border border-[var(--border)] bg-[var(--surface-1)] flex flex-col overflow-hidden shadow-[0_18px_45px_-30px_rgba(38,13,23,0.18)]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-5 py-3.5 bg-[var(--surface-2)]/60">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--primary)]/12 border border-[var(--primary)]/25 text-[var(--primary)]">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <h1 className="font-display text-lg font-semibold text-[var(--foreground)] leading-none">
                CARATS AI Assistant
              </h1>
              <p className="text-[11px] text-[var(--muted-foreground)] mt-1">
                Workspace-aware planning · Structured breakdowns · Approval-gated execution
              </p>
            </div>
          </div>
          <Badge variant={geminiConfigured ? 'gold' : 'amber'}>
            <Sparkles className="h-3 w-3" />
            {geminiConfigured ? 'Gemini Connected' : 'GEMINI_API_KEY Missing'}
          </Badge>
        </div>

        {/* Configuration Alert if Gemini isn't configured */}
        {!geminiConfigured && (
          <div className="m-4 rounded-xl border border-[var(--warning)]/30 bg-[var(--warning)]/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[var(--warning)] flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5" />
                Gemini API Key Required
              </p>
              <p className="text-xs text-[var(--muted-foreground)]">
                Add <code className="text-[var(--foreground)] font-medium">GEMINI_API_KEY</code>{' '}
                to <code className="text-[var(--foreground)] font-medium">.env.local</code> or Vercel
                to enable live AI responses and task proposals.
              </p>
            </div>
            <Button asChild size="sm" variant="outline">
              <Link href="/dashboard/settings">Open Diagnostics</Link>
            </Button>
          </div>
        )}

        {/* Messages */}
        <ScrollArea className="flex-1 px-5 py-4">
          {loadingConv ? (
            <div className="flex items-center justify-center py-20 text-xs text-[var(--muted-foreground)] gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--primary)]" />
              Loading conversation...
            </div>
          ) : messages.length === 0 ? (
            <div className="max-w-2xl mx-auto py-8 space-y-6">
              <div className="text-center space-y-2">
                <h2 className="font-display text-2xl font-semibold text-[var(--foreground)]">
                  How can I help organize your day?
                </h2>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Ask questions, plan multi-day goals, or prioritize tasks—and approve changes
                  before anything saves.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5">
                {STARTER_COMMANDS.map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    disabled={sending}
                    onClick={() => void sendMessage(cmd)}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 px-3.5 py-2.5 text-left text-xs text-[var(--foreground)] hover:border-[var(--primary)]/35 hover:bg-[var(--secondary)]/80 transition-all cursor-pointer disabled:opacity-50"
                  >
                    &ldquo;{cmd}&rdquo;
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5 max-w-3xl mx-auto">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                const execResults = Array.isArray(msg.metadata?.executionResults)
                  ? (msg.metadata.executionResults as Array<{
                      actionId: string;
                      ok: boolean;
                      message: string;
                    }>)
                  : undefined;

                return (
                  <div
                    key={msg.id}
                    className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--primary)]/25 bg-[var(--primary)]/12 text-[var(--primary)]">
                        <Bot className="h-3.5 w-3.5" />
                      </div>
                    )}

                    <div className={`max-w-[85%] space-y-1 ${isUser ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                          isUser
                            ? 'bg-gradient-to-r from-[#541326] to-[#821E3B] text-[#F8F3EF] shadow-sm'
                            : 'border border-[var(--border)] bg-[var(--surface-2)] text-[var(--foreground)]'
                        }`}
                      >
                        {msg.content}
                      </div>

                      {!isUser && msg.proposed_actions && msg.proposed_actions.length > 0 && (
                        <ActionProposalCard
                          messageId={msg.id}
                          actions={msg.proposed_actions}
                          status={msg.action_status}
                          executionResults={execResults}
                          onDecision={handleActionDecision}
                        />
                      )}
                    </div>

                    {isUser && (
                      <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--secondary)] text-[var(--foreground)]">
                        <User className="h-3.5 w-3.5" />
                      </div>
                    )}
                  </div>
                );
              })}

              {sending && (
                <div className="flex items-center gap-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--primary)]/25 bg-[var(--primary)]/12 text-[var(--primary)]">
                    <Bot className="h-3.5 w-3.5" />
                  </div>
                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-xs text-[var(--muted-foreground)] flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--primary)]" />
                    Thinking through your workspace &amp; preparing a plan...
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </ScrollArea>

        {/* Retry Banner on Failed AI Call */}
        {lastError && (
          <div className="mx-4 mb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/10 px-3.5 py-2.5 text-xs text-[var(--danger)]">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{lastError.message}</span>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={sending}
              onClick={() => void sendMessage(lastError.prompt)}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry Request
            </Button>
          </div>
        )}

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="border-t border-[var(--border)] p-3.5 bg-[var(--surface-2)]/70 flex items-center gap-2.5"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask CARATS to plan your day, break down a goal, or organize priorities..."
            disabled={sending || !geminiConfigured}
            className="flex-1"
          />
          <Button type="submit" disabled={sending || !input.trim() || !geminiConfigured}>
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Send
          </Button>
        </form>
      </div>
    </div>
  );
}
