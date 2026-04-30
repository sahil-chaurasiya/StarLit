'use client';
import { useState, useRef, useCallback } from 'react';
import { useAuthStore } from '@/lib/store';

export default function UploadPage() {
  const { token } = useAuthStore();
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [subtitle, setSubtitle] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const subRef = useRef<HTMLInputElement>(null);

  const setFileAndTitle = (f: File) => {
    setFile(f);
    setTitle(prev => prev || f.name.replace(/\.[^.]+$/, ''));
  };

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f && (f.type.startsWith('video/') || f.name.endsWith('.mp4'))) setFileAndTitle(f);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setProgress(0);
    setError('');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', title || file.name.replace(/\.[^.]+$/, ''));
    if (subtitle) formData.append('subtitle', subtitle);

    // Use XHR for real upload progress
    const xhr = new XMLHttpRequest();

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 95));
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        setProgress(100);
        setTimeout(() => { window.location.href = '/library'; }, 500);
      } else {
        try {
          const d = JSON.parse(xhr.responseText);
          setError(d.error || 'Upload failed');
        } catch {
          setError('Upload failed');
        }
        setUploading(false);
        setProgress(0);
      }
    };

    xhr.onerror = () => {
      setError('Network error — check your connection');
      setUploading(false);
      setProgress(0);
    };

    xhr.open('POST', '/api/movies');
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.send(formData);
  }

  const fileSizeMB = file ? (file.size / 1024 / 1024).toFixed(1) : '0';

  return (
    <div className="max-w-2xl mx-auto px-4 md:px-8 py-6">
      <div className="mb-8">
        <h1 className="font-display text-3xl text-white mb-1" style={{ fontFamily:"'Playfair Display',serif" }}>
          ✦ Add to the Sky
        </h1>
        <p className="text-sm text-white/40">upload a movie to your private library</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Drop zone */}
        <div
          onClick={() => !uploading && fileRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className="relative rounded-3xl p-10 text-center transition-all"
          style={{
            cursor: uploading ? 'default' : 'pointer',
            background: dragging
              ? 'linear-gradient(135deg,rgba(129,147,255,0.2),rgba(194,163,255,0.15))'
              : file
                ? 'linear-gradient(135deg,rgba(129,147,255,0.08),rgba(194,163,255,0.05))'
                : 'rgba(255,255,255,0.02)',
            border: `2px dashed ${dragging ? 'rgba(163,177,255,0.7)' : file ? 'rgba(163,177,255,0.35)' : 'rgba(255,255,255,0.08)'}`,
            boxShadow: dragging ? '0 0 30px rgba(129,147,255,0.2)' : 'none',
          }}>
          <input
            ref={fileRef}
            type="file"
            accept="video/mp4,.mp4,video/*"
            className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) setFileAndTitle(f); }}
          />
          {file ? (
            <div className="animate-[fadeIn_0.3s_ease-out]">
              <div className="text-4xl mb-3">🎬</div>
              <p className="text-white/80 font-medium text-sm break-all">{file.name}</p>
              <p className="text-white/35 text-xs mt-1">{fileSizeMB} MB</p>
              {!uploading && <p className="text-periwinkle-300/50 text-xs mt-3">click to change</p>}
            </div>
          ) : (
            <div>
              <div className="text-5xl mb-4 opacity-30" style={{ animation:'float 3s ease-in-out infinite' }}>✦</div>
              <p className="text-white/50 text-sm mb-1">drop your movie here</p>
              <p className="text-white/25 text-xs">or click to browse · MP4</p>
            </div>
          )}
        </div>

        {/* Title input */}
        <div>
          <label className="block text-xs text-periwinkle-300/70 mb-2 tracking-wider uppercase">Movie Title</label>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="give it a name..."
            disabled={uploading}
            className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 outline-none transition-all disabled:opacity-50"
            style={{ background:'rgba(255,255,255,0.04)', border:'1px solid rgba(163,177,255,0.18)' }}
            onFocus={e => { e.target.style.borderColor = 'rgba(163,177,255,0.5)'; }}
            onBlur={e => { e.target.style.borderColor = 'rgba(163,177,255,0.18)'; }}
          />
        </div>

        {/* Subtitle */}
        <div
          className="rounded-2xl p-4 flex items-center justify-between transition-all"
          style={{ background:'rgba(255,255,255,0.02)', border:'1px dashed rgba(255,255,255,0.07)', cursor: uploading ? 'default' : 'pointer' }}
          onClick={() => !uploading && subRef.current?.click()}>
          <input ref={subRef} type="file" accept=".srt" className="hidden"
            onChange={e => setSubtitle(e.target.files?.[0] || null)} />
          <div>
            <p className="text-sm text-white/45">{subtitle ? subtitle.name : 'Add subtitles (optional)'}</p>
            <p className="text-xs text-white/22 mt-0.5">.srt format</p>
          </div>
          {!uploading && (
            <span className="text-white/25 text-xs px-3 py-1.5 rounded-xl border border-white/8 shrink-0">Browse</span>
          )}
        </div>

        {error && <p className="text-rose-400/80 text-sm text-center animate-[fadeIn_0.3s_ease-out]">✦ {error}</p>}

        {/* Progress bar */}
        {uploading && (
          <div className="animate-[fadeIn_0.3s_ease-out] space-y-2">
            <div className="flex justify-between text-xs text-white/40">
              <span>{progress < 95 ? 'uploading to your sky...' : progress < 100 ? 'almost there...' : 'done ✦'}</span>
              <span>{progress}%</span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background:'rgba(255,255,255,0.06)' }}>
              <div className="h-full rounded-full transition-all duration-300"
                style={{ width:`${progress}%`, background:'linear-gradient(90deg,#8093ff,#c2a3ff)', boxShadow:'0 0 10px rgba(129,147,255,0.5)' }} />
            </div>
            <p className="text-xs text-white/25 text-center">
              {parseFloat(fileSizeMB) > 200
                ? 'large file — this may take a few minutes'
                : 'please keep this tab open'}
            </p>
          </div>
        )}

        <button
          type="submit"
          disabled={!file || uploading}
          className="w-full py-3.5 rounded-2xl text-sm font-medium text-white transition-all disabled:opacity-40"
          style={{ background:'linear-gradient(135deg,#8093ff,#c2a3ff)', boxShadow:'0 0 20px rgba(129,147,255,0.25)' }}>
          {uploading ? `✦ uploading... ${progress}%` : '✦ Add to Library'}
        </button>
      </form>
    </div>
  );
}