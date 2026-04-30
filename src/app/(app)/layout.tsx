'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import Nav from '@/components/ui/Nav';
import MobileNav from '@/components/ui/MobileNav';
import StarField from '@/components/effects/StarField';
import FloatingClouds from '@/components/effects/FloatingClouds';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { token } = useAuthStore();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // Wait one tick for Zustand to rehydrate from localStorage
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated && !token) {
      router.replace('/login');
    }
  }, [hydrated, token, router]);

  // Show nothing until hydrated to prevent flash
  if (!hydrated) return null;
  if (!token) return null;

  return (
    <div className="relative min-h-screen" style={{ background: 'radial-gradient(ellipse at top, #1a1d4e 0%, #0d0f35 40%, #080a20 100%)' }}>
      <StarField count={100} />
      <FloatingClouds />
      <Nav />
      <main className="relative z-10 pt-20 pb-24 md:pb-8 min-h-screen">
        {children}
      </main>
      <MobileNav />
    </div>
  );
}
