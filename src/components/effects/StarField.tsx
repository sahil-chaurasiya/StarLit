'use client';
import { useEffect, useRef } from 'react';

interface Star {
  x: number; y: number; size: number; opacity: number; speed: number; phase: number;
}

export default function StarField({ count = 120 }: { count?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const starsRef = useRef<Star[]>([]);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // Generate stars
    starsRef.current = Array.from({ length: count }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      size: Math.random() * 1.8 + 0.3,
      opacity: Math.random() * 0.7 + 0.3,
      speed: Math.random() * 2 + 1,
      phase: Math.random() * Math.PI * 2,
    }));

    // Occasionally add shooting star
    let shootTimer = 0;
    let shoot: { x: number; y: number; progress: number } | null = null;

    const draw = (time: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw twinkling stars
      starsRef.current.forEach((star) => {
        const twinkle = Math.sin(time / 1000 * star.speed + star.phase) * 0.35 + 0.65;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(220, 225, 255, ${star.opacity * twinkle})`;
        ctx.fill();
        // Glow for bigger stars
        if (star.size > 1.3) {
          ctx.beginPath();
          ctx.arc(star.x, star.y, star.size * 2.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(180, 190, 255, ${star.opacity * twinkle * 0.15})`;
          ctx.fill();
        }
      });

      // Shooting star logic
      shootTimer += 16;
      if (!shoot && shootTimer > 8000 + Math.random() * 12000) {
        shootTimer = 0;
        shoot = { x: Math.random() * canvas.width * 0.7, y: Math.random() * canvas.height * 0.4, progress: 0 };
      }
      if (shoot) {
        shoot.progress += 0.02;
        const len = 80;
        const sx = shoot.x + shoot.progress * 200;
        const sy = shoot.y + shoot.progress * 160;
        const alpha = Math.max(0, 1 - shoot.progress);
        const grad = ctx.createLinearGradient(sx - len, sy - len * 0.8, sx, sy);
        grad.addColorStop(0, `rgba(255,255,255,0)`);
        grad.addColorStop(1, `rgba(220,228,255,${alpha})`);
        ctx.beginPath();
        ctx.moveTo(sx - len, sy - len * 0.8);
        ctx.lineTo(sx, sy);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        if (shoot.progress >= 1) shoot = null;
      }

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [count]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0"
      style={{ opacity: 0.9 }}
    />
  );
}
