'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  Play,
  ServerCog,
  Sparkles,
  Workflow,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { formatRelativeTime } from '@/lib/utils/format';
import type { Automation } from '@/types/database';

interface AutomationsClientProps {
  cronConfigured: boolean;
  serviceRoleConfigured: boolean;
}

export function AutomationsClient({
  cronConfigured,
  serviceRoleConfigured,
}: AutomationsClientProps) {
  const [automations, setAutomations] = useState<Automation[]>([]);
  const [loading, setLoading] = useState(true);
  const [runningId, setRunningId] = useState<string | null>(null);

  const loadAutomations = useCallback(async () => {
    try {
      const res = await fetch('/api/automations');
      if (res.ok) {
        const json = await res.json();
        setAutomations(json.automations ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAutomations();
  }, [loadAutomations]);

  async function toggleAutomation(item: Automation, enabled: boolean) {
    setAutomations((prev) => prev.map((a) => (a.id === item.id ? { ...a, enabled } : a)));
    const res = await fetch('/api/automations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: item.id, enabled }),
    });
    if (res.ok) {
      toast.success(`${item.name} ${enabled ? 'enabled' : 'paused'}`);
    } else {
      toast.error('Unable to update automation');
      await loadAutomations();
    }
  }

  async function runNow(item: Automation) {
    setRunningId(item.id);
    try {
      const res = await fetch(`/api/automations/${item.id}/run`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Execution failed');
        return;
      }

      if (json.result?.status === 'skipped') {
        toast.warning(json.result.output);
      } else if (json.result?.status === 'error') {
        toast.error(json.result.output);
      } else {
        toast.success(`Executed "${item.name}"`);
        window.dispatchEvent(new CustomEvent('carats:refresh'));
      }
      await loadAutomations();
    } finally {
      setRunningId(null);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--foreground)]">
          Smart Automations
        </h1>
        <p className="text-xs text-[var(--muted-foreground)] mt-1">
          Server-scheduled operational workflows for briefings, deadline alerts, overdue tracking,
          and workload rebalancing.
        </p>
      </div>

      {/* Scheduler Architecture Banner */}
      <Card className="border-[var(--primary)]/20 bg-[var(--secondary)]/45">
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--foreground)]">
              <ServerCog className="h-4 w-4 text-[var(--primary)]" />
              Server-Side Cron Architecture (
              <code className="text-[var(--primary)]">/api/cron/automations</code>)
            </div>
            <p className="text-xs text-[var(--muted-foreground)]">
              Configured via <code className="text-[var(--foreground)] font-medium">vercel.json</code>{' '}
              hourly cron and optional Supabase{' '}
              <code className="text-[var(--foreground)] font-medium">pg_cron</code> migration—never
              fragile client-side timers.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Badge variant={serviceRoleConfigured ? 'emerald' : 'amber'}>
              {serviceRoleConfigured ? 'Service Role Ready' : 'Service Role Missing'}
            </Badge>
            <Badge variant={cronConfigured ? 'gold' : 'neutral'}>
              {cronConfigured ? 'CRON_SECRET Set' : 'CRON_SECRET Optional'}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4">
        {automations.map((auto) => (
          <Card key={auto.id}>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Workflow className="h-4 w-4 text-[var(--primary)]" />
                  <CardTitle className="text-base">{auto.name}</CardTitle>
                  <Badge variant={auto.enabled ? 'emerald' : 'neutral'}>
                    {auto.enabled ? 'Enabled' : 'Paused'}
                  </Badge>
                  <Badge variant="gold" className="font-mono">
                    <Clock className="h-3 w-3" /> {auto.schedule_cron}
                  </Badge>
                </div>
                <CardDescription>{auto.description}</CardDescription>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void runNow(auto)}
                  disabled={runningId === auto.id}
                >
                  {runningId === auto.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                  Run Now
                </Button>
                <Switch
                  checked={auto.enabled}
                  onCheckedChange={(checked) => void toggleAutomation(auto, checked)}
                  aria-label={`Toggle ${auto.name}`}
                />
              </div>
            </CardHeader>

            {auto.last_run_at && (
              <CardContent className="pt-0">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    {auto.last_run_status === 'success' ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)] shrink-0" />
                    ) : auto.last_run_status === 'error' ? (
                      <AlertCircle className="h-3.5 w-3.5 text-[var(--danger)] shrink-0" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 text-[#C6A36B] shrink-0" />
                    )}
                    <span className="text-[var(--foreground)] truncate">
                      {auto.last_run_output || 'Completed'}
                    </span>
                  </div>
                  <span className="text-[11px] text-[var(--muted-foreground)] flex items-center gap-1 shrink-0">
                    <Activity className="h-3 w-3" /> Last run {formatRelativeTime(auto.last_run_at)}
                  </span>
                </div>
              </CardContent>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
