'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  { href: '/library', label: 'Library', icon: '🎬' },
  { href: '/upload', label: 'Upload', icon: '✦' },
  { href: '/room', label: 'Watch', icon: '🌙' },
  { href: '/history', label: 'Journal', icon: '📖' },
];

export default function MobileNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden flex items-center justify-around px-2 py-3"
      style={{
        background: 'linear-gradient(to top, rgba(8,10,32,0.98) 0%, rgba(8,10,32,0.92) 100%)',
        borderTop: '1px solid rgba(163,177,255,0.1)',
        backdropFilter: 'blur(20px)',
      }}>
      {links.map((link) => {
        const active = pathname.startsWith(link.href);
        return (
          <Link key={link.href} href={link.href}
            className={`flex flex-col items-center gap-1 px-4 py-1.5 rounded-2xl transition-all ${
              active ? 'text-periwinkle-200' : 'text-white/35 hover:text-white/60'
            }`}>
            <span className="text-xl">{link.icon}</span>
            <span className="text-[10px]">{link.label}</span>
            {active && <span className="w-1 h-1 rounded-full bg-periwinkle-300" style={{ boxShadow: '0 0 6px rgba(163,177,255,0.8)' }} />}
          </Link>
        );
      })}
    </nav>
  );
}
