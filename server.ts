import { createServer } from 'http';
import { parse } from 'url';
import next from 'next';
import { initSocketServer } from './src/lib/socket-server';
import { IncomingMessage, ServerResponse } from 'http';
import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

// Load env before anything else
require('dotenv').config({ path: path.resolve(process.cwd(), '.env.local') });
require('dotenv').config({ path: path.resolve(process.cwd(), '.env') });

const dev = process.env.NODE_ENV !== 'production';
const hostname = process.env.HOST || 'localhost';
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

// Parse multipart manually for large file uploads
async function handleUpload(req: IncomingMessage, res: ServerResponse) {
  return new Promise<void>((resolve) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', async () => {
      try {
        const body = Buffer.concat(chunks);
        const contentType = req.headers['content-type'] || '';
        const boundaryMatch = contentType.match(/boundary=(.+)$/);
        if (!boundaryMatch) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'No boundary' }));
          return resolve();
        }

        const boundary = boundaryMatch[1];
        const parts = parseMultipart(body, boundary);

        const filePart = parts.find(p => p.name === 'file');
        const subtitlePart = parts.find(p => p.name === 'subtitle');
        const titlePart = parts.find(p => p.name === 'title');

        if (!filePart) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'No file' }));
          return resolve();
        }

        const uploadDir = path.join(process.cwd(), 'public', 'uploads');
        if (!existsSync(uploadDir)) await mkdir(uploadDir, { recursive: true });

        const id = uuidv4();
        const origName = filePart.filename || 'video.mp4';
        const ext = origName.split('.').pop() || 'mp4';
        const filename = `${id}.${ext}`;
        await writeFile(path.join(uploadDir, filename), filePart.data);

        let subtitleBlobUrl: string | undefined;
        let subtitleFilename: string | undefined;
        if (subtitlePart && subtitlePart.data.length > 0) {
          const sFilename = `${id}.srt`;
          await writeFile(path.join(uploadDir, sFilename), subtitlePart.data);
          subtitleBlobUrl = `/uploads/${sFilename}`;
          subtitleFilename = subtitlePart.filename;
        }

        const title = titlePart ? titlePart.data.toString('utf8').trim() : origName.replace(/\.[^.]+$/, '');

        // Store movie in global store
        const { addMovie } = await import('./src/lib/storage');
        const movie = {
          id,
          title: title || origName.replace(/\.[^.]+$/, ''),
          filename: origName,
          subtitleFilename,
          blobUrl: `/uploads/${filename}`,
          subtitleBlobUrl,
          uploadedAt: new Date().toISOString(),
        };
        addMovie(movie);

        res.writeHead(201, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ movie }));
      } catch (err) {
        console.error('Upload error:', err);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: String(err) }));
      }
      resolve();
    });
    req.on('error', (err) => {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: String(err) }));
      resolve();
    });
  });
}

interface MultipartPart {
  name: string;
  filename?: string;
  data: Buffer;
}

function parseMultipart(body: Buffer, boundary: string): MultipartPart[] {
  const parts: MultipartPart[] = [];
  const sep = Buffer.from(`--${boundary}`);
  const nl = Buffer.from('\r\n');
  const dbl = Buffer.from('\r\n\r\n');

  let pos = 0;
  while (pos < body.length) {
    // Find boundary
    const boundaryPos = indexOf(body, sep, pos);
    if (boundaryPos === -1) break;
    pos = boundaryPos + sep.length;

    // Check for end boundary
    if (body[pos] === 45 && body[pos + 1] === 45) break; // '--'

    // Skip \r\n after boundary
    if (body[pos] === 13 && body[pos + 1] === 10) pos += 2;

    // Find header/body separator
    const headerEnd = indexOf(body, dbl, pos);
    if (headerEnd === -1) break;

    const headerStr = body.slice(pos, headerEnd).toString('utf8');
    pos = headerEnd + 4; // skip \r\n\r\n

    // Find next boundary
    const nextBoundary = indexOf(body, sep, pos);
    const dataEnd = nextBoundary === -1 ? body.length : nextBoundary - 2; // -2 for \r\n before boundary

    const data = body.slice(pos, dataEnd);
    pos = nextBoundary === -1 ? body.length : nextBoundary;

    // Parse headers
    const nameMatch = headerStr.match(/name="([^"]+)"/);
    const filenameMatch = headerStr.match(/filename="([^"]+)"/);
    if (nameMatch) {
      parts.push({ name: nameMatch[1], filename: filenameMatch?.[1], data });
    }
  }
  return parts;
}

function indexOf(buf: Buffer, search: Buffer, start = 0): number {
  for (let i = start; i <= buf.length - search.length; i++) {
    let found = true;
    for (let j = 0; j < search.length; j++) {
      if (buf[i + j] !== search[j]) { found = false; break; }
    }
    if (found) return i;
  }
  return -1;
}

app.prepare().then(() => {
  const httpServer = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url!, true);

      // Intercept POST /api/movies for large file uploads
      if (req.method === 'POST' && parsedUrl.pathname === '/api/movies') {
        // Verify auth token first
        const authHeader = req.headers['authorization'] || '';
        const cookieHeader = req.headers['cookie'] || '';
        const tokenFromHeader = authHeader.replace('Bearer ', '');
        const tokenFromCookie = cookieHeader.match(/starlit-token=([^;]+)/)?.[1] || '';
        const token = tokenFromHeader || tokenFromCookie;

        if (!token) {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Unauthorized' }));
          return;
        }

        // Quick token check (just verify it's a valid JWT)
        try {
          const jwt = require('jsonwebtoken');
          jwt.verify(token, process.env.JWT_SECRET || 'starlit-secret-change-me');
        } catch {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Unauthorized' }));
          return;
        }

        await handleUpload(req, res);
        return;
      }

      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Server error:', err);
      res.statusCode = 500;
      res.end('Internal Server Error');
    }
  });

  initSocketServer(httpServer);

  httpServer.listen(port, () => {
    console.log(`✦ Starlit running on http://${hostname}:${port}`);
  });
});