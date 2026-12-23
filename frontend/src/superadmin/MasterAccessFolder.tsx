import React, { useState } from 'react';
import {
  ShieldCheck,
  Users,
  GraduationCap,
  School,
  CreditCard,
  CalendarCheck,
  Wallet,
  Settings,
  Database,
  Activity,
  CheckCircle2,
  Download,
  Building2,
  ArrowRight,
  Zap,
  Search,
  ArrowLeft,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { exportFullDatabase, getLocalStorageSize } from '../data/localStorageManager';

interface DomainSection {
  id: string;
  title: string;
  category: 'Super Admin Core' | 'Academic Operations' | 'Financial & Admin' | 'System & Reports';
  description: string;
  icon: React.ElementType;
  iconColor: string;
  bgColor: string;
  badge: string;
  statsLabel: string;
  statsValue: string | number;
  routes: {
    label: string;
    route: string;
    description: string;
    isPrimary?: boolean;
  }[];
}

export const MasterAccessFolder: React.FC = () => {
  const {
    setCurrentRoute,
    students,
    classes,
    parents,
    expenses,
    users,
    institutionConfig,
    stats,
    showToast,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const storageInfo = getLocalStorageSize();

  const handleDownloadBackup = () => {
    const jsonStr = exportFullDatabase();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `superadmin_omni_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Omni Backup Exported', 'Full JSON database export downloaded successfully.', 'success');
  };

  const domainSections: DomainSection[] = [
    {
      id: 'sa-root',
      title: 'Super Admin Root Governance',
      category: 'Super Admin Core',
      description: 'Master architecture, user credentials, database storage management, security audit logs, and global permissions.',
      icon: ShieldCheck,
      iconColor: 'text-amber-400',
      bgColor: 'bg-amber-500/10 border-amber-500/20',
      badge: 'ROOT 100% ACCESS',
      statsLabel: 'System Accounts',
      statsValue: `${users.length} Active Users`,
      routes: [
        { label: 'Super Admin Command Center', route: 'superadmin/dashboard', description: 'Central KPI metrics, quick actions & system overview', isPrimary: true },
        { label: 'User & Role Control', route: 'superadmin/users-roles', description: 'Manage passwords, role privileges & new staff' },
        { label: 'Institution Master Setup', route: 'superadmin/institution-setup', description: 'School profile, branches, affiliations & sessions' },
        { label: 'Global Permission Matrix', route: 'superadmin/permissions', description: 'Granular RBAC view/create/edit/delete matrix' },
        { label: 'Local DB & Backups', route: 'superadmin/database-manager', description: 'JSON backup export, import, storage manager & wipe' },
        { label: 'Security & Audit Logs', route: 'superadmin/audit-logs', description: 'Chronological activity & authorization audit trail' },
        { label: 'System Health & Diagnostics', route: 'superadmin/system-health', description: 'Storage quota, cache integrity & system metrics' },
      ],
    },
    {
      id: 'students-domain',
      title: 'Student Admissions & Lifecycle',
      category: 'Academic Operations',
      description: 'Complete student registry, new admission wizard, 360-degree student profiles, parent link, and document archive.',
      icon: GraduationCap,
      iconColor: 'text-blue-500',
      bgColor: 'bg-blue-500/10 border-blue-500/20',
      badge: 'STUDENT REGISTRY',
      statsLabel: 'Enrolled Students',
      statsValue: `${students.length} Records`,
      routes: [
        { label: 'Student Directory', route: 'students/student-list', description: 'Master directory with filter, search & quick actions', isPrimary: true },
        { label: 'Add New Student', route: 'students/add-student', description: 'Multi-step admission onboarding wizard', isPrimary: true },
        { label: 'Student Profile 360°', route: 'students/student-profile', description: 'Academic, financial, attendance & parent profile' },
        { label: 'Parent Details', route: 'students/parent-details', description: 'Guardian contacts, profession & residential address' },
        { label: 'Document Locker', route: 'students/documents', description: 'Birth certificates, transfer certs & ID proofs' },
        { label: 'Student History', route: 'students/student-history', description: 'Past grades, promotions & conduct timeline' },
      ],
    },
    {
      id: 'parents-domain',
      title: 'Parents & Family Network',
      category: 'Academic Operations',
      description: 'Parent registry, guardian credentials, multi-child mapping, and parent payment history.',
      icon: Users,
      iconColor: 'text-indigo-500',
      bgColor: 'bg-indigo-500/10 border-indigo-500/20',
      badge: 'FAMILY HUB',
      statsLabel: 'Registered Parents',
      statsValue: `${parents.length} Parents`,
      routes: [
        { label: 'Parent List', route: 'parents/parent-list', description: 'Directory of all enrolled student guardians', isPrimary: true },
      ],
    },
    {
      id: 'classes-domain',
      title: 'Classes, Batches & Master Timetable',
      category: 'Academic Operations',
      description: 'Class divisions, batch creation, curriculum subjects, faculty assignment, and weekly master timetables.',
      icon: School,
      iconColor: 'text-emerald-500',
      bgColor: 'bg-emerald-500/10 border-emerald-500/20',
      badge: 'CURRICULUM & TIMETABLE',
      statsLabel: 'Active Classes',
      statsValue: `${classes.length} Classes`,
      routes: [
        { label: 'Class List', route: 'classes/class-list', description: 'Class overview, section capacities & teachers', isPrimary: true },
        { label: 'Batch Management', route: 'classes/batch-management', description: 'Academic cohorts, sections & promotion batches' },
        { label: 'Subject Directory', route: 'classes/subjects', description: 'Curriculum subjects, codes & theory/practical tags' },
        { label: 'Teacher Assignment', route: 'classes/teacher-assignment', description: 'Assign class teachers and subject educators' },
        { label: 'Master Timetable', route: 'classes/timetable', description: 'Weekly schedule planner & room allocation' },
      ],
    },
    {
      id: 'fees-domain',
      title: 'Fees, Billing & POS Financial Engine',
      category: 'Financial & Admin',
      description: 'Fee structures, POS collection desk, overdue defaulter manager, partial installment plans, and printed receipts.',
      icon: CreditCard,
      iconColor: 'text-teal-500',
      bgColor: 'bg-teal-500/10 border-teal-500/20',
      badge: 'FINANCIAL POS',
      statsLabel: 'Total Collected',
      statsValue: `₹${stats.totalFeeCollection.toLocaleString('en-IN')}`,
      routes: [
        { label: 'Fee Structure', route: 'fees/fee-structure', description: 'Add and manage academic fee heads', isPrimary: true },
        { label: 'Student Fee Ledgers', route: 'fees/student-fees', description: 'Individual dues, discounts & balances' },
        { label: 'Fee Collection POS', route: 'fees/fee-collection', description: 'Instant fee collection terminal with receipt print' },
        { label: 'Pending & Partial', route: 'fees/pending-fees', description: 'Outstanding and partial payment list' },
        { label: 'Payment History & Receipts', route: 'fees/payment-history', description: 'Transactions and receipts in one place' },
      ],
    },
    {
      id: 'attendance-domain',
      title: 'Attendance & Biometrics Tracking',
      category: 'Academic Operations',
      description: 'Daily class attendance roll-call, individual student attendance history, and monthly attendance reporting.',
      icon: CalendarCheck,
      iconColor: 'text-cyan-500',
      bgColor: 'bg-cyan-500/10 border-cyan-500/20',
      badge: 'DAILY ROLL CALL',
      statsLabel: 'Today Attendance',
      statsValue: `${stats.todayAttendanceRate}% Avg`,
      routes: [
        { label: 'Daily Attendance', route: 'attendance/daily-attendance', description: 'Quick section roll call with Present/Absent/Late', isPrimary: true },
        { label: 'Student Attendance Profile', route: 'attendance/student-attendance', description: 'Individual student monthly attendance calendar' },
        { label: 'Batch Attendance', route: 'attendance/batch-attendance', description: 'Batch-wise daily logs and faculty records' },
        { label: 'Attendance Reports', route: 'attendance/attendance-reports', description: 'Monthly summaries, defaulter lists & analytics' },
      ],
    },
    {
      id: 'expenses-domain',
      title: 'Institutional Expenses & Accounts',
      category: 'Financial & Admin',
      description: 'Operational expense ledger, category management, vendor disbursements, and income vs expense summaries.',
      icon: Wallet,
      iconColor: 'text-rose-500',
      bgColor: 'bg-rose-500/10 border-rose-500/20',
      badge: 'ACCOUNTS & EXPENSES',
      statsLabel: 'Total Expenses',
      statsValue: `${expenses.length} Records`,
      routes: [
        { label: 'Expense Entry', route: 'expenses/expense-entry', description: 'Record vouchers, utility bills & maintenance costs', isPrimary: true },
      ],
    },
    {
      id: 'settings-domain',
      title: 'System Settings & Infrastructure',
      category: 'System & Reports',
      description: 'General system settings, fee rules, academic year configuration, and backup restoration.',
      icon: Settings,
      iconColor: 'text-slate-500',
      bgColor: 'bg-slate-500/10 border-slate-500/20',
      badge: 'CONFIGURATION',
      statsLabel: 'Academic Year',
      statsValue: institutionConfig.academicYear,
      routes: [
        { label: 'Profile', route: 'settings/profile', description: 'Administrator identity', isPrimary: true },
        { label: 'Users & Roles', route: 'settings/users-roles', description: 'Administrative staff logins and assignments' },
        { label: 'Backup & Restore', route: 'settings/backup-restore', description: 'Local storage database snapshot & recovery' },
      ],
    },
  ];

  const query = searchQuery.trim().toLowerCase();
  const filteredDomains = domainSections.filter(domain => {
    const matchesCategory = selectedCategory === 'All' || domain.category === selectedCategory;
    const matchesSearch =
      !query ||
      domain.title.toLowerCase().includes(query) ||
      domain.description.toLowerCase().includes(query) ||
      domain.routes.some(
        r =>
          r.label.toLowerCase().includes(query) ||
          r.description.toLowerCase().includes(query)
      );
    return matchesCategory && matchesSearch;
  });

  const categories = [
    'All',
    'Super Admin Core',
    'Academic Operations',
    'Financial & Admin',
    'System & Reports',
  ];

  return (
    <div className="min-w-0 space-y-4 pb-8 sm:space-y-6 sm:pb-12">
      {/* Super Admin Golden Omni-Access Banner */}
      <div className="relative min-w-0 overflow-hidden rounded-3xl border border-indigo-900/60 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 p-5 text-white shadow-xl shadow-slate-950/20 sm:p-8">
        <div className="pointer-events-none absolute right-0 top-0 h-96 w-96 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-10 -left-10 h-80 w-80 rounded-full bg-blue-500/15 blur-2xl" />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-2.5">
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-amber-400/40 bg-amber-500/20 px-3.5 py-1 text-[11px] font-bold tracking-wide text-amber-300 sm:text-xs">
              <ShieldCheck className="h-4 w-4 shrink-0 text-amber-400" />
              <span className="truncate">APP DEVELOPER ROOT ACCESS • UNRESTRICTED INFRASTRUCTURE SUITE</span>
            </div>
            <h1 className="flex items-center gap-3 break-words text-xl font-extrabold tracking-tight text-white sm:text-3xl">
              <span>App Developer Omni-Access Master Suite</span>
            </h1>
            <p className="max-w-2xl text-xs font-normal leading-relaxed text-slate-300 sm:text-sm">
              Complete, unhindered root control across all system domains. As the App Developer / Super Administrator, you operate at the core infrastructure layer with 100% unrestricted access to every database table, permission matrix, ledger, and diagnostics tool without being listed inside regular school staff directories.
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
              onClick={() => setCurrentRoute('superadmin/dashboard')}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/30 transition-all hover:bg-blue-700 sm:w-auto"
            >
              <Activity className="h-4 w-4 shrink-0" />
              <span>Command Center</span>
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
          </div>
        </div>

        {/* Live System Footprint */}
        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-800/80 pt-5 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-emerald-400" />
            <div className="min-w-0">
              <span className="block text-[11px] text-slate-400">Omni Access Privileges</span>
              <span className="block truncate font-bold text-amber-300">Root / Full Administrative Control</span>
            </div>
          </div>
          <div className="min-w-0">
            <span className="block text-[11px] text-slate-400">Database Persistence</span>
            <span className="block truncate font-bold text-slate-100">{storageInfo.sizeKb} KB (Clean Local Storage)</span>
          </div>
          <div className="min-w-0">
            <span className="block text-[11px] text-slate-400">Institution & Branches</span>
            <span className="block truncate font-bold text-slate-100">
              {institutionConfig.schoolName} ({institutionConfig.branches.length} Campuses)
            </span>
          </div>
          <div className="min-w-0">
            <span className="block text-[11px] text-slate-400">Admin Access Mode</span>
            <span className="flex items-center gap-1 font-bold text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> All Modules Unlocked
            </span>
          </div>
        </div>
      </div>

      {/* Super Admin Quick Launchpad */}
      <div className="min-w-0 space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Super Admin Direct Action Launchpad
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Instant 1-click execution shortcuts for all primary Super Admin and Admin workflows across the campus.
            </p>
          </div>
          <span className="inline-flex w-fit shrink-0 rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            8 Express Access Channels
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {[
            { label: 'Admit New Student', route: 'students/add-student', icon: GraduationCap, color: 'hover:border-blue-500 bg-blue-50/50 text-blue-900 dark:bg-blue-950/30 dark:text-blue-100' },
            { label: 'Collect Fee POS', route: 'fees/fee-collection', icon: CreditCard, color: 'hover:border-teal-500 bg-teal-50/50 text-teal-900 dark:bg-teal-950/30 dark:text-teal-100' },
            { label: 'Create / View Classes', route: 'classes/class-list', icon: School, color: 'hover:border-emerald-500 bg-emerald-50/50 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100' },
            { label: 'Mark Attendance', route: 'attendance/daily-attendance', icon: CalendarCheck, color: 'hover:border-cyan-500 bg-cyan-50/50 text-cyan-900 dark:bg-cyan-950/30 dark:text-cyan-100' },
            { label: 'Record Expense', route: 'expenses/expense-entry', icon: Wallet, color: 'hover:border-rose-500 bg-rose-50/50 text-rose-900 dark:bg-rose-950/30 dark:text-rose-100' },
            { label: 'User & Password Control', route: 'superadmin/users-roles', icon: Users, color: 'hover:border-indigo-500 bg-indigo-50/50 text-indigo-900 dark:bg-indigo-950/30 dark:text-indigo-100' },
            { label: 'Institution Master Setup', route: 'superadmin/institution-setup', icon: Building2, color: 'hover:border-amber-500 bg-amber-50/50 text-amber-900 dark:bg-amber-950/30 dark:text-amber-100' },
            { label: 'Database Backup & Reset', route: 'superadmin/database-manager', icon: Database, color: 'hover:border-slate-500 bg-slate-100 text-slate-900 dark:bg-slate-800/70 dark:text-slate-100' },
          ].map(action => {
            const Icon = action.icon;
            return (
              <button
                key={action.route}
                type="button"
                onClick={() => setCurrentRoute(action.route)}
                className={`group flex min-w-0 cursor-pointer flex-col items-start gap-2 rounded-xl border border-slate-200/80 p-3 text-left transition-all hover:shadow-md dark:border-slate-800 ${action.color}`}
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-white shadow-xs transition-transform group-hover:scale-110 dark:border-slate-700 dark:bg-slate-900">
                  <Icon className="h-4 w-4 text-slate-800 dark:text-slate-100" />
                </div>
                <div className="min-w-0">
                  <span className="block break-words text-xs font-bold leading-tight text-slate-900 transition-colors group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
                    {action.label}
                  </span>
                  <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    Jump to Module →
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Super Admin vs Admin Privilege Comparison Card */}
      <div className="min-w-0 space-y-4 rounded-2xl border border-indigo-900/80 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-4 text-white shadow-lg sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/40 bg-amber-500/20 text-sm font-bold text-amber-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white sm:text-base">
                Super Admin Omnipotence Matrix
              </h3>
              <p className="text-xs text-slate-300">
                You automatically inherit and surpass all permissions granted to regular School Admins.
              </p>
            </div>
          </div>
          <span className="inline-flex w-fit shrink-0 rounded-full border border-amber-400/30 bg-amber-500/20 px-3 py-1 text-[11px] font-bold text-amber-300">
            Active Role: SUPER ADMIN
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 text-xs md:grid-cols-2">
          <div className="min-w-0 space-y-2 rounded-xl border border-slate-800 bg-slate-900/80 p-4">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
              <ShieldCheck className="h-4 w-4 shrink-0 text-amber-400" /> Exclusive Super Admin Powers
            </span>
            <ul className="space-y-1.5 text-slate-300">
              <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" /><span>Full Local Storage database export, import, and clean factory reset.</span></li>
              <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" /><span>Creation, credential reset, and deletion of all user accounts (including Admin & Principal).</span></li>
              <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" /><span>Dynamic RBAC permissions editing and feature toggle governance.</span></li>
              <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" /><span>Institution profile, multiple campuses, and academic year configuration.</span></li>
              <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" /><span>Real-time security audit trails and system diagnostics.</span></li>
            </ul>
          </div>

          <div className="min-w-0 space-y-2 rounded-xl border border-slate-800 bg-slate-900/80 p-4">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-300">
              <Building2 className="h-4 w-4 shrink-0 text-blue-400" /> Complete Admin Academic & Financial Access
            </span>
            <ul className="space-y-1.5 text-slate-300">
              <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" /><span>Direct student admissions, editing profiles, and document archiving.</span></li>
              <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" /><span>POS Fee Collection, fee structures, concessions, and receipt printing.</span></li>
              <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" /><span>Classrooms, timetable creation, subject management, and teacher assignment.</span></li>
              <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" /><span>Daily attendance roll call and attendance reports.</span></li>
              <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" /><span>Exam schedules, marks entry, and official report card generation.</span></li>
            </ul>
          </div>
        </div>
      </div>

      {/* Directory Filter & Search Header */}
      <div className="flex min-w-0 flex-col items-stretch justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
        <div className="flex max-w-full flex-nowrap gap-2 overflow-x-auto sm:flex-wrap">
          {categories.map(cat => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white shadow-xs dark:bg-blue-600'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full min-w-0 sm:w-64 lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Filter modules or routes..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
      </div>

      {/* Master Domains Grid */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
        {filteredDomains.map(domain => {
          const Icon = domain.icon;
          return (
            <div
              key={domain.id}
              className="flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-all hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
            >
              <div className="min-w-0">
                {/* Domain Header */}
                <div className="flex flex-col justify-between gap-3 border-b border-slate-100 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/40 sm:flex-row sm:items-start sm:p-5">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${domain.bgColor}`}>
                      <Icon className={`h-5 w-5 ${domain.iconColor}`} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="break-words text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                          {domain.title}
                        </h3>
                        <span className="shrink-0 rounded-md bg-slate-200 px-2 py-0.5 text-[10px] font-extrabold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {domain.category}
                        </span>
                      </div>
                      <p className="mt-1 break-words text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                        {domain.description}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 sm:text-right">
                    <span className="block text-[10px] font-semibold text-slate-400">
                      {domain.statsLabel}
                    </span>
                    <span className="text-xs font-extrabold text-slate-800 dark:text-white">
                      {domain.statsValue}
                    </span>
                  </div>
                </div>

                {/* Sub-Routes Action Links List */}
                <div className="p-4 sm:p-5">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {domain.routes.map(r => (
                      <div
                        key={r.route}
                        onClick={() => setCurrentRoute(r.route)}
                        className={`group flex min-w-0 cursor-pointer flex-col justify-between rounded-xl border p-3 transition-all ${
                          r.isPrimary
                            ? 'border-blue-200/80 bg-blue-50/50 hover:border-blue-400 hover:bg-blue-50 dark:border-blue-900/60 dark:bg-blue-950/30 dark:hover:bg-blue-950/50'
                            : 'border-slate-200/70 bg-slate-50/50 hover:border-slate-300 hover:bg-slate-100/70 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between gap-1.5">
                          <span className="truncate text-xs font-bold text-slate-900 transition-colors group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
                            {r.label}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-all group-hover:translate-x-0.5 group-hover:text-blue-600" />
                        </div>
                        <p className="line-clamp-2 text-[11px] leading-normal text-slate-500 dark:text-slate-400">
                          {r.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom Domain Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400 sm:px-5">
                <span className="font-semibold">{domain.routes.length} Access Endpoints</span>
                <span className="flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> Full Super Admin Privileges
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};