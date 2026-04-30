import { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'star' | 'ghost' | 'glass' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}

export default function Button({ variant = 'star', size = 'md', className, children, ...props }: ButtonProps) {
  const base = 'relative inline-flex items-center justify-center font-medium rounded-2xl transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-periwinkle-300/50';

  const variants = {
    star: 'bg-gradient-to-r from-periwinkle-400 to-lavender-400 text-white shadow-glow-md hover:shadow-glow-lg hover:scale-[1.03] active:scale-95',
    ghost: 'bg-transparent border border-periwinkle-400/40 text-periwinkle-200 hover:bg-periwinkle-400/10 hover:border-periwinkle-400/70',
    glass: 'glass text-periwinkle-100 hover:bg-white/10 border border-white/10',
    danger: 'bg-gradient-to-r from-rose-500 to-pink-500 text-white hover:opacity-90 active:scale-95',
  };

  const sizes = {
    sm: 'px-4 py-2 text-sm gap-1.5',
    md: 'px-6 py-2.5 text-sm gap-2',
    lg: 'px-8 py-3.5 text-base gap-2',
  };

  return (
    <button className={cn(base, variants[variant], sizes[size], className)} {...props}>
      {children}
    </button>
  );
}
