import type { ReactNode } from 'react';

type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300',
  success: 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400',
  warning: 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400',
  danger: 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400',
  info: 'bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400',
};

export function Badge({ children, tone = 'neutral', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex max-w-full items-center justify-center whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold leading-tight sm:px-2.5 sm:text-[11px] ${toneClasses[tone]} ${className}`}
    >
      <span className="truncate">{children}</span>
    </span>
  );
}