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

  const { fullName, avatarUrl } = extractUserMetadataProfile(user);
  await ensureUserSeedRecords(user.id, user.email ?? '', fullName, avatarUrl, supabase);

  const [profileRes, prefsRes, notifRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
    supabase.from('user_preferences').select('*').eq('user_id', user.id).maybeSingle(),
    supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(15),
  ]);

  return (
    <DashboardShellClient
      profile={profileRes.data ?? null}
      preferences={prefsRes.data ?? null}
      initialNotifications={notifRes.data ?? []}
    >
      {children}
    </DashboardShellClient>
  );
}

function DashboardShellSkeleton() {
  return (
    <div className="min-h-screen bg-[#06070a] flex">
      <div className="hidden md:block w-60 border-r border-white/[0.06] bg-[#080a10] p-4 space-y-3">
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
        <div className="grid grid-cols-4 gap-4">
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
