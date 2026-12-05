import 'server-only';
import {
  GoogleGenAI,
  type ContentListUnion,
  type GenerateContentConfig,
  type GenerateContentResponse,
  type Schema,
} from '@google/genai';
import { isGeminiConfigured } from '@/lib/env';

export const DEFAULT_PRIMARY_GEMINI_MODEL = 'gemini-3.8-flash';
export const DEFAULT_FALLBACK_GEMINI_MODEL = 'gemini-3.5-flash-lite';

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

export function resolveGeminiModels(): {
  primary: string;
  fallback: string;
  staleEnvOverride: string | null;
} {
  const envPrimary = process.env.GEMINI_MODEL?.trim();
  const envFallback = process.env.GEMINI_FALLBACK_MODEL?.trim();

  const isStalePrimary = Boolean(envPrimary && DEPRECATED_GEMINI_MODELS.has(envPrimary));
  const isStaleFallback = Boolean(envFallback && DEPRECATED_GEMINI_MODELS.has(envFallback));

  if (isStalePrimary) {
    console.warn(
      `[CARATS AI] Ignoring deprecated GEMINI_MODEL env override ("${envPrimary}"); using "${DEFAULT_PRIMARY_GEMINI_MODEL}".`
    );
  }

  return {
    primary: envPrimary && !isStalePrimary ? envPrimary : DEFAULT_PRIMARY_GEMINI_MODEL,
    fallback: envFallback && !isStaleFallback ? envFallback : DEFAULT_FALLBACK_GEMINI_MODEL,
    staleEnvOverride: isStalePrimary ? envPrimary! : null,
  };
}

export function getGeminiClient(): GoogleGenAI {
  if (!isGeminiConfigured()) {
    throw new Error('GEMINI_NOT_CONFIGURED');
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
}

function getHttpStatus(error: unknown): number | null {
  if (typeof error === 'object' && error !== null) {
    const record = error as Record<string, unknown>;
    if (typeof record.status === 'number') return record.status;
    if (typeof record.code === 'number') return record.code;
  }
  const msg = error instanceof Error ? error.message : String(error ?? '');
  if (/\b404\b|not found|no longer available/i.test(msg)) return 404;
  if (/\b429\b|rate limit|quota|resource exhausted/i.test(msg)) return 429;
  if (/\b503\b|unavailable|overloaded/i.test(msg)) return 503;
  if (/\b500\b|internal error/i.test(msg)) return 500;
  if (/\b401\b|\b403\b|api key|permission/i.test(msg)) return 401;
  return null;
}

function isRetryableOrFallbackError(error: unknown): boolean {
  const status = getHttpStatus(error);
  return status === 404 || status === 429 || status === 500 || status === 502 || status === 503;
}

async function sleep(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export async function generateContentWithFallback({
  contents,
  config,
}: {
  contents: ContentListUnion;
  config?: GenerateContentConfig;
}): Promise<{ response: GenerateContentResponse; modelUsed: string }> {
  const ai = getGeminiClient();
  const { primary, fallback } = resolveGeminiModels();

  const candidates = Array.from(
    new Set([primary, DEFAULT_PRIMARY_GEMINI_MODEL, fallback, DEFAULT_FALLBACK_GEMINI_MODEL])
  ).filter(Boolean);

  // Strip deprecated sampling parameters for Gemini 3.5+ / 3.8 compatibility
  const cleanConfig: GenerateContentConfig | undefined = config
    ? {
        systemInstruction: config.systemInstruction,
        tools: config.tools,
        toolConfig: config.toolConfig,
        responseMimeType: config.responseMimeType,
        responseSchema: config.responseSchema,
      }
    : undefined;

  let lastError: unknown;

  for (let i = 0; i < candidates.length; i++) {
    const model = candidates[i];
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents,
          config: cleanConfig,
        });
        return { response, modelUsed: model };
      } catch (err) {
        lastError = err;
        const status = getHttpStatus(err);

        if (status === 401 || status === 403) {
          throw err;
        }

        if ((status === 429 || status === 503 || status === 500) && attempt === 0) {
          await sleep(600);
          continue;
        }

        if (isRetryableOrFallbackError(err)) {
          break;
        }
        throw err;
      }
    }
  }

  throw lastError;
}

export async function generateStructuredJson<T>({
  systemInstruction,
  prompt,
  responseSchema,
}: {
  systemInstruction: string;
  prompt: string;
  responseSchema: Schema;
}): Promise<T> {
  const { response } = await generateContentWithFallback({
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema,
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error('EMPTY_AI_RESPONSE');
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error('INVALID_AI_RESPONSE');
  }
}

export function normalizeGeminiError(error: unknown): {
  code: string;
  message: string;
  status: number;
} {
  if (error instanceof Error) {
    if (error.message === 'GEMINI_NOT_CONFIGURED') {
      return {
        code: 'AI_NOT_CONFIGURED',
        message:
          'Google Gemini is not configured yet. Add GEMINI_API_KEY in .env.local or your Vercel Environment Variables.',
        status: 503,
      };
    }
    if (error.message === 'EMPTY_AI_RESPONSE' || error.message === 'INVALID_AI_RESPONSE') {
      return {
        code: error.message,
        message: 'CARATS AI returned an unexpected response format. Please retry your request.',
        status: 502,
      };
    }
  }

  const httpStatus = getHttpStatus(error);

  if (httpStatus === 401 || httpStatus === 403) {
    return {
      code: 'AI_AUTH_ERROR',
      message:
        'Your Gemini API key could not be authenticated. Verify GEMINI_API_KEY in server environment settings.',
      status: 503,
    };
  }

  if (httpStatus === 429) {
    return {
      code: 'AI_RATE_LIMITED',
      message:
        'CARATS AI is temporarily busy due to Gemini rate limits. Please wait a few seconds and retry.',
      status: 429,
    };
  }

  if (httpStatus === 404) {
    return {
      code: 'AI_MODEL_UNAVAILABLE',
      message:
        'The configured Gemini model could not be reached. Ensure GEMINI_MODEL is set to gemini-3.8-flash (fallback gemini-3.5-flash-lite).',
      status: 503,
    };
  }

  if (httpStatus === 503 || httpStatus === 500 || httpStatus === 502) {
    return {
      code: 'AI_TEMPORARY_UNAVAILABLE',
      message:
        'Google Gemini is temporarily unavailable. Please try again in a moment.',
      status: 503,
    };
  }

  return {
    code: 'AI_SERVICE_ERROR',
    message:
      'Unable to complete your AI request right now. Please check your prompt and try again.',
    status: 500,
  };
}
