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
  Plus,
  Search,
  Settings,
  Sun,
  UserCircle2,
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

const PRIMARY_NAV_ITEMS = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { label: 'My Tasks', href: '/dashboard/tasks', icon: CheckSquare },
  { label: 'AI Assistant', href: '/dashboard/assistant', icon: Bot },
  { label: 'Calendar', href: '/dashboard/calendar', icon: Calendar },
  { label: 'Projects', href: '/dashboard/projects', icon: FolderKanban },
] as const;

const SECONDARY_NAV_ITEMS = [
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

function subscribeThemeStorage(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener('carats:theme-change', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('carats:theme-change', callback);
  };
}

function getClientThemeSnapshot(): 'light' | 'dark' {
  return localStorage.getItem('carats:luxury-theme') === 'dark' ? 'dark' : 'light';
}

interface DashboardShellClientProps {
  profile: Profile | null;
  preferences: UserPreferences | null;
  initialNotifications: Notification[];
  children: React.ReactNode;
}

export function DashboardShellClient({
  profile,
  preferences: _preferences,
  initialNotifications,
  children,
}: DashboardShellClientProps) {
  void _preferences;
  const pathname = usePathname();
  const router = useRouter();
  const collapsed = useSyncExternalStore(
    subscribeSidebarStorage,
    () => localStorage.getItem('carats:sidebar-collapsed') === 'true',
    () => false
  );
  const theme = useSyncExternalStore(
    subscribeThemeStorage,
    getClientThemeSnapshot,
    () => 'light' as const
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
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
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
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('carats:luxury-theme', nextTheme);
    window.dispatchEvent(new CustomEvent('carats:theme-change'));
    try {
      await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme: nextTheme }),
      });
      toast.success(
        nextTheme === 'dark' ? 'Switched to Black Cherry Dark' : 'Switched to Light Luxury'
      );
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
  const displayName = profile?.full_name || profile?.email?.split('@')[0] || 'CARATS Member';
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const tierLabel =
    profile?.subscription_tier === 'team'
      ? 'Studio Plan'
      : profile?.subscription_tier === 'starter'
        ? 'Personal Plan'
        : 'CARATS Plus';

  const renderNavLink = (
    item: { label: string; href: string; icon: React.ComponentType<{ className?: string }> },
    isMini: boolean,
    isMobile: boolean,
    subtle = false
  ) => {
    const Icon = item.icon;
    const active =
      item.href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(item.href);

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => isMobile && setMobileMenuOpen(false)}
        title={isMini ? item.label : undefined}
        className={cn(
          'flex items-center gap-3 rounded-xl px-3 py-2 font-medium transition-all border',
          subtle ? 'text-[11px]' : 'text-xs',
          isMini && 'justify-center px-2',
          active
            ? 'bg-[#821E3B] text-[#F8F3EF] border-[#821E3B] shadow-[0_8px_20px_-10px_rgba(130,30,59,0.55)]'
            : subtle
              ? 'text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)] border-transparent'
              : 'text-[var(--foreground)]/80 hover:bg-[var(--secondary)] hover:text-[var(--foreground)] border-transparent'
        )}
      >
        <Icon
          className={cn(
            'h-4 w-4 shrink-0',
            active ? 'text-[#F8F3EF]' : 'text-[var(--muted-foreground)]'
          )}
        />
        {!isMini && <span>{item.label}</span>}
      </Link>
    );
  };

  const sidebarContent = (isMobile = false) => {
    const isMini = collapsed && !isMobile;
    return (
      <div className="flex h-full flex-col justify-between bg-[var(--surface-1)] border-r border-[var(--border)]">
        <div className="overflow-y-auto">
          <div
            className={cn(
              'flex h-16 items-center border-b border-[var(--border)] px-4',
              isMini ? 'justify-center' : 'justify-between'
            )}
          >
            <CaratsLogo href="/dashboard" collapsed={isMini} />
            {!isMobile && (
              <button
                type="button"
                onClick={toggleCollapsed}
                aria-label={isMini ? 'Expand sidebar' : 'Collapse sidebar'}
                className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)] cursor-pointer"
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
                className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <nav className="p-2.5 space-y-1">
            {PRIMARY_NAV_ITEMS.map((item) => renderNavLink(item, isMini, isMobile, false))}

            <div className="pt-3 pb-1">
              {!isMini ? (
                <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]/75">
                  More Tools
                </p>
              ) : (
                <div className="mx-2 border-t border-[var(--border)]" />
              )}
            </div>

            {SECONDARY_NAV_ITEMS.map((item) => renderNavLink(item, isMini, isMobile, true))}
          </nav>
        </div>

        {/* Bottom Profile, Plan, Theme & Logout */}
        <div className="border-t border-[var(--border)] p-3 space-y-2.5">
          {!isMini && (
            <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2">
              <div className="flex items-center gap-2">
                <Crown className="h-3.5 w-3.5 text-[#C6A36B]" />
                <span className="text-[11px] font-medium text-[var(--foreground)]">{tierLabel}</span>
              </div>
              <Badge variant="gold" className="text-[10px] px-2 py-0">
                Active
              </Badge>
            </div>
          )}

          <Link
            href="/dashboard/profile"
            onClick={() => isMobile && setMobileMenuOpen(false)}
            className={cn(
              'flex items-center gap-2.5 rounded-xl px-2 py-1.5 hover:bg-[var(--secondary)] transition-colors',
              isMini && 'justify-center px-0'
            )}
          >
            <Avatar className="h-8 w-8 shrink-0">
              <AvatarImage src={profile?.avatar_url ?? undefined} alt={displayName} />
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            {!isMini && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-[var(--foreground)]">
                  {displayName}
                </p>
                <p className="truncate text-[10px] text-[var(--muted-foreground)]">
                  {profile?.email}
                </p>
              </div>
            )}
          </Link>

          <div className={cn('flex items-center gap-1.5', isMini && 'flex-col')}>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={cycleTheme}
              title="Toggle Light / Dark theme"
              className={cn('flex-1 justify-start text-xs', isMini && 'w-full justify-center px-0')}
            >
              {theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5 text-[#C6A36B]" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-[var(--primary)]" />
              )}
              {!isMini && <span>{theme === 'dark' ? 'Light Luxury' : 'Dark Mode'}</span>}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              title="Sign out"
              className={cn(
                'text-xs text-[var(--muted-foreground)] hover:text-[var(--danger)]',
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
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex">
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
            className="fixed inset-0 bg-[#260D17]/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 h-full">{sidebarContent(true)}</aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Navigation */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--background)]/90 px-4 sm:px-6 backdrop-blur-xl">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="md:hidden rounded-xl border border-[var(--border)] bg-[var(--surface-1)] p-2 text-[var(--foreground)] hover:bg-[var(--secondary)]"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-9 w-full max-w-sm items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-1)] px-3 text-xs text-[var(--muted-foreground)] hover:border-[var(--primary)]/35 hover:text-[var(--foreground)] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Search tasks, plans, notes...</span>
              </span>
              <kbd className="hidden sm:inline-block rounded bg-[var(--secondary)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--foreground)]">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {todayStr && (
              <span className="hidden lg:inline-block text-xs text-[var(--muted-foreground)] font-mono mr-1">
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
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-1)] text-[var(--foreground)] hover:bg-[var(--secondary)] cursor-pointer"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--primary)] px-1 text-[10px] font-semibold text-[var(--primary-foreground)]">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-80 sm:w-96 p-0">
                <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
                  <span className="text-xs font-semibold text-[var(--foreground)]">
                    Notifications
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--primary)] hover:underline cursor-pointer"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border)]">
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-xs text-[var(--muted-foreground)]">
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
                          'w-full px-4 py-3 text-left hover:bg-[var(--secondary)]/60 transition-colors cursor-pointer',
                          !n.read && 'bg-[var(--primary)]/[0.05]'
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-[var(--foreground)] truncate">
                            {n.title}
                          </span>
                          {!n.read && (
                            <span className="h-1.5 w-1.5 rounded-full bg-[var(--primary)] shrink-0" />
                          )}
                        </div>
                        <p className="mt-1 text-[11px] text-[var(--muted-foreground)] line-clamp-2">
                          {n.message}
                        </p>
                        <p className="mt-1 text-[10px] text-[var(--muted-foreground)]/75">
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
                  className="rounded-full focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/45 cursor-pointer"
                >
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={profile?.avatar_url ?? undefined} alt={displayName} />
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <div className="px-2.5 py-2">
                  <p className="text-xs font-semibold text-[var(--foreground)]">{displayName}</p>
                  <p className="text-[11px] text-[var(--muted-foreground)]">{profile?.email}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push('/dashboard/assistant')}>
                  <Bot className="h-3.5 w-3.5 text-[var(--primary)]" />
                  AI Assistant
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push('/dashboard/profile')}>
                  <UserCircle2 className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push('/dashboard/settings')}>
                  <Settings className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
                  Settings &amp; Preferences
                </DropdownMenuItem>
                <DropdownMenuItem onClick={cycleTheme}>
                  {theme === 'dark' ? (
                    <Sun className="h-3.5 w-3.5 text-[#C6A36B]" />
                  ) : (
                    <Moon className="h-3.5 w-3.5 text-[var(--primary)]" />
                  )}
                  Switch to {theme === 'dark' ? 'Light Luxury' : 'Black Cherry Dark'}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-[var(--danger)] focus:text-[var(--danger)]"
                >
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
