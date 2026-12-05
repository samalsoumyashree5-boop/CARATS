import { isGeminiConfigured } from '@/lib/env';
import { TasksClient } from '@/components/tasks/tasks-client';

export default function TasksPage() {
  return <TasksClient geminiConfigured={isGeminiConfigured()} />;
}
