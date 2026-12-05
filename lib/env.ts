import type { EnvConfigStatus } from '@/types/database';

function hasNonEmptyEnv(value: string | undefined): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('your-')) return false;
  return true;
}

export function isSupabaseConfigured(): boolean {
  return (
    hasNonEmptyEnv(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    hasNonEmptyEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

export function isSupabaseAdminConfigured(): boolean {
  return (
    isSupabaseConfigured() &&
    hasNonEmptyEnv(process.env.SUPABASE_SERVICE_ROLE_KEY)
  );
}

export function isGeminiConfigured(): boolean {
  return hasNonEmptyEnv(process.env.GEMINI_API_KEY);
}

export function getEnvConfigStatus(): EnvConfigStatus {
  const missingVars: string[] = [];
  if (!hasNonEmptyEnv(process.env.NEXT_PUBLIC_SUPABASE_URL)) {
    missingVars.push('NEXT_PUBLIC_SUPABASE_URL');
  }
  if (!hasNonEmptyEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)) {
    missingVars.push('NEXT_PUBLIC_SUPABASE_ANON_KEY');
  }
  if (!hasNonEmptyEnv(process.env.GEMINI_API_KEY)) {
    missingVars.push('GEMINI_API_KEY');
  }

  return {
    supabaseConfigured: isSupabaseConfigured(),
    supabaseServiceConfigured: isSupabaseAdminConfigured(),
    geminiConfigured: isGeminiConfigured(),
    cronConfigured: hasNonEmptyEnv(process.env.CRON_SECRET),
    missingVars,
  };
}
