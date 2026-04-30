'use client';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/lib/store';
import { WatchHistory } from '@/types';
import { formatTime, formatDate } from '@/lib/utils';
import Link from 'next/link';

export default function HistoryPage() {
  const { token } = useAuthStore();
  const [history, setHistory] = useState<WatchHistory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/history', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => { setHistory(d.history || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [token]);

  return (
    <div className="max-w-2xl mx-auto px-4 md:px-8 py-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-display text-3xl text-white mb-1" style={{ fontFamily: "'Playfair Display', serif" }}>
          📖 Star Journal
        </h1>
        <p className="text-sm text-white/40">your shared memories together</p>
      </div>

      {loading && (
        <div className="flex justify-center py-16">
          <div className="relative w-10 h-10">
            {[0, 1, 2].map((i) => (
              <span key={i} className="absolute text-xs text-periwinkle-300"
                style={{ animation: `orbit ${1 + i * 0.3}s linear ${i * 0.2}s infinite`, inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✦</span>
            ))}
          </div>
        </div>
      )}

      {!loading && history.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="text-5xl mb-4 opacity-20" style={{ animation: 'float 4s ease-in-out infinite' }}>📖</div>
          <p className="text-white/40 text-lg mb-2">Your journal is empty</p>
          <p className="text-white/25 text-sm mb-6">Watch something together to start your story</p>
          <Link href="/library"
            className="px-6 py-3 rounded-2xl text-sm font-medium text-white"
            style={{ background: 'linear-gradient(135deg, #8093ff, #c2a3ff)', boxShadow: '0 0 20px rgba(129,147,255,0.3)' }}>
            ✦ Browse Library
          </Link>
        </div>
      )}

      {/* Timeline */}
      <div className="relative">
        {history.length > 0 && (
          <div className="absolute left-[18px] top-0 bottom-0 w-px"
            style={{ background: 'linear-gradient(to bottom, rgba(163,177,255,0.3), transparent)' }} />
        )}
        <div className="flex flex-col gap-4">
          {history.map((entry, idx) => {
            const pct = entry.duration && entry.resumeAt
              ? Math.round((entry.resumeAt / entry.duration) * 100) : 0;

            return (
              <div key={`${entry.movieId}-${idx}`}
                className="flex gap-4 group"
                style={{ animation: `fadeIn 0.4s ease-out ${idx * 0.06}s both` }}>
                {/* Star bullet */}
                <div className="relative flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center mt-1"
                  style={{
                    background: 'linear-gradient(135deg, rgba(129,147,255,0.2), rgba(194,163,255,0.15))',
                    border: '1px solid rgba(163,177,255,0.3)',
                    boxShadow: '0 0 12px rgba(129,147,255,0.2)',
                  }}>
                  <span className="text-sm text-periwinkle-300"
                    style={{ animation: `twinkle ${1.5 + idx * 0.2}s ease-in-out infinite` }}>✦</span>
                </div>

                {/* Card */}
                <div className="flex-1 rounded-2xl p-4 transition-all"
                  style={{
                    background: 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%)',
                    border: '1px solid rgba(255,255,255,0.07)',
                    boxShadow: '0 2px 12px rgba(0,0,0,0.3)',
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(163,177,255,0.2)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.07)'; }}>

                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="text-white/85 font-medium text-sm leading-snug">{entry.movieTitle}</h3>
                    <span className="text-xs text-white/25 shrink-0">{formatDate(entry.watchedAt)}</span>
                  </div>

                  {/* Progress bar */}
                  {pct > 0 && (
                    <div className="mb-3">
                      <div className="flex justify-between text-[10px] text-white/30 mb-1">
                        <span>stopped at {formatTime(entry.resumeAt)}</span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-0.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                        <div className="h-full rounded-full"
                          style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #8093ff, #c2a3ff)' }} />
                      </div>
                    </div>
                  )}

                  <p className="text-white/30 text-xs">
                    {pct >= 90 ? '✦ finished together' : `↩ resume at ${formatTime(entry.resumeAt)}`}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
