'use client';
import { useState } from 'react';
import { Bookmark } from '@/types';
import { formatTime } from '@/lib/utils';

interface BookmarkPanelProps {
  bookmarks: Bookmark[];
  onSeekTo: (time: number) => void;
  onAdd: (time: number, label: string) => void;
  currentTime: number;
  userName: string;
}

export default function BookmarkPanel({ bookmarks, onSeekTo, onAdd, currentTime, userName }: BookmarkPanelProps) {
  const [label, setLabel] = useState('');
  const [adding, setAdding] = useState(false);

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    onAdd(currentTime, label || `Scene at ${formatTime(currentTime)}`);
    setLabel('');
    setAdding(false);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-white/40 tracking-wider uppercase">Saved Constellations</span>
        <button
          onClick={() => setAdding(s => !s)}
          className="text-xs text-periwinkle-300/60 hover:text-periwinkle-200 transition-colors"
        >
          {adding ? '✕ cancel' : '+ save now'}
        </button>
      </div>

      {adding && (
        <form onSubmit={handleAdd} className="flex gap-2 animate-[fadeIn_0.2s_ease-out]">
          <input
            type="text"
            value={label}
            onChange={e => setLabel(e.target.value)}
            placeholder={`at ${formatTime(currentTime)}...`}
            className="flex-1 rounded-xl px-3 py-2 text-xs text-white placeholder-white/20 outline-none"
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(163,177,255,0.2)' }}
            autoFocus
            onFocus={e => { e.target.style.borderColor = 'rgba(163,177,255,0.5)'; }}
            onBlur={e => { e.target.style.borderColor = 'rgba(163,177,255,0.2)'; }}
          />
          <button
            type="submit"
            className="px-3 py-2 rounded-xl text-xs text-periwinkle-200 hover:text-white transition-all"
            style={{ background: 'rgba(129,147,255,0.2)', border: '1px solid rgba(163,177,255,0.3)' }}
          >
            ✦
          </button>
        </form>
      )}

      <div className="flex flex-col gap-1.5 max-h-96 overflow-y-auto">
        {bookmarks.length === 0 && (
          <p className="text-white/18 text-xs text-center py-6">no saved moments yet ✦</p>
        )}
        {bookmarks.map(bm => (
          <button
            key={bm.id}
            onClick={() => onSeekTo(bm.time)}
            className="flex items-center gap-3 text-left px-3 py-2.5 rounded-xl transition-all group"
            style={{ border: '1px solid rgba(255,255,255,0.05)' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
          >
            <span className="text-xs font-mono text-periwinkle-300/50 group-hover:text-periwinkle-200 transition-colors shrink-0">
              {formatTime(bm.time)}
            </span>
            <span className="text-xs text-white/55 group-hover:text-white/80 transition-colors truncate flex-1">
              {bm.label}
            </span>
            <span className="text-yellow-300/30 group-hover:text-yellow-300/70 text-xs transition-colors shrink-0">✦</span>
          </button>
        ))}
      </div>
    </div>
  );
}