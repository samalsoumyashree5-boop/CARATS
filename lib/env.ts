import type { EnvConfigStatus } from '@/types/database';

const DEPRECATED_GEMINI_MODELS = new Set([
  'gemini-2.5-flash',
  'gemini-2.5-flash-preview-05-20',
  'gemini-2.5-flash-preview-09-2025',
  'gemini-2.5-pro',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-1.5-flash',
  'gemini-1.5-flash-8b',
  'gemini-1.5-pro',
  'gemini-1.0-pro',
  'gemini-3-pro-preview',
  'gemini-3.1-flash-lite-preview',
]);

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

  const rawPrimary = process.env.GEMINI_MODEL?.trim();
  const rawFallback = process.env.GEMINI_FALLBACK_MODEL?.trim();
  const stalePrimary = rawPrimary && DEPRECATED_GEMINI_MODELS.has(rawPrimary) ? rawPrimary : null;
  const activePrimary =
    rawPrimary && !DEPRECATED_GEMINI_MODELS.has(rawPrimary) ? rawPrimary : 'gemini-3.8-flash';
  const activeFallback =
    rawFallback && !DEPRECATED_GEMINI_MODELS.has(rawFallback)
      ? rawFallback
      : 'gemini-3.5-flash-lite';

  return {
    supabaseConfigured: isSupabaseConfigured(),
    supabaseServiceConfigured: isSupabaseAdminConfigured(),
    geminiConfigured: isGeminiConfigured(),
    cronConfigured: hasNonEmptyEnv(process.env.CRON_SECRET),
    geminiModel: activePrimary,
    geminiFallbackModel: activeFallback,
    staleGeminiModelOverride: stalePrimary,
    missingVars,
  };
}
