'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import StarField from '@/components/effects/StarField';
import FloatingClouds from '@/components/effects/FloatingClouds';

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid credentials');
        setShake(true);
        setTimeout(() => setShake(false), 500);
      } else {
        setAuth(data.user, data.token);
        // Use hard redirect to avoid Zustand hydration race with middleware
        window.location.href = '/library';
      }
    } catch {
      setError('Connection error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden"
      style={{ background: 'radial-gradient(ellipse at top, #1a1d4e 0%, #0d0f35 40%, #080a20 100%)' }}>
      <StarField count={140} />
      <FloatingClouds />

      {/* Big moon glow */}
      <div className="absolute top-16 right-1/4 w-40 h-40 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(232,235,255,0.18) 0%, rgba(180,190,255,0.08) 50%, transparent 70%)' }} />
      <div className="absolute top-20 right-[26%] w-28 h-28 rounded-full border border-white/10"
        style={{ background: 'radial-gradient(circle, rgba(240,243,255,0.12) 0%, transparent 70%)' }} />

      <div className="relative z-10 w-full max-w-sm px-6">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full mb-4"
            style={{
              background: 'linear-gradient(135deg, rgba(129,147,255,0.2), rgba(194,163,255,0.15))',
              border: '1px solid rgba(163,177,255,0.3)',
              boxShadow: '0 0 40px rgba(129,147,255,0.25), 0 0 80px rgba(129,147,255,0.08)',
              animation: 'pulseGlow 3s ease-in-out infinite',
            }}>
            <span className="text-4xl select-none">✦</span>
          </div>
          <h1 className="font-display text-4xl text-white mb-1" style={{ fontFamily: "'Playfair Display', serif" }}>
            Starlit
          </h1>
          <p className="text-sm text-periwinkle-300/70">your private night sky together</p>
        </div>

        {/* Card */}
        <div
          className={`glass rounded-3xl p-8 transition-all ${shake ? 'animate-[wiggle_0.4s_ease-in-out]' : ''}`}
          style={{
            background: 'linear-gradient(135deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 100%)',
            border: '1px solid rgba(163,177,255,0.15)',
            boxShadow: '0 8px 40px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.08)',
          }}>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs text-periwinkle-300/80 mb-2 tracking-wider uppercase">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="your name..."
                autoComplete="username"
                required
                className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder-white/25 outline-none transition-all"
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(163,177,255,0.2)',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.05)',
                }}
                onFocus={(e) => { e.target.style.borderColor = 'rgba(163,177,255,0.5)'; e.target.style.boxShadow = '0 0 0 3px rgba(129,147,255,0.1), inset 0 1px 0 rgba(255,255,255,0.05)'; }}
                onBlur={(e) => { e.target.style.borderColor = 'rgba(163,177,255,0.2)'; e.target.style.boxShadow = 'inset 0 1px 0 rgba(255,255,255,0.05)'; }}
              />
            </div>
            <div>
              <label className="block text-xs text-periwinkle-300/80 mb-2 tracking-wider uppercase">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="secret starcode..."
                autoComplete="current-password"
                required
                className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder-white/25 outline-none transition-all"
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(163,177,255,0.2)',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.05)',
                }}
                onFocus={(e) => { e.target.style.borderColor = 'rgba(163,177,255,0.5)'; e.target.style.boxShadow = '0 0 0 3px rgba(129,147,255,0.1), inset 0 1px 0 rgba(255,255,255,0.05)'; }}
                onBlur={(e) => { e.target.style.borderColor = 'rgba(163,177,255,0.2)'; e.target.style.boxShadow = 'inset 0 1px 0 rgba(255,255,255,0.05)'; }}
              />
            </div>

            {error && (
              <p className="text-sm text-rose-400/90 text-center animate-[fadeIn_0.3s_ease-out]">✦ {error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl text-sm font-medium text-white transition-all disabled:opacity-60 relative overflow-hidden"
              style={{
                background: 'linear-gradient(135deg, #8093ff, #c2a3ff)',
                boxShadow: loading ? '0 0 10px rgba(129,147,255,0.3)' : '0 0 20px rgba(129,147,255,0.4), 0 0 60px rgba(129,147,255,0.1)',
              }}
              onMouseEnter={(e) => { if (!loading) (e.target as HTMLElement).style.boxShadow = '0 0 30px rgba(129,147,255,0.6), 0 0 80px rgba(129,147,255,0.2)'; }}
              onMouseLeave={(e) => { (e.target as HTMLElement).style.boxShadow = '0 0 20px rgba(129,147,255,0.4), 0 0 60px rgba(129,147,255,0.1)'; }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <OrbitingStars />
                  <span>stepping into the night...</span>
                </span>
              ) : (
                '✦ Enter Starlit'
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-white/20 mt-6">private · just the two of you ✦</p>
      </div>
    </div>
  );
}

function OrbitingStars() {
  return (
    <span className="relative inline-block w-4 h-4">
      <span className="absolute inset-0 flex items-center justify-center text-[8px]" style={{ animation: 'orbit 1.2s linear infinite' }}>✦</span>
    </span>
  );
}
