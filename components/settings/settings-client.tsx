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
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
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
          const storedTheme =
            typeof window !== 'undefined' ? localStorage.getItem('carats:luxury-theme') : null;
          setTheme(storedTheme === 'dark' ? 'dark' : 'light');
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
          full_name: fullName.trim() || 'CARATS Member',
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

      localStorage.setItem('carats:luxury-theme', theme);
      document.documentElement.setAttribute('data-theme', theme);
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      window.dispatchEvent(new CustomEvent('carats:theme-change'));
      toast.success('Settings & workspace preferences saved');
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
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--foreground)]">
          Settings
        </h1>
        <p className="text-xs text-[var(--muted-foreground)] mt-1">
          Configure your workspace profile, daily schedule hours, theme appearance, and system
          health.
        </p>
      </div>

      <form onSubmit={saveSettings} className="space-y-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Profile &amp; Workspace Identity</CardTitle>
              <CardDescription>{profile?.email}</CardDescription>
            </div>
            <Badge variant="gold">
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
                placeholder="Founder, Student, Designer..."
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
            <CardTitle className="text-base">Appearance, Schedule &amp; AI Preferences</CardTitle>
            <CardDescription>
              Personalize your workspace palette and how CARATS AI plans your focus blocks.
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
                <Label>Theme Appearance</Label>
                <Select value={theme} onValueChange={(v) => setTheme(v as 'light' | 'dark')}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">Light Luxury (Warm Ivory)</SelectItem>
                    <SelectItem value="dark">Black Cherry Dark</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-3.5">
                <div>
                  <p className="text-xs font-medium text-[var(--foreground)]">
                    Daily Morning Briefing
                  </p>
                  <p className="text-[11px] text-[var(--muted-foreground)]">
                    Briefing hour: {briefingHour}:00 UTC
                  </p>
                </div>
                <Switch checked={briefingEnabled} onCheckedChange={setBriefingEnabled} />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-3.5">
                <div>
                  <p className="text-xs font-medium text-[var(--foreground)]">
                    AI Auto-Categorization
                  </p>
                  <p className="text-[11px] text-[var(--muted-foreground)]">
                    Suggest priorities &amp; durations automatically
                  </p>
                </div>
                <Switch checked={autoCategorize} onCheckedChange={setAutoCategorize} />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-3.5">
              <div>
                <p className="text-xs font-medium text-[var(--foreground)]">
                  Email Escalation Alerts
                </p>
                <p className="text-[11px] text-[var(--muted-foreground)]">
                  Store preference for external notification delivery hooks
                </p>
              </div>
              <Switch checked={emailAlerts} onCheckedChange={setEmailAlerts} />
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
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
            <Server className="h-4 w-4 text-[var(--primary)]" />
            System &amp; Integration Diagnostics
          </CardTitle>
          <CardDescription>
            Server-side verification of connected services (keys remain strictly server-only).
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
              detail: `Primary: ${integrations?.geminiModel || 'gemini-3.8-flash'} · Fallback: ${
                integrations?.geminiFallbackModel || 'gemini-3.5-flash-lite'
              }`,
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
              className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-3.5"
            >
              <div>
                <p className="text-xs font-medium text-[var(--foreground)]">{item.name}</p>
                <p className="text-[11px] font-mono text-[var(--muted-foreground)]">
                  {item.detail}
                </p>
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
        {integrations?.staleGeminiModelOverride && (
          <div className="mx-5 mb-5 rounded-xl border border-[var(--warning)]/35 bg-[var(--warning)]/10 p-3 text-xs text-[var(--warning)]">
            Deprecated environment variable detected: <code>GEMINI_MODEL=&quot;{integrations.staleGeminiModelOverride}&quot;</code>. CARATS is automatically routing requests to <code>{integrations.geminiModel}</code> with <code>{integrations.geminiFallbackModel}</code> fallback, and you should update <code>GEMINI_MODEL</code> in Vercel / <code>.env.local</code> to <code>gemini-3.8-flash</code>.
          </div>
        )}
      </Card>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-4 text-xs text-[var(--muted-foreground)] flex items-center gap-2.5">
        <ShieldCheck className="h-4 w-4 text-[var(--success)] shrink-0" />
        Row-Level Security (RLS) isolates all workspace tables strictly to your authenticated
        account.
      </div>
    </div>
  );
}
