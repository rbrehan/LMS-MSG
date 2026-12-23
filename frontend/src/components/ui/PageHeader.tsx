import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  eyebrow?: string;
}

export function PageHeader({ title, description, actions, eyebrow }: PageHeaderProps) {
  return (
    <div className="cms-panel w-full min-w-0 px-4 py-3.5 sm:px-6 sm:py-5">
      <div className="cms-toolbar flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="min-w-0 flex-1 space-y-1">
          {eyebrow ? (
            <p className="truncate text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--cms-accent)] sm:text-[11px] sm:tracking-[0.14em]">
              {eyebrow}
            </p>
          ) : null}
          <h2 className="cms-page-title break-words sm:truncate">{title}</h2>
          {description ? (
            <p className="cms-page-desc break-words text-xs sm:text-sm">{description}</p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:shrink-0 sm:justify-end">
            {actions}
          </div>
        ) : null}
      </div>
    </div>
  );
}