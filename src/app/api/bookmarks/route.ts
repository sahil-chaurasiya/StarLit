import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { getBookmarks, addBookmark, deleteBookmark } from '@/lib/storage';
import { v4 as uuidv4 } from 'uuid';

export async function GET(req: NextRequest) {
  const user = getAuthUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const movieId = searchParams.get('movieId');
  if (!movieId) return NextResponse.json({ error: 'movieId required' }, { status: 400 });
  return NextResponse.json({ bookmarks: getBookmarks(movieId) });
}

export async function POST(req: NextRequest) {
  const user = getAuthUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json();
  const bookmark = { id: uuidv4(), ...body, createdBy: user.id, createdAt: new Date().toISOString() };
  addBookmark(bookmark);
  return NextResponse.json({ bookmark }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  if (!getAuthUser(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const movieId = searchParams.get('movieId');
  const bookmarkId = searchParams.get('id');
  if (!movieId || !bookmarkId) return NextResponse.json({ error: 'Missing params' }, { status: 400 });
  deleteBookmark(movieId, bookmarkId);
  return NextResponse.json({ ok: true });
}
