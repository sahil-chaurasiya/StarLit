'use client';
import { useRoomStore } from '@/lib/store';

export default function FloatingReactions() {
  const { reactions } = useRoomStore();

  return (
    <div className="fixed inset-0 pointer-events-none z-40 overflow-hidden">
      {reactions.map(r => (
        <div
          key={r.id}
          className="absolute text-2xl select-none"
          style={{
            bottom: '6rem',
            left: `${r.x}%`,
            animation: 'floatReaction 3s ease-out forwards',
          }}
        >
          {r.emoji}
        </div>
      ))}
    </div>
  );
}