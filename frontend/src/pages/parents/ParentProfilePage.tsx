import React from 'react';
import { Users, Phone, Mail } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ParentProfilePage: React.FC = () => {
  const { parents, setCurrentRoute, setSelectedStudentId } = useApp();
  const parent = parents[0] || null;

  if (!parent) {
    return (
      <div className="mx-auto max-w-lg min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-center dark:border-slate-800 dark:bg-slate-900 sm:p-12">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300">
          <Users className="h-7 w-7" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-800 dark:text-white">
            No Parent Profile Found
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Guardian records are currently clean. You can add a student or guardian to generate detailed profiles.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCurrentRoute('students/add-student')}
          className="w-full cursor-pointer rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/20 transition hover:bg-blue-700 sm:w-auto sm:py-2"
        >
          Add New Student & Guardian
        </button>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:gap-6 sm:p-6 md:flex-row md:items-center">
        <div className="flex min-w-0 items-start gap-3.5 sm:items-center sm:gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-lg font-bold text-white shadow-md shadow-blue-500/20 sm:h-16 sm:w-16 sm:text-xl">
            {(parent.name || 'P')
              .split(' ')
              .map((n) => n[0] || '')
              .join('')
              .slice(0, 2)}
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold text-slate-800 dark:text-white sm:text-xl">
              {parent.name}
            </h2>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {parent.occupation || 'Guardian'} • Registered Guardian
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1.5 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <Phone className="h-3.5 w-3.5 shrink-0" />
                {parent.phone || '—'}
              </span>
              <span className="inline-flex min-w-0 items-center gap-1 break-all">
                <Mail className="h-3.5 w-3.5 shrink-0" />
                {parent.email || '—'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 sm:space-y-6 lg:col-span-2">
          {/* Linked Children Card */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:space-y-4 sm:p-5">
            <h3 className="border-b border-slate-100 pb-2 text-sm font-bold text-slate-800 dark:border-slate-800 dark:text-white">
              Enrolled Children / Wards
            </h3>

            {(parent.children || []).length === 0 ? (
              <p className="py-3 text-xs text-slate-400">No children mapped yet.</p>
            ) : (
              parent.children.map((child) => (
                <div
                  key={child.studentId}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50 sm:flex-row sm:items-center sm:justify-between sm:p-4"
                >
                  <div className="min-w-0">
                    <h4 className="truncate text-sm font-bold text-slate-800 dark:text-white">
                      {child.studentName}
                    </h4>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {child.className} - {child.section} • Roll #05
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStudentId(child.studentId);
                      setCurrentRoute('students/student-profile');
                    }}
                    className="w-full shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-blue-600 transition hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-900 dark:text-blue-400 dark:hover:bg-slate-800 sm:w-auto sm:py-1.5"
                  >
                    View Dossier
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Financial Summary */}
        <div className="min-w-0 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:space-y-4 sm:p-5">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white">
            Fee Ledger Summary
          </h3>
          <div className="space-y-1 rounded-xl bg-emerald-50 p-4 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
            <span className="block text-xs font-medium text-slate-600 dark:text-emerald-300/80">
              Total Paid Till Date
            </span>
            <span className="block truncate text-xl font-bold">
              ₹{(parent.totalPaid || 0).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="space-y-1 rounded-xl bg-rose-50 p-4 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
            <span className="block text-xs font-medium text-rose-600 dark:text-rose-300/80">
              Current Pending Dues
            </span>
            <span className="block truncate text-xl font-bold">
              ₹{(parent.pendingDue || 0).toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};