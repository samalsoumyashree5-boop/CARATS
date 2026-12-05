import { isGeminiConfigured } from '@/lib/env';
import { CalendarClient } from '@/components/calendar/calendar-client';

export default function CalendarPage() {
  return <CalendarClient geminiConfigured={isGeminiConfigured()} />;
}
