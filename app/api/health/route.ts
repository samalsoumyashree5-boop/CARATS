import { NextResponse } from 'next/server';
import { getEnvConfigStatus } from '@/lib/env';

export async function GET() {
  return NextResponse.json(getEnvConfigStatus());
}
