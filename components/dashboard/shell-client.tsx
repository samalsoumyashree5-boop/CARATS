'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { format } from 'date-fns';
import {
  BarChart3,
  Bell,
  Bot,
  Calendar,
  CheckCheck,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Crown,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  NotebookPen,
  Palette,
  Plus,
  Search,
  Settings,
  Workflow,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils/cn';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { CaratsLogo } from '@/components/shared/logo';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { GlobalSearchModal } from '@/components/dashboard/global-search-modal';
import { QuickAddModal } from '@/components/dashboard/quick-add-modal';
import type { Notification, Profile, UserPreferences } from '@/types/database';
import { formatRelativeTime } from '@/lib/utils/format';

const NAV_ITEMS = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { label: 'My Tasks', href: '/dashboard/tasks', icon: CheckSquare },
  { label: 'AI Assistant', href: '/dashboard/assistant', icon: Bot },
  { label: 'Calendar', href: '/dashboard/calendar', icon: Calendar },
  { label: 'Projects', href: '/dashboard/projects', icon: FolderKanban },
  { label: 'Smart Notes', href: '/dashboard/notes', icon: NotebookPen },
  { label: 'Documents', href: '/dashboard/documents', icon: FileText },
  { label: 'Analytics', href: '/dashboard/analytics', icon: BarChart3 },
  { label: 'Automations', href: '/dashboard/automations', icon: Workflow },
  { label: 'Settings', href: '/dashboard/settings', icon: Settings },
] as const;

const emptySubscribe = () => () => {};

function subscribeSidebarStorage(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener('carats:sidebar-change', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('carats:sidebar-change', callback);
  };
}

interface DashboardShellClientProps {
  profile: Profile | null;
  preferences: UserPreferences | null;
  initialNotifications: Notification[];
  children: React.ReactNode;
}

export function DashboardShellClient({
  profile,
  preferences,
  initialNotifications,
  children,
}: DashboardShellClientProps) {
  const pathname = usePathname();
  const router = useRouter();
  const collapsed = useSyncExternalStore(
    subscribeSidebarStorage,
    () => localStorage.getItem('carats:sidebar-collapsed') === 'true',
    () => false
  );
  const todayStr = useSyncExternalStore(
    emptySubscribe,
    () => format(new Date(), 'EEE, MMM d, yyyy'),
    () => ''
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>(initialNotifications);
  const [theme, setTheme] = useState<'dark' | 'midnight' | 'system'>(
    preferences?.theme ?? 'dark'
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-theme',
      theme === 'midnight' ? 'midnight' : 'dark'
    );
  }, [theme]);

  useEffect(() => {
    async function refreshNotifications() {
      try {
        const res = await fetch('/api/notifications');
        if (res.ok) {
          const data = await res.json();
          setNotifications(data.notifications ?? []);
        }
      } catch {
        // ignore transient refresh failure
      }
    }
    const handler = () => void refreshNotifications();
    window.addEventListener('carats:refresh', handler);
    return () => window.removeEventListener('carats:refresh', handler);
  }, []);

  function toggleCollapsed() {
    const next = !collapsed;
    localStorage.setItem('carats:sidebar-collapsed', String(next));
    window.dispatchEvent(new CustomEvent('carats:sidebar-change'));
  }

  async function cycleTheme() {
    const nextTheme = theme === 'dark' ? 'midnight' : 'dark';
    setTheme(nextTheme);
    try {
      await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme: nextTheme }),
      });
      toast.success(`Theme switched to ${nextTheme === 'midnight' ? 'Midnight Slate' : 'Deep Obsidian'}`);
    } catch {
      // client state still applies
    }
  }

  async function markAllNotificationsRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markAllRead: true }),
    });
  }

  async function markOneRead(id: string) {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
  }

  async function handleLogout() {
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      toast.success('Signed out cleanly');
      router.push('/login');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to sign out');
    }
  }

  const unreadCount = notifications.filter((n) => !n.read).length;
  const displayName = profile?.full_name || profile?.email?.split('@')[0] || 'Operator';
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const tierLabel =
    profile?.subscription_tier === 'team'
      ? 'Team Plan'
      : profile?.subscription_tier === 'starter'
        ? 'Starter'
        : 'Pro Plan';

  const sidebarContent = (isMobile = false) => {
    const isMini = collapsed && !isMobile;
    return (
      <div className="flex h-full flex-col justify-between bg-[#080a10] border-r border-white/[0.07]">
        <div>
          <div
            className={cn(
              'flex h-16 items-center border-b border-white/[0.06] px-4',
              isMini ? 'justify-center' : 'justify-between'
            )}
          >
            <CaratsLogo href="/dashboard" collapsed={isMini} />
            {!isMobile && (
              <button
                type="button"
                onClick={toggleCollapsed}
                aria-label={isMini ? 'Expand sidebar' : 'Collapse sidebar'}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
              >
                {isMini ? (
                  <ChevronRight className="h-4 w-4" />
                ) : (
                  <ChevronLeft className="h-4 w-4" />
                )}
              </button>
            )}
            {isMobile && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <nav className="p-2.5 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/dashboard'
                  ? pathname === '/dashboard'
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => isMobile && setMobileMenuOpen(false)}
                  title={isMini ? item.label : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition-all',
                    isMini && 'justify-center px-2',
                    active
                      ? 'bg-gradient-to-r from-blue-600/20 to-violet-600/15 text-white border border-blue-500/30 shadow-[0_0_20px_-8px_rgba(59,130,246,0.7)]'
                      : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100 border border-transparent'
                  )}
                >
                  <Icon
                    className={cn(
                      'h-4 w-4 shrink-0',
                      active ? 'text-blue-400' : 'text-zinc-400'
                    )}
                  />
                  {!isMini && <span>{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Profile, Subscription, Theme & Logout */}
        <div className="border-t border-white/[0.06] p-3 space-y-2.5">
          {!isMini && (
            <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2">
              <div className="flex items-center gap-2">
                <Crown className="h-3.5 w-3.5 text-cyan-400" />
                <span className="text-[11px] font-medium text-zinc-200">{tierLabel}</span>
              </div>
              <Badge variant="cyan" className="text-[10px] px-2 py-0">
                Active
              </Badge>
            </div>
          )}

          <div
            className={cn(
              'flex items-center gap-2.5 rounded-xl px-2 py-1.5',
              isMini && 'justify-center px-0'
            )}
          >
            <Avatar className="h-8 w-8 shrink-0">
              <AvatarImage src={profile?.avatar_url ?? undefined} alt={displayName} />
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            {!isMini && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-white">{displayName}</p>
                <p className="truncate text-[10px] text-zinc-500">{profile?.email}</p>
              </div>
            )}
          </div>

          <div className={cn('flex items-center gap-1.5', isMini && 'flex-col')}>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={cycleTheme}
              title="Toggle workspace theme"
              className={cn('flex-1 justify-start text-xs', isMini && 'w-full justify-center px-0')}
            >
              {theme === 'midnight' ? (
                <Moon className="h-3.5 w-3.5 text-blue-400" />
              ) : (
                <Palette className="h-3.5 w-3.5 text-violet-400" />
              )}
              {!isMini && <span>{theme === 'midnight' ? 'Midnight' : 'Obsidian'}</span>}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              title="Sign out"
              className={cn(
                'text-xs text-zinc-400 hover:text-red-300',
                isMini ? 'w-full justify-center px-0' : 'px-2.5'
              )}
            >
              <LogOut className="h-3.5 w-3.5" />
              {!isMini && <span className="sr-only">Logout</span>}
            </Button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden md:block shrink-0 transition-all duration-200 sticky top-0 h-screen',
          collapsed ? 'w-[72px]' : 'w-60'
        )}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 h-full">{sidebarContent(true)}</aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Navigation */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-white/[0.06] bg-[var(--bg-canvas)]/85 px-4 sm:px-6 backdrop-blur-xl">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="md:hidden rounded-lg border border-white/10 p-2 text-zinc-300 hover:bg-white/[0.05]"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-9 w-full max-w-sm items-center justify-between rounded-xl border border-white/[0.08] bg-[#0b0e15] px-3 text-xs text-zinc-400 hover:border-white/15 hover:text-zinc-200 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                <span className="truncate">Search workspace...</span>
              </span>
              <kbd className="hidden sm:inline-block rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {todayStr && (
              <span className="hidden lg:inline-block text-xs text-zinc-400 font-mono mr-1">
                {todayStr}
              </span>
            )}

            <Button size="sm" onClick={() => setQuickAddOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Quick Add</span>
            </Button>

            {/* Notifications Popover */}
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="Notifications"
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#0b0e15] text-zinc-300 hover:bg-white/[0.06] hover:text-white cursor-pointer"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-semibold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-80 sm:w-96 p-0">
                <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
                  <span className="text-xs font-semibold text-white">Notifications</span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="inline-flex items-center gap-1 text-[11px] text-blue-400 hover:text-blue-300 cursor-pointer"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-white/[0.06]">
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-xs text-zinc-500">
                      You&apos;re all caught up.
                    </div>
                  ) : (
                    notifications.slice(0, 10).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          void markOneRead(n.id);
                          if (n.action_url) router.push(n.action_url);
                        }}
                        className={cn(
                          'w-full px-4 py-3 text-left hover:bg-white/[0.04] transition-colors cursor-pointer',
                          !n.read && 'bg-blue-500/[0.04]'
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-white truncate">
                            {n.title}
                          </span>
                          {!n.read && (
                            <span className="h-1.5 w-1.5 rounded-full bg-blue-400 shrink-0" />
                          )}
                        </div>
                        <p className="mt-1 text-[11px] text-zinc-400 line-clamp-2">{n.message}</p>
                        <p className="mt-1 text-[10px] text-zinc-500">
                          {formatRelativeTime(n.created_at)}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </PopoverContent>
            </Popover>

            {/* User Avatar Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Account menu"
                  className="rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500/50 cursor-pointer"
                >
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={profile?.avatar_url ?? undefined} alt={displayName} />
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <div className="px-2.5 py-2">
                  <p className="text-xs font-medium text-white">{displayName}</p>
                  <p className="text-[11px] text-zinc-400">{profile?.email}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push('/dashboard/assistant')}>
                  <Bot className="h-3.5 w-3.5 text-violet-400" />
                  AI Assistant
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push('/dashboard/settings')}>
                  <Settings className="h-3.5 w-3.5 text-zinc-400" />
                  Settings & Preferences
                </DropdownMenuItem>
                <DropdownMenuItem onClick={cycleTheme}>
                  <Palette className="h-3.5 w-3.5 text-cyan-400" />
                  Switch Theme ({theme === 'midnight' ? 'Obsidian' : 'Midnight'})
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-red-300 focus:text-red-200">
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>

      <GlobalSearchModal open={searchOpen} onOpenChange={setSearchOpen} />
      <QuickAddModal open={quickAddOpen} onOpenChange={setQuickAddOpen} />
    </div>
  );
}
