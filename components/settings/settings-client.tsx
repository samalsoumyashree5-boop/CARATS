'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Crown, Loader2, Save, Server, ShieldCheck, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import type { EnvConfigStatus, Profile, UserPreferences } from '@/types/database';

export function SettingsClient() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [integrations, setIntegrations] = useState<EnvConfigStatus | null>(null);

  // Form fields
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('');
  const [timezone, setTimezone] = useState('UTC');
  const [theme, setTheme] = useState<'dark' | 'midnight' | 'system'>('dark');
  const [workStartHour, setWorkStartHour] = useState(9);
  const [workEndHour, setWorkEndHour] = useState(18);
  const [focusBlock, setFocusBlock] = useState(90);
  const [briefingEnabled, setBriefingEnabled] = useState(true);
  const [briefingHour, setBriefingHour] = useState(8);
  const [emailAlerts, setEmailAlerts] = useState(false);
  const [autoCategorize, setAutoCategorize] = useState(true);

  const loadSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const json: {
          profile: Profile | null;
          preferences: UserPreferences | null;
          integrations: EnvConfigStatus;
        } = await res.json();

        setProfile(json.profile);
        setIntegrations(json.integrations);

        if (json.profile) {
          setFullName(json.profile.full_name || '');
          setRole(json.profile.role || '');
          setTimezone(json.profile.timezone || 'UTC');
        }
        if (json.preferences) {
          setTheme(json.preferences.theme || 'dark');
          setWorkStartHour(json.preferences.work_start_hour ?? 9);
          setWorkEndHour(json.preferences.work_end_hour ?? 18);
          setFocusBlock(json.preferences.preferred_focus_block ?? 90);
          setBriefingEnabled(json.preferences.daily_briefing_enabled ?? true);
          setBriefingHour(json.preferences.briefing_hour ?? 8);
          setEmailAlerts(json.preferences.email_alerts ?? false);
          setAutoCategorize(json.preferences.ai_auto_categorize ?? true);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName.trim() || 'Operator',
          role: role.trim() || null,
          timezone: timezone.trim() || 'UTC',
          theme,
          work_start_hour: Number(workStartHour),
          work_end_hour: Number(workEndHour),
          preferred_focus_block: Number(focusBlock),
          daily_briefing_enabled: briefingEnabled,
          briefing_hour: Number(briefingHour),
          email_alerts: emailAlerts,
          ai_auto_categorize: autoCategorize,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save settings');

      document.documentElement.setAttribute(
        'data-theme',
        theme === 'midnight' ? 'midnight' : 'dark'
      );
      toast.success('Settings & AI preferences updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save settings');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">Settings</h1>
        <p className="text-xs text-zinc-400 mt-1">
          Configure your profile, scheduling hours, AI behavior, theme, and inspect service health.
        </p>
      </div>

      <form onSubmit={saveSettings} className="space-y-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Profile & Workspace Identity</CardTitle>
              <CardDescription>{profile?.email}</CardDescription>
            </div>
            <Badge variant="cyan">
              <Crown className="h-3 w-3" /> {profile?.subscription_tier || 'pro'} plan
            </Badge>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>Full Name</Label>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Role / Title</Label>
              <Input
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Product Engineer"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Timezone</Label>
              <Input
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                placeholder="Asia/Kolkata or UTC"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Scheduling & AI Operations Preferences</CardTitle>
            <CardDescription>
              Used by Gemini AI Assistant and Smart Calendar when proposing time blocks.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid sm:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <Label>Work Start Hour (0–23)</Label>
                <Input
                  type="number"
                  min={0}
                  max={23}
                  value={workStartHour}
                  onChange={(e) => setWorkStartHour(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Work End Hour (0–23)</Label>
                <Input
                  type="number"
                  min={0}
                  max={23}
                  value={workEndHour}
                  onChange={(e) => setWorkEndHour(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Focus Block (min)</Label>
                <Input
                  type="number"
                  min={15}
                  max={240}
                  value={focusBlock}
                  onChange={(e) => setFocusBlock(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Theme Surface</Label>
                <Select value={theme} onValueChange={(v) => setTheme(v as typeof theme)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dark">Deep Obsidian</SelectItem>
                    <SelectItem value="midnight">Midnight Slate</SelectItem>
                    <SelectItem value="system">System Dark</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#080a10] p-3.5">
                <div>
                  <p className="text-xs font-medium text-white">Daily Morning Briefing</p>
                  <p className="text-[11px] text-zinc-400">
                    Briefing hour: {briefingHour}:00 UTC
                  </p>
                </div>
                <Switch checked={briefingEnabled} onCheckedChange={setBriefingEnabled} />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#080a10] p-3.5">
                <div>
                  <p className="text-xs font-medium text-white">AI Auto-Categorization</p>
                  <p className="text-[11px] text-zinc-400">
                    Suggest priorities & durations automatically
                  </p>
                </div>
                <Switch checked={autoCategorize} onCheckedChange={setAutoCategorize} />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#080a10] p-3.5">
              <div>
                <p className="text-xs font-medium text-white">Email Escalation Alerts</p>
                <p className="text-[11px] text-zinc-400">
                  Store preference for external notification delivery hooks
                </p>
              </div>
              <Switch checked={emailAlerts} onCheckedChange={setEmailAlerts} />
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save Preferences
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      {/* Integration Diagnostics */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Server className="h-4 w-4 text-cyan-400" />
            System & Integration Diagnostics
          </CardTitle>
          <CardDescription>
            Live server-side verification of external services (credentials never exposed to client).
          </CardDescription>
        </CardHeader>
        <CardContent className="grid sm:grid-cols-2 gap-3">
          {[
            {
              name: 'Supabase Auth & PostgreSQL',
              ok: integrations?.supabaseConfigured ?? false,
              detail: 'NEXT_PUBLIC_SUPABASE_URL + ANON_KEY',
            },
            {
              name: 'Google Gemini AI Engine',
              ok: integrations?.geminiConfigured ?? false,
              detail: 'GEMINI_API_KEY (server-only)',
            },
            {
              name: 'Supabase Service Role (Cron)',
              ok: integrations?.supabaseServiceConfigured ?? false,
              detail: 'SUPABASE_SERVICE_ROLE_KEY',
            },
            {
              name: 'Cron Endpoint Authorization',
              ok: integrations?.cronConfigured ?? false,
              detail: 'CRON_SECRET',
            },
          ].map((item) => (
            <div
              key={item.name}
              className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#080a10] p-3.5"
            >
              <div>
                <p className="text-xs font-medium text-white">{item.name}</p>
                <p className="text-[11px] font-mono text-zinc-500">{item.detail}</p>
              </div>
              {item.ok ? (
                <Badge variant="emerald">
                  <CheckCircle2 className="h-3 w-3" /> Active
                </Badge>
              ) : (
                <Badge variant="amber">
                  <XCircle className="h-3 w-3" /> Unset
                </Badge>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-4 text-xs text-zinc-400 flex items-center gap-2.5">
        <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
        Row-Level Security (RLS) isolates all 11 workspace tables to your authenticated Supabase user ID.
      </div>
    </div>
  );
}
