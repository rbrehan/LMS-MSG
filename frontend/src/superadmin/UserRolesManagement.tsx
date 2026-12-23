import React, { useState } from 'react';
import {
  Users,
  UserPlus,
  ShieldCheck,
  Search,
  Filter,
  KeyRound,
  Lock,
  Unlock,
  Trash2,
  Edit2,
  X,
  Code,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LOCAL_DEMO_PASSWORD, LOCAL_ONLY, setLocalPassword } from '../config/localMode';
import { UserAccount, UserRole } from '../types';
import { Select } from '../components/ui';

export const UserRolesManagement: React.FC = () => {
  const {
    users,
    inviteStaffUser,
    setUsers,
    setActiveUserRole,
    showToast,
    institutionConfig,
    currentUser,
  } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('All');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);

  const [formData, setFormData] = useState<{
    name: string;
    email: string;
    role: UserRole;
    phone: string;
    department: string;
    assignedBranch: string;
  }>({
    name: '',
    email: '',
    role: 'teacher',
    phone: '',
    department: 'Academics',
    assignedBranch: institutionConfig.branches[0]?.name || 'Main Campus',
  });

  const query = searchQuery.trim().toLowerCase();
  const filteredUsers = users.filter((user) => {
    if (user.role === 'superadmin') return false;
    const matchesSearch =
      !query ||
      user.name.toLowerCase().includes(query) ||
      user.email.toLowerCase().includes(query) ||
      (user.department && user.department.toLowerCase().includes(query));
    const matchesRole = roleFilter === 'All' || user.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const handleOpenAdd = () => {
    setEditingUser(null);
    setFormData({
      name: '',
      email: '',
      role: 'teacher',
      phone: '',
      department: 'Academics',
      assignedBranch: institutionConfig.branches[0]?.name || 'Main Campus',
    });
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (user: UserAccount) => {
    setEditingUser(user);
    setFormData({
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone || '',
      department: user.department || 'General',
      assignedBranch: user.assignedBranch || institutionConfig.branches[0]?.name || 'Main Campus',
    });
    setIsAddModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim()) {
      showToast('Missing Fields', 'Name and Email are required.', 'warning');
      return;
    }

    try {
      if (editingUser) {
        if (!LOCAL_ONLY && /^[0-9a-f-]{36}$/i.test(editingUser.id)) {
          const { backendClient } = await import('../api/backendClient');
          const saved = await backendClient.updateStaffUser(editingUser.id, {
            name: formData.name,
            email: formData.email,
            role: formData.role,
            phone: formData.phone,
            department: formData.department,
            assigned_branch: formData.assignedBranch,
          });
          window.dispatchEvent(new Event('cms:staff-updated'));
          setUsers((prev) => prev.map((u) => (u.id === editingUser.id ? saved : u)));
        } else {
          setUsers((prev) =>
            prev.map((u) => (u.id === editingUser.id ? { ...u, ...formData } : u)),
          );
        }
        showToast('User Updated', `${formData.name}'s account details saved.`, 'success');
      } else {
        const invited = await inviteStaffUser({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          role: formData.role,
          department: formData.department,
          assignedBranch: formData.assignedBranch,
        });
        window.dispatchEvent(new Event('cms:staff-updated'));

        if (invited.temporaryPassword) {
          const text = `Email: ${invited.staff.email}\nPassword: ${invited.temporaryPassword}`;
          try {
            await navigator.clipboard.writeText(text);
            showToast(
              'Staff created — credentials copied',
              'Share the temporary password with the staff member manually.',
              'success',
            );
          } catch {
            showToast(
              'Staff created',
              'Temporary password generated. Copy and share credentials manually.',
              'info',
            );
          }
        }
      }
      setIsAddModalOpen(false);
    } catch (err: unknown) {
      showToast(
        'User Save Failed',
        err instanceof Error ? err.message : 'Could not save user.',
        'danger',
      );
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'Active' ? 'Suspended' : 'Active';
    try {
      if (LOCAL_ONLY || !/^[0-9a-f-]{36}$/i.test(id)) {
        setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, status: nextStatus } : u)));
      } else {
        const { backendClient } = await import('../api/backendClient');
        const saved = await backendClient.updateStaffUser(id, { status: nextStatus });
        window.dispatchEvent(new Event('cms:staff-updated'));
        setUsers((prev) => prev.map((u) => (u.id === id ? saved : u)));
      }
      showToast('Status Updated', `Account set to ${nextStatus}.`, 'success');
    } catch (error) {
      showToast(
        'Update Failed',
        error instanceof Error ? error.message : 'Could not update account.',
        'danger',
      );
    }
  };

  const handleDeleteUser = async (id: string, name: string) => {
    if (id === currentUser?.id) {
      showToast('Action Forbidden', 'You cannot delete your own account.', 'danger');
      return;
    }
    if (!window.confirm(`Delete ${name}'s account permanently?`)) {
      return;
    }
    try {
      if (/^[0-9a-f-]{36}$/i.test(id) && !LOCAL_ONLY) {
        const { backendClient } = await import('../api/backendClient');
        await backendClient.deleteStaffUser(id);
        window.dispatchEvent(new Event('cms:staff-updated'));
      }
      setUsers((prev) => prev.filter((u) => u.id !== id));
      showToast('User Deleted', `${name}'s account was deleted.`, 'success');
    } catch (error) {
      showToast(
        'Deletion Failed',
        error instanceof Error ? error.message : 'Could not delete account.',
        'danger',
      );
    }
  };

  const handleResetPassword = async (_name: string, email: string) => {
    if (LOCAL_ONLY) {
      setLocalPassword(email, LOCAL_DEMO_PASSWORD);
      showToast('Password reset', `Local demo password reset for ${email}.`, 'success');
      return;
    }
    try {
      const { backendClient } = await import('../api/backendClient');
      const result = await backendClient.resetStaffPassword(email);
      if (result.recoveryLink) {
        try {
          await navigator.clipboard.writeText(result.recoveryLink);
          showToast(
            'Reset link copied',
            `Recovery link for ${email} copied — share it manually.`,
            'success',
          );
        } catch {
          showToast(
            'Reset link ready',
            `Recovery link generated for ${email} — share it manually.`,
            'info',
          );
        }
      } else {
        showToast('Password reset initiated', `Password reset initiated for ${email}`, 'success');
      }
    } catch (err: unknown) {
      showToast(
        'Password reset failed',
        err instanceof Error ? err.message : `Could not initiate password reset for ${email}.`,
        'danger',
      );
    }
  };

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'superadmin':
        return 'bg-amber-100 text-amber-800 border-amber-300 font-extrabold dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800';
      case 'principal':
        return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800';
      case 'accountant':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800';
      case 'teacher':
        return 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800';
      case 'admin':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800';
      case 'parent':
        return 'bg-pink-100 text-pink-800 border-pink-200 dark:bg-pink-950/60 dark:text-pink-300 dark:border-pink-800';
      case 'student':
        return 'bg-cyan-100 text-cyan-800 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800';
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
            <ShieldCheck className="h-6 w-6 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <h1 className="break-words text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
              User & Staff Account Directory
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Provision staff accounts, configure role memberships, toggle security states, and manage school access.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenAdd}
          className="flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-600/30 transition-all hover:bg-blue-700 sm:w-auto"
        >
          <UserPlus className="h-4 w-4 shrink-0" />
          <span>Provision New User</span>
        </button>
      </div>

      {/* Developer Root Separation Card */}
      <div className="flex min-w-0 flex-col justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-3.5 text-white shadow-sm sm:flex-row sm:items-center sm:p-4">
        <div className="flex min-w-0 items-start gap-3 sm:items-center">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-500/20">
            <Code className="h-4 w-4 text-blue-400" />
          </div>
          <div className="min-w-0 text-xs">
            <p className="flex flex-wrap items-center gap-2 font-bold text-slate-100">
              <span>App Developer / Root Superadmin Architecture</span>
              <span className="shrink-0 rounded-full bg-blue-500/20 px-2 py-0.5 font-mono text-[10px] text-blue-300">
                ROOT ISOLATED
              </span>
            </p>
            <p className="mt-0.5 break-words text-[11px] text-slate-400">
              Superadmin operates at the developer infrastructure level with complete omni-access across all tables and
              bypass rules, kept separate from this school staff directory.
            </p>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex min-w-0 flex-col items-stretch justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:gap-4 sm:p-4">
        <div className="relative w-full min-w-0 sm:w-72 lg:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, email, department..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
        <div className="flex min-w-0 items-center gap-2 overflow-x-auto pb-1 sm:overflow-visible sm:pb-0">
          <Filter className="h-4 w-4 shrink-0 text-slate-400" />
          <div className="flex flex-nowrap gap-1.5 sm:flex-wrap">
            {['All', 'admin', 'principal', 'accountant', 'teacher', 'parent'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-all sm:py-1 ${
                  roleFilter === r
                    ? 'bg-slate-900 text-white shadow-xs dark:bg-blue-600'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {r === 'admin' ? 'School Admin' : r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 p-4 dark:border-slate-800">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            System Accounts ({filteredUsers.length} Users)
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Live Institutional Database
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80 font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                <th className="py-3.5 pl-4">User Profile</th>
                <th className="px-3 py-3.5">Role</th>
                <th className="px-3 py-3.5">Department & Branch</th>
                <th className="px-3 py-3.5">Contact</th>
                <th className="px-3 py-3.5">Status</th>
                <th className="px-3 py-3.5">Last Active</th>
                <th className="py-3.5 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500 dark:text-slate-400">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      No matching user accounts found
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      Try adjusting your search query or role filter.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr
                    key={user.id}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="py-3.5 pl-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={
                            user.avatar ||
                            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80'
                          }
                          alt={user.name}
                          className="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-slate-100 dark:ring-slate-800"
                        />
                        <div className="min-w-0">
                          <span className="block truncate text-sm font-bold text-slate-900 dark:text-white">
                            {user.name}
                          </span>
                          <span className="block truncate text-[11px] text-slate-400">
                            {user.email}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      <span
                        className={`whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] uppercase tracking-wider ${getRoleBadge(
                          user.role,
                        )}`}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td className="px-3 py-3.5 text-slate-600 dark:text-slate-300">
                      <div className="font-medium text-slate-800 dark:text-white">
                        {user.department || 'Academics'}
                      </div>
                      <div className="truncate text-[11px] text-slate-400">
                        {user.assignedBranch || 'Main Campus'}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 font-medium text-slate-600 dark:text-slate-300">
                      {user.phone || '—'}
                    </td>
                    <td className="px-3 py-3.5">
                      <span
                        className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          user.status === 'Active'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                        }`}
                      >
                        {user.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {user.lastLogin || 'Recent'}
                    </td>
                    <td className="py-3.5 pr-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {import.meta.env.DEV && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveUserRole(user.role);
                              showToast(
                                `Simulating ${user.name}`,
                                `Active view switched to ${user.role}.`,
                                'info',
                              );
                            }}
                            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                            title="Impersonate role view"
                          >
                            <KeyRound className="h-3 w-3" />
                            <span>View As</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleResetPassword(user.name, user.email)}
                          className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/50"
                          title="Send Password Reset"
                        >
                          <Lock className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(user.id, user.status)}
                          className={`cursor-pointer rounded-lg p-1.5 transition-colors ${
                            user.status === 'Active'
                              ? 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50'
                              : 'text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/50'
                          }`}
                          title={user.status === 'Active' ? 'Suspend Account' : 'Activate Account'}
                        >
                          {user.status === 'Active' ? (
                            <Unlock className="h-3.5 w-3.5" />
                          ) : (
                            <Lock className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(user)}
                          className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                          title="Edit Details"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(user.id, user.name)}
                          className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                          title="Delete User"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit User Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs sm:p-4">
          <div className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl border border-slate-100 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex min-w-0 items-center gap-2">
                <Users className="h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
                <h3 className="truncate text-base font-bold text-slate-900 dark:text-white">
                  {editingUser ? 'Edit User Account' : 'Provision New Institutional User'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="shrink-0 cursor-pointer rounded-lg p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveUser} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    placeholder="e.g. Dr. Ramesh Gupta"
                  />
                </div>
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    placeholder="user@apexschool.edu"
                  />
                </div>
                <div className="min-w-0">
                  <Select
                    label="Assigned Role"
                    value={formData.role}
                    onChange={(v) => setFormData({ ...formData, role: v as UserRole })}
                    className="w-full"
                    options={[
                      { value: 'admin', label: 'School Administrator' },
                      { value: 'principal', label: 'Principal / Academic Admin' },
                      { value: 'accountant', label: 'Accountant / Finance' },
                      { value: 'teacher', label: 'Teacher / Faculty' },
                      { value: 'parent', label: 'Parent Guardian' },
                      { value: 'student', label: 'Enrolled Student' },
                    ]}
                  />
                </div>
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    placeholder="+91 98765 43210"
                  />
                </div>
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Department
                  </label>
                  <input
                    type="text"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    placeholder="e.g. Science & Tech"
                  />
                </div>
                <div className="min-w-0">
                  <Select
                    label="Campus Branch"
                    value={formData.assignedBranch}
                    onChange={(v) => setFormData({ ...formData, assignedBranch: v })}
                    className="w-full"
                    options={institutionConfig.branches.map((b) => ({
                      value: b.name,
                      label: b.name,
                    }))}
                  />
                </div>
              </div>
              <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="cursor-pointer rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 sm:py-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="cursor-pointer rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-600/30 transition-all hover:bg-blue-700 sm:py-2"
                >
                  {editingUser ? 'Save Changes' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};