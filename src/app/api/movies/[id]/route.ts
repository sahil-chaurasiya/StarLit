import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { getMovie, deleteMovie } from '@/lib/storage';
import { unlink } from 'fs/promises';
import path from 'path';

const IS_VERCEL = !!process.env.BLOB_READ_WRITE_TOKEN;

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  if (!getAuthUser(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const movie = getMovie(params.id);
  if (!movie) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ movie });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  if (!getAuthUser(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const movie = getMovie(params.id);
  if (!movie) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  try {
    if (IS_VERCEL) {
      const { del } = await import('@vercel/blob');
      await del(movie.blobUrl);
      if (movie.subtitleBlobUrl) await del(movie.subtitleBlobUrl);
    } else {
      const extract = (url: string) => url.split('/uploads/')[1];
      const mf = extract(movie.blobUrl);
      if (mf) await unlink(path.join(process.cwd(), 'public', 'uploads', mf)).catch(() => {});
      if (movie.subtitleBlobUrl) {
        const sf = extract(movie.subtitleBlobUrl);
        if (sf) await unlink(path.join(process.cwd(), 'public', 'uploads', sf)).catch(() => {});
      }
    }
  } catch { /* ignore */ }
  deleteMovie(params.id);
  return NextResponse.json({ ok: true });
}
