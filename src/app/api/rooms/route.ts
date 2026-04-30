import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { createRoom, listRooms, getRoom } from '@/lib/storage';
import { v4 as uuidv4 } from 'uuid';
import { generateCode } from '@/lib/utils';

export async function GET(req: NextRequest) {
  const user = getAuthUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');
  if (code) {
    const room = getRoom(code.toUpperCase());
    if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    return NextResponse.json({ room });
  }
  return NextResponse.json({ rooms: listRooms() });
}

export async function POST(req: NextRequest) {
  const user = getAuthUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const room = createRoom({
    id: uuidv4(),
    code: generateCode(),
    movieId: body.movieId,
    createdBy: user.id,
    participants: [user.id],
    createdAt: new Date().toISOString(),
  });
  return NextResponse.json({ room }, { status: 201 });
}
