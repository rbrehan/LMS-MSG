import React from 'react';
import { Users, GraduationCap, ArrowRight, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ChildrenMappingPage: React.FC = () => {
  const { parents, setCurrentRoute, setSelectedStudentId } = useApp();

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <h2 className="text-base font-bold text-slate-800 dark:text-white sm:text-lg">
          Family & Sibling Clusters
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Mapping family relationships and multiple siblings enrolled under single guardian accounts
        </p>
      </div>

      {parents.length === 0 ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900 sm:p-12">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300">
            <Users className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-white">
            No Family Clusters Found
          </h3>
          <p className="mx-auto max-w-sm text-xs text-slate-500 dark:text-slate-400">
            Guardian records are currently clean. Add students and parents to map sibling relationships.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
          {parents.map((p) => (
            <div
              key={p.id}
              className="min-w-0 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5"
            >
              <div className="flex flex-col gap-2 border-b border-slate-100 pb-3 dark:border-slate-800 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-bold text-slate-800 dark:text-white">
                    {p.name}
                  </h3>
                  <p className="mt-0.5 break-words text-[11px] text-slate-400">
                    {p.phone}
                    {p.address ? ` • ${p.address}` : ''}
                  </p>
                </div>
                <span className="inline-flex w-fit shrink-0 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                  {(p.children || []).length}{' '}
                  {(p.children || []).length > 1 ? 'Children' : 'Child'}
                </span>
              </div>

              <div className="space-y-2">
                {(p.children || []).map((child) => (
                  <button
                    key={child.studentId}
                    type="button"
                    onClick={() => {
                      setSelectedStudentId(child.studentId);
                      setCurrentRoute('students/student-profile');
                    }}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-left transition-colors hover:border-blue-200 hover:bg-blue-50/60 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:bg-slate-800"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <GraduationCap className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-800 dark:text-white">
                          {child.studentName}
                        </p>
                        <p className="truncate text-[10px] text-slate-400">
                          {child.className} - {child.section}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const ParentPaymentHistoryPage: React.FC = () => {
  const { parents } = useApp();

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <h2 className="text-base font-bold text-slate-800 dark:text-white sm:text-lg">
          Guardian Fee Payment History
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Historical fee clearance summaries aggregated by parent accounts
        </p>
      </div>

      {parents.length === 0 ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900 sm:p-12">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-white">
            No Guardian Payment Logs
          </h3>
          <p className="mx-auto max-w-sm text-xs text-slate-500 dark:text-slate-400">
            Fee transactions will automatically compile into guardian ledger overviews here.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase tracking-wider text-slate-400 dark:border-slate-800 dark:bg-slate-950">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3.5">Guardian Name</th>
                  <th className="whitespace-nowrap px-3 py-3.5">Contact</th>
                  <th className="whitespace-nowrap px-3 py-3.5">Wards</th>
                  <th className="whitespace-nowrap px-3 py-3.5">Total Paid</th>
                  <th className="whitespace-nowrap px-3 py-3.5">Pending Balance</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {parents.map((p) => (
                  <tr
                    key={p.id}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="whitespace-nowrap px-4 py-3.5 font-bold text-slate-800 dark:text-white">
                      {p.name}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-slate-600 dark:text-slate-300">
                      {p.phone}
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {(p.children || []).map((c) => (
                          <span
                            key={c.studentId}
                            className="whitespace-nowrap rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            {c.studentName}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 font-bold text-emerald-600 dark:text-emerald-400">
                      ₹{(p.totalPaid || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 font-bold text-rose-600 dark:text-rose-400">
                      ₹{(p.pendingDue || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          (p.pendingDue || 0) === 0
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                        }`}
                      >
                        {(p.pendingDue || 0) === 0 ? 'CLEARED' : 'PARTIAL DUE'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};