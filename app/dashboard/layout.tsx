import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { isGeminiConfigured, isSupabaseConfigured } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { ensureUserSeedRecords, extractUserMetadataProfile } from '@/lib/supabase/auth';
import { ConfigRequiredScreen } from '@/components/shared/config-required';
import { DashboardShellClient } from '@/components/dashboard/shell-client';
import { Skeleton } from '@/components/ui/skeleton';

async function AuthenticatedDashboardShell({ children }: { children: React.ReactNode }) {
  const supabaseConfigured = isSupabaseConfigured();
  const geminiConfigured = isGeminiConfigured();

  if (!supabaseConfigured) {
    return (
      <ConfigRequiredScreen
        title="Connect Supabase to Launch CARATS Workspace"
        description="Your database and authentication environment keys are not configured yet. Configure Supabase to access the dashboard."
        supabaseConfigured={supabaseConfigured}
        geminiConfigured={geminiConfigured}
      />
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const [initialProfileRes, initialPrefsRes, notifRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
    supabase.from('user_preferences').select('*').eq('user_id', user.id).maybeSingle(),
    supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(15),
  ]);

  let profile = initialProfileRes.data ?? null;
  let preferences = initialPrefsRes.data ?? null;

  if (!profile || !preferences) {
    const { fullName, avatarUrl } = extractUserMetadataProfile(user);
    await ensureUserSeedRecords(user.id, user.email ?? '', fullName, avatarUrl, supabase);
    const [seededProfile, seededPrefs] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      supabase.from('user_preferences').select('*').eq('user_id', user.id).maybeSingle(),
    ]);
    profile = seededProfile.data ?? null;
    preferences = seededPrefs.data ?? null;
  }

  return (
    <DashboardShellClient
      profile={profile}
      preferences={preferences}
      initialNotifications={notifRes.data ?? []}
    >
      {children}
    </DashboardShellClient>
  );
}

function DashboardShellSkeleton() {
  return (
    <div className="min-h-screen bg-[var(--background)] flex">
      <div className="hidden md:block w-60 border-r border-[var(--border)] bg-[var(--surface-1)] p-4 space-y-3">
        <Skeleton className="h-9 w-36" />
        <div className="space-y-2 pt-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
      </div>
      <div className="flex-1 p-6 space-y-6">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-44 w-full" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: LayoutProps<'/dashboard'>) {
  return (
    <Suspense fallback={<DashboardShellSkeleton />}>
      <AuthenticatedDashboardShell>{children}</AuthenticatedDashboardShell>
    </Suspense>
  );
}
