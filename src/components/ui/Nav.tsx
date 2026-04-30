'use client';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore } from '@/lib/store';

const links = [
  { href: '/library', label: 'Library', icon: '🎬' },
  { href: '/upload', label: 'Upload', icon: '✦' },
  { href: '/room', label: 'Watch Room', icon: '🌙' },
  { href: '/history', label: 'Star Journal', icon: '📖' },
];

export default function Nav() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuthStore();

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    logout();
    router.push('/login');
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4"
      style={{
        background: 'linear-gradient(to bottom, rgba(8,10,32,0.95) 0%, rgba(8,10,32,0.0) 100%)',
        backdropFilter: 'blur(8px)',
      }}>
      {/* Logo */}
      <Link href="/library" className="flex items-center gap-2 group">
        <span className="text-lg text-periwinkle-300 group-hover:text-white transition-colors" style={{ animation: 'twinkle 2.5s ease-in-out infinite' }}>✦</span>
        <span className="font-display text-lg text-white/90 group-hover:text-white transition-colors" style={{ fontFamily: "'Playfair Display', serif" }}>
          Starlit
        </span>
      </Link>

      {/* Links */}
      <div className="hidden md:flex items-center gap-1">
        {links.map((link) => {
          const active = pathname.startsWith(link.href);
          return (
            <Link key={link.href} href={link.href}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm transition-all ${
                active
                  ? 'bg-periwinkle-400/20 text-periwinkle-200 border border-periwinkle-400/30'
                  : 'text-white/50 hover:text-white/80 hover:bg-white/5'
              }`}>
              <span>{link.icon}</span>
              <span>{link.label}</span>
            </Link>
          );
        })}
      </div>

      {/* User + Logout */}
      <div className="flex items-center gap-3">
        {user && (
          <span className="hidden md:flex items-center gap-2 text-sm text-white/50">
            <span className="w-2 h-2 rounded-full bg-periwinkle-300"
              style={{ animation: 'twinkle 2s ease-in-out infinite', boxShadow: '0 0 6px rgba(163,177,255,0.8)' }} />
            {user.name}
          </span>
        )}
        <button
          onClick={handleLogout}
          className="text-xs text-white/30 hover:text-white/60 px-3 py-2 rounded-xl hover:bg-white/5 transition-all">
          ↩ leave
        </button>
      </div>
    </nav>
  );
}
