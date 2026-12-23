import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastMessage } from '../../types';

interface ToastProps {
  message: ToastMessage;
  onClose: () => void;
}

export function Toast({ message, onClose }: ToastProps) {
  const icon =
    message.type === 'success' ? (
      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
    ) : message.type === 'danger' ? (
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
    ) : message.type === 'warning' ? (
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
    ) : (
      <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
    );

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-3 z-50 flex justify-center px-3 pb-[env(safe-area-inset-bottom)] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:justify-end sm:px-0 sm:pb-0 animate-in fade-in slide-in-from-bottom-5 duration-200"
    >
      <div className="pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl border border-slate-800 bg-slate-900 px-3.5 py-3 text-white shadow-2xl sm:w-auto sm:min-w-[20rem] sm:px-4 sm:py-3.5">
        {icon}
        <div className="min-w-0 flex-1 text-xs">
          <h4 className="break-words font-bold leading-snug text-white">{message.title}</h4>
          {message.desc ? (
            <p className="mt-0.5 break-words text-[11px] leading-relaxed text-slate-300">
              {message.desc}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="-mr-1 -mt-0.5 shrink-0 cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          aria-label="Close notification"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}