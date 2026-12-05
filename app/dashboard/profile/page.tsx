'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Crown, Mail, Moon, Settings, ShieldCheck, Sun, UserCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { Profile, UserPreferences } from '@/types/database';

function subscribeThemeStorage(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener('carats:theme-change', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('carats:theme-change', callback);
  };
}

export default function ProfilePage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [prefs, setPrefs] = useState<UserPreferences | null>(null);
  const isDark = useSyncExternalStore(
    subscribeThemeStorage,
    () => localStorage.getItem('carats:luxury-theme') === 'dark',
    () => false
  );

  useEffect(() => {
    fetch('/api/settings')
      .then(async (res) => {
        if (!res.ok) return;
        const json = await res.json();
        setProfile(json.profile ?? null);
        setPrefs(json.preferences ?? null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function toggleAppearance() {
    const nextTheme = isDark ? 'light' : 'dark';
    localStorage.setItem('carats:luxury-theme', nextTheme);
    window.dispatchEvent(new CustomEvent('carats:theme-change'));
    const res = await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ theme: nextTheme }),
    });
    if (res.ok) {
      const json = await res.json();
      setPrefs(json.preferences ?? prefs);
      toast.success(nextTheme === 'dark' ? 'Black Cherry Dark enabled' : 'Light Luxury enabled');
    }
  }

  if (loading) {
    return (
      <div className="space-y-4 max-w-3xl">
        <Skeleton className="h-12 w-48" />
        <Skeleton className="h-52 w-full" />
      </div>
    );
  }

  const displayName = profile?.full_name || profile?.email?.split('@')[0] || 'CARATS Member';
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--foreground)]">
            Profile
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Your CARATS identity, workspace preferences, and account security summary.
          </p>
        </div>
        <Button asChild size="sm" variant="outline">
          <Link href="/dashboard/settings">
            <Settings className="h-3.5 w-3.5" />
            Edit Settings
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-4">
            <Avatar className="h-14 w-14">
              <AvatarImage src={profile?.avatar_url ?? undefined} alt={displayName} />
              <AvatarFallback className="text-base">{initials}</AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-2xl">{displayName}</CardTitle>
              <CardDescription className="flex items-center gap-1.5 mt-1">
                <Mail className="h-3.5 w-3.5" />
                {profile?.email || 'No email recorded'}
              </CardDescription>
            </div>
          </div>

          <Badge variant="gold">
            <Crown className="h-3 w-3" />
            {profile?.subscription_tier === 'team'
              ? 'Studio Plan'
              : profile?.subscription_tier === 'starter'
                ? 'Personal Plan'
                : 'CARATS Plus'}
          </Badge>
        </CardHeader>

        <CardContent className="p-6 grid sm:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-4 space-y-1">
            <p className="text-[11px] uppercase tracking-wider text-[var(--muted-foreground)]">
              Role &amp; Focus
            </p>
            <p className="text-sm font-medium text-[var(--foreground)] flex items-center gap-2">
              <UserCircle2 className="h-4 w-4 text-[var(--primary)]" />
              {profile?.role || 'Personal Productivity Workspace'}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-4 space-y-1">
            <p className="text-[11px] uppercase tracking-wider text-[var(--muted-foreground)]">
              Timezone &amp; Hours
            </p>
            <p className="text-sm font-medium text-[var(--foreground)]">
              {profile?.timezone || 'UTC'} · {prefs?.work_start_hour ?? 9}:00 –{' '}
              {prefs?.work_end_hour ?? 18}:00
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[var(--muted-foreground)]">
                Workspace Appearance
              </p>
              <p className="text-sm font-medium text-[var(--foreground)] mt-0.5">
                {isDark ? 'Black Cherry Dark' : 'Light Luxury (Warm Ivory)'}
              </p>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={() => void toggleAppearance()}>
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              Switch
            </Button>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-4 flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-[var(--success)] shrink-0" />
            <div>
              <p className="text-sm font-medium text-[var(--foreground)]">Private &amp; Isolated</p>
              <p className="text-[11px] text-[var(--muted-foreground)]">
                Protected via Supabase Auth and Row-Level Security
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
