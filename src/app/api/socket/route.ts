/**
 * Socket.IO runs via a custom server (server.ts).
 * This route exists so Next.js doesn't 404 on the socket path.
 * The actual upgrade is handled by the custom HTTP server.
 */
import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({ status: 'Socket.IO endpoint — connect via WebSocket' });
}
