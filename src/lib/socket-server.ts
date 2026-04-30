import { Server as SocketIOServer } from 'socket.io';
import { Server as HttpServer } from 'http';
import { addMessage, getMessages, addBookmark, getBookmarks, updateMovieResume, addHistory } from './storage';
import { v4 as uuidv4 } from 'uuid';
import jwt from 'jsonwebtoken';
import path from 'path';

// Load .env.local manually — socket server runs in plain Node, outside Next.js env pipeline
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('dotenv').config({ path: path.resolve(process.cwd(), '.env.local') });
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('dotenv').config({ path: path.resolve(process.cwd(), '.env') });

function verifySocketToken(token: string): { id: string; name: string } | null {
  try {
    const secret = process.env.JWT_SECRET || 'starlit-secret-change-me';
    const payload = jwt.verify(token, secret) as { id: string; name: string };
    return { id: payload.id, name: payload.name };
  } catch {
    return null;
  }
}

declare global {
  // eslint-disable-next-line no-var
  var __starlitIO: SocketIOServer | undefined;
}

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  if (global.__starlitIO) return global.__starlitIO;

  const io = new SocketIOServer(httpServer, {
    path: '/api/socket',
    cors: { origin: '*', methods: ['GET', 'POST'] },
    transports: ['websocket', 'polling'],
    pingTimeout: 30000,
    pingInterval: 10000,
  });

  global.__starlitIO = io;

  const roomSockets = new Map<string, Set<string>>();

  io.on('connection', (socket) => {
    let currentUser: { id: string; name: string } | null = null;
    let currentRoom: string | null = null;

    socket.on('auth', (token: string) => {
      currentUser = verifySocketToken(token);
      if (!currentUser) {
        socket.emit('auth-error', 'Invalid token');
        socket.disconnect();
      } else {
        socket.emit('auth-ok', currentUser);
      }
    });

    socket.on('join-room', (roomId: string) => {
      if (!currentUser) return;

      if (currentRoom) {
        socket.leave(currentRoom);
        const prev = roomSockets.get(currentRoom);
        if (prev) { prev.delete(socket.id); if (prev.size === 0) roomSockets.delete(currentRoom); }
      }

      currentRoom = roomId;
      socket.join(roomId);

      if (!roomSockets.has(roomId)) roomSockets.set(roomId, new Set());
      roomSockets.get(roomId)!.add(socket.id);

      socket.emit('chat-history', getMessages(roomId));
      socket.emit('joined-room', { roomId });

      socket.to(roomId).emit('presence', {
        userId: currentUser.id,
        userName: currentUser.name,
        online: true,
      });

      const others = roomSockets.get(roomId);
      if (others && others.size > 1) {
        socket.emit('presence', { userId: '__partner__', userName: 'partner', online: true });
      }
    });

    socket.on('sync', (event: { type: string; time: number }) => {
      if (!currentRoom || !currentUser) return;
      socket.to(currentRoom).emit('sync', { ...event, userId: currentUser.id, timestamp: Date.now() });
    });

    socket.on('save-resume', (data: { movieId: string; time: number; title: string; duration?: number }) => {
      updateMovieResume(data.movieId, data.time);
      addHistory({ movieId: data.movieId, movieTitle: data.title, watchedAt: new Date().toISOString(), resumeAt: data.time, duration: data.duration });
    });

    socket.on('chat', (msg: { text: string; emoji?: string; sceneTime?: number }) => {
      if (!currentRoom || !currentUser) return;
      const message = {
        id: uuidv4(),
        userId: currentUser.id,
        userName: currentUser.name,
        text: msg.text,
        emoji: msg.emoji,
        sceneTime: msg.sceneTime,
        timestamp: Date.now(),
      };
      addMessage(currentRoom, message);
      io.to(currentRoom).emit('chat', message);
    });

    socket.on('reaction', (emoji: string) => {
      if (!currentRoom || !currentUser) return;
      io.to(currentRoom).emit('reaction', { userId: currentUser.id, userName: currentUser.name, emoji, timestamp: Date.now() });
    });

    socket.on('bookmark', (bm: { movieId: string; movieTitle: string; time: number; label: string }) => {
      if (!currentUser) return;
      const bookmark = { id: uuidv4(), ...bm, createdBy: currentUser.id, createdAt: new Date().toISOString() };
      addBookmark(bookmark);
      if (currentRoom) io.to(currentRoom).emit('bookmark-added', bookmark);
    });

    socket.on('get-bookmarks', (movieId: string) => {
      socket.emit('bookmarks', getBookmarks(movieId));
    });

    socket.on('movie-changed', (data: { movieId: string }) => {
      if (!currentRoom) return;
      socket.to(currentRoom).emit('movie-changed', data);
    });

    socket.on('signal', (data: { type: string; data: unknown }) => {
      if (!currentRoom || !currentUser) return;
      socket.to(currentRoom).emit('signal', { ...data, from: currentUser.id });
    });

    socket.on('disconnect', () => {
      if (currentRoom) {
        const room = roomSockets.get(currentRoom);
        if (room) { room.delete(socket.id); if (room.size === 0) roomSockets.delete(currentRoom); }
        if (currentUser) {
          socket.to(currentRoom).emit('presence', { userId: currentUser.id, userName: currentUser.name, online: false });
        }
      }
    });
  });

  return io;
}

export function getSocketServer(): SocketIOServer | undefined {
  return global.__starlitIO;
}