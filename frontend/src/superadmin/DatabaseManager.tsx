import React, { useState, useRef } from 'react';
import {
  Database,
  Download,
  Upload,
  Trash2,
  RefreshCw,
  HardDrive,
  FileJson,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  getLocalStorageSize,
  exportFullDatabase,
  importFullDatabase,
  STORAGE_KEYS
} from '../data/localStorageManager';

export const DatabaseManager: React.FC = () => {
  const {
    students,
    setStudents,
    parents,
    setParents,
    classes,
    setClasses,
    pendingFees,
    setPendingFees,
    expenses,
    setExpenses,
    users,
    auditLogs,
    showToast,
    clearAllData,
    resetToDemoData
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmWipeModal, setConfirmWipeModal] = useState(false);

  const storageInfo = getLocalStorageSize();
  const maxEstimatedQuotaKb = 5120; // 5MB standard
  const percentageUsed = Math.min(100, Math.max(0.5, (storageInfo.sizeKb / maxEstimatedQuotaKb) * 100));

  // Export JSON Backup
  const handleExportJSON = () => {
    const jsonStr = exportFullDatabase();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `apex_school_local_db_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Database Exported', 'Full local storage JSON database exported successfully.', 'success');
  };

  // Import JSON Backup
  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      const content = event.target?.result as string;
      const result = importFullDatabase(content);
      if (result.success) {
        showToast('Database Imported', 'Local storage updated from JSON file. Refreshing state...', 'success');
        setTimeout(() => {
          window.location.reload();
        }, 800);
      } else {
        showToast('Import Failed', result.message, 'danger');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Clean individual table
  const handleCleanTable = (tableName: string) => {
    switch (tableName) {
      case 'students':
        setStudents([]);
        localStorage.removeItem(STORAGE_KEYS.STUDENTS);
        break;
      case 'parents':
        setParents([]);
        localStorage.removeItem(STORAGE_KEYS.PARENTS);
        break;
      case 'classes':
        setClasses([]);
        localStorage.removeItem(STORAGE_KEYS.CLASSES);
        break;
      case 'pendingFees':
        setPendingFees([]);
        localStorage.removeItem(STORAGE_KEYS.PENDING_FEES);
        break;
      case 'expenses':
        setExpenses([]);
        localStorage.removeItem(STORAGE_KEYS.EXPENSES);
        break;
    }
    showToast('Table Cleared', `${tableName} records wiped from local storage.`, 'warning');
  };

  const tables = [
    { id: 'students', name: 'Students Directory', count: students.length, color: 'text-blue-600 dark:text-blue-400' },
    { id: 'parents', name: 'Parent / Guardians', count: parents.length, color: 'text-emerald-600 dark:text-emerald-400' },
    { id: 'classes', name: 'Classes & Batches', count: classes.length, color: 'text-indigo-600 dark:text-indigo-400' },
    { id: 'pendingFees', name: 'Pending Fee Vouchers', count: pendingFees.length, color: 'text-amber-600 dark:text-amber-400' },
    { id: 'expenses', name: 'Campus Expenses', count: expenses.length, color: 'text-rose-600 dark:text-rose-400' },
    { id: 'users', name: 'System User Accounts', count: users.length, color: 'text-slate-800 dark:text-white' },
    { id: 'auditLogs', name: 'Audit Security Events', count: auditLogs.length, color: 'text-slate-600 dark:text-slate-300' }
  ];

  return (
    <div className="min-w-0 space-y-4 pb-8 sm:space-y-6 sm:pb-12">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Database className="h-6 w-6 shrink-0 text-amber-500" />
            <h1 className="break-words text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
              Local Database & Backup Suite
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Browser Local Storage management, full database JSON export/import, clean wipes, and table diagnostics.
          </p>
        </div>

        {/* Global actions */}
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap lg:w-auto lg:shrink-0 lg:justify-end">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImportFile}
            accept=".json"
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 sm:w-auto"
          >
            <Upload className="h-4 w-4 shrink-0" />
            <span>Import JSON</span>
          </button>

          <button
            type="button"
            onClick={handleExportJSON}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-600/30 transition-all hover:bg-blue-700 sm:w-auto"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>Export JSON Database</span>
          </button>

          {import.meta.env.DEV && (
            <button
              type="button"
              onClick={() => setConfirmWipeModal(true)}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-rose-600/30 transition-all hover:bg-rose-700 sm:w-auto"
            >
              <Trash2 className="h-4 w-4 shrink-0" />
              <span>Clean Wipe All Data</span>
            </button>
          )}
        </div>
      </div>

      {/* Storage Health Metric Bar */}
      <div className="min-w-0 space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col justify-between gap-1.5 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-2">
            <HardDrive className="h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <h2 className="truncate text-sm font-bold text-slate-900 dark:text-white">
              Local Storage Allocation & Health
            </h2>
          </div>
          <span className="shrink-0 font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
            {storageInfo.sizeKb} KB of ~{maxEstimatedQuotaKb} KB ({percentageUsed.toFixed(2)}%)
          </span>
        </div>

        {/* Progress bar */}
        <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 transition-all duration-500"
            style={{ width: `${Math.max(2, percentageUsed)}%` }}
          />
        </div>

        <div className="flex flex-col justify-between gap-1 pt-1 text-[11px] text-slate-500 dark:text-slate-400 sm:flex-row sm:flex-wrap sm:items-center">
          <span>Storage Engine: HTML5 LocalStorage (Client-Side Persistence)</span>
          <span className="flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> High Speed In-Memory Sync
          </span>
        </div>
      </div>

      {/* Database Tables & Record Controls */}
      <div className="min-w-0 space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Institutional Database Collections
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Inspect record densities and selectively wipe or preserve individual table schemas.
            </p>
          </div>

          {import.meta.env.DEV && (
            <button
              type="button"
              onClick={resetToDemoData}
              className="flex w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 transition-colors hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300 sm:w-auto sm:py-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5 shrink-0" />
              <span>Load Sample Starter Records</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {tables.map(tbl => (
            <div
              key={tbl.id}
              className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4 transition-all hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-800/50 dark:hover:bg-slate-800"
            >
              <div className="min-w-0">
                <span className="block truncate text-xs font-bold text-slate-800 dark:text-white">
                  {tbl.name}
                </span>
                <span className={`text-lg font-extrabold ${tbl.color}`}>
                  {tbl.count}{' '}
                  <span className="text-xs font-medium text-slate-400">records</span>
                </span>
              </div>

              {tbl.id !== 'users' && tbl.id !== 'auditLogs' && (
                <button
                  type="button"
                  onClick={() => handleCleanTable(tbl.id)}
                  disabled={tbl.count === 0}
                  className="shrink-0 cursor-pointer rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-rose-950/50"
                  title={`Clear ${tbl.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* JSON Schema Explorer */}
      <div className="min-w-0 space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col justify-between gap-1 border-b border-slate-100 pb-3 dark:border-slate-800 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <FileJson className="h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Live JSON Schema Inspector
            </h2>
          </div>
          <span className="font-mono text-xs text-slate-400">Real-time Reactive State</span>
        </div>

        <div className="max-h-72 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-3.5 font-mono text-xs text-emerald-400 sm:p-4">
          <pre className="min-w-0">{exportFullDatabase()}</pre>
        </div>
      </div>

      {/* Confirmation Modal for Clean Wipe (dev only) */}
      {import.meta.env.DEV && confirmWipeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs sm:p-4">
          <div className="max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-rose-100 bg-white p-5 shadow-2xl dark:border-rose-950 dark:bg-slate-900 sm:p-6">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
              <AlertTriangle className="h-6 w-6" />
            </div>

            <div className="space-y-2 text-center">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Confirm Complete Database Wipe?
              </h3>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                This will remove all dummy and local data from your browser&apos;s local storage. The system will start with 0 students, 0 fees, and 0 expenses.
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300">
              You can re-populate sample starter records at any time using the &quot;Load Sample Starter Records&quot; button.
            </div>

            <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:items-center sm:gap-3">
              <button
                type="button"
                onClick={() => setConfirmWipeModal(false)}
                className="flex-1 cursor-pointer rounded-xl bg-slate-100 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  clearAllData();
                  setConfirmWipeModal(false);
                }}
                className="flex-1 cursor-pointer rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white shadow-lg shadow-rose-600/30 transition-colors hover:bg-rose-700"
              >
                Yes, Clean Database
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};