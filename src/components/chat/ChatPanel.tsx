'use client';
import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { ChatMessage } from '@/types';
import { formatTime } from '@/lib/utils';

type AppSocket = ReturnType<typeof io> | null;

const EMOJIS = ['💫', '✨', '🌙', '⭐', '💜', '🥺', '😭', '😂', '❤️', '🌸', '🍵', '☁️'];

interface ChatPanelProps {
  socket: AppSocket;
  userId: string;
  userName: string;
  currentVideoTime: number;
  messages: ChatMessage[];
  onSeekTo?: (time: number) => void;
}

export default function ChatPanel({ socket, userId, userName, currentVideoTime, messages, onSeekTo }: ChatPanelProps) {
  const [input, setInput] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || !socket) return;
    socket.emit('chat', { text: input.trim(), sceneTime: Math.floor(currentVideoTime) });
    setInput('');
    setShowEmoji(false);
  }

  function sendReaction(emoji: string) {
    socket?.emit('reaction', emoji);
    setShowEmoji(false);
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 shrink-0">
        <span className="text-xs text-white/40">✦ night notes</span>
        <span className="text-xs text-white/20">{messages.length} msgs</span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-28 text-center">
            <span className="text-2xl opacity-15 mb-2">💬</span>
            <p className="text-white/20 text-xs">start the conversation...</p>
          </div>
        )}
        {messages.map(msg => {
          const isMe = msg.userId === userId;
          return (
            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-[fadeIn_0.25s_ease-out]`}>
              <div style={{ maxWidth: '82%' }}>
                {!isMe && (
                  <p className="text-[10px] text-periwinkle-300/50 mb-1 ml-1">{msg.userName}</p>
                )}
                <div
                  className="px-3 py-2 text-xs leading-relaxed"
                  style={{
                    background: isMe
                      ? 'linear-gradient(135deg, rgba(129,147,255,0.28), rgba(194,163,255,0.18))'
                      : 'rgba(255,255,255,0.06)',
                    border: isMe
                      ? '1px solid rgba(163,177,255,0.25)'
                      : '1px solid rgba(255,255,255,0.07)',
                    borderRadius: isMe ? '1rem 1rem 0.2rem 1rem' : '1rem 1rem 1rem 0.2rem',
                    boxShadow: isMe ? '0 2px 10px rgba(129,147,255,0.12)' : 'none',
                  }}
                >
                  <p className="text-white/85 break-words">{msg.text}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-[9px] text-white/20">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {msg.sceneTime !== undefined && msg.sceneTime > 0 && (
                      <button
                        onClick={() => onSeekTo?.(msg.sceneTime!)}
                        className="text-[9px] text-periwinkle-300/40 hover:text-periwinkle-300 transition-colors"
                      >
                        ↗ {formatTime(msg.sceneTime)}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Emoji picker */}
      {showEmoji && (
        <div className="px-3 pb-2 shrink-0 animate-[fadeIn_0.15s_ease-out]">
          <div
            className="flex flex-wrap gap-1.5 p-2.5 rounded-2xl"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
          >
            {EMOJIS.map(e => (
              <button key={e} onClick={() => sendReaction(e)}
                className="text-lg hover:scale-125 transition-transform active:scale-90">
                {e}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="px-3 pb-3 pt-2 border-t border-white/5 shrink-0">
        <form onSubmit={sendMessage} className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowEmoji(s => !s)}
            className="text-base text-white/35 hover:text-white/65 transition-colors shrink-0"
          >
            {showEmoji ? '✕' : '💫'}
          </button>
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="say something cute..."
            className="flex-1 rounded-xl px-3 py-2 text-xs text-white placeholder-white/18 outline-none transition-all"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(163,177,255,0.13)' }}
            onFocus={e => { e.target.style.borderColor = 'rgba(163,177,255,0.4)'; }}
            onBlur={e => { e.target.style.borderColor = 'rgba(163,177,255,0.13)'; }}
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="text-periwinkle-300 hover:text-periwinkle-100 transition-colors disabled:opacity-25 text-sm shrink-0"
          >
            ✦
          </button>
        </form>
      </div>
    </div>
  );
}