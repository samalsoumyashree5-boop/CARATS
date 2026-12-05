import { NextResponse } from 'next/server';
import { Type } from '@google/genai';
import { extractText } from 'unpdf';
import { getAuthenticatedContext } from '@/lib/supabase/auth';
import { isGeminiConfigured } from '@/lib/env';
import { generateStructuredJson } from '@/lib/ai/gemini';
import type { TaskPriority } from '@/types/database';

const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15 MB

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;

  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ documents: data ?? [] });
}

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (ctx.errorResponse) return ctx.errorResponse;
  const { user, supabase } = ctx;

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const projectId = formData.get('project_id');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'File exceeds 15 MB limit' }, { status: 400 });
    }

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isTxt = file.type === 'text/plain' || file.name.toLowerCase().endsWith('.txt');

    if (!isPdf && !isTxt) {
      return NextResponse.json(
        { error: 'Only PDF and TXT files are supported' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let extractedText = '';
    if (isTxt) {
      extractedText = buffer.toString('utf-8');
    } else {
      const pdfResult = await extractText(new Uint8Array(arrayBuffer), { mergePages: true });
      extractedText = pdfResult.text || '';
    }

    const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${user.id}/${Date.now()}-${safeFileName}`;

    // Attempt upload to Supabase Storage bucket 'documents' (gracefully continue if bucket not yet created)
    const { error: uploadError } = await supabase.storage
      .from('documents')
      .upload(storagePath, buffer, {
        contentType: isPdf ? 'application/pdf' : 'text/plain',
        upsert: false,
      });

    let aiSummary: string | null = null;
    let keyPoints: string[] = [];
    let extractedDeadlines: Array<{ title: string; date: string; priority: TaskPriority }> = [];

    if (isGeminiConfigured() && extractedText.trim().length > 0) {
      try {
        const intel = await generateStructuredJson<{
          summary: string;
          key_points: string[];
          deadlines: Array<{ title: string; date: string; priority: TaskPriority }>;
        }>({
          systemInstruction:
            'Extract a crisp executive summary, 3-6 key points, and any explicit dates/deadlines from this document.',
          prompt: `Filename: ${file.name}\n\nText:\n${extractedText.slice(0, 24000)}`,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              key_points: { type: Type.ARRAY, items: { type: Type.STRING } },
              deadlines: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    date: { type: Type.STRING },
                    priority: { type: Type.STRING },
                  },
                  required: ['title', 'date', 'priority'],
                },
              },
            },
            required: ['summary', 'key_points', 'deadlines'],
          },
        });
        aiSummary = intel.summary;
        keyPoints = intel.key_points;
        extractedDeadlines = intel.deadlines;
      } catch {
        // Keep extracted text even if AI analysis hits a transient error
      }
    }

    const { data, error } = await supabase
      .from('documents')
      .insert({
        user_id: user.id,
        project_id: typeof projectId === 'string' && projectId ? projectId : null,
        file_name: file.name,
        file_type: isPdf ? 'application/pdf' : 'text/plain',
        file_size: file.size,
        storage_path: uploadError ? `inline:${storagePath}` : storagePath,
        extracted_text: extractedText.slice(0, 100000),
        ai_summary: aiSummary,
        key_points: keyPoints,
        extracted_deadlines: extractedDeadlines,
        status: 'ready',
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      {
        document: data,
        storageWarning: uploadError
          ? 'Storage bucket "documents" not provisioned yet; extracted text saved in database.'
          : null,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Document processing failed' },
      { status: 500 }
    );
  }
}
