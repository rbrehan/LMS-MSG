import React, { useState } from 'react';
import {
  ShieldCheck,
  Users,
  Database,
  Lock,
  Unlock,
  KeyRound,
  Building2,
  Sliders,
  Download,
  Trash2,
  RefreshCw,
  Zap,
  Activity,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  UserCheck,
  Server,
  Layers,
  GraduationCap,
  CreditCard,
  School,
  Calendar,
  ArrowLeft,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getLocalStorageSize, exportFullDatabase } from '../data/localStorageManager';

export const SuperAdminDashboard: React.FC = () => {
  const {
    setCurrentRoute,
    activeUserRole,
    setActiveUserRole,
    institutionConfig,
    students,
    classes,
    parents,
    pendingFees,
    expenses,
    auditLogs,
    users,
    showToast,
    resetToDemoData,
    clearAllData,
    maintenanceMode,
    updateMaintenanceMode,
  } = useApp();

  const [confirmCleanModal, setConfirmCleanModal] = useState(false);

  const storageInfo = getLocalStorageSize();

  const handleToggleMaintenance = async () => {
    const nextState = !maintenanceMode;
    try {
      await updateMaintenanceMode(nextState);
      showToast(
        nextState ? 'Maintenance Mode Engaged' : 'System Live for All Users',
        nextState
          ? 'Standard users and parents will see maintenance notice.'
          : 'All users can access standard portals normally.',
        nextState ? 'warning' : 'success'
      );
    } catch (err: unknown) {
      showToast(
        'Maintenance update failed',
        err instanceof Error ? err.message : 'Could not update account settings.',
        'danger'
      );
    }
  };

  const handleDownloadBackup = () => {
    const jsonStr = exportFullDatabase();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `apex_school_master_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(
      'Database Backup Exported',
      'Full JSON database file has been saved to your downloads.',
      'success'
    );
  };

  const handleCleanWipe = () => {
    clearAllData();
    setConfirmCleanModal(false);
  };

  const superAdminModules = [
    {
      title: 'Omni-Access Master Hub',
      desc: 'All 11 system domains, 35+ administrative endpoints & complete operational launchpad',
      icon: Layers,
      route: 'superadmin/master-access',
      color: 'from-amber-600 to-indigo-700',
      badge: 'ALL-ACCESS ROOT',
    },
    {
      title: 'User & Role Control',
      desc: 'Govern all 7 user roles, credentials, permissions, and session impersonation',
      icon: Users,
      route: 'superadmin/users-roles',
      color: 'from-blue-600 to-indigo-600',
      badge: `${users.length} Accounts`,
    },
    {
      title: 'Institution Master Setup',
      desc: 'School profile, multiple branches, affiliation numbers, and academic sessions',
      icon: Building2,
      route: 'superadmin/institution-setup',
      color: 'from-emerald-600 to-teal-700',
      badge: `${institutionConfig.branches.length} Campuses`,
    },
    {
      title: 'Global Permission Matrix',
      desc: 'Granular view/edit/delete/export permissions per module across every role',
      icon: Sliders,
      route: 'superadmin/permissions',
      color: 'from-purple-600 to-violet-800',
      badge: 'RBAC Active',
    },
    {
      title: 'Local Database & Backups',
      desc: 'Full JSON backup export, JSON restore import, storage manager, and clean wipe',
      icon: Database,
      route: 'superadmin/database-manager',
      color: 'from-amber-500 to-orange-600',
      badge: `${storageInfo.sizeKb} KB Stored`,
    },
    {
      title: 'Security & Audit Logs',
      desc: 'Real-time chronological audit trail of all staff logins, fees, and mutations',
      icon: ShieldCheck,
      route: 'superadmin/audit-logs',
      color: 'from-slate-700 to-slate-900',
      badge: `${auditLogs.length} Events`,
    },
    {
      title: 'System Health & Diagnostics',
      desc: 'Storage breakdown, quota diagnostics, cache purger, and schema integrity',
      icon: Activity,
      route: 'superadmin/system-health',
      color: 'from-sky-600 to-cyan-700',
      badge: 'Optimal (100%)',
    },
  ];

  return (
    <div className="min-w-0 space-y-4 pb-8 sm:space-y-6 sm:pb-12">
      {/* Super Admin Golden Header Banner */}
      <div className="relative min-w-0 overflow-hidden rounded-3xl border border-indigo-900/60 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 p-5 text-white shadow-xl shadow-slate-950/20 sm:p-8">
        <div className="pointer-events-none absolute right-0 top-0 h-96 w-96 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-10 -left-10 h-80 w-80 rounded-full bg-blue-500/15 blur-2xl" />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-2.5">
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-amber-400/40 bg-amber-500/20 px-3.5 py-1 text-[11px] font-bold tracking-wide text-amber-300 sm:text-xs">
              <ShieldCheck className="h-4 w-4 shrink-0 text-amber-400" />
              <span className="truncate">SUPER ADMIN ROOT ACCESS • UNRESTRICTED GOVERNANCE</span>
            </div>
            <h1 className="flex items-center gap-3 break-words text-xl font-extrabold tracking-tight text-white sm:text-3xl">
              <span>Super Administrator Command Center</span>
            </h1>
            <p className="max-w-2xl text-xs font-normal leading-relaxed text-slate-300 sm:text-sm">
              Full unhindered control over institution configuration, local storage persistence, role permissions, live user accounts, and direct module overrides.
            </p>
          </div>

          {/* Quick Root Operations */}
          <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:flex-wrap lg:w-auto lg:shrink-0 lg:justify-end">
            <button
              type="button"
              onClick={() => setCurrentRoute('dashboard')}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-200 shadow-lg transition-all hover:bg-slate-700 hover:text-white sm:w-auto"
            >
              <ArrowLeft className="h-4 w-4 shrink-0 text-slate-400" />
              <span>Exit to School Portal</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadBackup}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/30 transition-all hover:bg-indigo-700 sm:w-auto"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>Export JSON Backup</span>
            </button>

            <button
              type="button"
              onClick={() => setCurrentRoute('superadmin/database-manager')}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-600/30 transition-all hover:bg-emerald-700 sm:w-auto"
            >
              <Database className="h-4 w-4 shrink-0" />
              <span>Database Manager</span>
            </button>

            {import.meta.env.DEV && (
              <button
                type="button"
                onClick={() => setConfirmCleanModal(true)}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-600/90 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-rose-600/30 transition-all hover:bg-rose-600 sm:w-auto"
              >
                <Trash2 className="h-4 w-4 shrink-0" />
                <span>Clean Local Wipe</span>
              </button>
            )}
          </div>
        </div>

        {/* Live System Status Subbar */}
        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-800/80 pt-5 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-emerald-400" />
            <div className="min-w-0">
              <span className="block text-[11px] text-slate-400">Database State</span>
              <span className="block truncate font-bold text-slate-100">Local Storage Active</span>
            </div>
          </div>
          <div className="min-w-0">
            <span className="block text-[11px] text-slate-400">Storage Footprint</span>
            <span className="block truncate font-bold text-amber-300">
              {storageInfo.sizeKb} KB ({storageInfo.itemsCount} Keys)
            </span>
          </div>
          <div className="min-w-0">
            <span className="block text-[11px] text-slate-400">Active Institution</span>
            <span className="block truncate font-bold text-slate-100">
              {institutionConfig.schoolName}
            </span>
          </div>
          <div className="min-w-0">
            <span className="block text-[11px] text-slate-400">Maintenance Mode</span>
            <span
              className={`block truncate font-bold ${
                maintenanceMode ? 'text-amber-400' : 'text-emerald-400'
              }`}
            >
              {maintenanceMode ? 'Locked (Maintenance)' : 'Online & Open'}
            </span>
          </div>
        </div>
      </div>

      {/* Role Impersonation / Test Role Simulator */}
      <div className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Live Role Switching & Impersonation Simulator
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Instantly simulate what other campus roles experience while retaining instant Super Admin switch-back privileges.
            </p>
          </div>
          <span className="inline-flex w-fit shrink-0 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300">
            Current Active Role: <span className="ml-1 uppercase">{activeUserRole}</span>
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7">
          {(
            [
              { role: 'superadmin', label: 'Super Admin', desc: 'Root Master', color: 'border-amber-500 bg-amber-50/50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200' },
              { role: 'principal', label: 'Principal', desc: 'Academic Admin', color: 'border-blue-400 bg-blue-50/50 text-blue-900 dark:bg-blue-950/40 dark:text-blue-200' },
              { role: 'accountant', label: 'Accountant', desc: 'Finance Officer', color: 'border-emerald-400 bg-emerald-50/50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200' },
              { role: 'teacher', label: 'Teacher', desc: 'Faculty Staff', color: 'border-purple-400 bg-purple-50/50 text-purple-900 dark:bg-purple-950/40 dark:text-purple-200' },
              { role: 'admin', label: 'School Admin', desc: 'Operations', color: 'border-indigo-400 bg-indigo-50/50 text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200' },
              { role: 'parent', label: 'Parent', desc: 'Guardian App', color: 'border-pink-400 bg-pink-50/50 text-pink-900 dark:bg-pink-950/40 dark:text-pink-200' },
              { role: 'student', label: 'Student', desc: 'Learner Portal', color: 'border-cyan-400 bg-cyan-50/50 text-cyan-900 dark:bg-cyan-950/40 dark:text-cyan-200' },
            ] as const
          ).map(item => {
            const isSelected = activeUserRole === item.role;
            return (
              <button
                key={item.role}
                type="button"
                onClick={() => {
                  setActiveUserRole(item.role);
                  showToast(
                    `Role Switched to ${item.label}`,
                    `Now simulating ${item.desc} permissions.`,
                    'info'
                  );
                }}
                className={`min-w-0 cursor-pointer rounded-xl border p-3 text-left transition-all ${
                  isSelected
                    ? `${item.color} font-bold shadow-xs ring-2 ring-blue-500`
                    : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:border-slate-300 hover:bg-slate-100/70 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <span className="block truncate text-xs font-bold leading-tight">{item.label}</span>
                <span className="mt-0.5 block truncate text-[10px] text-slate-500 dark:text-slate-400">
                  {item.desc}
                </span>
                {isSelected && (
                  <span className="mt-1.5 inline-flex items-center gap-1 text-[9px] font-extrabold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-3 w-3 shrink-0" /> Active
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Super Admin Master Hub Grid */}
      <div className="min-w-0">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Super Admin Governance Suite
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Dedicated management consoles exclusive to Super Administrators
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
          {superAdminModules.map(mod => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.route}
                onClick={() => setCurrentRoute(mod.route)}
                className="group flex min-w-0 cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="min-w-0">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${mod.color} text-white shadow-md transition-transform group-hover:scale-110`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="shrink-0 whitespace-nowrap rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      {mod.badge}
                    </span>
                  </div>

                  <h3 className="break-words text-sm font-bold text-slate-900 transition-colors group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
                    {mod.title}
                  </h3>
                  <p className="mt-1 break-words text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {mod.desc}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-bold text-blue-600 transition-transform group-hover:translate-x-1 dark:border-slate-800 dark:text-blue-400">
                  <span>Open Console</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Direct Global Module Access Matrix */}
      <div className="min-w-0 space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Direct Module Access & Admin Override Hub
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Super Administrator has direct unrestricted bypass access to every operational module in the institution.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {[
            { label: 'Student Admissions', route: 'students/student-list', icon: GraduationCap, count: `${students.length} Records` },
            { label: 'Parent Directory', route: 'parents/parent-list', icon: Users, count: `${parents.length} Guardians` },
            { label: 'Classes & Batches', route: 'classes/class-list', icon: School, count: `${classes.length} Classes` },
            { label: 'Fee Collection POS', route: 'fees/fee-collection', icon: CreditCard, count: `${pendingFees.length} Pending` },
            { label: 'Daily Attendance', route: 'attendance/daily-attendance', icon: Calendar, count: 'Live Register' },
            { label: 'Campus Expenses', route: 'expenses/expense-list', icon: Server, count: `${expenses.length} Logged` },
            { label: 'Timetable Matrix', route: 'classes/timetable', icon: Calendar, count: 'Master Slots' },
            { label: 'Staff Directory', route: 'classes/teacher-assignment', icon: UserCheck, count: 'Faculty' },
            { label: 'General Settings', route: 'settings/general', icon: Sliders, count: 'Config' },
          ].map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => setCurrentRoute(item.route)}
                className="group min-w-0 cursor-pointer rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 text-left transition-all hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-indigo-500 dark:hover:bg-indigo-950/30"
              >
                <Icon className="mb-2 h-5 w-5 text-slate-700 transition-colors group-hover:text-indigo-600 dark:text-slate-300 dark:group-hover:text-indigo-400" />
                <span className="block break-words text-xs font-bold leading-tight text-slate-800 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                  {item.label}
                </span>
                <span className="mt-1 block truncate text-[10px] font-medium text-slate-400">
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Emergency Control & System Maintenance Box */}
      <div className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-4 text-white shadow-md sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 shrink-0 text-amber-400" />
              <h3 className="text-base font-bold text-white">
                Emergency Maintenance & System Lock
              </h3>
            </div>
            <p className="max-w-xl text-xs text-slate-400">
              Lock student/parent portal access during fiscal audits, database migrations, or fee structure re-configurations. Super Admins retain full access.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:flex-wrap lg:w-auto lg:shrink-0">
            <button
              type="button"
              onClick={handleToggleMaintenance}
              className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all sm:w-auto ${
                maintenanceMode
                  ? 'bg-amber-500 font-extrabold text-slate-950 hover:bg-amber-600'
                  : 'border border-slate-700 bg-slate-800 text-white hover:bg-slate-700'
              }`}
            >
              {maintenanceMode ? <Lock className="h-4 w-4 shrink-0" /> : <Unlock className="h-4 w-4 shrink-0" />}
              <span>{maintenanceMode ? 'Maintenance Mode ACTIVE' : 'Enable Maintenance Lock'}</span>
            </button>

            {import.meta.env.DEV && (
              <button
                type="button"
                onClick={resetToDemoData}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-200 transition-colors hover:bg-slate-700 hover:text-white sm:w-auto"
                title="Populate Starter Data"
              >
                <RefreshCw className="h-4 w-4 shrink-0" />
                <span>Load Starter Data</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Modal for Clean Wipe (dev only) */}
      {import.meta.env.DEV && confirmCleanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs sm:p-4">
          <div className="max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-rose-100 bg-white p-5 shadow-2xl dark:border-rose-950 dark:bg-slate-900 sm:p-6">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
              <AlertTriangle className="h-6 w-6" />
            </div>

            <div className="space-y-2 text-center">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Clean Wipe Local Database?
              </h3>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                This will remove all student records, fee receipts, parent accounts, and expenses from your browser&apos;s local storage and start with a fresh clean empty database.
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300">
              Tip: You can re-populate sample starter records at any time using the &quot;Load Starter Data&quot; button.
            </div>

            <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:items-center sm:gap-3">
              <button
                type="button"
                onClick={() => setConfirmCleanModal(false)}
                className="flex-1 cursor-pointer rounded-xl bg-slate-100 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCleanWipe}
                className="flex-1 cursor-pointer rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white shadow-lg shadow-rose-600/30 transition-colors hover:bg-rose-700"
              >
                Yes, Clean Wipe
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};