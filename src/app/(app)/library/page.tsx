'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { Movie } from '@/types';
import { formatTime, formatDate } from '@/lib/utils';
import Link from 'next/link';

export default function LibraryPage() {
  const { token } = useAuthStore();
  const router = useRouter();
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/movies', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => { setMovies(d.movies || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [token]);

  async function deleteMovie(id: string) {
    if (!confirm('Remove this movie from Starlit?')) return;
    setDeleting(id);
    await fetch(`/api/movies/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    setMovies((m) => m.filter((mv) => mv.id !== id));
    setDeleting(null);
  }

  async function watchTogether(movie: Movie) {
    const res = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ movieId: movie.id }),
    });
    const data = await res.json();
    window.location.href = `/room/${data.room.id}?code=${data.room.code}`;
  }

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl text-white mb-1" style={{ fontFamily: "'Playfair Display', serif" }}>
            ✦ Constellation Library
          </h1>
          <p className="text-sm text-white/40">your shared movie collection</p>
        </div>
        <Link href="/upload"
          className="flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-medium text-white transition-all"
          style={{
            background: 'linear-gradient(135deg, rgba(129,147,255,0.3), rgba(194,163,255,0.2))',
            border: '1px solid rgba(163,177,255,0.3)',
            boxShadow: '0 0 20px rgba(129,147,255,0.2)',
          }}>
          ✦ Upload Movie
        </Link>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-24">
          <div className="relative w-10 h-10">
            {[0, 1, 2].map((i) => (
              <span key={i} className="absolute text-xs text-periwinkle-300"
                style={{ animation: `orbit ${1 + i * 0.3}s linear ${i * 0.2}s infinite`, inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✦</span>
            ))}
          </div>
        </div>
      )}

      {!loading && movies.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="text-6xl mb-4 opacity-30">🌙</div>
          <p className="text-white/40 text-lg mb-2">The sky is empty</p>
          <p className="text-white/25 text-sm mb-6">Upload your first movie to begin</p>
          <Link href="/upload"
            className="px-6 py-3 rounded-2xl text-sm font-medium text-white"
            style={{ background: 'linear-gradient(135deg, #8093ff, #c2a3ff)', boxShadow: '0 0 20px rgba(129,147,255,0.3)' }}>
            ✦ Add First Star
          </Link>
        </div>
      )}

      {/* Movie Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {movies.map((movie, idx) => (
          <MovieCard
            key={movie.id}
            movie={movie}
            idx={idx}
            onWatch={() => watchTogether(movie)}
            onDelete={() => deleteMovie(movie.id)}
            deleting={deleting === movie.id}
          />
        ))}
      </div>
    </div>
  );
}

function MovieCard({ movie, idx, onWatch, onDelete, deleting }: {
  movie: Movie; idx: number;
  onWatch: () => void; onDelete: () => void; deleting: boolean;
}) {
  const hues = ['rgba(129,147,255,0.15)', 'rgba(194,163,255,0.12)', 'rgba(255,176,140,0.1)', 'rgba(140,200,255,0.1)'];
  const glows = ['rgba(129,147,255,0.25)', 'rgba(194,163,255,0.2)', 'rgba(255,176,140,0.15)', 'rgba(140,200,255,0.15)'];
  const hue = hues[idx % hues.length];
  const glow = glows[idx % glows.length];

  const initials = movie.title.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const percent = movie.duration && movie.resumeAt ? Math.round((movie.resumeAt / movie.duration) * 100) : 0;

  return (
    <div
      className="group relative rounded-3xl overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:-translate-y-1"
      style={{
        background: `linear-gradient(135deg, ${hue} 0%, rgba(255,255,255,0.03) 100%)`,
        border: '1px solid rgba(255,255,255,0.08)',
        boxShadow: '0 4px 24px rgba(0,0,0,0.4)',
        animation: `fadeIn 0.4s ease-out ${idx * 0.05}s both`,
      }}
      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.boxShadow = `0 8px 40px rgba(0,0,0,0.5), 0 0 30px ${glow}`; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 24px rgba(0,0,0,0.4)'; }}
    >
      {/* Thumbnail / placeholder */}
      <div className="aspect-[3/4] flex items-center justify-center relative overflow-hidden"
        style={{ background: `radial-gradient(circle at 50% 40%, ${hue} 0%, rgba(8,10,32,0.8) 70%)` }}>
        {/* Constellation dots decoration */}
        {Array.from({ length: 6 }).map((_, i) => (
          <span key={i} className="absolute text-[6px] text-white/20"
            style={{
              top: `${15 + Math.sin(i * 1.2) * 30 + i * 10}%`,
              left: `${15 + Math.cos(i * 0.9) * 30 + i * 12}%`,
              animation: `twinkle ${1.5 + i * 0.4}s ease-in-out ${i * 0.3}s infinite`,
            }}>✦</span>
        ))}
        <span className="font-display text-4xl font-bold text-white/20 tracking-wider select-none"
          style={{ fontFamily: "'Playfair Display', serif" }}>{initials}</span>

        {/* Subtitle badge */}
        {movie.subtitleFilename && (
          <span className="absolute top-2 right-2 text-[10px] px-2 py-0.5 rounded-full text-white/60"
            style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)' }}>
            SUB
          </span>
        )}
      </div>

      {/* Info */}
      <div className="p-4">
        <h3 className="text-sm font-medium text-white/90 mb-1 truncate">{movie.title}</h3>
        <p className="text-xs text-white/35 mb-3">{formatDate(movie.uploadedAt)}</p>

        {/* Resume progress */}
        {percent > 0 && (
          <div className="mb-3">
            <div className="flex justify-between text-[10px] text-white/35 mb-1">
              <span>↩ resume at {formatTime(movie.resumeAt!)}</span>
              <span>{percent}%</span>
            </div>
            <div className="h-0.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
              <div className="h-full rounded-full transition-all" style={{ width: `${percent}%`, background: 'linear-gradient(90deg, #8093ff, #c2a3ff)' }} />
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          <button
            onClick={onWatch}
            className="flex-1 py-2 rounded-xl text-xs font-medium text-white transition-all hover:opacity-90"
            style={{ background: 'linear-gradient(135deg, rgba(129,147,255,0.4), rgba(194,163,255,0.3))', border: '1px solid rgba(163,177,255,0.3)' }}>
            ✦ Watch Together
          </button>
          <button
            onClick={onDelete}
            disabled={deleting}
            className="p-2 rounded-xl text-xs text-rose-400/60 hover:text-rose-400 hover:bg-rose-400/10 transition-all border border-transparent hover:border-rose-400/20">
            {deleting ? '…' : '✕'}
          </button>
        </div>
      </div>
    </div>
  );
}