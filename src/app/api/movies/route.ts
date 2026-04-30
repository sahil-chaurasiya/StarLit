import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { listMovies, addMovie } from '@/lib/storage';
import { v4 as uuidv4 } from 'uuid';
import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

// App Router route segment config — removes body size limit
export const dynamic = 'force-dynamic';
export const maxDuration = 300; // 5 min timeout for large uploads

const IS_VERCEL = !!process.env.BLOB_READ_WRITE_TOKEN;

async function saveLocally(buffer: Buffer, filename: string): Promise<string> {
  const uploadDir = path.join(process.cwd(), 'public', 'uploads');
  if (!existsSync(uploadDir)) await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, filename), buffer);
  return `/uploads/${filename}`;
}

async function saveFile(file: File, filename: string): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer());
  if (IS_VERCEL) {
    const { put } = await import('@vercel/blob');
    const blob = await put(filename, buffer, { access: 'public' });
    return blob.url;
  }
  return saveLocally(buffer, filename);
}

export async function GET(req: NextRequest) {
  if (!getAuthUser(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ movies: listMovies() });
}

export async function POST(req: NextRequest) {
  const user = getAuthUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const subtitle = formData.get('subtitle') as File | null;
    const title = (formData.get('title') as string) || file?.name?.replace(/\.[^.]+$/, '') || 'Untitled';

    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });

    const id = uuidv4();
    const ext = file.name.split('.').pop() || 'mp4';
    const blobUrl = await saveFile(file, `${id}.${ext}`);

    let subtitleBlobUrl: string | undefined;
    let subtitleFilename: string | undefined;
    if (subtitle && subtitle.size > 0) {
      subtitleBlobUrl = await saveFile(subtitle, `${id}.srt`);
      subtitleFilename = subtitle.name;
    }

    const movie = {
      id,
      title,
      filename: file.name,
      subtitleFilename,
      blobUrl,
      subtitleBlobUrl,
      uploadedAt: new Date().toISOString(),
    };

    addMovie(movie);
    return NextResponse.json({ movie }, { status: 201 });
  } catch (err) {
    console.error('Upload error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}