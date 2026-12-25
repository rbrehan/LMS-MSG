import React, { useMemo, useState } from 'react';
import { Users, Search, MapPin, Phone, Mail, GraduationCap } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { EmptyState, PageHeader } from '../../components/ui';

const PARENTS_PAGE_SIZE = 10;

export const ParentsListPage: React.FC = () => {
  const { parents, setCurrentRoute } = useApp();
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('All');
  const [page, setPage] = useState(1);

  React.useEffect(() => {
    const handler = (event: Event) => {
      const customEvent = event as CustomEvent<{ parentId: string }>;
      const parentId = customEvent.detail?.parentId;

      if (!parentId) return;

      window.sessionStorage.setItem('cms_feedback_parent_id', parentId);
      setCurrentRoute('parents/parent-feedback');
    };

    window.addEventListener('cms:open-parent-feedback', handler);

    return () => {
      window.removeEventListener('cms:open-parent-feedback', handler);
    };
  }, [setCurrentRoute]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return parents.filter((parent) => {
      const children = parent.children || [];

      const matchesClass =
        classFilter === 'All' ||
        children.some(
          (child) =>
            (child.className || '').trim().toLowerCase() ===
            classFilter.toLowerCase(),
        );

      if (!matchesClass) return false;

      if (!query) return true;

      return (
        (parent.name || '').toLowerCase().includes(query) ||
        (parent.phone || '').toLowerCase().includes(query) ||
        (parent.email || '').toLowerCase().includes(query) ||
        (parent.occupation || '').toLowerCase().includes(query) ||
        (parent.address || '').toLowerCase().includes(query) ||
        children.some(
          (child) =>
            (child.studentName || '').toLowerCase().includes(query) ||
            (child.className || '').toLowerCase().includes(query) ||
            (child.section || '').toLowerCase().includes(query),
        )
      );
    });
  }, [parents, search, classFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PARENTS_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const paginatedParents = useMemo(() => {
    const start = (safePage - 1) * PARENTS_PAGE_SIZE;
    return filtered.slice(start, start + PARENTS_PAGE_SIZE);
  }, [filtered, safePage]);

  const getInitials = (name: string) => {
    return (
      name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase() || 'P'
    );
  };

  const renderPagination = () => {
    if (filtered.length === 0) return null;

    const start = (safePage - 1) * PARENTS_PAGE_SIZE + 1;
    const end = Math.min(safePage * PARENTS_PAGE_SIZE, filtered.length);

    return (
      <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <span>
          Showing <span className="font-bold text-slate-700 dark:text-slate-200">{start}–{end}</span> of{' '}
          <span className="font-bold text-slate-700 dark:text-slate-200">{filtered.length}</span> guardians
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Prev
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => setPage(num)}
              className={`cursor-pointer rounded-lg px-2.5 py-1.5 font-bold ${
                num === safePage
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Next
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Parents & Guardians"
        description="Manage and view all registered parents, guardians and their linked students."
      />

      {/* Search, Filter and Summary */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          {/* Search */}
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center md:flex-1">
            <div className="relative w-full min-w-0 sm:max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search guardian, phone, email, child..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none transition-all focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          {/* Total Count */}
          <div className="flex shrink-0 items-center gap-2.5 text-sm text-slate-500">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400">Total Guardians</p>
              <p className="font-bold text-slate-800 dark:text-white">
                {filtered.length} of {parents.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="h-7 w-7" />}
          title={
            parents.length === 0
              ? 'No parents or guardians found'
              : 'No matching guardians found'
          }
          description={
            parents.length === 0
              ? 'Parent records will appear here after registration or when linked to students.'
              : 'Try searching with another guardian name, phone number, email, student name or changing the class filter.'
          }
        />
      ) : (
        <>
          {/* Desktop / Tablet Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
                  <tr className="font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="w-16 whitespace-nowrap px-5 py-4 text-center">
                      Sr. No.
                    </th>
                    <th className="min-w-[190px] whitespace-nowrap px-4 py-4">
                      Guardian Name
                    </th>
                    <th className="min-w-[190px] whitespace-nowrap px-4 py-4">
                      Phone & Email
                    </th>
                    <th className="min-w-[200px] whitespace-nowrap px-4 py-4">
                      Children / Wards
                    </th>
                    <th className="min-w-[130px] whitespace-nowrap px-4 py-4">
                      Occupation
                    </th>
                    <th className="min-w-[180px] whitespace-nowrap px-4 py-4">
                      Location
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {paginatedParents.map((parent, index) => {
                    const serial = (safePage - 1) * PARENTS_PAGE_SIZE + index + 1;
                    return (
                      <tr
                        key={parent.id}
                        className="transition-colors hover:bg-blue-50/40 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-5 py-4 text-center">
                          <span className="font-semibold text-slate-500 dark:text-slate-400">
                            {serial}
                          </span>
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-sm font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                              {getInitials(parent.name || '')}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-slate-800 dark:text-white">
                                {parent.name || 'Not provided'}
                              </p>
                              {/* <button
                                type="button"
                                onClick={() => {
                                  window.dispatchEvent(
                                    new CustomEvent('cms:open-parent-feedback', {
                                      detail: { parentId: parent.id },
                                    }),
                                  );
                                }}
                                className="mt-1 text-xs font-semibold text-blue-600 hover:text-blue-800"
                              >
                                View Feedback
                              </button> */}
                              <p className="mt-0.5 text-[11px] text-slate-400">
                                Guardian
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                              <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              <span className="whitespace-nowrap font-semibold">
                                {parent.phone || 'Not provided'}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-slate-400">
                              <Mail className="h-3.5 w-3.5 shrink-0" />
                              <span className="break-all">
                                {parent.email || 'Not provided'}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex flex-wrap gap-1.5">
                            {(parent.children || []).length > 0 ? (
                              parent.children.map((child) => (
                                <span
                                  key={child.studentId}
                                  className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                                >
                                  <GraduationCap className="h-3 w-3 shrink-0" />
                                  {child.studentName}
                                  <span className="text-blue-400">
                                    ({child.className || 'N/A'})
                                  </span>
                                </span>
                              ))
                            ) : (
                              <span className="italic text-slate-400">
                                No children linked
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <span className="font-medium text-slate-600 dark:text-slate-300">
                            {parent.occupation || 'Not provided'}
                          </span>
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span className="break-words leading-relaxed">
                              {parent.address || 'Not provided'}
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {renderPagination()}
          </div>

          {/* Mobile / Small Tablet Cards */}
          <div className="space-y-3 sm:space-y-4 lg:hidden">
            {paginatedParents.map((parent, index) => {
              const serial = (safePage - 1) * PARENTS_PAGE_SIZE + index + 1;
              return (
                <div
                  key={parent.id}
                  className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  {/* Guardian Header */}
                  <div className="flex items-center gap-3 border-b border-slate-100 p-4 dark:border-slate-800">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                      {getInitials(parent.name || '')}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-bold text-slate-800 dark:text-white">
                        {parent.name || 'Not provided'}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-400">
                        Guardian #{serial}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                      #{serial}
                    </span>
                  </div>

                  {/* Guardian Details */}
                  <div className="space-y-3.5 p-4">
                    <div className="flex items-start gap-3">
                      <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      <div className="min-w-0">
                        <p className="mb-0.5 text-[11px] font-medium text-slate-400">
                          Phone
                        </p>
                        <p className="break-all text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {parent.phone || 'Not provided'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      <div className="min-w-0">
                        <p className="mb-0.5 text-[11px] font-medium text-slate-400">
                          Email
                        </p>
                        <p className="break-all text-xs text-slate-700 dark:text-slate-200">
                          {parent.email || 'Not provided'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      <div className="min-w-0 flex-1">
                        <p className="mb-1.5 text-[11px] font-medium text-slate-400">
                          Children / Wards
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {(parent.children || []).length > 0 ? (
                            parent.children.map((child) => (
                              <span
                                key={child.studentId}
                                className="rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                              >
                                {child.studentName} ({child.className || 'N/A'})
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-slate-400">
                              No children linked
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Users className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      <div className="min-w-0">
                        <p className="mb-0.5 text-[11px] font-medium text-slate-400">
                          Occupation
                        </p>
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {parent.occupation || 'Not provided'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      <div className="min-w-0">
                        <p className="mb-0.5 text-[11px] font-medium text-slate-400">
                          Location
                        </p>
                        <p className="break-words text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                          {parent.address || 'Not provided'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
              {renderPagination()}
            </div>
          </div>
        </>
      )}
    </div>
  );
};