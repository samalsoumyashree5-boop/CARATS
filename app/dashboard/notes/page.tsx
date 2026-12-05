import { isGeminiConfigured } from '@/lib/env';
import { NotesClient } from '@/components/notes/notes-client';

export default function NotesPage() {
  return <NotesClient geminiConfigured={isGeminiConfigured()} />;
}
