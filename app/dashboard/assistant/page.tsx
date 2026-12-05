import { Suspense } from 'react';
import { isGeminiConfigured } from '@/lib/env';
import { AssistantClient } from '@/components/assistant/assistant-client';
import { Skeleton } from '@/components/ui/skeleton';

export default function AssistantPage() {
  const geminiConfigured = isGeminiConfigured();

  return (
    <Suspense fallback={<Skeleton className="h-[600px] w-full" />}>
      <AssistantClient geminiConfigured={geminiConfigured} />
    </Suspense>
  );
}
