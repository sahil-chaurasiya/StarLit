'use client';
import { useRef, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { Movie } from '@/types';
import { formatTime } from '@/lib/utils';
import { useRoomStore } from '@/lib/store';

type AppSocket = ReturnType<typeof io> | null;

interface VideoPlayerProps {
  movie: Movie;
  socket: AppSocket;
  userId: string;
  onBookmark: (time: number) => void;
}

export default function VideoPlayer({ movie, socket, userId, onBookmark }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [localTime, setLocalTime] = useState(0);
  const [volume, setVolume] = useState(1);
  const [showVol, setShowVol] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout>>();
  const isSyncing = useRef(false);
  const { isPlaying, setCurrentTime, setIsPlaying } = useRoomStore();

  // Apply remote sync events
  useEffect(() => {
    if (!socket) return;
    const handle = (event: { type: string; time: number; userId: string }) => {
      if (event.userId === userId) return;
      const video = videoRef.current;
      if (!video) return;
      isSyncing.current = true;
      if (event.type === 'play') {
        video.currentTime = event.time;
        video.play().catch(() => {});
        setIsPlaying(true);
      } else if (event.type === 'pause') {
        video.currentTime = event.time;
        video.pause();
        setIsPlaying(false);
      } else if (event.type === 'seek') {
        video.currentTime = event.time;
      } else if (event.type === 'heartbeat') {
        const diff = Math.abs(video.currentTime - event.time);
        if (diff > 2.5) video.currentTime = event.time;
      }
      setTimeout(() => { isSyncing.current = false; }, 400);
    };
    socket.on('sync', handle);
    return () => { socket.off('sync', handle); };
  }, [socket, userId, setIsPlaying]);

  // Heartbeat every 5s
  useEffect(() => {
    const t = setInterval(() => {
      const video = videoRef.current;
      if (video && !video.paused) {
        socket?.emit('sync', { type: 'heartbeat', time: video.currentTime });
      }
    }, 5000);
    return () => clearInterval(t);
  }, [socket]);

  // Save resume every 15s
  useEffect(() => {
    const t = setInterval(() => {
      const video = videoRef.current;
      if (video && !video.paused && movie) {
        socket?.emit('save-resume', {
          movieId: movie.id,
          time: video.currentTime,
          title: movie.title,
          duration,
        });
      }
    }, 15000);
    return () => clearInterval(t);
  }, [socket, movie, duration]);

  // Load metadata + resume position
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onLoaded = () => {
      setDuration(video.duration);
      if (movie.resumeAt && movie.resumeAt > 5) {
        video.currentTime = movie.resumeAt;
      }
    };
    video.addEventListener('loadedmetadata', onLoaded);
    return () => video.removeEventListener('loadedmetadata', onLoaded);
  }, [movie]);

  // Subtitle track
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !movie.subtitleBlobUrl) return;
    const existing = video.querySelector('track');
    if (existing) video.removeChild(existing);
    const track = document.createElement('track');
    track.kind = 'subtitles';
    track.src = movie.subtitleBlobUrl;
    track.label = 'Subtitles';
    track.default = true;
    video.appendChild(track);
    return () => { if (video.contains(track)) video.removeChild(track); };
  }, [movie.subtitleBlobUrl]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || isSyncing.current) return;
    if (video.paused) {
      video.play().then(() => {
        socket?.emit('sync', { type: 'play', time: video.currentTime });
        setIsPlaying(true);
      }).catch(() => {});
    } else {
      video.pause();
      socket?.emit('sync', { type: 'pause', time: video.currentTime });
      setIsPlaying(false);
    }
  }, [socket, setIsPlaying]);

  const seekTo = useCallback((pct: number) => {
    const video = videoRef.current;
    if (!video || !duration) return;
    const time = pct * duration;
    video.currentTime = time;
    socket?.emit('sync', { type: 'seek', time });
    setCurrentTime(time);
  }, [socket, duration, setCurrentTime]);

  const skipBy = useCallback((secs: number) => {
    const video = videoRef.current;
    if (!video) return;
    const time = Math.max(0, Math.min(duration, video.currentTime + secs));
    video.currentTime = time;
    socket?.emit('sync', { type: 'seek', time });
  }, [socket, duration]);

  // Auto-hide controls
  const showCtrl = () => {
    setShowControls(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setShowControls(false), 3000);
  };

  // Keyboard
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as Element)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
      if (e.code === 'ArrowLeft') { e.preventDefault(); skipBy(-10); }
      if (e.code === 'ArrowRight') { e.preventDefault(); skipBy(10); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [togglePlay, skipBy]);

  return (
    <div
      className="relative w-full bg-black rounded-2xl overflow-hidden"
      style={{ aspectRatio: '16/9' }}
      onMouseMove={showCtrl}
      onClick={togglePlay}
    >
      <video
        ref={videoRef}
        src={movie.blobUrl}
        className="w-full h-full object-contain"
        playsInline
        onTimeUpdate={e => {
          const t = (e.target as HTMLVideoElement).currentTime;
          setLocalTime(t);
          setCurrentTime(t);
          const buf = (e.target as HTMLVideoElement).buffered;
          if (buf.length > 0) setBuffered(buf.end(buf.length - 1));
        }}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onLoadedMetadata={e => setDuration((e.target as HTMLVideoElement).duration)}
      />

      {/* Controls overlay */}
      <div
        className="absolute inset-0 flex flex-col justify-end transition-opacity duration-300"
        style={{
          opacity: showControls ? 1 : 0,
          background: 'linear-gradient(to top, rgba(0,0,0,0.75) 0%, transparent 50%)',
          pointerEvents: showControls ? 'auto' : 'none',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Seek bar */}
        <div className="px-4 mb-2">
          <div
            className="relative h-1.5 rounded-full cursor-pointer group"
            style={{ background: 'rgba(255,255,255,0.15)' }}
            onClick={e => {
              const rect = e.currentTarget.getBoundingClientRect();
              seekTo((e.clientX - rect.left) / rect.width);
            }}
          >
            {/* Buffered */}
            <div className="absolute inset-y-0 left-0 rounded-full"
              style={{ width: `${duration ? (buffered / duration) * 100 : 0}%`, background: 'rgba(255,255,255,0.2)' }} />
            {/* Played */}
            <div className="absolute inset-y-0 left-0 rounded-full transition-none"
              style={{ width: `${duration ? (localTime / duration) * 100 : 0}%`, background: 'linear-gradient(90deg,#8093ff,#c2a3ff)' }} />
            {/* Thumb */}
            <div
              className="absolute top-1/2 w-3 h-3 rounded-full bg-white opacity-0 group-hover:opacity-100 transition-opacity -translate-y-1/2 -translate-x-1/2"
              style={{ left: `${duration ? (localTime / duration) * 100 : 0}%`, boxShadow: '0 0 8px rgba(163,177,255,0.9)' }}
            />
          </div>
        </div>

        {/* Button row */}
        <div className="flex items-center gap-3 px-4 pb-4">
          {/* Play/Pause */}
          <button onClick={togglePlay} className="text-white hover:text-periwinkle-200 transition-colors shrink-0">
            {isPlaying
              ? <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>
              : <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
            }
          </button>

          {/* Skip back */}
          <button onClick={() => skipBy(-10)} className="text-white/60 hover:text-white text-xs transition-colors">
            ⟨10
          </button>

          {/* Skip forward */}
          <button onClick={() => skipBy(10)} className="text-white/60 hover:text-white text-xs transition-colors">
            10⟩
          </button>

          {/* Time */}
          <span className="text-white/50 text-xs font-mono tabular-nums">
            {formatTime(localTime)} / {formatTime(duration)}
          </span>

          <div className="flex-1" />

          {/* Volume */}
          <div className="flex items-center gap-2">
            <button onClick={() => setShowVol(v => !v)} className="text-white/60 hover:text-white transition-colors text-base">
              {volume === 0 ? '🔇' : volume < 0.5 ? '🔉' : '🔊'}
            </button>
            {showVol && (
              <input
                type="range" min={0} max={1} step={0.05} value={volume}
                onChange={e => {
                  const v = parseFloat(e.target.value);
                  setVolume(v);
                  if (videoRef.current) videoRef.current.volume = v;
                }}
                className="w-20"
                style={{ accentColor: '#a3b1ff' }}
              />
            )}
          </div>

          {/* Bookmark */}
          <button
            onClick={() => onBookmark(localTime)}
            title="Save constellation"
            className="text-white/50 hover:text-yellow-300 transition-colors text-base"
          >
            ✦
          </button>

          {/* Fullscreen */}
          <button
            onClick={() => videoRef.current?.requestFullscreen()}
            className="text-white/50 hover:text-white transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Centre play icon when paused */}
      {!isPlaying && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-16 h-16 rounded-full flex items-center justify-center"
            style={{ background:'rgba(129,147,255,0.2)', border:'1px solid rgba(163,177,255,0.3)', backdropFilter:'blur(8px)' }}>
            <svg className="w-8 h-8 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z"/>
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}