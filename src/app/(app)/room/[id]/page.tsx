'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { io } from 'socket.io-client';
import { useAuthStore, useRoomStore } from '@/lib/store';
import { Movie, ChatMessage, Bookmark } from '@/types';
import VideoPlayer from '@/components/player/VideoPlayer';
import ChatPanel from '@/components/chat/ChatPanel';
import BookmarkPanel from '@/components/player/BookmarkPanel';
import FloatingReactions from '@/components/player/FloatingReactions';

type CallMode = 'off' | 'voice' | 'video';
type SigMsg = { type: 'webrtc'; data: { sdp?: RTCSessionDescriptionInit; ice?: RTCIceCandidateInit }; from: string };

// ─── Native WebRTC hook (no SimplePeer) ──────────────────────────────────────
function useWebRTC(getSocket: () => ReturnType<typeof io> | null) {
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localRef = useRef<MediaStream | null>(null);
  const pendingIce = useRef<RTCIceCandidateInit[]>([]);
  const modeRef = useRef<CallMode>('off');

  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [callMode, setCallMode] = useState<CallMode>('off');
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [rtcOk, setRtcOk] = useState(false);
  // trigger re-render when local stream changes
  const [, setLocalTick] = useState(0);

  const ICE: RTCIceServer[] = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ];

  const destroyPC = useCallback(() => {
    pcRef.current?.close();
    pcRef.current = null;
    localRef.current?.getTracks().forEach(t => t.stop());
    localRef.current = null;
    setLocalTick(n => n + 1);
    setRemoteStream(null);
    setRtcOk(false);
    pendingIce.current = [];
  }, []);

  const buildPC = useCallback((stream: MediaStream): RTCPeerConnection => {
    const pc = new RTCPeerConnection({ iceServers: ICE });
    stream.getTracks().forEach(t => pc.addTrack(t, stream));

    const remote = new MediaStream();
    pc.ontrack = e => {
      remote.addTrack(e.track);
      setRemoteStream(new MediaStream(remote.getTracks()));
    };
    pc.onicecandidate = e => {
      if (e.candidate) {
        getSocket()?.emit('signal', { type: 'webrtc', data: { ice: e.candidate.toJSON() } });
      }
    };
    pc.onconnectionstatechange = () => {
      setRtcOk(pc.connectionState === 'connected');
    };
    return pc;
  }, [getSocket]);

  const getStream = useCallback(async (mode: CallMode) =>
    navigator.mediaDevices.getUserMedia({ audio: true, video: mode === 'video' }), []);

  // Called by UI to initiate a call
  const startCall = useCallback(async (mode: CallMode, initiator: boolean) => {
    destroyPC();
    if (mode === 'off') { setCallMode('off'); modeRef.current = 'off'; return; }
    modeRef.current = mode;
    setCallMode(mode);

    const stream = await getStream(mode);
    localRef.current = stream;
    setLocalTick(n => n + 1);

    const pc = buildPC(stream);
    pcRef.current = pc;

    if (initiator) {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      getSocket()?.emit('signal', { type: 'webrtc', data: { sdp: offer } });
    }
  }, [destroyPC, getStream, buildPC, getSocket]);

  // Handle incoming WebRTC signals
  const handleSignal = useCallback(async (msg: SigMsg) => {
    if (msg.type !== 'webrtc') return;
    const { sdp, ice } = msg.data;

    if (sdp?.type === 'offer') {
      // Auto-answer: spin up PC as non-initiator
      destroyPC();
      const mode = modeRef.current === 'off' ? 'voice' : modeRef.current;
      modeRef.current = mode;
      setCallMode(mode);

      const stream = await getStream(mode);
      localRef.current = stream;
      setLocalTick(n => n + 1);

      const pc = buildPC(stream);
      pcRef.current = pc;

      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      for (const c of pendingIce.current) await pc.addIceCandidate(new RTCIceCandidate(c));
      pendingIce.current = [];

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      getSocket()?.emit('signal', { type: 'webrtc', data: { sdp: answer } });

    } else if (sdp?.type === 'answer' && pcRef.current) {
      await pcRef.current.setRemoteDescription(new RTCSessionDescription(sdp));
      for (const c of pendingIce.current) await pcRef.current.addIceCandidate(new RTCIceCandidate(c));
      pendingIce.current = [];

    } else if (ice) {
      if (pcRef.current?.remoteDescription) {
        await pcRef.current.addIceCandidate(new RTCIceCandidate(ice));
      } else {
        pendingIce.current.push(ice);
      }
    }
  }, [destroyPC, getStream, buildPC, getSocket]);

  const toggleMute = useCallback(() => {
    localRef.current?.getAudioTracks().forEach(t => { t.enabled = !t.enabled; });
    setMuted(m => !m);
  }, []);

  const toggleCam = useCallback(() => {
    localRef.current?.getVideoTracks().forEach(t => { t.enabled = !t.enabled; });
    setCamOff(c => !c);
  }, []);

  const endCall = useCallback(() => {
    destroyPC();
    setCallMode('off');
    modeRef.current = 'off';
  }, [destroyPC]);

  return {
    localStream: localRef.current,
    remoteStream,
    callMode,
    muted,
    camOff,
    rtcOk,
    startCall,
    endCall,
    toggleMute,
    toggleCam,
    handleSignal,
  };
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function WatchRoom({ params }: { params: { id: string } }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, token } = useAuthStore();
  const {
    room, movie, messages, bookmarks, partnerOnline,
    setRoom, setMovie, setMessages, addMessage, addBookmark,
    setBookmarks, setPartnerOnline, addReaction, currentTime,
  } = useRoomStore();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [movieList, setMovieList] = useState<Movie[]>([]);
  const [showMoviePicker, setShowMoviePicker] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'bookmarks'>('chat');
  const [codeCopied, setCodeCopied] = useState(false);

  const socketRef = useRef<ReturnType<typeof io> | null>(null);
  const getSocket = useCallback(() => socketRef.current, []);
  const code = searchParams.get('code') || '';

  const {
    localStream, remoteStream, callMode, muted, camOff, rtcOk,
    startCall, endCall, toggleMute, toggleCam, handleSignal,
  } = useWebRTC(getSocket);

  // ── Socket ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!token || !user) return;

    const socket = io(window.location.origin, {
      path: '/api/socket',
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => socket.emit('auth', token));
    socket.on('auth-ok', () => socket.emit('join-room', params.id));
    socket.on('auth-error', () => setError('Auth failed — try refreshing'));

    socket.on('chat-history', (msgs: ChatMessage[]) => setMessages(msgs));
    socket.on('chat', (msg: ChatMessage) => addMessage(msg));
    socket.on('movie-changed', (data: { movieId: string }) => {
      // Partner changed the movie — reload movies and update
      fetch(`/api/movies`, { headers: { Authorization: `Bearer ${token}` } })
        .then(r => r.json()).then(d => {
          const mvs: Movie[] = d.movies || [];
          setMovieList(mvs);
          const mv = mvs.find((m: Movie) => m.id === data.movieId);
          if (mv) setMovie(mv);
        });
    });
    socket.on('presence', (ev: { userId: string; userName: string; online: boolean }) => {
      // __partner__ is a synthetic event from server meaning partner is already in room
      if (ev.userId !== user.id) setPartnerOnline(ev.online);
    });
    socket.on('reaction', (ev: { emoji: string }) => addReaction(ev.emoji));
    socket.on('bookmark-added', (bm: Bookmark) => addBookmark(bm));
    socket.on('bookmarks', (bms: Bookmark[]) => setBookmarks(bms));
    socket.on('signal', (msg: SigMsg) => handleSignal(msg));

    return () => { socket.disconnect(); socketRef.current = null; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user?.id, params.id]);

  // ── Load room + movies ──────────────────────────────────────────────────
  useEffect(() => {
    if (!token) return;
    (async () => {
      try {
        const [rr, mr] = await Promise.all([
          fetch(`/api/rooms/${params.id}`, { headers: { Authorization: `Bearer ${token}` } }),
          fetch('/api/movies', { headers: { Authorization: `Bearer ${token}` } }),
        ]);
        if (!rr.ok) { setError('Room not found'); setLoading(false); return; }
        const rd = await rr.json();
        setRoom(rd.room);
        const md = await mr.json();
        const mvs: Movie[] = md.movies || [];
        setMovieList(mvs);
        if (rd.room.movieId) {
          const mv = mvs.find((m: Movie) => m.id === rd.room.movieId);
          if (mv) { setMovie(mv); socketRef.current?.emit('get-bookmarks', mv.id); }
        }
      } catch { setError('Failed to load room'); }
      finally { setLoading(false); }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id, token]);

  // ── Handlers ────────────────────────────────────────────────────────────
  const handleSeekTo = useCallback((time: number) => {
    const vid = document.querySelector('video') as HTMLVideoElement | null;
    if (vid) vid.currentTime = time;
    socketRef.current?.emit('sync', { type: 'seek', time });
  }, []);

  const handleBookmark = useCallback((time: number, label?: string) => {
    if (!movie) return;
    socketRef.current?.emit('bookmark', {
      movieId: movie.id, movieTitle: movie.title, time,
      label: label || `Scene at ${Math.floor(time)}s`,
    });
  }, [movie]);

  async function selectMovie(mv: Movie) {
    setMovie(mv);
    setShowMoviePicker(false);
    await fetch(`/api/rooms/${params.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ movieId: mv.id }),
    });
    socketRef.current?.emit('get-bookmarks', mv.id);
  }

  function copyCode() {
    navigator.clipboard.writeText(code);
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 2000);
  }

  // ── States ──────────────────────────────────────────────────────────────
  if (loading) return (
    <div className="flex items-center justify-center min-h-[70vh]">
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-14 h-14">
          {[0,1,2,3].map(i => (
            <span key={i} className="absolute text-periwinkle-300 text-sm"
              style={{ animation:`orbit ${1.2+i*0.2}s linear ${i*0.15}s infinite`, inset:0, display:'flex', alignItems:'center', justifyContent:'center' }}>✦</span>
          ))}
        </div>
        <p className="text-white/40 text-sm">entering the watch room...</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] gap-4">
      <p className="text-rose-400/80 text-sm">{error}</p>
      <button onClick={() => router.push('/room')}
        className="text-sm text-periwinkle-300 hover:text-periwinkle-100 transition-colors">← back</button>
    </div>
  );

  // ── UI ──────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-80px)] overflow-hidden relative">
      <FloatingReactions />

      {/* ── Video column ── */}
      <div className="flex flex-col flex-1 min-w-0 px-3 md:px-5 py-3 gap-3 overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between gap-2 shrink-0 flex-wrap">
          {/* Presence dot */}
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full shrink-0 transition-all ${partnerOnline ? 'bg-emerald-400' : 'bg-white/20'}`}
              style={{ boxShadow: partnerOnline ? '0 0 8px rgba(52,211,153,0.9)' : 'none',
                        animation: partnerOnline ? 'twinkle 2s ease-in-out infinite' : 'none' }} />
            <span className="text-xs text-white/50">
              {partnerOnline ? '✦ together' : 'waiting for partner...'}
            </span>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Room code */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-mono tracking-widest text-white/30 hidden sm:block">{code}</span>
              <button onClick={copyCode}
                className="text-xs px-2.5 py-1.5 rounded-lg transition-all"
                style={{
                  background: codeCopied ? 'rgba(52,211,153,0.2)' : 'rgba(129,147,255,0.15)',
                  border: `1px solid ${codeCopied ? 'rgba(52,211,153,0.4)' : 'rgba(163,177,255,0.25)'}`,
                  color: codeCopied ? 'rgba(52,211,153,1)' : 'rgba(163,177,255,0.8)',
                }}>
                {codeCopied ? '✓ copied' : 'copy code'}
              </button>
            </div>

            {/* Call buttons */}
            {callMode === 'off' ? (
              <>
                <button onClick={() => startCall('voice', true)}
                  className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-xl text-white/50 hover:text-white transition-all hover:bg-white/8 border border-white/8">
                  🎙️ <span className="hidden sm:inline">Voice</span>
                </button>
                <button onClick={() => startCall('video', true)}
                  className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-xl text-white/50 hover:text-white transition-all hover:bg-white/8 border border-white/8">
                  📹 <span className="hidden sm:inline">Video</span>
                </button>
              </>
            ) : (
              <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-xl"
                style={{ background:'rgba(8,10,32,0.8)', border:'1px solid rgba(163,177,255,0.2)' }}>
                <span className={`w-1.5 h-1.5 rounded-full ${rtcOk?'bg-emerald-400':'bg-yellow-400'}`}
                  style={{ boxShadow: rtcOk?'0 0 6px rgba(52,211,153,0.8)':'0 0 6px rgba(250,204,21,0.8)', animation:'twinkle 1.5s ease-in-out infinite' }} />
                <button onClick={toggleMute} title={muted?'Unmute':'Mute'}
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-sm hover:bg-white/10 transition-all"
                  style={{ background: muted?'rgba(129,147,255,0.25)':'transparent' }}>
                  {muted ? '🔇' : '🎙️'}
                </button>
                {callMode === 'video' && (
                  <button onClick={toggleCam}
                    className="w-7 h-7 flex items-center justify-center rounded-lg text-sm hover:bg-white/10 transition-all"
                    style={{ background: camOff?'rgba(129,147,255,0.25)':'transparent' }}>
                    {camOff ? '📷' : '📹'}
                  </button>
                )}
                <button onClick={endCall}
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-sm transition-all"
                  style={{ background:'rgba(239,68,68,0.2)', border:'1px solid rgba(239,68,68,0.3)' }}>
                  ✕
                </button>
              </div>
            )}

            {/* Heart */}
            <button onClick={() => { socketRef.current?.emit('reaction','❤️'); addReaction('❤️'); }}
              className="text-lg hover:scale-125 transition-transform active:scale-95">❤️</button>
          </div>
        </div>

        {/* Video player */}
        <div className="flex-1 min-h-0 flex flex-col justify-center">
          {movie ? (
            <VideoPlayer
              movie={movie}
              socket={socketRef.current}
              userId={user?.id || ''}
              onBookmark={handleBookmark}
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-4 rounded-3xl"
              style={{ aspectRatio:'16/9', background:'rgba(255,255,255,0.02)', border:'2px dashed rgba(255,255,255,0.08)' }}>
              <div className="text-5xl opacity-20" style={{ animation:'float 4s ease-in-out infinite' }}>🌙</div>
              <p className="text-white/40 text-sm">no movie selected</p>
              <button onClick={() => setShowMoviePicker(true)}
                className="px-5 py-2.5 rounded-2xl text-sm font-medium text-white"
                style={{ background:'linear-gradient(135deg,rgba(129,147,255,0.3),rgba(194,163,255,0.2))', border:'1px solid rgba(163,177,255,0.3)' }}>
                ✦ Choose a Movie
              </button>
            </div>
          )}
        </div>

        {/* Movie title row */}
        {movie && (
          <div className="flex items-center justify-between shrink-0">
            <p className="text-white/50 text-sm truncate" style={{ fontFamily:"'Playfair Display',serif" }}>
              {movie.title}
            </p>
            <button onClick={() => setShowMoviePicker(true)}
              className="text-xs text-white/25 hover:text-white/55 px-3 py-1.5 rounded-xl hover:bg-white/5 transition-all ml-3 shrink-0">
              change
            </button>
          </div>
        )}

        {/* Video call frames */}
        {callMode === 'video' && (
          <VideoFrames localStream={localStream} remoteStream={remoteStream} connected={rtcOk} />
        )}
        {callMode === 'voice' && (
          <div className="shrink-0 self-end flex items-center gap-2 px-3 py-2 rounded-xl"
            style={{ background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)' }}>
            <span className={`w-2 h-2 rounded-full ${rtcOk?'bg-emerald-400':'bg-yellow-400'}`}
              style={{ animation:'twinkle 1s ease-in-out infinite', boxShadow: rtcOk?'0 0 6px rgba(52,211,153,0.8)':'0 0 6px rgba(250,204,21,0.8)' }} />
            <span className="text-xs text-white/50">{rtcOk ? 'voice connected ✦' : 'connecting...'}</span>
          </div>
        )}
      </div>

      {/* ── Chat / Bookmarks sidebar ── */}
      <div className="w-full lg:w-80 xl:w-96 flex flex-col shrink-0 border-t lg:border-t-0 lg:border-l border-white/5"
        style={{ background:'rgba(8,10,32,0.6)', backdropFilter:'blur(20px)' }}>
        <div className="flex border-b border-white/5 shrink-0">
          {(['chat','bookmarks'] as const).map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`flex-1 py-3 text-xs font-medium transition-all ${activeTab===tab?'text-periwinkle-200 border-b-2 border-periwinkle-400':'text-white/35 hover:text-white/60'}`}>
              {tab==='chat' ? '✦ Chat' : '⭐ Constellations'}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-hidden">
          {activeTab==='chat' ? (
            <ChatPanel
              socket={socketRef.current}
              userId={user?.id||''}
              userName={user?.name||''}
              currentVideoTime={currentTime}
              messages={messages}
              onSeekTo={handleSeekTo}
            />
          ) : (
            <div className="p-4 h-full overflow-y-auto">
              <BookmarkPanel
                bookmarks={bookmarks}
                currentTime={currentTime}
                userName={user?.name||''}
                onSeekTo={handleSeekTo}
                onAdd={handleBookmark}
              />
            </div>
          )}
        </div>
      </div>

      {/* ── Movie picker modal ── */}
      {showMoviePicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background:'rgba(0,0,0,0.75)', backdropFilter:'blur(10px)' }}
          onClick={e => { if (e.target===e.currentTarget) setShowMoviePicker(false); }}>
          <div className="w-full max-w-lg rounded-3xl overflow-hidden animate-[fadeIn_0.2s_ease-out]"
            style={{ background:'linear-gradient(135deg,rgba(22,24,64,0.99),rgba(12,14,48,0.99))', border:'1px solid rgba(163,177,255,0.2)', boxShadow:'0 24px 64px rgba(0,0,0,0.7)' }}>
            <div className="flex items-center justify-between p-5 border-b border-white/5">
              <h3 className="text-lg text-white" style={{ fontFamily:"'Playfair Display',serif" }}>✦ Choose a Movie</h3>
              <button onClick={() => setShowMoviePicker(false)} className="text-white/40 hover:text-white/80 text-xl leading-none">✕</button>
            </div>
            <div className="p-3 max-h-80 overflow-y-auto space-y-1.5">
              {movieList.length===0 && <p className="text-white/30 text-sm text-center py-10">no movies uploaded yet</p>}
              {movieList.map(mv => {
                const active = movie?.id===mv.id;
                return (
                  <button key={mv.id} onClick={() => selectMovie(mv)}
                    className="w-full text-left flex items-center gap-3 px-4 py-3 rounded-2xl transition-all"
                    style={{ border: active?'1px solid rgba(163,177,255,0.5)':'1px solid rgba(255,255,255,0.05)', background: active?'rgba(129,147,255,0.2)':'rgba(255,255,255,0.02)' }}
                    onMouseEnter={e=>(e.currentTarget.style.background='rgba(129,147,255,0.12)')}
                    onMouseLeave={e=>(e.currentTarget.style.background=active?'rgba(129,147,255,0.2)':'rgba(255,255,255,0.02)')}>
                    <span className="text-periwinkle-300 shrink-0">{active?'✦':'○'}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-white/80 text-sm truncate">{mv.title}</p>
                      {mv.resumeAt && mv.resumeAt>5 && (
                        <p className="text-white/30 text-xs mt-0.5">
                          resume from {Math.floor(mv.resumeAt/60)}m {Math.floor(mv.resumeAt%60)}s
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Video call frames ────────────────────────────────────────────────────────
function VideoFrames({ localStream, remoteStream, connected }: {
  localStream: MediaStream|null; remoteStream: MediaStream|null; connected: boolean;
}) {
  const lRef = useRef<HTMLVideoElement>(null);
  const rRef = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (lRef.current && localStream) lRef.current.srcObject = localStream; }, [localStream]);
  useEffect(() => { if (rRef.current && remoteStream) rRef.current.srcObject = remoteStream; }, [remoteStream]);
  return (
    <div className="flex gap-2 justify-end shrink-0 animate-[fadeIn_0.3s_ease-out]">
      <div className="relative rounded-2xl overflow-hidden"
        style={{ width:130, height:98, background:'rgba(8,10,32,0.85)', border:'1px solid rgba(163,177,255,0.25)', boxShadow:'0 4px 20px rgba(0,0,0,0.5)' }}>
        {remoteStream && connected
          ? <video ref={rRef} autoPlay playsInline className="w-full h-full object-cover"/>
          : <div className="w-full h-full flex items-center justify-center opacity-20 text-2xl">✦</div>}
        <span className="absolute bottom-1.5 left-2 text-[9px] text-white/40">partner</span>
      </div>
      <div className="relative rounded-2xl overflow-hidden"
        style={{ width:88, height:66, background:'rgba(8,10,32,0.7)', border:'1px solid rgba(163,177,255,0.15)' }}>
        {localStream
          ? <video ref={lRef} autoPlay playsInline muted className="w-full h-full object-cover"/>
          : <div className="w-full h-full flex items-center justify-center opacity-20 text-lg">🌙</div>}
        <span className="absolute bottom-1 left-1.5 text-[9px] text-white/40">you</span>
      </div>
    </div>
  );
}