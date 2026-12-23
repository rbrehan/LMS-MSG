import React, { useState } from 'react';
import {
  ShieldCheck,
  Search,
  Download,
  Trash2,
  Clock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AuditLogEntry } from '../types';
import { Select } from '../components/ui';

export const AuditSecurityLogs: React.FC = () => {
  const { auditLogs, setAuditLogs, showToast } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [moduleFilter] = useState('All');

  const query = searchQuery.trim().toLowerCase();
  const filteredLogs = auditLogs.filter(log => {
    const matchesSearch =
      !query ||
      (log.action || '').toLowerCase().includes(query) ||
      (log.actorName || '').toLowerCase().includes(query) ||
      (log.details || '').toLowerCase().includes(query) ||
      (log.ipAddress || '').toLowerCase().includes(query);

    const matchesStatus = statusFilter === 'All' || log.status === statusFilter;
    const matchesModule = moduleFilter === 'All' || log.module === moduleFilter;

    return matchesSearch && matchesStatus && matchesModule;
  });

  const handleExportCSV = () => {
    const headers = 'ID,Timestamp,Actor,Role,Email,Action,Module,IP Address,Status,Details\n';
    const rows = auditLogs
      .map(
        l =>
          `"${l.id}","${l.timestamp}","${l.actorName}","${l.actorRole}","${l.actorEmail}","${l.action}","${l.module}","${l.ipAddress}","${l.status}","${(l.details || '').replace(/"/g, '""')}"`
      )
      .join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `audit_logs_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Logs Exported', 'Audit trail exported in CSV spreadsheet format.', 'success');
  };

  const handleClearLogs = () => {
    setAuditLogs([
      {
        id: `aud-${Date.now()}`,
        timestamp: new Date().toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        actorName: 'Super Administrator',
        actorRole: 'superadmin',
        actorEmail: 'superadmin@apexschool.edu',
        action: 'Audit History Reset',
        module: 'Audit & Security',
        ipAddress: '127.0.0.1',
        status: 'Warning',
        details: 'Audit history purged by Super Administrator.',
      },
    ]);
    showToast('Audit Log Cleared', 'Historical audit trail has been purged.', 'warning');
  };

  const getStatusBadge = (status: AuditLogEntry['status']) => {
    switch (status) {
      case 'Success':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800';
      case 'Warning':
        return 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800';
      case 'Critical':
      case 'Failed':
        return 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
    }
  };

  return (
    <div className="min-w-0 space-y-4 pb-8 sm:space-y-6 sm:pb-12">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 shrink-0 text-slate-800 dark:text-slate-100" />
            <h1 className="break-words text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
              Institutional Security & Audit Trail
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Real-time chronological ledger of system logins, data mutations, administrative bypasses, and financial actions.
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:shrink-0 sm:items-center">
          <button
            type="button"
            onClick={handleExportCSV}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 sm:w-auto"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handleClearLogs}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-950 sm:w-auto"
          >
            <Trash2 className="h-4 w-4 shrink-0" />
            <span>Purge Logs</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:gap-4 sm:p-4">
        <div className="relative w-full min-w-0 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search action, actor, details, IP..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
          />
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <span className="shrink-0 text-xs font-bold text-slate-500 dark:text-slate-400">
              Status:
            </span>
            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              size="sm"
              className="w-full sm:w-36"
              options={[
                { value: 'All', label: 'All Statuses' },
                { value: 'Success', label: 'Success' },
                { value: 'Warning', label: 'Warning' },
                { value: 'Failed', label: 'Failed' },
                { value: 'Critical', label: 'Critical' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-1 border-b border-slate-100 p-4 dark:border-slate-800 sm:flex-row sm:items-center">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Recorded Events ({filteredLogs.length} Events)
          </h2>
          <span className="text-xs text-slate-400">Live Timestamp Synchronization</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80 font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                <th className="whitespace-nowrap py-3.5 pl-4">Timestamp & Event</th>
                <th className="whitespace-nowrap px-3 py-3.5">Actor & Role</th>
                <th className="whitespace-nowrap px-3 py-3.5">Subsystem</th>
                <th className="whitespace-nowrap px-3 py-3.5">IP / Host</th>
                <th className="whitespace-nowrap px-3 py-3.5">Status</th>
                <th className="whitespace-nowrap py-3.5 pr-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="p-8 text-center text-slate-500 dark:text-slate-400"
                  >
                    No audit events match your current filters.
                  </td>
                </tr>
              ) : (
                filteredLogs.map(log => (
                  <tr
                    key={log.id}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="py-3.5 pl-4">
                      <div className="flex items-start gap-2.5">
                        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        <div className="min-w-0">
                          <span className="block font-bold text-slate-900 dark:text-white">
                            {log.action}
                          </span>
                          <span className="whitespace-nowrap font-mono text-[11px] text-slate-400">
                            {log.timestamp}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-3 py-3.5">
                      <div className="font-bold text-slate-800 dark:text-slate-200">
                        {log.actorName}
                      </div>
                      <div className="text-[10px] font-bold uppercase text-slate-400">
                        {log.actorRole}
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-3 py-3.5">
                      <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {log.module}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-3 py-3.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {log.ipAddress}
                    </td>

                    <td className="whitespace-nowrap px-3 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${getStatusBadge(
                          log.status
                        )}`}
                      >
                        {log.status}
                      </span>
                    </td>

                    <td
                      className="max-w-xs truncate py-3.5 pr-4 text-[11px] text-slate-600 dark:text-slate-300"
                      title={log.details}
                    >
                      {log.details}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};