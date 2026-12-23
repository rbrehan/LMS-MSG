
import React, { useEffect, useMemo, useState } from 'react';
import {
  School, Save, Shield, Database, Download, RefreshCw, Plus, Mail, Phone, BadgeCheck, UserRound, UserPlus, Pencil, Trash2, BookOpen, GraduationCap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Button, Modal, PageHeader, Select } from '../../components/ui';
import type { UserAccount, UserRole } from '../../types';
import { backendClient } from '../../api/backendClient';
import { LOCAL_ONLY } from '../../config/localMode';

// USER MANAGEMENT PAGE
const STAFF_ROLES: UserRole[] = [
  'teacher',
  'principal',
  'accountant',
];

const ROLE_LABEL: Record<string, string> = {
  admin: 'Administrator',
  teacher: 'Teacher',
  principal: 'Principal',
  accountant: 'Accountant',
};

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  password: '',
  role: 'teacher' as UserRole,
  department: 'Academics',
  teachingSubjectIds: [] as string[],
  isClassTeacher: false,
  classTeacherClassId: '',
};

type StaffForm = typeof emptyForm;

export const UserManagementPage: React.FC = () => {
  const {
    users,
    setUsers,
    subjects,
    classes,
    showToast,
    institutionConfig,
    currentUser,
  } = useApp();

  const [form, setForm] = useState<StaffForm>(emptyForm);
  const [editing, setEditing] = useState<UserAccount | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [createdCreds, setCreatedCreds] = useState<{
    email: string;
    password: string;
  } | null>(null);

  // STAFF FILTERING
  const staff = useMemo(
    () =>
      users.filter(
        (u) =>
          u.role !== 'superadmin' &&
          ['admin', ...STAFF_ROLES].includes(u.role)
      ),
    [users]
  );

  // COMMON INPUT STYLING
  const field =
    'w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white';

  // CREATE STAFF
  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, teachingSubjectIds: [] });
    setModalOpen(true);
  };

  // EDIT STAFF
  const openEdit = (user: UserAccount) => {
    setEditing(user);

    setForm({
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      password: '',
      role: user.role,
      department: user.department || 'Academics',
      teachingSubjectIds: user.teachingSubjectIds || [],
      isClassTeacher: user.isClassTeacher || false,
      classTeacherClassId: user.classTeacherClassId || '',
    });

    setModalOpen(true);
  };

  // TOGGLE TEACHING SUBJECT
  const toggleSubject = (id: string) => {
    setForm((prev) => ({
      ...prev,
      teachingSubjectIds: prev.teachingSubjectIds.includes(id)
        ? prev.teachingSubjectIds.filter((x) => x !== id)
        : [...prev.teachingSubjectIds, id],
    }));
  };

  // SAVE STAFF
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.name.trim() || !form.email.trim()) {
      showToast(
        'Missing fields',
        'Name and email are required.',
        'warning'
      );
      return;
    }

    if (
      form.isClassTeacher &&
      !form.classTeacherClassId
    ) {
      showToast(
        'Class required',
        'Select the class assigned to this class teacher.',
        'warning'
      );
      return;
    }

    if (editing && form.password.trim()) {
      showToast(
        'Password update',
        'Use the existing password-reset workflow to change a staff password.',
        'warning'
      );
      return;
    }

    if (!editing && form.password.trim() && form.password.trim().length < 12) {
      showToast(
        'Weak password',
        'Temporary password must contain at least 12 characters.',
        'warning'
      );
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim() || null,
        role: form.role,
        department: form.department.trim() || 'Academics',

        assigned_branch:
          institutionConfig.branches[0]?.name || 'Main Campus',

        teaching_subject_ids: form.teachingSubjectIds,

        is_class_teacher: form.isClassTeacher,

        class_teacher_class_id: form.isClassTeacher
          ? form.classTeacherClassId
          : null,

        ...(form.password.trim()
          ? { password: form.password.trim() }
          : {}),
      };

      if (editing) {
        const updated = await backendClient.updateManagedStaff(
          editing.id,
          payload
        );

        setUsers((prev) =>
          prev.map((u) =>
            u.id === updated.id ? updated : u
          )
        );

        showToast(
          'Staff updated',
          `${updated.name} was updated successfully.`,
          'success'
        );
      } else {
        const result = await backendClient.createManagedStaff(
          payload
        );

        setUsers((prev) => [
          result.staff,
          ...prev.filter(
            (u) => u.id !== result.staff.id
          ),
        ]);

        if (result.temporaryPassword) {
          setCreatedCreds({
            email: result.staff.email,
            password: result.temporaryPassword,
          });
        }

        showToast(
          'Staff created',
          `${result.staff.name} was added successfully.`,
          'success'
        );
      }

      setModalOpen(false);
      setEditing(null);
      setForm({ ...emptyForm, teachingSubjectIds: [] });
    } catch (error) {
      showToast(
        'Save failed',
        error instanceof Error
          ? error.message
          : 'Could not save staff.',
        'danger'
      );
    } finally {
      setSaving(false);
    }
  };

  // DELETE STAFF
  const handleDelete = async (user: UserAccount) => {
    if (user.id === currentUser?.id) {
      showToast(
        'Action not allowed',
        'You cannot delete your own account.',
        'warning'
      );
      return;
    }

    if (
      !window.confirm(
        `Permanently delete ${user.name} and their login account?`
      )
    ) {
      return;
    }

    try {
      await backendClient.deleteManagedStaff(user.id);

      setUsers((prev) =>
        prev.filter((u) => u.id !== user.id)
      );

      showToast(
        'Staff deleted',
        `${user.name} was deleted successfully.`,
        'success'
      );
    } catch (error) {
      showToast(
        'Delete failed',
        error instanceof Error
          ? error.message
          : 'Could not delete staff.',
        'danger'
      );
    }
  };

  // SUBJECT AND CLASS HELPERS
  const subjectNames = (ids: string[]): string[] =>
    ids
      .map((id) => subjects.find((s) => s.id === id)?.name)
      .filter((name): name is string => Boolean(name));

  const className = (id?: string) =>
    classes.find((c) => c.id === id)?.name || 'Not assigned';

  return (
    <div className="cms-page min-w-0 space-y-4 sm:space-y-5">
      <PageHeader
        title="Staff Accounts & Role-Based Access"
        description="Manage staff, teaching subjects and class teacher assignments."
        actions={
          <Button
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={openCreate}
            className="w-full sm:w-auto"
          >
            Add Staff
          </Button>
        }
      />

      {/* STAFF TABLE */}
      <div className="cms-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300">
              <tr>
                {[
                  'Sr. No.',
                  'Staff Name',
                  'Role',
                  'Login Email',
                  'Permission',
                  'Class Teacher',
                  'Subjects of Teaching',
                  'Status',
                  'Action',
                ].map((heading) => (
                  <th
                    key={heading}
                    className="whitespace-nowrap px-4 py-4 font-bold uppercase tracking-wider"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {staff.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="py-12 text-center text-slate-500 dark:text-slate-400"
                  >
                    No staff accounts found.
                  </td>
                </tr>
              ) : (
                staff.map((user, index) => (
                  <tr
                    key={user.id}
                    className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="whitespace-nowrap px-4 py-4 font-bold text-slate-500 dark:text-slate-400">
                      {index + 1}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 font-bold text-slate-800 dark:text-white">
                      {user.name}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-slate-600 dark:text-slate-300">
                      {ROLE_LABEL[user.role] || user.role}
                    </td>

                    <td className="px-4 py-4 font-mono text-slate-700 dark:text-slate-200">
                      <span className="break-all">{user.email}</span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-slate-600 dark:text-slate-300">
                      {user.role === 'teacher'
                        ? 'Academic Access'
                        : user.permissions?.length
                          ? `${user.permissions.length} permissions`
                          : 'Role-based access'}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-slate-600 dark:text-slate-300">
                      {user.isClassTeacher
                        ? className(user.classTeacherClassId)
                        : 'No'}
                    </td>

                    <td className="px-4 py-4 text-slate-600 dark:text-slate-300">
                      {user.teachingSubjectIds?.length
                        ? subjectNames(user.teachingSubjectIds).join(', ')
                        : 'Not assigned'}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          user.status === 'Active'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                        }`}
                      >
                        {user.status}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          title="Edit staff"
                          aria-label={`Edit ${user.name}`}
                          onClick={() => openEdit(user)}
                          className="shrink-0 cursor-pointer rounded-lg p-2 text-blue-600 transition-colors hover:bg-blue-50 dark:hover:bg-blue-950/40"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          title="Delete staff"
                          aria-label={`Delete ${user.name}`}
                          onClick={() => void handleDelete(user)}
                          className="shrink-0 cursor-pointer rounded-lg p-2 text-rose-600 transition-colors hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 size={16} />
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

      {/* CREATE / EDIT STAFF MODAL */}
      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        size="lg"
        title={editing ? 'Edit Staff Details' : 'Create Staff Account'}
        description="Configure staff identity, teaching subjects and class responsibilities."
        icon={<UserPlus className="h-5 w-5" />}
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={() => setModalOpen(false)}
              disabled={saving}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>

            <Button
              type="submit"
              form="staff-form"
              loading={saving}
              className="w-full sm:w-auto"
            >
              {editing ? 'Save Changes' : 'Create Staff'}
            </Button>
          </div>
        }
      >
        <form id="staff-form" onSubmit={handleSave} className="space-y-5">
          {/* STAFF BASIC INFORMATION */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="cms-label">Staff Name *</label>
              <input
                required
                className={field}
                value={form.name}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    name: e.target.value,
                  }))
                }
                placeholder="Enter staff name"
              />
            </div>

            <div className="min-w-0">
              <label className="cms-label">Login Email *</label>
              <input
                required
                type="email"
                disabled={Boolean(editing)}
                className={field}
                value={form.email}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    email: e.target.value,
                  }))
                }
                placeholder="staff@school.edu"
              />
            </div>

            {!editing && (
              <div className="min-w-0">
                <label className="cms-label">Temporary Password</label>
                <input
                  type="text"
                  className={field}
                  minLength={12}
                  value={form.password}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      password: e.target.value,
                    }))
                  }
                  placeholder="Leave blank to auto-generate"
                  autoComplete="new-password"
                />
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Leave blank to let the backend generate a temporary password.
                </p>
              </div>
            )}

            <div className="min-w-0">
              <label className="cms-label">Phone</label>
              <input
                type="tel"
                className={field}
                value={form.phone}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    phone: e.target.value,
                  }))
                }
                placeholder="+91 ..."
              />
            </div>

            <div className="min-w-0">
              <label className="cms-label">Role</label>
              <Select
                value={form.role}
                onChange={(v) =>
                  setForm((p) => ({
                    ...p,
                    role: v as UserRole,
                  }))
                }
                options={STAFF_ROLES.map((role) => ({
                  value: role,
                  label: ROLE_LABEL[role] ?? role,
                }))}
              />
            </div>

            <div className="min-w-0">
              <label className="cms-label">Department</label>
              <input
                className={field}
                value={form.department}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    department: e.target.value,
                  }))
                }
                placeholder="Academics"
              />
            </div>
          </div>

          {/* TEACHING SUBJECT ASSIGNMENT */}
          <section className="space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <h3 className="flex items-center gap-2 font-bold text-slate-800 dark:text-white">
              <BookOpen size={17} className="shrink-0" />
              Subjects of Teaching
            </h3>

            {subjects.length === 0 ? (
              <p className="text-xs text-amber-600">
                Create active subjects before assigning teaching subjects.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {subjects.map((subject) => (
                  <label
                    key={subject.id}
                    className="flex min-w-0 cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                  >
                    <input
                      type="checkbox"
                      checked={form.teachingSubjectIds.includes(subject.id)}
                      onChange={() => toggleSubject(subject.id)}
                      className="h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                      {subject.name}
                    </span>
                  </label>
                ))}
              </div>
            )}

            <p className="text-xs text-slate-500 dark:text-slate-400">
              {form.teachingSubjectIds.length} subject(s) selected.
            </p>
          </section>

          {/* CLASS TEACHER ASSIGNMENT */}
          <section className="space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <h3 className="flex items-center gap-2 font-bold text-slate-800 dark:text-white">
              <GraduationCap size={17} className="shrink-0" />
              Class Teacher Assignment
            </h3>

            <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={form.isClassTeacher}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    isClassTeacher: e.target.checked,
                    classTeacherClassId: e.target.checked
                      ? p.classTeacherClassId
                      : '',
                  }))
                }
                className="h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>This staff member is a class teacher.</span>
            </label>

            {form.isClassTeacher && (
              <div className="min-w-0">
                <label className="cms-label">Assigned Class *</label>
                <Select
                  value={form.classTeacherClassId}
                  onChange={(value) =>
                    setForm((p) => ({
                      ...p,
                      classTeacherClassId: value,
                    }))
                  }
                  options={[
                    {
                      value: '',
                      label: 'Select class',
                    },
                    ...classes.map((c) => ({
                      value: c.id,
                      label: c.name,
                    })),
                  ]}
                />
              </div>
            )}
          </section>
        </form>
      </Modal>

      {/* GENERATED STAFF CREDENTIALS MODAL */}
      <Modal
        open={Boolean(createdCreds)}
        onClose={() => setCreatedCreds(null)}
        size="md"
        title="Staff Login Credentials"
        description="Share these credentials securely with the staff member."
        icon={<BadgeCheck className="h-5 w-5" />}
        footer={
          <div className="flex w-full justify-end">
            <Button
              className="w-full sm:w-auto"
              onClick={async () => {
                if (!createdCreds) return;

                try {
                  await navigator.clipboard.writeText(
                    `Email: ${createdCreds.email}\nPassword: ${createdCreds.password}`
                  );

                  showToast(
                    'Copied',
                    'Login credentials copied successfully.',
                    'success'
                  );

                  setCreatedCreds(null);
                } catch {
                  showToast(
                    'Copy failed',
                    'Please select and copy the credentials manually.',
                    'warning'
                  );
                }
              }}
            >
              Copy Credentials
            </Button>
          </div>
        }
      >
        {createdCreds && (
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-700 dark:bg-slate-800">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Email
              </p>
              <p className="mt-1 break-all font-semibold text-slate-800 dark:text-white">
                {createdCreds.email}
              </p>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Temporary Password
              </p>
              <p className="mt-1 break-all font-mono font-semibold text-slate-800 dark:text-white">
                {createdCreds.password}
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

// DATABASE BACKUP & RESTORE PAGE
// PRESERVED FROM EXISTING FILE

export const BackupRestorePage: React.FC = () => {
  const {
    students,
    expenses,
    parents,
    showToast,
  } = useApp();

  const handleExportBackup = () => {
    const backupData = {
      timestamp: new Date().toISOString(),
      appVersion: '1.0.0',
      students,
      parents,
      expenses,
    };

    const blob = new Blob(
      [JSON.stringify(backupData, null, 2)],
      { type: 'application/json' }
    );

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');

    a.href = url;
    a.download = `cms_backup_${new Date()
      .toISOString()
      .split('T')[0]}.json`;

    a.click();

    URL.revokeObjectURL(url);

    showToast(
      'Backup Exported',
      'Full institutional local database exported as JSON.',
      'success'
    );
  };

  const handleResetData = () => {
    if (!import.meta.env.DEV) return;

    if (
      confirm(
        'Are you sure you want to reset all mock data to factory defaults?'
      )
    ) {
      localStorage.clear();
      window.location.reload();
    }
  };

  return (
    <div className="cms-page min-w-0 space-y-4 sm:space-y-5">
      <PageHeader
        title="Database Backup & Export"
        description="Safely export a snapshot of the locally cached institutional data"
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="cms-panel flex min-w-0 flex-col justify-between gap-5 p-4 sm:p-6">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300">
              <Database className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                Export local database snapshot
              </h3>

              <p className="mt-1 break-words text-xs text-slate-500 dark:text-slate-400">
                Download complete student, fee, and expense records as formatted JSON
              </p>
            </div>
          </div>

          <Button
            leftIcon={<Download className="h-4 w-4" />}
            onClick={handleExportBackup}
            className="w-full sm:w-auto sm:self-start"
          >
            Download Backup
          </Button>
        </div>

        {import.meta.env.DEV && (
          <div className="cms-panel flex min-w-0 flex-col justify-between gap-5 border-rose-200/80 p-4 dark:border-rose-900/50 sm:p-6">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300">
                <RefreshCw className="h-5 w-5" />
              </div>

              <div className="min-w-0">
                <h3 className="text-sm font-bold text-rose-800 dark:text-rose-200">
                  Factory reset demonstration data
                </h3>

                <p className="mt-1 break-words text-xs text-rose-600/80 dark:text-rose-300/80">
                  Clears browser localStorage and restores the original clean dataset
                </p>
              </div>
            </div>

            <Button
              variant="danger"
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={handleResetData}
              className="w-full sm:w-auto sm:self-start"
            >
              Reset to Factory
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

// ADMIN PROFILE PAGE
// PRESERVED FROM EXISTING FILE

export const ProfilePage: React.FC = () => {
  const {
    showToast,
    currentUser,
    setCurrentUser,
    isAuthenticated,
    setUsers,
    academicYear,
    setCurrentRoute,
  } = useApp();

  const [name, setName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [designation, setDesignation] = useState(
    currentUser?.designation || ''
  );

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!currentUser) return;

    setName(currentUser.name || '');
    setEmail(currentUser.email || '');
    setPhone(currentUser.phone || '');
    setDesignation(currentUser.designation || '');
  }, [currentUser]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentUser) {
      showToast(
        'Profile Unavailable',
        'Sign in again before updating your profile.',
        'warning'
      );
      return;
    }

    setSaving(true);

    try {
      const updated =
        isAuthenticated && !LOCAL_ONLY
          ? await backendClient.updateProfile(
              currentUser.id,
              {
                name: name.trim(),
                email: email.trim(),
                phone: phone.trim() || undefined,
                designation: designation.trim() || undefined,
              }
            )
          : {
              ...currentUser,
              name: name.trim(),
              email: email.trim(),
              phone: phone.trim() || undefined,
              designation: designation.trim() || undefined,
            };

      setCurrentUser(updated);

      setUsers((prev) =>
        prev.map((user) =>
          user.id === updated.id
            ? {
                ...user,
                name: updated.name,
                email: updated.email,
                phone: updated.phone,
                department:
                  updated.designation || user.department,
              }
            : user
        )
      );

      localStorage.setItem(
        'smartlearning_current_user',
        JSON.stringify(updated)
      );

      showToast(
        'Profile Saved',
        'Your profile details were updated successfully.',
        'success'
      );
    } catch (err: unknown) {
      showToast(
        'Profile Save Failed',
        err instanceof Error
          ? err.message
          : 'Could not update your profile.',
        'danger'
      );
    } finally {
      setSaving(false);
    }
  };

  const initial = (name || 'A')
    .trim()
    .charAt(0)
    .toUpperCase();

  const sessionLabel = academicYear || '2026–2027';

  const field =
    'w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white';

  return (
    <div className="cms-page min-w-0 space-y-4 sm:space-y-5">
      <PageHeader
        eyebrow="Account"
        title="Administrator Profile"
        description="Identity and contact details for your admin account"
        actions={
          <Button
            type="submit"
            form="admin-profile-form"
            loading={saving}
            leftIcon={<Save className="h-4 w-4" />}
            className="w-full sm:w-auto"
          >
            Update Profile
          </Button>
        }
      />

      <form
        id="admin-profile-form"
        onSubmit={handleSave}
        className="space-y-4 sm:space-y-5"
      >
        {/* PROFILE HEADER */}
        <section className="cms-panel overflow-hidden">
          <div className="relative isolate px-4 pb-5 pt-6 sm:px-7 sm:pb-6 sm:pt-7">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_0%_0%,rgba(37,99,235,0.14),transparent_55%),radial-gradient(90%_70%_at_100%_10%,rgba(14,165,233,0.12),transparent_50%),linear-gradient(180deg,#f8fbff_0%,#ffffff_72%)] dark:bg-[radial-gradient(120%_80%_at_0%_0%,rgba(37,99,235,0.22),transparent_55%),linear-gradient(180deg,rgba(15,23,42,0.95)_0%,rgba(15,23,42,1)_100%)]" />

            <div
              className="pointer-events-none absolute inset-0 opacity-[0.35] dark:opacity-[0.15]"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 1px 1px, rgba(148,163,184,0.45) 1px, transparent 0)',
                backgroundSize: '18px 18px',
              }}
            />

            <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:gap-5">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[1.5rem] bg-gradient-to-br from-blue-600 to-sky-500 text-3xl font-bold tracking-tight text-white shadow-[0_18px_40px_-18px_rgba(37,99,235,0.85)] ring-4 ring-white dark:ring-slate-900 sm:h-[7.25rem] sm:w-[7.25rem] sm:rounded-[1.75rem] sm:text-4xl">
                  {initial}
                </div>

                <div className="min-w-0 pb-1">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-blue-700 dark:bg-blue-950/80 dark:text-blue-300">
                      <Shield className="h-3 w-3 shrink-0" />
                      Administrator
                    </span>

                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                      <BadgeCheck className="h-3 w-3 shrink-0" />
                      Verified
                    </span>
                  </div>

                  <h3 className="truncate font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                    {name || 'Administrator'}
                  </h3>

                  <p className="mt-1 break-words text-sm font-medium text-slate-500 dark:text-slate-400">
                    {designation || 'System Administrator'}
                  </p>
                </div>
              </div>

              {/* PROFILE SUMMARY */}
              <div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-3 lg:max-w-xl">
                <div className="min-w-0 rounded-2xl border border-white/70 bg-white/85 px-3.5 py-3 shadow-sm backdrop-blur-sm dark:border-slate-700/80 dark:bg-slate-900/85">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    <Mail className="h-3 w-3 shrink-0 text-blue-500" />
                    Email
                  </div>
                  <p className="truncate text-xs font-semibold text-slate-800 dark:text-white">
                    {email || '—'}
                  </p>
                </div>

                <div className="min-w-0 rounded-2xl border border-white/70 bg-white/85 px-3.5 py-3 shadow-sm backdrop-blur-sm dark:border-slate-700/80 dark:bg-slate-900/85">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    <Phone className="h-3 w-3 shrink-0 text-blue-500" />
                    Phone
                  </div>
                  <p className="truncate text-xs font-semibold text-slate-800 dark:text-white">
                    {phone || '—'}
                  </p>
                </div>

                <div className="min-w-0 rounded-2xl border border-white/70 bg-white/85 px-3.5 py-3 shadow-sm backdrop-blur-sm dark:border-slate-700/80 dark:bg-slate-900/85">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    <School className="h-3 w-3 shrink-0 text-blue-500" />
                    Session
                  </div>
                  <p className="truncate text-xs font-semibold text-slate-800 dark:text-white">
                    {sessionLabel}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PERSONAL DETAILS */}
        <section className="cms-panel overflow-hidden">
          <div className="border-b border-slate-100 px-4 py-4 dark:border-slate-800 sm:px-6">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300">
                <UserRound className="h-4 w-4" />
              </span>

              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Personal details
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Shown on receipts, notices, and your header profile
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-6">
            <div className="min-w-0 sm:col-span-2">
              <label className="cms-label">Full name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={field}
                placeholder="Your full name"
              />
            </div>

            <div className="min-w-0">
              <label className="cms-label">Official email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={field}
                placeholder="admin@school.edu"
              />
            </div>

            <div className="min-w-0">
              <label className="cms-label">Phone number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={field}
                placeholder="+91 ..."
              />
            </div>

            <div className="min-w-0 sm:col-span-2">
              <label className="cms-label">Designation</label>
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className={field}
                placeholder="Role title"
              />
            </div>
          </div>

          <div className="flex flex-col border-t border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-950/30 sm:flex-row sm:justify-end sm:px-6">
            <Button
              type="submit"
              loading={saving}
              leftIcon={<Save className="h-4 w-4" />}
              className="w-full sm:w-auto"
            >
              Save changes
            </Button>
          </div>
        </section>
      </form>

      {/* LEGAL AND COMPLIANCE */}
      <section className="cms-panel min-w-0 p-4 sm:p-6">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Legal & compliance
        </h3>

        <p className="mt-1 break-words text-xs text-slate-500 dark:text-slate-400">
          Production policies aligned with India’s Digital Personal Data Protection Act, 2023 (DPDP Act).
        </p>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setCurrentRoute('legal/privacy')}
            className="w-full sm:w-auto"
          >
            Privacy Policy
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={() => setCurrentRoute('legal/terms')}
            className="w-full sm:w-auto"
          >
            Terms & Conditions
          </Button>
        </div>
      </section>
    </div>
  );
};

export const UsersAndRolesPage = UserManagementPage;