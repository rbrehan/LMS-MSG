import React, { useState } from 'react';
import {
  ShieldAlert,
  FolderLock,
  Database,
  Sliders,
  Users,
  Building2,
  FileCheck2,
  Activity,
  ArrowLeft,
  LayoutDashboard,
  Download,
  HardDrive,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { exportFullDatabase, getLocalStorageSize } from '../data/localStorageManager';
import { SuperAdminDashboard } from './SuperAdminDashboard';
import { MasterAccessFolder } from './MasterAccessFolder';
import { DatabaseManager } from './DatabaseManager';
import { GlobalAccessControl } from './GlobalAccessControl';
import { UserRolesManagement } from './UserRolesManagement';
import { InstitutionMasterSetup } from './InstitutionMasterSetup';
import { AuditSecurityLogs } from './AuditSecurityLogs';
import { SystemHealthPage } from './SystemHealthPage';

export type SuperAdminTab =
  | 'master-access'
  | 'dashboard'
  | 'database'
  | 'permissions'
  | 'users'
  | 'institution'
  | 'audit'
  | 'health';

interface SuperAdminAppProps {
  initialTab?: SuperAdminTab;
  onExit?: () => void;
}

export const SuperAdminApp: React.FC<SuperAdminAppProps> = ({
  initialTab = 'master-access',
  onExit,
}) => {
  const { setCurrentRoute, showToast } = useApp();
  const [activeTab, setActiveTab] = useState<SuperAdminTab>(initialTab);

  const storage = getLocalStorageSize();

  const handleExit = () => {
    if (onExit) {
      onExit();
    } else {
      setCurrentRoute('dashboard');
    }
    showToast('School Portal', 'Returned to Class Management System dashboard.', 'info');
  };

  const handleDownloadBackup = () => {
    const jsonStr = exportFullDatabase();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `superadmin_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Full Backup Downloaded', 'All database tables downloaded as JSON.', 'success');
  };

  const tabs: { id: SuperAdminTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'master-access', label: 'Omni-Access Hub', icon: FolderLock },
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'database', label: 'Database Manager', icon: Database },
    { id: 'permissions', label: 'Global Permissions', icon: Sliders },
    { id: 'users', label: 'Users & Roles', icon: Users },
    { id: 'institution', label: 'Institution Setup', icon: Building2 },
    { id: 'audit', label: 'Security & Audit', icon: FileCheck2 },
    { id: 'health', label: 'System Health', icon: Activity },
  ];

  return (
    <div className="flex min-h-screen min-w-0 flex-col bg-slate-950 font-sans text-slate-100 selection:bg-amber-500/30 selection:text-amber-200">
      {/* Individual Super Admin Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-900/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-2 sm:gap-4">
            {/* Left: Branding & Root Status */}
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-600 via-rose-600 to-indigo-600 p-0.5 shadow-lg shadow-rose-950/50 sm:h-10 sm:w-10">
                <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-slate-950">
                  <ShieldAlert className="h-4 w-4 text-amber-400 sm:h-5 sm:w-5" />
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <span className="truncate text-xs font-extrabold tracking-tight text-white sm:text-sm">
                    Super Admin Portal
                  </span>
                  <span className="hidden shrink-0 rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-400 xs:inline-flex sm:inline-flex">
                    ISOLATED
                  </span>
                </div>
                <p className="truncate text-[10px] text-slate-400 sm:text-[11px]">
                  Independent Root & Developer Management Engine
                </p>
              </div>
            </div>

            {/* Right: Diagnostics & Exit Action */}
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <div className="hidden items-center gap-2 rounded-lg border border-slate-700/60 bg-slate-800/80 px-3 py-1.5 text-xs lg:flex">
                <HardDrive className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="whitespace-nowrap font-medium text-slate-300">
                  DB: {storage.sizeKb.toFixed(1)} KB
                </span>
              </div>

              <button
                type="button"
                onClick={handleDownloadBackup}
                title="Download JSON Snapshot of All Data"
                className="hidden cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-700 hover:text-white md:flex"
              >
                <Download className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
                <span className="whitespace-nowrap">Backup JSON</span>
              </button>

              <button
                type="button"
                onClick={handleExit}
                className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white shadow-md shadow-emerald-950/30 transition-all hover:bg-emerald-500 sm:gap-2 sm:px-3.5"
                id="exit-to-school-portal-btn"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Exit to School Portal</span>
                <span className="sm:hidden">Exit</span>
              </button>
            </div>
          </div>

          {/* Module Navigation Tabs */}
          <nav
            aria-label="Super Admin sections"
            className="-mx-3 flex items-center gap-1 overflow-x-auto border-t border-slate-800/60 px-3 py-1.5 scrollbar-none sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
          >
            {tabs.map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-all sm:gap-2 sm:px-3.5 ${
                    isActive
                      ? 'border border-amber-500/30 bg-amber-500/10 text-amber-300 shadow-xs'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isActive ? 'text-amber-400' : 'text-slate-400'
                    }`}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto w-full max-w-7xl flex-1 min-w-0 p-3 sm:p-6 lg:p-8">
        {activeTab === 'master-access' && <MasterAccessFolder />}
        {activeTab === 'dashboard' && <SuperAdminDashboard />}
        {activeTab === 'database' && <DatabaseManager />}
        {activeTab === 'permissions' && <GlobalAccessControl />}
        {activeTab === 'users' && <UserRolesManagement />}
        {activeTab === 'institution' && <InstitutionMasterSetup />}
        {activeTab === 'audit' && <AuditSecurityLogs />}
        {activeTab === 'health' && <SystemHealthPage />}
      </main>

      {/* Individual Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 px-4 py-4 text-center text-xs text-slate-500">
        <p className="break-words">
          Super Admin Module • Isolated Individual Folder `/src/superadmin/` • Class Management System Engine
        </p>
      </footer>
    </div>
  );
};