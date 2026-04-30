import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, Movie, Room, ChatMessage, Bookmark, WatchHistory } from '@/types';

interface AuthStore {
  user: User | null;
  token: string | null;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      setAuth: (user, token) => set({ user, token }),
      logout: () => set({ user: null, token: null }),
    }),
    { name: 'starlit-auth' }
  )
);

interface RoomStore {
  room: Room | null;
  movie: Movie | null;
  currentTime: number;
  isPlaying: boolean;
  messages: ChatMessage[];
  bookmarks: Bookmark[];
  partnerOnline: boolean;
  reactions: Array<{ emoji: string; id: string; x: number }>;
  setRoom: (room: Room) => void;
  setMovie: (movie: Movie) => void;
  setCurrentTime: (t: number) => void;
  setIsPlaying: (p: boolean) => void;
  addMessage: (msg: ChatMessage) => void;
  setMessages: (msgs: ChatMessage[]) => void;
  addBookmark: (bm: Bookmark) => void;
  setBookmarks: (bms: Bookmark[]) => void;
  setPartnerOnline: (online: boolean) => void;
  addReaction: (emoji: string) => void;
  removeReaction: (id: string) => void;
  clearRoom: () => void;
}

export const useRoomStore = create<RoomStore>((set) => ({
  room: null,
  movie: null,
  currentTime: 0,
  isPlaying: false,
  messages: [],
  bookmarks: [],
  partnerOnline: false,
  reactions: [],
  setRoom: (room) => set({ room }),
  setMovie: (movie) => set({ movie }),
  setCurrentTime: (currentTime) => set({ currentTime }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  addMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),
  setMessages: (messages) => set({ messages }),
  addBookmark: (bm) => set((s) => ({ bookmarks: [...s.bookmarks, bm] })),
  setBookmarks: (bookmarks) => set({ bookmarks }),
  setPartnerOnline: (partnerOnline) => set({ partnerOnline }),
  addReaction: (emoji) => {
    const id = Math.random().toString(36).slice(2);
    const x = 20 + Math.random() * 60;
    set((s) => ({ reactions: [...s.reactions, { emoji, id, x }] }));
    setTimeout(() => set((s) => ({ reactions: s.reactions.filter((r) => r.id !== id) })), 3000);
  },
  removeReaction: (id) => set((s) => ({ reactions: s.reactions.filter((r) => r.id !== id) })),
  clearRoom: () => set({ room: null, movie: null, currentTime: 0, isPlaying: false, messages: [], bookmarks: [], partnerOnline: false }),
}));
