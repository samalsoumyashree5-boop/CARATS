import 'server-only';
import { GoogleGenAI, type Schema } from '@google/genai';
import { isGeminiConfigured } from '@/lib/env';

export const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

export function getGeminiClient(): GoogleGenAI {
  if (!isGeminiConfigured()) {
    throw new Error('GEMINI_NOT_CONFIGURED');
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
}

export async function generateStructuredJson<T>({
  systemInstruction,
  prompt,
  responseSchema,
  temperature = 0.2,
}: {
  systemInstruction: string;
  prompt: string;
  responseSchema: Schema;
  temperature?: number;
}): Promise<T> {
  const ai = getGeminiClient();

  const response = await ai.models.generateContent({
    model: DEFAULT_GEMINI_MODEL,
    contents: prompt,
    config: {
      systemInstruction,
      temperature,
      responseMimeType: 'application/json',
      responseSchema,
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error('Gemini returned an empty structured response.');
  }

  return JSON.parse(text) as T;
}

export function normalizeGeminiError(error: unknown): {
  code: string;
  message: string;
  status: number;
} {
  if (error instanceof Error && error.message === 'GEMINI_NOT_CONFIGURED') {
    return {
      code: 'AI_NOT_CONFIGURED',
      message:
        'GEMINI_API_KEY is not configured. Add your Google Gemini API key to .env.local or Vercel Environment Variables.',
      status: 503,
    };
  }

  const msg = error instanceof Error ? error.message : 'Unexpected AI service error';
  return {
    code: 'AI_SERVICE_ERROR',
    message: msg,
    status: 500,
  };
}
