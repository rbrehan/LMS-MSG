import type { InputHTMLAttributes, ReactNode } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  leftIcon?: ReactNode;
  wrapperClassName?: string;
}

export function Input({
  label,
  hint,
  leftIcon,
  className = '',
  wrapperClassName = '',
  id,
  ...props
}: InputProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className={`w-full min-w-0 space-y-1 ${wrapperClassName}`}>
      {label ? (
        <label
          htmlFor={inputId}
          className="block truncate text-xs font-bold text-slate-700 dark:text-slate-300"
        >
          {label}
        </label>
      ) : null}
      <div className="relative min-w-0">
        {leftIcon ? (
          <span className="pointer-events-none absolute left-3 top-1/2 flex -translate-y-1/2 items-center text-slate-400 sm:left-3.5">
            {leftIcon}
          </span>
        ) : null}
        <input
          id={inputId}
          {...props}
          className={`min-h-[42px] w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-sm font-medium text-slate-800 transition-colors focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 sm:min-h-[40px] sm:py-2 sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-900 ${
            leftIcon ? 'pl-9 pr-3 sm:pl-10 sm:pr-4' : 'px-3 sm:px-3.5'
          } ${className}`}
        />
      </div>
      {hint ? (
        <p className="break-words text-[11px] leading-snug text-slate-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
}