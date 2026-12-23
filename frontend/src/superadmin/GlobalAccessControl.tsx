import React, { useState } from 'react';
import {
  Sliders,
  ShieldCheck,
  CheckCircle2,
  Eye,
  PlusCircle,
  Edit,
  Trash2,
  Download,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { RolePermissionMatrix } from '../types';

export const GlobalAccessControl: React.FC = () => {
  const {
    permissionMatrix,
    setPermissionMatrix,
    featureToggles,
    setFeatureToggles,
    showToast,
  } = useApp();

  const [selectedRoleIndex, setSelectedRoleIndex] = useState(0);

  const activeRoleConfig = permissionMatrix[selectedRoleIndex] ?? permissionMatrix[0];

  const handleTogglePermission = (
    moduleIndex: number,
    field: 'canView' | 'canCreate' | 'canEdit' | 'canDelete' | 'canExport'
  ) => {
    const currentRole = permissionMatrix[selectedRoleIndex];
    if (!currentRole || currentRole.role === 'superadmin') {
      showToast(
        'Super Admin is Immutable',
        'Super Administrator inherently possesses all permissions.',
        'info'
      );
      return;
    }

    setPermissionMatrix(prev => {
      const updated = [...prev];
      const existingRole = updated[selectedRoleIndex];
      if (!existingRole) {
        return prev;
      }

      const targetRole: RolePermissionMatrix = {
        ...existingRole,
        permissions: [...existingRole.permissions],
      };
      const existingModule = targetRole.permissions[moduleIndex];
      if (!existingModule) {
        return prev;
      }

      const targetModule = { ...existingModule, [field]: !existingModule[field] };
      targetRole.permissions[moduleIndex] = targetModule;
      updated[selectedRoleIndex] = targetRole;
      return updated;
    });

    showToast('Permission Updated', 'Role access policy updated in local storage.', 'success');
  };

  const handleToggleFeature = (featureId: string) => {
    setFeatureToggles(prev =>
      prev.map(f => (f.id === featureId ? { ...f, enabled: !f.enabled } : f))
    );
    showToast('Feature Flag Toggled', 'System feature availability updated.', 'info');
  };

  if (!activeRoleConfig) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 sm:p-8">
        Permission matrix is not configured yet.
      </div>
    );
  }

  const permissionColumns: Array<{
    key: 'canView' | 'canCreate' | 'canEdit' | 'canDelete' | 'canExport';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { key: 'canView', label: 'View', icon: Eye },
    { key: 'canCreate', label: 'Create', icon: PlusCircle },
    { key: 'canEdit', label: 'Edit', icon: Edit },
    { key: 'canDelete', label: 'Delete', icon: Trash2 },
    { key: 'canExport', label: 'Export', icon: Download },
  ];

  return (
    <div className="min-w-0 space-y-4 pb-8 sm:space-y-6 sm:pb-12">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start sm:gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Sliders className="h-6 w-6 shrink-0 text-purple-600 dark:text-purple-400" />
            <h1 className="break-words text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
              Global Access & Permission Control
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Configure Role-Based Access Control (RBAC) matrix and institutional feature toggles.
          </p>
        </div>

        <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-bold text-purple-700 dark:border-purple-900/60 dark:bg-purple-950/50 dark:text-purple-300">
          <ShieldCheck className="h-4 w-4 shrink-0 text-purple-600 dark:text-purple-400" />
          <span>Root Permission Engine Active</span>
        </span>
      </div>

      {/* Role Selector Tabs */}
      <div className="flex max-w-full flex-nowrap gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-2 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-wrap">
        {permissionMatrix.map((item, idx) => (
          <button
            key={item.role}
            type="button"
            onClick={() => setSelectedRoleIndex(idx)}
            className={`flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
              selectedRoleIndex === idx
                ? 'bg-slate-900 text-white shadow-sm dark:bg-blue-600'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <span>{item.label}</span>
            {item.role === 'superadmin' && (
              <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                ROOT
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Role Permission Matrix Card */}
      <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-2 border-b border-slate-100 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:p-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {activeRoleConfig.label} Privileges
              </h2>
              <span className="break-words text-xs text-slate-500 dark:text-slate-400">
                • {activeRoleConfig.description}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Toggle granular permissions for each operational subsystem.
            </p>
          </div>

          {activeRoleConfig.role === 'superadmin' ? (
            <span className="inline-flex w-fit shrink-0 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300">
              Full Master Unrestricted Access
            </span>
          ) : (
            <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">
              Changes persist in local storage
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80 font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                <th className="whitespace-nowrap py-3.5 pl-4 sm:pl-5">Subsystem Module</th>
                {permissionColumns.map(col => {
                  const Icon = col.icon;
                  return (
                    <th key={col.key} className="whitespace-nowrap px-3 py-3.5 text-center last:pr-4 sm:last:pr-5">
                      <div className="flex items-center justify-center gap-1">
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{col.label}</span>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeRoleConfig.permissions.map((perm, pIdx) => {
                const isSuper = activeRoleConfig.role === 'superadmin';
                return (
                  <tr
                    key={perm.module}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="py-3.5 pl-4 font-bold text-slate-800 dark:text-white sm:pl-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="break-words">{perm.module}</span>
                        {perm.isRestricted && (
                          <span className="shrink-0 rounded border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
                            Restricted
                          </span>
                        )}
                      </div>
                    </td>

                    {permissionColumns.map(col => {
                      const enabled = Boolean(perm[col.key]);
                      return (
                        <td
                          key={col.key}
                          className="px-3 py-3.5 text-center last:pr-4 sm:last:pr-5"
                        >
                          <button
                            type="button"
                            disabled={isSuper}
                            aria-pressed={enabled}
                            aria-label={`${col.label} permission for ${perm.module}`}
                            onClick={() => handleTogglePermission(pIdx, col.key)}
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-all ${
                              enabled
                                ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-slate-100 text-slate-400 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-500'
                            } ${isSuper ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'}`}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* System Feature Toggles & Capabilities */}
      <div className="min-w-0 space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Institutional Feature Toggles
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Enable or restrict operational features across the entire school management platform.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-2">
          {featureToggles.map(feat => (
            <div
              key={feat.id}
              className={`flex min-w-0 items-start justify-between gap-3 rounded-xl border p-4 transition-all sm:gap-4 ${
                feat.enabled
                  ? 'border-indigo-200 bg-indigo-50/30 dark:border-indigo-900/70 dark:bg-indigo-950/30'
                  : 'border-slate-200 bg-slate-50/60 opacity-80 dark:border-slate-800 dark:bg-slate-800/40'
              }`}
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="break-words text-xs font-bold text-slate-900 dark:text-white">
                    {feat.name}
                  </span>
                  <span className="shrink-0 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {feat.category}
                  </span>
                </div>
                <p className="break-words text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {feat.description}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={feat.enabled}
                aria-label={`Toggle ${feat.name}`}
                onClick={() => handleToggleFeature(feat.id)}
                className={`relative mt-0.5 h-6 w-12 shrink-0 cursor-pointer rounded-full transition-colors ${
                  feat.enabled ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                    feat.enabled ? 'left-7' : 'left-1'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};