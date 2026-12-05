'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  addDays,
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
  subWeeks,
} from 'date-fns';
import {
  AlertTriangle,
  Bell,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import type { CalendarEvent, Task } from '@/types/database';

interface ConflictItem {
  firstId: string;
  secondId: string;
  message: string;
}

interface RecommendedSlot {
  title: string;
  start_time: string;
  end_time: string;
  category: string;
  reason: string;
}

export function CalendarClient({ geminiConfigured }: { geminiConfigured: boolean }) {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [conflicts, setConflicts] = useState<ConflictItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('week');
  const [cursorDate, setCursorDate] = useState(new Date());

  // Event modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [category, setCategory] = useState('Focus');
  const [reminderMinutes, setReminderMinutes] = useState(15);
  const [saving, setSaving] = useState(false);

  // AI Slot recommendation state
  const [aiQuery, setAiQuery] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiRationale, setAiRationale] = useState<string | null>(null);
  const [aiSlots, setAiSlots] = useState<RecommendedSlot[]>([]);

  const loadCalendar = useCallback(async () => {
    try {
      const [evRes, taskRes] = await Promise.all([fetch('/api/events'), fetch('/api/tasks')]);
      if (evRes.ok) {
        const ej = await evRes.json();
        setEvents(ej.events ?? []);
        setConflicts(ej.conflicts ?? []);
      }
      if (taskRes.ok) {
        const tj = await taskRes.json();
        setTasks(tj.tasks ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCalendar();
    const onRefresh = () => void loadCalendar();
    window.addEventListener('carats:refresh', onRefresh);
    return () => window.removeEventListener('carats:refresh', onRefresh);
  }, [loadCalendar]);

  function openNewEventModal(dateHint?: Date) {
    const base = dateHint ? new Date(dateHint) : new Date(cursorDate);
    base.setHours(10, 0, 0, 0);
    const end = new Date(base.getTime() + 60 * 60 * 1000);

    setEditingEvent(null);
    setTitle('');
    setDescription('');
    setStartTime(format(base, "yyyy-MM-dd'T'HH:mm"));
    setEndTime(format(end, "yyyy-MM-dd'T'HH:mm"));
    setCategory('Focus');
    setReminderMinutes(15);
    setModalOpen(true);
  }

  function openEditModal(ev: CalendarEvent) {
    setEditingEvent(ev);
    setTitle(ev.title);
    setDescription(ev.description || '');
    setStartTime(format(parseISO(ev.start_time), "yyyy-MM-dd'T'HH:mm"));
    setEndTime(format(parseISO(ev.end_time), "yyyy-MM-dd'T'HH:mm"));
    setCategory(ev.category || 'Focus');
    setReminderMinutes(ev.reminder_minutes ?? 15);
    setModalOpen(true);
  }

  async function saveEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !startTime || !endTime) return;
    setSaving(true);
    try {
      const url = editingEvent ? `/api/events/${editingEvent.id}` : '/api/events';
      const method = editingEvent ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          description,
          start_time: new Date(startTime).toISOString(),
          end_time: new Date(endTime).toISOString(),
          category,
          reminder_minutes: Number(reminderMinutes) || 15,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save event');

      toast.success(editingEvent ? 'Event updated' : 'Time block scheduled');
      setModalOpen(false);
      await loadCalendar();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save event');
    } finally {
      setSaving(false);
    }
  }

  async function deleteEvent(id: string) {
    const res = await fetch(`/api/events/${id}`, { method: 'DELETE' });
    if (res.ok) {
      toast.success('Event removed');
      setModalOpen(false);
      await loadCalendar();
    }
  }

  async function findAiSlots(e: React.FormEvent) {
    e.preventDefault();
    if (!aiQuery.trim()) return;
    setAiLoading(true);
    setAiSlots([]);
    setAiRationale(null);
    try {
      const res = await fetch('/api/events/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instruction: aiQuery.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.message || json.error || 'Unable to generate slot recommendations');
        return;
      }
      setAiRationale(json.rationale);
      setAiSlots(json.recommended_slots ?? []);
    } finally {
      setAiLoading(false);
    }
  }

  async function bookSlot(slot: RecommendedSlot) {
    const res = await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: slot.title,
        description: slot.reason,
        start_time: slot.start_time,
        end_time: slot.end_time,
        category: slot.category,
        color: '#821E3B',
      }),
    });
    if (res.ok) {
      toast.success(`Booked "${slot.title}"`);
      setAiSlots((prev) => prev.filter((s) => s !== slot));
      await loadCalendar();
    } else {
      toast.error('Failed to book slot');
    }
  }

  function stepCursor(dir: -1 | 1) {
    if (viewMode === 'month') {
      setCursorDate((d) => (dir === 1 ? addMonths(d, 1) : subMonths(d, 1)));
    } else if (viewMode === 'week') {
      setCursorDate((d) => (dir === 1 ? addWeeks(d, 1) : subWeeks(d, 1)));
    } else {
      setCursorDate((d) => (dir === 1 ? addDays(d, 1) : subDays(d, 1)));
    }
  }

  const monthDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursorDate), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(cursorDate), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [cursorDate]);

  const weekDays = useMemo(() => {
    const start = startOfWeek(cursorDate, { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [cursorDate]);

  const [nowTimestamp] = useState(() => Date.now());

  const upcomingReminders = useMemo(() => {
    return events
      .filter((ev) => new Date(ev.start_time).getTime() >= nowTimestamp)
      .slice(0, 5);
  }, [events, nowTimestamp]);

  const conflictedIds = useMemo(() => {
    const set = new Set<string>();
    conflicts.forEach((c) => {
      set.add(c.firstId);
      set.add(c.secondId);
    });
    return set;
  }, [conflicts]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-[460px] w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--foreground)]">
            Smart Calendar
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Time-blocking workspace with conflict awareness and AI focus-slot recommendations.
          </p>
        </div>
        <Button onClick={() => openNewEventModal()}>
          <Plus className="h-4 w-4" />
          Schedule Event
        </Button>
      </div>

      {/* Conflict Alert */}
      {conflicts.length > 0 && (
        <div className="rounded-2xl border border-[var(--warning)]/35 bg-[var(--warning)]/10 p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--warning)]">
            <AlertTriangle className="h-4 w-4" />
            {conflicts.length} Schedule Conflict{conflicts.length > 1 ? 's' : ''} Detected
          </div>
          <ul className="space-y-1 text-xs text-[var(--foreground)]/85">
            {conflicts.map((c) => (
              <li key={`${c.firstId}-${c.secondId}`}>• {c.message}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Main Calendar Area */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-1)] px-4 py-3">
            <div className="flex items-center gap-2">
              <Button size="icon" variant="outline" onClick={() => stepCursor(-1)}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setCursorDate(new Date())}>
                Today
              </Button>
              <Button size="icon" variant="outline" onClick={() => stepCursor(1)}>
                <ChevronRight className="h-4 w-4" />
              </Button>
              <span className="ml-2 font-display text-base font-semibold text-[var(--foreground)]">
                {viewMode === 'day'
                  ? format(cursorDate, 'EEEE, MMM d, yyyy')
                  : format(cursorDate, 'MMMM yyyy')}
              </span>
            </div>

            <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-1">
              {(['month', 'week', 'day'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setViewMode(m)}
                  className={`rounded-lg px-3 py-1 text-xs font-medium capitalize cursor-pointer ${
                    viewMode === m
                      ? 'bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm'
                      : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {viewMode === 'month' && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-1)] p-4 space-y-3">
              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-[var(--muted-foreground)]">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {monthDays.map((day) => {
                  const dayEvents = events.filter((ev) => isSameDay(parseISO(ev.start_time), day));
                  const dayTasks = tasks.filter(
                    (t) => t.due_date && t.status !== 'completed' && isSameDay(parseISO(t.due_date), day)
                  );
                  const today = isSameDay(day, new Date());
                  const inMonth = isSameMonth(day, cursorDate);

                  return (
                    <div
                      key={day.toISOString()}
                      onClick={() => openNewEventModal(day)}
                      className={`min-h-[95px] rounded-xl border p-2 space-y-1 cursor-pointer transition-colors hover:border-[var(--primary)]/40 ${
                        today
                          ? 'border-[var(--primary)]/45 bg-[var(--primary)]/[0.06]'
                          : inMonth
                            ? 'border-[var(--border)] bg-[var(--surface-2)]/60'
                            : 'border-[var(--border)]/40 bg-[var(--background)] opacity-55'
                      }`}
                    >
                      <span className="text-[11px] font-mono text-[var(--muted-foreground)]">
                        {format(day, 'd')}
                      </span>
                      {dayEvents.slice(0, 2).map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditModal(ev);
                          }}
                          className={`w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] font-medium ${
                            conflictedIds.has(ev.id)
                              ? 'bg-[var(--warning)]/20 text-[var(--warning)] border border-[var(--warning)]/35'
                              : 'bg-[var(--primary)]/14 text-[var(--primary)]'
                          }`}
                        >
                          {format(parseISO(ev.start_time), 'HH:mm')} {ev.title}
                        </button>
                      ))}
                      {dayTasks.slice(0, 2).map((t) => (
                        <div
                          key={t.id}
                          className="w-full truncate rounded bg-[#C6A36B]/18 px-1.5 py-0.5 text-[10px] font-medium text-[var(--foreground)]"
                        >
                          Due: {t.title}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {viewMode === 'week' && (
            <div className="grid sm:grid-cols-7 gap-2.5">
              {weekDays.map((day) => {
                const dayEvents = events.filter((ev) => isSameDay(parseISO(ev.start_time), day));
                const dayTasks = tasks.filter(
                  (t) => t.due_date && t.status !== 'completed' && isSameDay(parseISO(t.due_date), day)
                );
                const today = isSameDay(day, new Date());

                return (
                  <div
                    key={day.toISOString()}
                    className={`rounded-2xl border p-3 space-y-2.5 min-h-[280px] ${
                      today
                        ? 'border-[var(--primary)]/45 bg-[var(--primary)]/[0.05]'
                        : 'border-[var(--border)] bg-[var(--surface-1)]'
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
                      <div>
                        <p className="text-[11px] text-[var(--muted-foreground)]">
                          {format(day, 'EEE')}
                        </p>
                        <p className="text-sm font-semibold text-[var(--foreground)]">
                          {format(day, 'd')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openNewEventModal(day)}
                        className="rounded-lg p-1 text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      {dayEvents.map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => openEditModal(ev)}
                          className={`w-full rounded-xl border p-2 text-left text-[11px] cursor-pointer ${
                            conflictedIds.has(ev.id)
                              ? 'border-[var(--warning)]/40 bg-[var(--warning)]/15 text-[var(--warning)]'
                              : 'border-[var(--primary)]/25 bg-[var(--primary)]/10 text-[var(--foreground)]'
                          }`}
                        >
                          <p className="font-medium truncate">{ev.title}</p>
                          <p className="text-[10px] text-[var(--muted-foreground)] mt-0.5 font-mono">
                            {format(parseISO(ev.start_time), 'h:mm a')}
                          </p>
                        </button>
                      ))}
                      {dayTasks.map((t) => (
                        <div
                          key={t.id}
                          className="rounded-xl border border-[#C6A36B]/30 bg-[#C6A36B]/12 p-2 text-[11px] text-[var(--foreground)]"
                        >
                          <p className="truncate font-medium">Due: {t.title}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {viewMode === 'day' && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>{format(cursorDate, 'EEEE, MMMM d')}</CardTitle>
                  <CardDescription>Daily focus schedule &amp; time blocks</CardDescription>
                </div>
                <Button size="sm" variant="secondary" onClick={() => openNewEventModal(cursorDate)}>
                  <Plus className="h-3.5 w-3.5" /> Add Block
                </Button>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {events.filter((ev) => isSameDay(parseISO(ev.start_time), cursorDate)).length ===
                0 ? (
                  <p className="py-10 text-center text-xs text-[var(--muted-foreground)]">
                    No time blocks scheduled for this day yet.
                  </p>
                ) : (
                  events
                    .filter((ev) => isSameDay(parseISO(ev.start_time), cursorDate))
                    .map((ev) => (
                      <div
                        key={ev.id}
                        onClick={() => openEditModal(ev)}
                        className={`flex items-center justify-between rounded-xl border p-3.5 cursor-pointer ${
                          conflictedIds.has(ev.id)
                            ? 'border-[var(--warning)]/40 bg-[var(--warning)]/10'
                            : 'border-[var(--border)] bg-[var(--surface-2)]/70 hover:bg-[var(--secondary)]/50'
                        }`}
                      >
                        <div>
                          <p className="text-sm font-medium text-[var(--foreground)]">{ev.title}</p>
                          <p className="text-xs text-[var(--muted-foreground)] mt-0.5 flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-[var(--primary)]" />
                            {format(parseISO(ev.start_time), 'h:mm a')} –{' '}
                            {format(parseISO(ev.end_time), 'h:mm a')}
                          </p>
                        </div>
                        <Badge variant="default">{ev.category}</Badge>
                      </div>
                    ))
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right AI Slot Finder + Reminders */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="border-[var(--primary)]/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Sparkles className="h-4 w-4 text-[var(--primary)]" />
                AI Time-Slot Recommender
              </CardTitle>
              <CardDescription>
                Ask naturally (e.g., &ldquo;Schedule 3 hours of deep work this week, preferably in
                the afternoon&rdquo;).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!geminiConfigured ? (
                <p className="text-xs text-[var(--warning)]">
                  Set <code className="text-[var(--foreground)] font-medium">GEMINI_API_KEY</code>{' '}
                  to unlock AI slot recommendations.
                </p>
              ) : (
                <form onSubmit={findAiSlots} className="space-y-2.5">
                  <Textarea
                    value={aiQuery}
                    onChange={(e) => setAiQuery(e.target.value)}
                    placeholder="Schedule 3 hours of deep work this week..."
                    className="min-h-[76px]"
                  />
                  <Button type="submit" size="sm" className="w-full" disabled={aiLoading}>
                    {aiLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CalendarIcon className="h-3.5 w-3.5" />
                    )}
                    Find Conflict-Free Slots
                  </Button>
                </form>
              )}

              {aiRationale && (
                <p className="text-xs text-[var(--foreground)] rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-3">
                  {aiRationale}
                </p>
              )}

              {aiSlots.length > 0 && (
                <div className="space-y-2.5">
                  {aiSlots.map((slot, idx) => (
                    <div
                      key={`${slot.start_time}-${idx}`}
                      className="rounded-xl border border-[var(--primary)]/25 bg-[var(--primary)]/[0.05] p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[var(--foreground)]">
                          {slot.title}
                        </p>
                        <Badge variant="gold">{slot.category}</Badge>
                      </div>
                      <p className="text-[11px] text-[var(--muted-foreground)] font-mono">
                        {format(parseISO(slot.start_time), 'EEE MMM d, h:mm a')} –{' '}
                        {format(parseISO(slot.end_time), 'h:mm a')}
                      </p>
                      <p className="text-[11px] text-[var(--muted-foreground)]">{slot.reason}</p>
                      <Button size="sm" className="w-full" onClick={() => void bookSlot(slot)}>
                        Book Slot
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Bell className="h-4 w-4 text-[#C6A36B]" />
                Upcoming Reminders
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {upcomingReminders.length === 0 ? (
                <p className="text-xs text-[var(--muted-foreground)]">No upcoming reminders.</p>
              ) : (
                upcomingReminders.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-3"
                  >
                    <p className="text-xs font-medium text-[var(--foreground)]">{ev.title}</p>
                    <p className="text-[11px] text-[var(--muted-foreground)] mt-0.5">
                      {format(parseISO(ev.start_time), 'EEE, MMM d · h:mm a')} · Alert{' '}
                      {ev.reminder_minutes}m prior
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Create/Edit Event Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingEvent ? 'Edit Event' : 'Schedule Time Block'}</DialogTitle>
            <DialogDescription>
              Create or update an internal CARATS calendar event.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveEvent} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label>Title</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Focus Sprint"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Start Time</Label>
                <Input
                  type="datetime-local"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>End Time</Label>
                <Input
                  type="datetime-local"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Focus">Focus</SelectItem>
                    <SelectItem value="Deep Work">Deep Work</SelectItem>
                    <SelectItem value="Study">Study</SelectItem>
                    <SelectItem value="Meeting">Meeting</SelectItem>
                    <SelectItem value="Health">Health</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Reminder (min before)</Label>
                <Input
                  type="number"
                  min={0}
                  max={1440}
                  value={reminderMinutes}
                  onChange={(e) => setReminderMinutes(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Goals for this block..."
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              {editingEvent ? (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => void deleteEvent(editingEvent.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </Button>
              ) : (
                <div />
              )}
              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingEvent ? 'Save Event' : 'Schedule'}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
