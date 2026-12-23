import React, { useState } from 'react';
import { Users, Search, Phone, Mail, MapPin, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ParentDetailsPage: React.FC = () => {
  const { parents, showToast, setCurrentRoute } = useApp();
  const [search, setSearch] = useState('');

  const query = search.trim().toLowerCase();
  const filtered = parents.filter((p) =>
    (p.name || '').toLowerCase().includes(query) ||
    (p.phone || '').includes(search.trim()) ||
    (p.email || '').toLowerCase().includes(query) ||
    (p.children || []).some((c) =>
      (c.studentName || '').toLowerCase().includes(query)
    )
  );

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:p-5">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-slate-800 dark:text-white sm:text-lg">
            Parent & Guardian Details
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Contact information and ward mapping for enrolled families
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            showToast(
              'Add Parent Form',
              'Please navigate to Add Student or Parent Directory to register new guardians.',
              'info'
            )
          }
          className="flex w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/20 transition hover:bg-blue-700 sm:w-auto sm:py-2"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>Add Guardian</span>
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-4">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search parent name, phone, student..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900 sm:p-12">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
            <Users className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-white">
            No Parent Guardians Found
          </h3>
          <p className="mx-auto max-w-sm break-words text-xs text-slate-500 dark:text-slate-400">
            {search
              ? `No guardian records match "${search}". Try another search term.`
              : 'Guardian records are currently clean. Add students or guardians to view listings.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((parent) => {
            const initials =
              (parent.name || 'P')
                .trim()
                .split(/\s+/)
                .map((n) => n[0] || '')
                .slice(0, 2)
                .join('')
                .toUpperCase() || 'P';

            return (
              <article
                key={parent.id}
                className="flex min-w-0 flex-col justify-between space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900 sm:p-5"
              >
                <div className="space-y-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-sm font-bold text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                      {initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-bold text-slate-800 dark:text-white">
                        {parent.name}
                      </h3>
                      <p className="truncate text-[11px] font-medium text-slate-400">
                        {parent.occupation || 'Guardian'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <div className="flex min-w-0 items-center gap-2">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="break-all">{parent.phone || '—'}</span>
                    </div>
                    <div className="flex min-w-0 items-center gap-2">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="break-all">{parent.email || '—'}</span>
                    </div>
                    <div className="flex min-w-0 items-start gap-2">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="break-words">{parent.address || '—'}</span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                  <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Linked Wards / Students
                  </span>
                  <div className="space-y-1.5">
                    {(parent.children || []).length === 0 ? (
                      <p className="rounded-lg bg-slate-50 px-2.5 py-2 text-[11px] text-slate-400 dark:bg-slate-800/60">
                        No linked wards
                      </p>
                    ) : (
                      (parent.children || []).map((child, idx) => (
                        <button
                          key={`${child.studentId || child.studentName}-${idx}`}
                          type="button"
                          onClick={() => setCurrentRoute('students/student-list')}
                          className="flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-lg bg-slate-50 p-2 text-left text-xs transition hover:bg-blue-50 dark:bg-slate-800/70 dark:hover:bg-blue-950/50"
                        >
                          <span className="truncate font-bold text-slate-700 dark:text-slate-200">
                            {child.studentName}
                          </span>
                          <span className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                            {child.className}-{child.section}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};