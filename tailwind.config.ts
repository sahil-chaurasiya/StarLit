import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        periwinkle: { 100: '#e8ebff', 200: '#c5ceff', 300: '#a3b1ff', 400: '#8093ff', 500: '#6171e0' },
        lavender: { 100: '#f0e8ff', 200: '#d9c5ff', 300: '#c2a3ff', 400: '#aa80ff', 500: '#8b5fcf' },
        cream: { 100: '#fffaf5', 200: '#fff3e6', 300: '#ffe8cc' },
        peach: { 100: '#ffe8e0', 200: '#ffcdb8', 300: '#ffb299', 400: '#ff9070' },
        silver: { 100: '#f8f9ff', 200: '#e8eaff', 300: '#d0d4f0', 400: '#a8b0d8' },
        midnight: { 100: '#2a2d5a', 200: '#1e2050', 300: '#161840', 400: '#0f1130', 500: '#080a20', 600: '#04050f' },
        indigo: { soft: '#1a1d4e', deep: '#0d0f35' },
      },
      fontFamily: {
        display: ['var(--font-display)', 'serif'],
        body: ['var(--font-body)', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
      backgroundImage: {
        'night-sky': 'radial-gradient(ellipse at top, #1a1d4e 0%, #0d0f35 40%, #080a20 100%)',
        'star-glow': 'radial-gradient(circle, rgba(161,174,255,0.3) 0%, transparent 70%)',
        'card-glass': 'linear-gradient(135deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 100%)',
        'periwinkle-glow': 'radial-gradient(circle, rgba(129,147,255,0.4) 0%, transparent 60%)',
        'lavender-glow': 'radial-gradient(circle, rgba(194,163,255,0.3) 0%, transparent 60%)',
      },
      boxShadow: {
        'star': '0 0 20px rgba(161,174,255,0.4), 0 0 60px rgba(161,174,255,0.1)',
        'glow-sm': '0 0 10px rgba(129,147,255,0.3)',
        'glow-md': '0 0 20px rgba(129,147,255,0.4), 0 0 40px rgba(129,147,255,0.1)',
        'glow-lg': '0 0 30px rgba(129,147,255,0.5), 0 0 80px rgba(129,147,255,0.15)',
        'glass': '0 8px 32px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.1)',
        'card': '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.08)',
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem',
      },
      animation: {
        'twinkle': 'twinkle 2s ease-in-out infinite',
        'float': 'float 6s ease-in-out infinite',
        'shoot': 'shoot 3s linear',
        'drift': 'drift 20s linear infinite',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'orbit': 'orbit 3s linear infinite',
        'spin-slow': 'spin 8s linear infinite',
        'fade-in': 'fadeIn 0.5s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'bounce-soft': 'bounceSoft 1s ease-in-out infinite',
      },
      keyframes: {
        twinkle: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.3', transform: 'scale(0.8)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        shoot: {
          '0%': { transform: 'translateX(0) translateY(0)', opacity: '1' },
          '100%': { transform: 'translateX(300px) translateY(200px)', opacity: '0' },
        },
        drift: {
          '0%': { transform: 'translateX(-100px)' },
          '100%': { transform: 'translateX(calc(100vw + 100px))' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 10px rgba(129,147,255,0.3)' },
          '50%': { boxShadow: '0 0 30px rgba(129,147,255,0.7), 0 0 60px rgba(129,147,255,0.2)' },
        },
        orbit: {
          '0%': { transform: 'rotate(0deg) translateX(12px) rotate(0deg)' },
          '100%': { transform: 'rotate(360deg) translateX(12px) rotate(-360deg)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        bounceSoft: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-4px)' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
