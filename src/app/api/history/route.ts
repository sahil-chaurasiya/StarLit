import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { getHistory } from '@/lib/storage';

export async function GET(req: NextRequest) {
  if (!getAuthUser(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ history: getHistory() });
}
