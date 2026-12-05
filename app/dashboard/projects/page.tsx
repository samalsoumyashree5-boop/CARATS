import { isGeminiConfigured } from '@/lib/env';
import { ProjectsClient } from '@/components/projects/projects-client';

export default function ProjectsPage() {
  return <ProjectsClient geminiConfigured={isGeminiConfigured()} />;
}
