import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="cms-panel w-full min-w-0 px-4 py-10 text-center sm:px-6 sm:py-12 lg:py-14">
      <div className="mx-auto mb-3.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--cms-accent-soft)] text-[var(--cms-accent)] ring-4 ring-[color-mix(in_srgb,var(--cms-accent-soft)_70%,transparent)] sm:mb-4 sm:h-16 sm:w-16 sm:ring-8">
        {icon}
      </div>
      <h3 className="cms-page-title mx-auto max-w-md justify-self-center text-base sm:text-lg">
        {title}
      </h3>
      <p className="cms-page-desc mx-auto mt-2 max-w-md text-xs leading-relaxed sm:text-sm">
        {description}
      </p>
      {action ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 sm:mt-6">
          {action}
        </div>
      ) : null}
    </div>
  );
}