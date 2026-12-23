import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'success';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
  loading?: boolean;
  fullWidthOnMobile?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--cms-accent)] hover:brightness-110 text-white shadow-md shadow-blue-600/20 border border-blue-500/20',
  secondary:
    'bg-[var(--cms-surface)] border border-[var(--cms-border)] text-[var(--cms-text)] hover:bg-[var(--cms-surface-muted)] shadow-sm',
  danger:
    'bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/20 border border-rose-500/20',
  ghost:
    'bg-transparent text-[var(--cms-text-muted)] hover:bg-[var(--cms-surface-muted)] border border-transparent',
  success:
    'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 border border-emerald-500/20',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-2.5 py-1.5 text-[11px] rounded-lg min-h-8 sm:px-3',
  md: 'px-3.5 py-2 text-xs rounded-xl min-h-9 sm:px-4 sm:py-2.5 sm:min-h-10',
  lg: 'px-4 py-2.5 text-xs rounded-xl min-h-10 sm:px-5 sm:py-3 sm:text-sm sm:min-h-11',
};

export function Button({
  variant = 'primary',
  size = 'md',
  leftIcon,
  loading = false,
  fullWidthOnMobile = false,
  disabled,
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={`inline-flex max-w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap font-bold transition-all duration-200 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] sm:gap-2 ${
        fullWidthOnMobile ? 'w-full sm:w-auto' : ''
      } ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
    >
      {leftIcon ? <span className="inline-flex shrink-0 items-center">{leftIcon}</span> : null}
      <span className="truncate">{loading ? 'Please wait...' : children}</span>
    </button>
  );
}