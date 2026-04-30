/**
 * Global singleton store — survives Next.js hot reloads in dev
 * and works correctly in production (single process).
 * For multi-instance Vercel prod, replace with Vercel KV / Upstash Redis.
 */

import { Room, ChatMessage, Bookmark, WatchHistory, Movie } from '@/types';

// Attach to globalThis so the same object is reused across hot reloads
declare global {
  // eslint-disable-next-line no-var
  var __starlitStore: {
    rooms: Map<string, Room>;
    messages: Map<string, ChatMessage[]>;
    bookmarks: Map<string, Bookmark[]>;
    history: WatchHistory[];
    movies: Map<string, Movie>;
  } | undefined;
}

function getStore() {
  if (!global.__starlitStore) {
    global.__starlitStore = {
      rooms: new Map(),
      messages: new Map(),
      bookmarks: new Map(),
      history: [],
      movies: new Map(),
    };
  }
  return global.__starlitStore;
}

// Rooms
export function createRoom(room: Room): Room {
  const store = getStore();
  store.rooms.set(room.id, room);
  store.rooms.set(room.code, room);
  return room;
}

export function getRoom(idOrCode: string): Room | null {
  return getStore().rooms.get(idOrCode) ?? null;
}

export function updateRoom(id: string, patch: Partial<Room>): Room | null {
  const store = getStore();
  const room = store.rooms.get(id);
  if (!room) return null;
  const updated = { ...room, ...patch };
  store.rooms.set(id, updated);
  store.rooms.set(room.code, updated);
  return updated;
}

export function listRooms(): Room[] {
  const seen = new Set<string>();
  const rooms: Room[] = [];
  for (const r of getStore().rooms.values()) {
    if (!seen.has(r.id)) { seen.add(r.id); rooms.push(r); }
  }
  return rooms;
}

// Chat
export function addMessage(roomId: string, msg: ChatMessage): void {
  const store = getStore();
  const msgs = store.messages.get(roomId) ?? [];
  msgs.push(msg);
  if (msgs.length > 200) msgs.splice(0, msgs.length - 200);
  store.messages.set(roomId, msgs);
}

export function getMessages(roomId: string): ChatMessage[] {
  return getStore().messages.get(roomId) ?? [];
}

// Bookmarks
export function addBookmark(bookmark: Bookmark): void {
  const store = getStore();
  const bms = store.bookmarks.get(bookmark.movieId) ?? [];
  bms.push(bookmark);
  store.bookmarks.set(bookmark.movieId, bms);
}

export function getBookmarks(movieId: string): Bookmark[] {
  return getStore().bookmarks.get(movieId) ?? [];
}

export function deleteBookmark(movieId: string, bookmarkId: string): void {
  const store = getStore();
  const bms = store.bookmarks.get(movieId) ?? [];
  store.bookmarks.set(movieId, bms.filter((b) => b.id !== bookmarkId));
}

// Watch History
export function addHistory(entry: WatchHistory): void {
  const store = getStore();
  store.history = store.history.filter((h) => h.movieId !== entry.movieId);
  store.history.unshift(entry);
  if (store.history.length > 100) store.history.pop();
}

export function getHistory(): WatchHistory[] {
  return getStore().history;
}

// Movies
export function addMovie(movie: Movie): void {
  getStore().movies.set(movie.id, movie);
}

export function getMovie(id: string): Movie | null {
  return getStore().movies.get(id) ?? null;
}

export function listMovies(): Movie[] {
  return Array.from(getStore().movies.values()).sort(
    (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
  );
}

export function deleteMovie(id: string): void {
  getStore().movies.delete(id);
}

export function updateMovieResume(movieId: string, resumeAt: number): void {
  const store = getStore();
  const movie = store.movies.get(movieId);
  if (movie) store.movies.set(movieId, { ...movie, resumeAt, watchedAt: new Date().toISOString() });
}
