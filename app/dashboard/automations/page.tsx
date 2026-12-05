import { getEnvConfigStatus } from '@/lib/env';
import { AutomationsClient } from '@/components/automations/automations-client';

export default function AutomationsPage() {
  const status = getEnvConfigStatus();
  return (
    <AutomationsClient
      cronConfigured={status.cronConfigured}
      serviceRoleConfigured={status.supabaseServiceConfigured}
    />
  );
}
