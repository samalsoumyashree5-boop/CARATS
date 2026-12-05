'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Bot,
  KeyRound,
  Loader2,
  MessageSquarePlus,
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
  'I have an exam in 5 days. Create a preparation schedule.',
  'Add a task to complete my project by Friday.',
  'What are my most important tasks?',
  'I am overloaded today. Rearrange my schedule.',
  'Summarize my pending work.',
  'Break this project into smaller tasks.',
  'Find conflicts in my schedule.',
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
            conversationId: convOverride !== undefined ? convOverride || undefined : activeConvId || undefined,
            message: trimmed,
          }),
        });
        const json = await res.json();

        if (!res.ok) {
          toast.error(json.message || json.error || 'AI Assistant request failed');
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
        toast.error(err instanceof Error ? err.message : 'Network error');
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

    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? json.message : m))
    );

    if (decision === 'confirm') {
      toast.success('Approved actions executed in your workspace');
      window.dispatchEvent(new CustomEvent('carats:refresh'));
    } else {
      toast.info('Proposed actions cancelled');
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
  }

  return (
    <div className="grid lg:grid-cols-12 gap-5 h-[calc(100vh-8.5rem)] min-h-[560px]">
      {/* Conversation Sidebar */}
      <div className="lg:col-span-3 rounded-2xl border border-white/[0.08] bg-[#0b0e15] flex flex-col overflow-hidden">
        <div className="p-3.5 border-b border-white/[0.07] flex items-center justify-between">
          <span className="text-xs font-semibold text-white">Sessions</span>
          <Button size="sm" variant="secondary" onClick={startNewSession}>
            <MessageSquarePlus className="h-3.5 w-3.5" />
            New Chat
          </Button>
        </div>

        <ScrollArea className="flex-1 p-2.5">
          {conversations.length === 0 ? (
            <p className="text-xs text-zinc-500 p-4 text-center">
              Start an operations conversation to build history.
            </p>
          ) : (
            <div className="space-y-1">
              {conversations.map((conv) => (
                <div
                  key={conv.id}
                  className={`group flex items-center justify-between rounded-xl px-3 py-2 text-xs transition-colors ${
                    activeConvId === conv.id
                      ? 'bg-blue-500/15 text-white border border-blue-500/25'
                      : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200 border border-transparent'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => void loadMessages(conv.id)}
                    className="flex-1 text-left truncate cursor-pointer"
                  >
                    <p className="truncate font-medium">{conv.title}</p>
                    <p className="text-[10px] text-zinc-500 mt-0.5">
                      {formatRelativeTime(conv.last_message_at)}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteConversation(conv.id)}
                    aria-label="Delete conversation"
                    className="opacity-0 group-hover:opacity-100 p-1 text-zinc-500 hover:text-red-400 transition-opacity cursor-pointer"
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
      <div className="lg:col-span-9 rounded-2xl border border-white/[0.08] bg-[#0b0e15] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/20 to-violet-500/20 border border-blue-500/30 text-blue-300">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-white">CARATS AI Operations Assistant</h1>
              <p className="text-[11px] text-zinc-400">
                Natural language planning · Function calling · Approval-gated execution
              </p>
            </div>
          </div>
          <Badge variant={geminiConfigured ? 'cyan' : 'amber'}>
            <Sparkles className="h-3 w-3" />
            {geminiConfigured ? 'Gemini Connected' : 'GEMINI_API_KEY Missing'}
          </Badge>
        </div>

        {/* Configuration Alert if Gemini isn't configured */}
        {!geminiConfigured && (
          <div className="m-4 rounded-xl border border-amber-500/30 bg-amber-500/[0.07] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5" />
                Gemini API Key Required
              </p>
              <p className="text-xs text-zinc-400">
                CARATS never simulates fake AI responses. Add <code className="text-zinc-200">GEMINI_API_KEY</code>{' '}
                to <code className="text-zinc-200">.env.local</code> or Vercel to activate live reasoning and tool calling.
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
            <div className="flex items-center justify-center py-20 text-xs text-zinc-400 gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
              Loading conversation...
            </div>
          ) : messages.length === 0 ? (
            <div className="max-w-2xl mx-auto py-8 space-y-6">
              <div className="text-center space-y-2">
                <h2 className="text-lg font-semibold text-white">
                  What would you like CARATS to coordinate?
                </h2>
                <p className="text-xs text-zinc-400">
                  I read your live tasks, projects, calendar events, notes, and documents—then
                  propose structured plans for your confirmation.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5">
                {STARTER_COMMANDS.map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() => void sendMessage(cmd)}
                    className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-3.5 py-2.5 text-left text-xs text-zinc-300 hover:border-blue-500/35 hover:bg-blue-500/[0.06] hover:text-white transition-all cursor-pointer"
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
                      <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-blue-500/30 bg-blue-500/15 text-blue-300">
                        <Bot className="h-3.5 w-3.5" />
                      </div>
                    )}

                    <div className={`max-w-[85%] space-y-1 ${isUser ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                          isUser
                            ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                            : 'border border-white/[0.08] bg-[#10141f] text-zinc-100'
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
                      <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-zinc-300">
                        <User className="h-3.5 w-3.5" />
                      </div>
                    )}
                  </div>
                );
              })}

              {sending && (
                <div className="flex items-center gap-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-blue-500/30 bg-blue-500/15 text-blue-300">
                    <Bot className="h-3.5 w-3.5" />
                  </div>
                  <div className="rounded-2xl border border-white/[0.08] bg-[#10141f] px-4 py-3 text-xs text-zinc-400 flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" />
                    Analyzing workspace & preparing structured action plan...
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </ScrollArea>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="border-t border-white/[0.07] p-3.5 bg-[#080a10] flex items-center gap-2.5"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask CARATS to plan your day, schedule study hours, check conflicts, or break down a goal..."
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
