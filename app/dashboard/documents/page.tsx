import { isGeminiConfigured } from '@/lib/env';
import { DocumentsClient } from '@/components/documents/documents-client';

export default function DocumentsPage() {
  return <DocumentsClient geminiConfigured={isGeminiConfigured()} />;
}
