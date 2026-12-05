'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  CheckSquare,
  FolderKanban,
  Loader2,
  NotebookPen,
  Pencil,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { MessageActionStatus, ProposedAction } from '@/types/database';

interface ActionProposalCardProps {
  messageId: string;
  actions: ProposedAction[];
  status: MessageActionStatus;
  executionResults?: Array<{ actionId: string; ok: boolean; message: string }>;
  onDecision: (
    messageId: string,
    decision: 'confirm' | 'reject',
    editedActions?: ProposedAction[]
  ) => Promise<void>;
}

function getActionIcon(type: ProposedAction['type']) {
  if (type.includes('task')) return CheckSquare;
  if (type.includes('event') || type === 'generate_daily_plan') return CalendarClock;
  if (type.includes('project')) return FolderKanban;
  if (type.includes('note')) return NotebookPen;
  return Sparkles;
}

export function ActionProposalCard({
  messageId,
  actions,
  status,
  executionResults,
  onDecision,
}: ActionProposalCardProps) {
  const [editing, setEditing] = useState(false);
  const [draftActions, setDraftActions] = useState<ProposedAction[]>(actions);
  const [busy, setBusy] = useState(false);

  if (!actions || actions.length === 0) return null;

  function updatePayloadField(actionId: string, key: string, value: unknown) {
    setDraftActions((prev) =>
      prev.map((a) =>
        a.id === actionId
          ? {
              ...a,
              payload: { ...a.payload, [key]: value },
            }
          : a
      )
    );
  }

  async function handleConfirm() {
    setBusy(true);
    try {
      await onDecision(messageId, 'confirm', editing ? draftActions : undefined);
      setEditing(false);
    } finally {
      setBusy(false);
    }
  }

  async function handleCancel() {
    setBusy(true);
    try {
      await onDecision(messageId, 'reject');
      setEditing(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 rounded-2xl border border-[var(--primary)]/25 bg-[var(--surface-1)] p-4 space-y-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)]">
          <Sparkles className="h-3.5 w-3.5" />
          Proposed Workspace Action{actions.length > 1 ? 's' : ''} ({actions.length})
        </span>
        {status === 'pending' && <Badge variant="amber">Awaiting Approval</Badge>}
        {status === 'executed' && (
          <Badge variant="emerald">
            <CheckCircle2 className="h-3 w-3" /> Approved &amp; Saved
          </Badge>
        )}
        {status === 'rejected' && (
          <Badge variant="neutral">
            <XCircle className="h-3 w-3" /> Dismissed
          </Badge>
        )}
        {status === 'failed' && <Badge variant="urgent">Execution Failed</Badge>}
      </div>

      <div className="space-y-2.5">
        {(editing ? draftActions : actions).map((action) => {
          const Icon = getActionIcon(action.type);
          const payload = action.payload;
          return (
            <div
              key={action.id}
              className={`rounded-xl border p-3 space-y-2 ${
                action.destructive
                  ? 'border-[var(--danger)]/35 bg-[var(--danger)]/[0.06]'
                  : 'border-[var(--border)] bg-[var(--surface-2)]/70'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-1)] text-[var(--primary)]">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--foreground)]">
                      {action.label}
                    </p>
                    <p className="text-[11px] text-[var(--muted-foreground)] mt-0.5">
                      {action.description}
                    </p>
                  </div>
                </div>
                {action.destructive && (
                  <Badge variant="urgent" className="shrink-0">
                    <AlertTriangle className="h-3 w-3" /> Destructive
                  </Badge>
                )}
              </div>

              {editing && status === 'pending' && (
                <div className="pt-2 border-t border-[var(--border)] grid sm:grid-cols-2 gap-2.5">
                  {'title' in payload && (
                    <div className="space-y-1">
                      <Label className="text-[11px]">Title</Label>
                      <Input
                        value={String(payload.title ?? '')}
                        onChange={(e) => updatePayloadField(action.id, 'title', e.target.value)}
                      />
                    </div>
                  )}
                  {'name' in payload && (
                    <div className="space-y-1">
                      <Label className="text-[11px]">Project Name</Label>
                      <Input
                        value={String(payload.name ?? '')}
                        onChange={(e) => updatePayloadField(action.id, 'name', e.target.value)}
                      />
                    </div>
                  )}
                  {'priority' in payload && (
                    <div className="space-y-1">
                      <Label className="text-[11px]">Priority (low/medium/high/urgent)</Label>
                      <Input
                        value={String(payload.priority ?? 'medium')}
                        onChange={(e) => updatePayloadField(action.id, 'priority', e.target.value)}
                      />
                    </div>
                  )}
                  {'due_date' in payload && (
                    <div className="space-y-1">
                      <Label className="text-[11px]">Due Date (ISO)</Label>
                      <Input
                        value={String(payload.due_date ?? '')}
                        onChange={(e) => updatePayloadField(action.id, 'due_date', e.target.value)}
                      />
                    </div>
                  )}
                  {'start_time' in payload && (
                    <div className="space-y-1">
                      <Label className="text-[11px]">Start Time (ISO)</Label>
                      <Input
                        value={String(payload.start_time ?? '')}
                        onChange={(e) => updatePayloadField(action.id, 'start_time', e.target.value)}
                      />
                    </div>
                  )}
                  {'end_time' in payload && (
                    <div className="space-y-1">
                      <Label className="text-[11px]">End Time (ISO)</Label>
                      <Input
                        value={String(payload.end_time ?? '')}
                        onChange={(e) => updatePayloadField(action.id, 'end_time', e.target.value)}
                      />
                    </div>
                  )}
                  {'estimated_minutes' in payload && (
                    <div className="space-y-1">
                      <Label className="text-[11px]">Estimated Minutes</Label>
                      <Input
                        type="number"
                        value={Number(payload.estimated_minutes ?? 30)}
                        onChange={(e) =>
                          updatePayloadField(action.id, 'estimated_minutes', Number(e.target.value))
                        }
                      />
                    </div>
                  )}
                  {'description' in payload && (
                    <div className="sm:col-span-2 space-y-1">
                      <Label className="text-[11px]">Description</Label>
                      <Textarea
                        value={String(payload.description ?? '')}
                        onChange={(e) => updatePayloadField(action.id, 'description', e.target.value)}
                        className="min-h-[60px]"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {executionResults && executionResults.length > 0 && (
        <div className="space-y-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2.5">
          {executionResults.map((res) => (
            <div key={res.actionId} className="flex items-center gap-2 text-[11px]">
              {res.ok ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)] shrink-0" />
              ) : (
                <XCircle className="h-3.5 w-3.5 text-[var(--danger)] shrink-0" />
              )}
              <span className={res.ok ? 'text-[var(--success)]' : 'text-[var(--danger)]'}>
                {res.message}
              </span>
            </div>
          ))}
        </div>
      )}

      {status === 'pending' && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button size="sm" onClick={handleConfirm} disabled={busy}>
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
            {editing ? 'Save & Approve' : 'Approve'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setEditing((prev) => !prev)}
            disabled={busy}
          >
            <Pencil className="h-3.5 w-3.5" />
            {editing ? 'Done Editing' : 'Edit'}
          </Button>
          <Button size="sm" variant="ghost" onClick={handleCancel} disabled={busy}>
            <X className="h-3.5 w-3.5" />
            Dismiss
          </Button>
        </div>
      )}
    </div>
  );
}
