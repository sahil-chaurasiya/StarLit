'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';

export default function RoomPage() {
  const { token } = useAuthStore();
  const router = useRouter();
  const [code, setCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  async function createRoom() {
    setCreating(true);
    setError('');
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok || !data.room) {
        setError(data.error || 'Failed to create room');
        setCreating(false);
        return;
      }
      window.location.href = `/room/${data.room.id}?code=${data.room.code}`;
    } catch (e) {
      setError('Connection error');
      setCreating(false);
    }
  }

  async function joinRoom(e: React.FormEvent) {
    e.preventDefault();
    setJoining(true);
    setError('');
    try {
      const res = await fetch(`/api/rooms?code=${code.trim().toUpperCase()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.room) {
        setError('Room not found — check the code ✦');
        setJoining(false);
        return;
      }
      window.location.href = `/room/${data.room.id}?code=${data.room.code}`;
    } catch {
      setError('Connection error');
      setJoining(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-12 flex flex-col items-center gap-8">
      <div className="text-center">
        <div className="text-5xl mb-4" style={{ animation: 'float 4s ease-in-out infinite' }}>🌙</div>
        <h1 className="font-display text-3xl text-white mb-1" style={{ fontFamily: "'Playfair Display', serif" }}>
          Watch Together
        </h1>
        <p className="text-sm text-white/40">create a room or join with a star code</p>
      </div>

      {error && (
        <p className="text-rose-400/80 text-sm text-center animate-[fadeIn_0.3s_ease-out]">✦ {error}</p>
      )}

      {/* Create Room */}
      <div className="w-full rounded-3xl p-7 text-center"
        style={{ background: 'linear-gradient(135deg, rgba(129,147,255,0.12), rgba(194,163,255,0.08))', border: '1px solid rgba(163,177,255,0.2)' }}>
        <div className="text-3xl mb-3">✦</div>
        <h2 className="text-white/80 font-medium mb-1">Create a Room</h2>
        <p className="text-xs text-white/35 mb-5">Start a new watch party and share the code</p>
        <button
          onClick={createRoom}
          disabled={creating}
          className="px-8 py-3 rounded-2xl text-sm font-medium text-white w-full transition-all hover:opacity-90 disabled:opacity-50"
          style={{
            background: 'linear-gradient(135deg, #8093ff, #c2a3ff)',
            boxShadow: '0 0 20px rgba(129,147,255,0.35)',
          }}>
          {creating ? '✦ creating...' : '✦ Create Star Room'}
        </button>
      </div>

      <div className="flex items-center gap-4 w-full">
        <div className="flex-1 h-px" style={{ background: 'rgba(163,177,255,0.1)' }} />
        <span className="text-white/20 text-xs">or</span>
        <div className="flex-1 h-px" style={{ background: 'rgba(163,177,255,0.1)' }} />
      </div>

      {/* Join Room */}
      <form onSubmit={joinRoom} className="w-full rounded-3xl p-7"
        style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <h2 className="text-white/80 font-medium mb-1 text-center">Join with Star Code</h2>
        <p className="text-xs text-white/35 mb-5 text-center">Enter the 6-character code from your partner</p>
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 6))}
          placeholder="XXXXXX"
          className="w-full rounded-xl px-4 py-3.5 text-center text-lg font-mono text-white placeholder-white/20 outline-none mb-4"
          style={{
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(163,177,255,0.2)',
            letterSpacing: '0.3em',
          }}
          onFocus={(e) => { e.target.style.borderColor = 'rgba(163,177,255,0.5)'; }}
          onBlur={(e) => { e.target.style.borderColor = 'rgba(163,177,255,0.2)'; }}
        />
        <button
          type="submit"
          disabled={code.length < 6 || joining}
          className="w-full py-3 rounded-2xl text-sm font-medium text-white transition-all disabled:opacity-40"
          style={{ background: 'rgba(129,147,255,0.25)', border: '1px solid rgba(163,177,255,0.3)' }}>
          {joining ? '✦ finding your room...' : '↗ Join Room'}
        </button>
      </form>
    </div>
  );
}
