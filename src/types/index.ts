export interface User {
  id: string;
  name: string;
}

export interface Movie {
  id: string;
  title: string;
  filename: string;
  subtitleFilename?: string;
  blobUrl: string;
  subtitleBlobUrl?: string;
  duration?: number;
  thumbnail?: string;
  uploadedAt: string;
  watchedAt?: string;
  resumeAt?: number;
}

export interface Room {
  id: string;
  code: string;
  movieId?: string;
  createdBy: string;
  participants: string[];
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  text: string;
  emoji?: string;
  timestamp: number;
  sceneTime?: number; // video timestamp this msg relates to
}

export interface Bookmark {
  id: string;
  movieId: string;
  movieTitle: string;
  time: number;
  label: string;
  createdBy: string;
  createdAt: string;
}

export interface WatchHistory {
  movieId: string;
  movieTitle: string;
  watchedAt: string;
  resumeAt: number;
  duration?: number;
}

export interface SyncEvent {
  type: 'play' | 'pause' | 'seek' | 'heartbeat';
  time: number;
  userId: string;
  timestamp: number;
}

export interface SignalingEvent {
  type: 'offer' | 'answer' | 'ice-candidate';
  data: RTCSessionDescriptionInit | RTCIceCandidate;
  from: string;
  to: string;
}

export interface PresenceEvent {
  userId: string;
  userName: string;
  online: boolean;
}

export interface ReactionEvent {
  userId: string;
  userName: string;
  emoji: string;
  timestamp: number;
}
