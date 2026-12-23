import React, { useEffect, useMemo, useState } from 'react';
import { School, Plus, BookOpen, Clock, UserCheck, Trash2, CalendarDays, Coffee, Pencil, Settings2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Button, EmptyState, Modal, PageHeader, Select } from '../../components/ui';
import type { TimetablePeriodSlot, TimetablePeriodConfig } from '../../types';

export const ClassListPage: React.FC = () => {
  const { classes, addClass, updateClass, showToast } = useApp();

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [grade, setGrade] = useState('Class 1');
  const [section, setSection] = useState('A');
  const [capacity, setCapacity] = useState(40);
  const [teacher, setTeacher] = useState('');
  const [room, setRoom] = useState('');

  const grades = Array.from(
    { length: 10 },
    (_, index) => `Class ${index + 1}`
  );

  const resetForm = () => {
    setEditingId(null);
    setGrade('Class 1');
    setSection('A');
    setCapacity(40);
    setTeacher('');
    setRoom('');
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (cls: typeof classes[number]) => {
    setEditingId(cls.id);
    setGrade(cls.grade);
    setSection(cls.section || cls.sections[0] || 'A');
    setCapacity(cls.capacity);
    setTeacher(cls.classTeacher || '');
    setRoom(cls.roomNo || '');
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (saving) return;

    if (!grade || !section || capacity <= 0) {
      showToast(
        'Invalid Details',
        'Please provide valid class, division and capacity.',
        'danger'
      );
      return;
    }

    const current = classes.find(c => c.id === editingId);

    if (
      editingId &&
      current &&
      capacity < current.totalStudents
    ) {
      showToast(
        'Capacity Too Low',
        `At least ${current.totalStudents} seats are currently occupied.`,
        'danger'
      );
      return;
    }

    setSaving(true);

    try {
      const classData = {
        name: `${grade} - ${section}`,
        grade,
        section,
        sections: [section],
        capacity: Number(capacity),
        classTeacher: teacher.trim(),
        roomNo: room.trim(),
        totalStudents: current?.totalStudents || 0,
      };

      if (editingId) {
        await updateClass(editingId, classData);
      } else {
        await addClass(classData);
      }

      setShowModal(false);
      resetForm();
    } catch {
      // AppContext already displays the error toast.
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <PageHeader
        title="Classes & Sections Master"
        description="Manage academic classes, divisions, class teachers and classroom capacity."
        actions={
          <Button
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={openCreateModal}
            className="w-full sm:w-auto"
          >
            Add New Class
          </Button>
        }
      />

      {classes.length === 0 ? (
        <EmptyState
          icon={<School className="h-7 w-7" />}
          title="No Classes Registered Yet"
          description="Create your first academic class and assign its division."
          action={
            <Button
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={openCreateModal}
              className="w-full sm:w-auto"
            >
              Create First Class
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {classes.map(cls => {
            const percentage =
              cls.capacity > 0
                ? Math.round(
                    (cls.totalStudents / cls.capacity) * 100
                  )
                : 0;

            const full = cls.totalStudents >= cls.capacity;

            return (
              <div
                key={cls.id}
                className="cms-panel flex min-w-0 flex-col justify-between space-y-4 p-4 transition-shadow hover:shadow-md sm:p-5 lg:p-6"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="block truncate text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                        {cls.grade}
                      </span>

                      <h3 className="mt-1 truncate text-base font-extrabold text-slate-800 dark:text-slate-100">
                        {cls.name}
                      </h3>

                      <span className="mt-2 inline-flex rounded-lg bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                        Division {cls.section || cls.sections[0]}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 sm:h-10 sm:w-10 dark:bg-blue-950/60 dark:text-blue-300">
                        <School className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>

                      <button
                        type="button"
                        title="Edit class"
                        aria-label={`Edit ${cls.name}`}
                        onClick={() => openEditModal(cls)}
                        className="cursor-pointer rounded-lg p-2 text-slate-500 transition-colors hover:bg-blue-50 hover:text-blue-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-400"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="shrink-0 text-slate-400">
                        Class Teacher
                      </span>
                      <span className="truncate text-right font-bold text-slate-800 dark:text-slate-200">
                        {cls.classTeacher || 'Not Assigned'}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between gap-3">
                      <span className="shrink-0 text-slate-400">
                        Room / Hall
                      </span>
                      <span className="truncate text-right font-semibold text-slate-700 dark:text-slate-300">
                        {cls.roomNo || 'Not Assigned'}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between gap-3">
                      <span className="shrink-0 text-slate-400">
                        Division
                      </span>
                      <span className="font-bold text-slate-700 dark:text-slate-300">
                        {cls.section || cls.sections[0]}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block text-[11px] text-slate-400">
                        Enrolled Students
                      </span>
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                        {cls.totalStudents} / {cls.capacity}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${
                        full
                          ? 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      {full ? 'Full' : `${percentage}% Occupancy`}
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all ${
                        full ? 'bg-red-500' : 'bg-emerald-500'
                      }`}
                      style={{
                        width: `${Math.min(percentage, 100)}%`,
                      }}
                    />
                  </div>

                  <p className="text-[10px] text-slate-400">
                    {Math.max(0, cls.capacity - cls.totalStudents)} available seats
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={showModal}
        onClose={() => {
          if (!saving) {
            setShowModal(false);
            resetForm();
          }
        }}
        size="md"
        title={editingId ? 'Edit Academic Class' : 'Create Academic Class'}
        description="Configure the class, division, teacher and seating capacity."
        icon={<School className="h-5 w-5" />}
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:items-center sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setShowModal(false);
                resetForm();
              }}
              disabled={saving}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>

            <Button
              type="submit"
              form="class-management-form"
              disabled={saving}
              className="w-full sm:w-auto"
            >
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Save Changes'
                  : 'Create Class'}
            </Button>
          </div>
        }
      >
        <form
          id="class-management-form"
          onSubmit={handleSubmit}
          className="space-y-4 text-xs"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="min-w-0 space-y-1.5">
              <label className="cms-label !mb-0">Class Name *</label>
              <Select
                value={grade}
                onChange={setGrade}
                size="sm"
                className="w-full"
                options={grades.map(item => ({
                  value: item,
                  label: item,
                }))}
              />
            </div>

            <div className="min-w-0 space-y-1.5">
              <label className="cms-label !mb-0">Division / Section *</label>
              <Select
                value={section}
                onChange={setSection}
                size="sm"
                className="w-full"
                options={['A', 'B', 'C', 'D'].map(item => ({
                  value: item,
                  label: `Division ${item}`,
                }))}
              />
            </div>
          </div>

          <div>
            <label className="cms-label">Class Capacity *</label>

            <input
              type="number"
              min="1"
              max="1000"
              required
              value={capacity}
              onChange={e => setCapacity(Number(e.target.value))}
              className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-medium outline-none focus:border-blue-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />

            <p className="mt-1 text-[10px] text-slate-400">
              Maximum number of students permitted in this division.
            </p>
          </div>

          <div>
            <label className="cms-label">Class Teacher</label>

            <input
              type="text"
              placeholder="Enter class teacher name"
              value={teacher}
              onChange={e => setTeacher(e.target.value)}
              className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-medium outline-none focus:border-blue-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="cms-label">Room / Hall</label>

            <input
              type="text"
              placeholder="e.g. Block A - 101"
              value={room}
              onChange={e => setRoom(e.target.value)}
              className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-medium outline-none focus:border-blue-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 dark:border-blue-900/60 dark:bg-blue-950/40">
            <p className="font-bold text-blue-800 dark:text-blue-200">
              Class Preview
            </p>
            <p className="mt-1 text-blue-700 dark:text-blue-300">
              {grade} - Division {section}
            </p>
            <p className="mt-1 text-blue-700 dark:text-blue-300">
              Capacity: {capacity} students
            </p>
          </div>
        </form>
      </Modal>
    </div>
  );
};


export const BatchManagementPage: React.FC = () => {
  const { batches, addBatch, deleteBatch } = useApp();
  const [showAddModal, setShowAddModal] = useState(false);
  const [shiftName, setShiftName] = useState('');
  const [timing, setTiming] = useState('08:00 AM - 02:00 PM');
  const [grades, setGrades] = useState('Class 1 to 10');
  const [coordinator, setCoordinator] = useState('');
  const [studentsCount, setStudentsCount] = useState(0);

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shiftName.trim()) return;
    await addBatch({
      name: shiftName.trim(),
      timing: timing.trim() || '08:00 AM - 02:00 PM',
      grades: grades.trim() || 'All Classes',
      coordinator: coordinator.trim() || 'Lead Faculty',
      studentsCount: Number(studentsCount) || 0,
      status: 'Active',
    });
    setShowAddModal(false);
    setShiftName('');
    setCoordinator('');
    setStudentsCount(0);
  };

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <PageHeader
        title="Batch & Shift Management"
        description="Configure academic shifts, batch coordinators, timing schedules, and student allotments"
        actions={
          <Button
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setShowAddModal(true)}
            className="w-full sm:w-auto"
          >
            Add Academic Shift
          </Button>
        }
      />

      {batches.length === 0 ? (
        <EmptyState
          icon={<Clock className="h-7 w-7" />}
          title="No Academic Shifts Configured"
          description="Configure your real academic morning, day, or evening shifts."
          action={
            <Button
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setShowAddModal(true)}
              className="w-full sm:w-auto"
            >
              Create Academic Shift
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {batches.map((b) => (
            <div
              key={b.id}
              className="cms-panel relative flex min-w-0 flex-col justify-between space-y-4 p-4 transition-shadow hover:shadow-md sm:p-5 lg:p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    {b.status}
                  </span>
                  <h3 className="mt-1.5 truncate text-base font-bold text-slate-800 dark:text-slate-100">
                    {b.name}
                  </h3>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => deleteBatch(b.id)}
                    className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                    title="Delete Shift"
                    aria-label={`Delete ${b.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <Clock className="ml-1 h-5 w-5 text-slate-400" />
                </div>
              </div>

              <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="shrink-0 text-slate-400">Shift Timings:</span>
                  <span className="truncate text-right font-bold text-slate-800 dark:text-slate-100">
                    {b.timing}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="shrink-0 text-slate-400">Coverage:</span>
                  <span className="truncate text-right font-semibold text-slate-700 dark:text-slate-200">
                    {b.grades}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="shrink-0 text-slate-400">Coordinator:</span>
                  <span className="truncate text-right font-bold text-blue-600 dark:text-blue-400">
                    {b.coordinator}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="shrink-0 text-slate-400">Student Strength:</span>
                  <span className="shrink-0 font-extrabold text-slate-900 dark:text-white">
                    {b.studentsCount} Students
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        size="md"
        title="Add Academic Shift / Batch"
        description="Configure timing, grades, and shift coordinator"
        icon={<Clock className="h-5 w-5" />}
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:items-center sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowAddModal(false)}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="add-batch-modal-form"
              className="w-full sm:w-auto"
            >
              Save Shift
            </Button>
          </div>
        }
      >
        <form
          id="add-batch-modal-form"
          onSubmit={handleCreateBatch}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="cms-label">Shift / batch name</label>
            <input
              type="text"
              placeholder="e.g. Morning Primary Shift"
              value={shiftName}
              onChange={(e) => setShiftName(e.target.value)}
              required
              className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-medium text-slate-800 outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="cms-label">Shift timings</label>
            <input
              type="text"
              placeholder="e.g. 08:00 AM - 01:30 PM"
              value={timing}
              onChange={(e) => setTiming(e.target.value)}
              className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-medium text-slate-800 outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="cms-label">Coverage / grades</label>
            <input
              type="text"
              placeholder="e.g. Nursery to Class 5"
              value={grades}
              onChange={(e) => setGrades(e.target.value)}
              className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-medium text-slate-800 outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="cms-label">Shift coordinator</label>
            <input
              type="text"
              placeholder="e.g. Mrs. Suman Rao"
              value={coordinator}
              onChange={(e) => setCoordinator(e.target.value)}
              className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-medium text-slate-800 outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="cms-label">Enrolled strength (optional)</label>
            <input
              type="number"
              min={0}
              placeholder="0"
              value={studentsCount || ''}
              onChange={(e) => setStudentsCount(Number(e.target.value))}
              className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-medium text-slate-800 outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const SubjectsPage: React.FC = () => {
  const {
    subjects,
    users,
    addSubject,
    updateSubject,
    deleteSubject
  } = useApp();

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [className, setClassName] = useState('Class 1');
  const [teacher, setTeacher] = useState('');
  const [periods, setPeriods] = useState(5);
  const [dept, setDept] = useState('General');

  const classOptions = Array.from(
    { length: 10 },
    (_, i) => `Class ${i + 1}`
  );

  // Use registered active teacher accounts.
  const teachers = users.filter(
    user =>
      user.role === 'teacher' &&
      user.status === 'Active'
  );

  const selectedSubject = subjects.find(
    subject => subject.id === deleteId
  );

  const resetForm = () => {
    setName('');
    setCode('');
    setClassName('Class 1');
    setTeacher('');
    setPeriods(5);
    setDept('General');
    setEditingId(null);
  };

  const openAddModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (subject: typeof subjects[number]) => {
    setEditingId(subject.id);
    setName(subject.name);
    setCode(subject.code);
    setClassName(subject.classes);
    setTeacher(subject.leadTeacher);
    setPeriods(subject.periodsPerWeek);
    setDept(subject.dept || 'General');
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;
    setShowModal(false);
    resetForm();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !name.trim() ||
      !code.trim() ||
      !className ||
      !teacher ||
      periods < 1 ||
      periods > 60
    ) {
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        dept: dept.trim() || 'General',
        classes: className,
        periodsPerWeek: periods,
        leadTeacher: teacher
      };

      if (editingId) {
        await updateSubject(editingId, payload);
      } else {
        await addSubject(payload);
      }

      setShowModal(false);
      resetForm();
    } catch (error) {
      console.error('Subject save failed:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    setDeleting(true);

    try {
      await deleteSubject(deleteId);
      setDeleteId(null);
    } catch (error) {
      console.error('Subject deletion failed:', error);
    } finally {
      setDeleting(false);
    }
  };

  const inputClass =
    'w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-700 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white';

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <PageHeader
        title="Academic Subjects Catalog"
        description="Manage subjects, class allocations, assigned teachers and weekly teaching periods."
        actions={
          <Button
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={openAddModal}
            className="w-full sm:w-auto"
          >
            Add New Subject
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="cms-panel min-w-0 p-4 sm:p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Subjects</p>
          <p className="mt-1 text-2xl font-bold text-slate-800 dark:text-white">
            {subjects.length}
          </p>
        </div>

        <div className="cms-panel min-w-0 p-4 sm:p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Active Classes</p>
          <p className="mt-1 text-2xl font-bold text-blue-600 dark:text-blue-400">
            {new Set(subjects.map(s => s.classes)).size}
          </p>
        </div>

        <div className="cms-panel min-w-0 p-4 sm:p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Assigned Teachers</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {new Set(subjects.map(s => s.leadTeacher)).size}
          </p>
        </div>
      </div>

      {subjects.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-7 w-7" />}
          title="No Subjects Configured Yet"
          description="Add subjects to build your institution's academic curriculum."
          action={
            <Button
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={openAddModal}
              className="w-full sm:w-auto"
            >
              Add First Subject
            </Button>
          }
        />
      ) : (
        <div className="cms-panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase tracking-wider text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3.5">Sr. No.</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Subject Name</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Subject Code</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Class</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Teacher Name</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Periods / Week</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-center">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {subjects.map((subject, index) => (
                  <tr
                    key={subject.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50"
                  >
                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-500 dark:text-slate-400">
                      {index + 1}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className="font-bold text-slate-800 dark:text-white">
                        {subject.name}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className="rounded-lg bg-blue-50 px-2 py-1 font-mono font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                        {subject.code}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        {subject.classes || '—'}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-700 dark:text-slate-200">
                      {subject.leadTeacher || 'Not Assigned'}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className="font-bold text-blue-600 dark:text-blue-400">
                        {subject.periodsPerWeek}
                      </span>
                      <span className="ml-1 text-slate-400">
                        periods
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(subject)}
                          title="Edit Subject"
                          aria-label={`Edit ${subject.name}`}
                          className="cursor-pointer rounded-lg bg-blue-50 p-2 text-blue-600 transition-colors hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-900/60"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteId(subject.id)}
                          title="Delete Subject"
                          aria-label={`Delete ${subject.name}`}
                          className="cursor-pointer rounded-lg bg-rose-50 p-2 text-rose-600 transition-colors hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-900/60"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD / EDIT SUBJECT MODAL */}
      <Modal
        open={showModal}
        onClose={closeModal}
        size="md"
        title={editingId ? 'Edit Academic Subject' : 'Add Academic Subject'}
        description={
          editingId
            ? 'Update subject information and teacher allocation.'
            : 'Register a new subject and assign its class and teacher.'
        }
        icon={<BookOpen className="h-5 w-5" />}
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:items-center sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={closeModal}
              disabled={saving}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>

            <Button
              type="submit"
              form="subject-management-form"
              disabled={saving}
              className="w-full sm:w-auto"
            >
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Update Subject'
                  : 'Save Subject'}
            </Button>
          </div>
        }
      >
        <form
          id="subject-management-form"
          onSubmit={handleSave}
          className="space-y-4 text-xs"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="cms-label">Subject Name *</label>
              <input
                className={inputClass}
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Mathematics"
                required
                maxLength={160}
              />
            </div>

            <div>
              <label className="cms-label">Subject Code *</label>
              <input
                className={inputClass}
                value={code}
                onChange={e => setCode(e.target.value.toUpperCase())}
                placeholder="e.g. MTH-101"
                required
                maxLength={80}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="cms-label">Class *</label>
              <select
                className={inputClass}
                value={className}
                onChange={e => setClassName(e.target.value)}
                required
              >
                {classOptions.map(cls => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="cms-label">Periods Per Week *</label>
              <input
                type="number"
                min={1}
                max={60}
                value={periods}
                onChange={e => setPeriods(Number(e.target.value))}
                className={inputClass}
                required
              />
            </div>
          </div>

          <div>
            <label className="cms-label">Subject Teacher *</label>
            <select
              className={inputClass}
              value={teacher}
              onChange={e => setTeacher(e.target.value)}
              required
            >
              <option value="">Select Subject Teacher</option>

              {teachers.map(person => (
                <option key={person.id} value={person.name}>
                  {person.name}
                </option>
              ))}
            </select>

            {teachers.length === 0 && (
              <p className="mt-2 text-amber-600 dark:text-amber-400">
                No active teacher accounts found. Register or activate a teacher first.
              </p>
            )}
          </div>

          <div>
            <label className="cms-label">Department</label>
            <input
              className={inputClass}
              value={dept}
              onChange={e => setDept(e.target.value)}
              placeholder="e.g. Science"
            />
          </div>
        </form>
      </Modal>

      {/* STYLED DELETE CONFIRMATION */}
      <Modal
        open={Boolean(deleteId)}
        onClose={() => !deleting && setDeleteId(null)}
        size="md"
        title="Delete Subject?"
        description="Please confirm this action before proceeding."
        icon={<Trash2 className="h-5 w-5 text-rose-600" />}
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:items-center sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setDeleteId(null)}
              disabled={deleting}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>

            <Button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="w-full bg-rose-600 hover:bg-rose-700 sm:w-auto"
            >
              {deleting ? 'Deleting...' : 'Yes, Delete'}
            </Button>
          </div>
        }
      >
        <div className="space-y-2 rounded-xl border border-rose-100 bg-rose-50 p-4 dark:border-rose-900/60 dark:bg-rose-950/40">
          <p className="text-xs text-rose-700 dark:text-rose-300">
            You are about to remove this subject from the active curriculum:
          </p>

          <p className="font-bold text-slate-800 dark:text-white">
            {selectedSubject?.name || 'Selected subject'}
          </p>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            {selectedSubject?.code}
          </p>

          <p className="text-xs text-rose-600 dark:text-rose-400">
            This subject will be archived and removed from the active subject list.
          </p>
        </div>
      </Modal>
    </div>
  );
};


export const TeacherAssignmentPage: React.FC = () => {
  const { teacherAssignments, addTeacherAssignment, deleteTeacherAssignment } = useApp();
  const [showAddModal, setShowAddModal] = useState(false);
  const [teacher, setTeacher] = useState('');
  const [role, setRole] = useState('Faculty');
  const [assignedClass, setAssignedClass] = useState('Class 5 A');
  const [subject, setSubject] = useState('');
  const [weeklyLoad, setWeeklyLoad] = useState('20 Periods');
  const [saving, setSaving] = useState(false);

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacher.trim()) return;
    setSaving(true);
    try {
      await addTeacherAssignment({
        teacher: teacher.trim(),
        role: role.trim() || 'Faculty',
        assignedClass: assignedClass.trim() || 'Class 1 A',
        subject: subject.trim() || 'General Studies',
        weeklyLoad: weeklyLoad.trim() || '20 Periods',
        status: 'Optimal',
      });
      setShowAddModal(false);
      setTeacher('');
      setSubject('');
    } catch {
      // Context displays the API error.
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <PageHeader
        title="Teacher & Class Assignments"
        description="Mapping subject educators to designated classrooms with workload balance indicators"
        actions={
          <Button
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setShowAddModal(true)}
            className="w-full sm:w-auto"
          >
            Assign Teacher
          </Button>
        }
      />

      {teacherAssignments.length === 0 ? (
        <EmptyState
          icon={<UserCheck className="h-7 w-7" />}
          title="No Teacher Assignments Found"
          description="Assign educators to classes and subjects to build workload allotments."
          action={
            <Button
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setShowAddModal(true)}
              className="w-full sm:w-auto"
            >
              Create Assignment
            </Button>
          }
        />
      ) : (
        <div className="cms-panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase tracking-wider text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3.5">Faculty Member</th>
                  <th className="whitespace-nowrap px-3 py-3.5">Designation</th>
                  <th className="whitespace-nowrap px-3 py-3.5">Class &amp; Section</th>
                  <th className="whitespace-nowrap px-3 py-3.5">Subjects</th>
                  <th className="whitespace-nowrap px-3 py-3.5">Weekly Load</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Status</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {teacherAssignments.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                    <td className="whitespace-nowrap px-4 py-3.5 font-bold text-slate-800 dark:text-white">
                      {a.teacher}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-slate-500 dark:text-slate-400">
                      {a.role}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5">
                      <span className="rounded bg-blue-50 px-2 py-0.5 font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                        {a.assignedClass}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 font-medium text-slate-700 dark:text-slate-200">
                      {a.subject}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 font-semibold text-slate-800 dark:text-slate-100">
                      {a.weeklyLoad}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          a.status === 'High Load'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        }`}
                      >
                        {a.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => void deleteTeacherAssignment(a.id).catch(() => undefined)}
                        className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                        title="Delete Assignment"
                        aria-label={`Delete assignment for ${a.teacher}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="assign-teacher-modal-title"
        >
          <div className="cms-panel max-h-[90dvh] w-full max-w-md overflow-y-auto space-y-4 p-4 sm:p-6">
            <h3
              id="assign-teacher-modal-title"
              className="text-base font-bold text-slate-800 dark:text-white"
            >
              Assign Teacher to Class
            </h3>
            <form onSubmit={handleCreateAssignment} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-bold text-slate-700 dark:text-slate-200">
                  Teacher / Faculty Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Mrs. Sunita Dixit"
                  value={teacher}
                  onChange={(e) => setTeacher(e.target.value)}
                  required
                  className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-medium text-slate-800 outline-none focus:border-blue-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700 dark:text-slate-200">
                    Role / Designation
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Senior Faculty"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-medium text-slate-800 outline-none focus:border-blue-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700 dark:text-slate-200">
                    Assigned Class
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Class 5 A"
                    value={assignedClass}
                    onChange={(e) => setAssignedClass(e.target.value)}
                    className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-medium text-slate-800 outline-none focus:border-blue-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700 dark:text-slate-200">
                    Subject(s)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Mathematics"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-medium text-slate-800 outline-none focus:border-blue-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700 dark:text-slate-200">
                    Weekly Load
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 24 Periods"
                    value={weeklyLoad}
                    onChange={(e) => setWeeklyLoad(e.target.value)}
                    className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-medium text-slate-800 outline-none focus:border-blue-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setShowAddModal(false)}
                  className="w-full sm:w-auto"
                >
                  Cancel
                </Button>
                <Button type="submit" loading={saving} className="w-full sm:w-auto">
                  Assign Faculty
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

function subjectChipClass(subject: string) {
  const key = subject.toLowerCase();
  if (key.includes('math') || key.includes('algebra') || key.includes('arith')) {
    return 'bg-blue-50 text-blue-700 ring-blue-100';
  }
  if (key.includes('eng') || key.includes('lang') || key.includes('hindi')) {
    return 'bg-emerald-50 text-emerald-700 ring-emerald-100';
  }
  if (key.includes('sci') || key.includes('phys') || key.includes('chem') || key.includes('bio') || key.includes('lab')) {
    return 'bg-indigo-50 text-indigo-700 ring-indigo-100';
  }
  if (key.includes('hist') || key.includes('geo') || key.includes('civ') || key.includes('soc')) {
    return 'bg-amber-50 text-amber-800 ring-amber-100';
  }
  if (key.includes('art') || key.includes('music') || key.includes('sport') || key.includes('pe') || key.includes('yoga')) {
    return 'bg-rose-50 text-rose-700 ring-rose-100';
  }
  if (key.includes('comp') || key.includes('it') || key.includes('code')) {
    return 'bg-cyan-50 text-cyan-700 ring-cyan-100';
  }
  return 'bg-slate-100 text-slate-700 ring-slate-200';
}

const DEFAULT_PERIODS: TimetablePeriodSlot[] = [
  { id: 'p1', short: 'P1', name: 'Period 1', startTime: '08:00', endTime: '08:45', kind: 'teaching' },
  { id: 'p2', short: 'P2', name: 'Period 2', startTime: '08:45', endTime: '09:30', kind: 'teaching' },
  { id: 'p3', short: 'P3', name: 'Period 3', startTime: '09:30', endTime: '10:15', kind: 'teaching' },
  { id: 'break', short: 'Break', name: 'Recess', startTime: '10:15', endTime: '10:45', kind: 'break' },
  { id: 'p4', short: 'P4', name: 'Period 4', startTime: '10:45', endTime: '11:30', kind: 'teaching' },
  { id: 'p5', short: 'P5', name: 'Period 5', startTime: '11:30', endTime: '12:15', kind: 'teaching' },
  { id: 'p6', short: 'P6', name: 'Period 6', startTime: '12:15', endTime: '13:00', kind: 'teaching' },
];

function formatPeriodTime(start: string, end: string) {
  const pretty = (value: string) => {
    const [hRaw, mRaw] = value.split(':');
    const h = Number(hRaw);
    const m = mRaw || '00';
    if (!Number.isFinite(h)) return value;
    const suffix = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 || 12;
    return `${String(hour12).padStart(2, '0')}:${m} ${suffix}`;
  };
  return `${pretty(start)} – ${pretty(end)}`;
}

function resolvePeriodsForClass(
  className: string,
  configs: TimetablePeriodConfig[],
  classId?: string,
): TimetablePeriodSlot[] {
  const savedConfig = configs.find(row =>
    classId
      ? row.classId === classId
      : row.className === className
  );

  const saved = savedConfig?.periods;

  if (Array.isArray(saved) && saved.length > 0) {
    return saved.map((slot, index) => ({
      id: slot.id || `slot-${index}`,
      short: slot.short || `P${index + 1}`,
      name: slot.name || slot.short || `Period ${index + 1}`,
      startTime: slot.startTime || '08:00',
      endTime: slot.endTime || '08:45',
      kind: slot.kind === 'break' ? 'break' : 'teaching',
    }));
  }

  return DEFAULT_PERIODS.map(slot => ({ ...slot }));
}

export const TimetablePage: React.FC = () => {
  const { classes, addClass, timetable, updateTimetableCell, timetablePeriodConfigs, saveTimetablePeriods, showToast } = useApp();
  const [selectedClass, setSelectedClass] = useState(() => classes[0]?.name || '');
  const [periods, setPeriods] = useState<TimetablePeriodSlot[]>(() =>
    resolvePeriodsForClass(classes[0]?.name || '', []),
  );
  const [showAddClass, setShowAddClass] = useState(false);
  const [newClassName, setNewClassName] = useState('');
  const [newTeacher, setNewTeacher] = useState('');
  const [newRoom, setNewRoom] = useState('');
  const [editingCell, setEditingCell] = useState<{ day: string; periodIndex: number; currentValue: string } | null>(null);
  const [cellSubjectInput, setCellSubjectInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [periodsOpen, setPeriodsOpen] = useState(false);
  const [draftPeriods, setDraftPeriods] = useState<TimetablePeriodSlot[]>([]);
  const [savingPeriods, setSavingPeriods] = useState(false);

  const days = useMemo(
    () => ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    [],
  );

  const selectedClassMeta = classes.find(
    item => item.name === selectedClass
  );

  const selectedClassId = selectedClassMeta?.id;

  useEffect(() => {
    if (classes.length === 0) {
      setSelectedClass('');
      return;
    }
    if (!classes.some((item) => item.name === selectedClass)) {
      const firstName = classes[0]?.name;
      if (firstName) setSelectedClass(firstName);
    }
  }, [classes, selectedClass]);

  useEffect(() => {
    setPeriods(resolvePeriodsForClass(
      selectedClass,
      timetablePeriodConfigs,
      selectedClassId
    ));
  }, [selectedClass, selectedClassId, timetablePeriodConfigs]);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newClassName.trim();
    if (!name) return;
    if (classes.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
      showToast('Class exists', `${name} is already in the timetable list.`, 'warning');
      return;
    }
    await addClass({
      name,
      grade: 'General',
      sections: ['A'],
      totalStudents: 0,
      capacity: 40,
      classTeacher: newTeacher.trim() || 'Assigned Faculty',
      roomNo: newRoom.trim() || 'Room TBD',
    });
    setSelectedClass(name);
    setShowAddClass(false);
    setNewClassName('');
    setNewTeacher('');
    setNewRoom('');
  };

  const getSubjectAt = (day: string, periodIndex: number) => {
    if (periods[periodIndex]?.kind === 'break') return 'BREAK';
    const match = timetable.find(entry =>
      selectedClassId
        ? entry.classId === selectedClassId &&
        entry.day === day &&
        entry.periodIndex === periodIndex
        : entry.className === selectedClass &&
        entry.day === day &&
        entry.periodIndex === periodIndex
    );
    return match?.subject?.trim() ? match.subject : '';
  };

  const stats = useMemo(() => {
    const teachingIndexes = periods
      .map((period, index) => (period.kind === 'teaching' ? index : -1))
      .filter((index) => index >= 0);
    const teachingSlots = days.length * teachingIndexes.length;
    let filled = 0;

    for (const day of days) {
      for (const idx of teachingIndexes) {
        const match = timetable.find(entry =>
          selectedClassId
            ? entry.classId === selectedClassId &&
            entry.day === day &&
            entry.periodIndex === idx
            : entry.className === selectedClass &&
            entry.day === day &&
            entry.periodIndex === idx
        );
        if (match?.subject?.trim()) filled += 1;
      }
    }

    return {
      teachingSlots,
      filled,
      free: Math.max(0, teachingSlots - filled),
      coverage: teachingSlots === 0 ? 0 : Math.round((filled / teachingSlots) * 100),
    };
  }, [days, periods, timetable, selectedClass, selectedClassId]);

  const openCellEdit = (day: string, periodIndex: number) => {
    if (periods[periodIndex]?.kind === 'break') return;
    const current = getSubjectAt(day, periodIndex);
    setEditingCell({ day, periodIndex, currentValue: current });
    setCellSubjectInput(current);
  };

  const handleSaveCell = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCell) return;
    setSaving(true);
    try {
      await updateTimetableCell(
        selectedClass,
        editingCell.day,
        editingCell.periodIndex,
        cellSubjectInput.trim(),
        selectedClassId
      );
      setEditingCell(null);
    } finally {
      setSaving(false);
    }
  };

  const openPeriodsEditor = () => {
    setDraftPeriods(periods.map((slot) => ({ ...slot })));
    setPeriodsOpen(true);
  };

  const updateDraft = (index: number, patch: Partial<TimetablePeriodSlot>) => {
    setDraftPeriods((prev) => prev.map((slot, i) => (i === index ? { ...slot, ...patch } : slot)));
  };

  const addDraftPeriod = (kind: 'teaching' | 'break' = 'teaching') => {
    const teachingCount = draftPeriods.filter((slot) => slot.kind === 'teaching').length;
    setDraftPeriods((prev) => [
      ...prev,
      {
        id: `slot-${Date.now()}`,
        short: kind === 'break' ? 'Break' : `P${teachingCount + 1}`,
        name: kind === 'break' ? 'Recess' : `Period ${teachingCount + 1}`,
        startTime: prev[prev.length - 1]?.endTime || '13:00',
        endTime: '13:45',
        kind,
      },
    ]);
  };

  const removeDraftPeriod = (index: number) => {
    if (draftPeriods.length <= 1) {
      showToast('Keep one period', 'Timetable needs at least one column.', 'warning');
      return;
    }
    setDraftPeriods((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSavePeriods = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: TimetablePeriodSlot[] = draftPeriods.map((slot, index) => ({
      id: slot.id || `slot-${index}`,
      short: slot.short.trim() || (slot.kind === 'break' ? 'Break' : `P${index + 1}`),
      name: slot.name.trim() || slot.short.trim() || `Period ${index + 1}`,
      startTime: slot.startTime || '08:00',
      endTime: slot.endTime || '08:45',
      kind: slot.kind === 'break' ? 'break' : 'teaching',
    }));
    setSavingPeriods(true);
    try {
      const classId = selectedClassId;

      if (!classId) {
        showToast('Class Required', 'Select a valid class before saving.', 'warning');
        return;
      }
      await saveTimetablePeriods(selectedClass, cleaned, classId);
      setPeriods(cleaned);
      setPeriodsOpen(false);
      showToast(
        'Periods Updated',
        `${selectedClass} timetable configuration saved successfully.`,
        'success'
      );
    } catch {
      // toast handled in context
    } finally {
      setSavingPeriods(false);
    }
  };

  const periodLabel = (index: number) => periods[index]?.name || `Period ${index + 1}`;
  const field =
    'w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-sm font-medium text-slate-800 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white';

  return (
    <div className="cms-page min-w-0 space-y-4 sm:space-y-5">
      <PageHeader
        eyebrow="Classes"
        title="Weekly Class Timetable"
        description="Plan the week by period — customize times per class, then click any slot to assign a subject"
        actions={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
            <Button
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setShowAddClass(true)}
              className="w-full sm:w-auto"
            >
              Add Class
            </Button>
            <Button
              leftIcon={<Settings2 className="h-4 w-4" />}
              variant="secondary"
              onClick={openPeriodsEditor}
              disabled={!selectedClass}
              className="w-full sm:w-auto"
            >
              Customize periods
            </Button>
            {classes.length > 0 ? (
              <Select
                value={selectedClassId || ''}
                onChange={(id) => {
                  const selected = classes.find(item => item.id === id);

                  if (selected) {
                    setSelectedClass(selected.name);
                    setEditingCell(null);
                  }
                }}
                size="sm"
                className="w-full sm:w-48"
                options={classes.map(item => ({
                  value: item.id,
                  label: item.name
                }))}
              />
            ) : null}
          </div>
        }
      />

      {classes.length === 0 ? (
        <EmptyState
          icon={<School className="h-7 w-7" />}
          title="No classes yet"
          description="Add a class first. It will appear in the timetable dropdown so you can set that class's weekly schedule."
          action={
            <Button
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setShowAddClass(true)}
              className="w-full sm:w-auto"
            >
              Add Class
            </Button>
          }
        />
      ) : (
        <div className="min-w-0 space-y-4 sm:space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: 'Active class',
                value: selectedClass,
                hint: selectedClassMeta?.classTeacher || 'Class schedule',
                icon: <School className="h-4 w-4" />,
                tone: 'from-blue-600 to-sky-500',
              },
              {
                label: 'Filled periods',
                value: String(stats.filled),
                hint: `of ${stats.teachingSlots} teaching slots`,
                icon: <BookOpen className="h-4 w-4" />,
                tone: 'from-emerald-600 to-teal-500',
              },
              {
                label: 'Free slots',
                value: String(stats.free),
                hint: 'Ready to assign',
                icon: <Clock className="h-4 w-4" />,
                tone: 'from-slate-700 to-slate-500',
              },
              {
                label: 'Coverage',
                value: `${stats.coverage}%`,
                hint: 'Week filled',
                icon: <CalendarDays className="h-4 w-4" />,
                tone: 'from-indigo-600 to-violet-500',
              },
            ].map((card) => (
              <div key={card.label} className="cms-panel min-w-0 overflow-hidden">
                <div className="flex items-start gap-3 p-3.5 sm:p-4">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${card.tone} text-white shadow-md`}
                  >
                    {card.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">{card.label}</p>
                    <p className="mt-0.5 truncate font-[family-name:var(--font-display)] text-lg font-bold text-slate-900 dark:text-white">
                      {card.value}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">{card.hint}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <section className="cms-panel min-w-0 overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-3.5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                  {selectedClass} · Weekly grid
                </h3>
                <p className="text-xs text-slate-500">
                  Click a period to edit · Use Customize periods for class-specific times
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold sm:gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                    Free
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                    Subject
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                    <Coffee className="h-3 w-3" />
                    Recess
                  </span>
                </div>
                <Button size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={openPeriodsEditor}>
                  Periods
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left">
                <thead>
                  <tr className="bg-[linear-gradient(135deg,#0f172a_0%,#1e3a8a_55%,#2563eb_100%)] text-white">
                    <th className="sticky left-0 z-20 w-24 bg-[linear-gradient(135deg,#0f172a_0%,#1e3a8a_100%)] px-2.5 py-3 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-300 sm:w-32 sm:px-3 sm:py-3.5">
                      Day
                    </th>
                    {periods.map((period) => (
                      <th
                        key={period.id}
                        className={`min-w-[6.5rem] px-2 py-2.5 text-center sm:min-w-[7.5rem] sm:py-3 ${period.kind === 'break' ? 'bg-amber-500/20' : ''
                          }`}
                      >
                        <div className="text-[11px] font-bold tracking-wide">{period.short}</div>
                        <div className="mt-0.5 whitespace-nowrap text-[9px] font-medium text-white/75 sm:text-[10px]">
                          {formatPeriodTime(period.startTime, period.endTime)}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {days.map((day, dayIndex) => (
                    <tr key={day} className={dayIndex % 2 === 0 ? 'bg-white dark:bg-slate-950' : 'bg-slate-50/60 dark:bg-slate-900/40'}>
                      <td className="sticky left-0 z-10 border-r border-slate-100 bg-inherit px-2.5 py-2 dark:border-slate-800 sm:px-3 sm:py-2.5">
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-100">{day.slice(0, 3)}<span className="hidden sm:inline">{day.slice(3)}</span></div>
                        <div className="text-[10px] font-medium text-slate-400">Day {dayIndex + 1}</div>
                      </td>
                      {periods.map((period, idx) => {
                        const subject = getSubjectAt(day, idx);
                        const isBreak = period.kind === 'break';
                        const isFree = !isBreak && !subject;

                        if (isBreak) {
                          return (
                            <td key={`${day}-${period.id}`} className="border-r border-slate-100 p-1.5 last:border-r-0 dark:border-slate-800">
                              <div className="flex h-14 flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-amber-50 to-orange-50 text-amber-700 ring-1 ring-amber-100/80 sm:h-[4.25rem] dark:from-amber-950/30 dark:to-orange-950/20 dark:text-amber-300 dark:ring-amber-900/40">
                                <Coffee className="mb-0.5 h-3.5 w-3.5 sm:mb-1" />
                                <span className="text-[10px] font-bold uppercase tracking-wide">{period.short}</span>
                              </div>
                            </td>
                          );
                        }

                        return (
                          <td key={`${day}-${period.id}`} className="border-r border-slate-100 p-1.5 last:border-r-0 dark:border-slate-800">
                            <button
                              type="button"
                              onClick={() => openCellEdit(day, idx)}
                              title="Click to edit period"
                              className={`group flex h-14 w-full cursor-pointer flex-col items-center justify-center rounded-2xl px-2 text-center transition sm:h-[4.25rem] ${isFree
                                ? 'border border-dashed border-slate-200 bg-white text-slate-400 hover:border-blue-300 hover:bg-blue-50/60 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-950'
                                : `ring-1 ${subjectChipClass(subject)} hover:shadow-sm hover:brightness-[0.98]`
                                }`}
                            >
                              {isFree ? (
                                <>
                                  <Plus className="mb-0.5 h-3.5 w-3.5 opacity-60 transition group-hover:opacity-100 sm:mb-1" />
                                  <span className="text-[10px] font-semibold">Free</span>
                                </>
                              ) : (
                                <>
                                  <span className="line-clamp-2 text-[11px] font-bold leading-snug">{subject}</span>
                                  <span className="mt-1 inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wide opacity-60 transition group-hover:opacity-100">
                                    <Pencil className="h-2.5 w-2.5" />
                                    Edit
                                  </span>
                                </>
                              )}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      <Modal
        open={showAddClass}
        onClose={() => setShowAddClass(false)}
        size="md"
        title="Add class"
        description="This class is saved in this browser and listed in the timetable dropdown"
        icon={<School className="h-5 w-5" />}
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => setShowAddClass(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button type="submit" form="timetable-add-class-form" className="w-full sm:w-auto">
              Create class
            </Button>
          </div>
        }
      >
        <form id="timetable-add-class-form" onSubmit={handleCreateClass} className="space-y-3 text-xs">
          <div>
            <label className="cms-label">Class name</label>
            <input
              type="text"
              placeholder="e.g. Class 10 A"
              value={newClassName}
              onChange={(e) => setNewClassName(e.target.value)}
              required
              className={field}
            />
          </div>
          <div>
            <label className="cms-label">Class teacher</label>
            <input
              type="text"
              placeholder="e.g. Dr. Harish Sen"
              value={newTeacher}
              onChange={(e) => setNewTeacher(e.target.value)}
              className={field}
            />
          </div>
          <div>
            <label className="cms-label">Room</label>
            <input
              type="text"
              placeholder="e.g. Block E - 101"
              value={newRoom}
              onChange={(e) => setNewRoom(e.target.value)}
              className={field}
            />
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editingCell)}
        onClose={() => {
          if (!saving) setEditingCell(null);
        }}
        size="md"
        title="Edit period"
        description={
          editingCell
            ? `${selectedClass} · ${editingCell.day} · ${periodLabel(editingCell.periodIndex)}`
            : undefined
        }
        icon={<Pencil className="h-5 w-5" />}
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" disabled={saving} onClick={() => setEditingCell(null)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button type="submit" form="timetable-cell-form" loading={saving} className="w-full sm:w-auto">
              Save period
            </Button>
          </div>
        }
      >
        <form id="timetable-cell-form" onSubmit={handleSaveCell} className="space-y-4">
          <div>
            <label className="cms-label">Subject / activity</label>
            <input
              type="text"
              placeholder="e.g. Mathematics, English, Physics Lab"
              value={cellSubjectInput}
              onChange={(e) => setCellSubjectInput(e.target.value)}
              className={field}
              autoFocus
            />
            <p className="mt-2 text-[11px] text-slate-500">Leave empty and save to mark the slot as free.</p>
          </div>
        </form>
      </Modal>

      <Modal
        open={periodsOpen}
        onClose={() => {
          if (!savingPeriods) setPeriodsOpen(false);
        }}
        size="xl"
        title="Customize timetable periods"
        description={`${selectedClass} — set labels, start/end times, and recess columns`}
        icon={<Settings2 className="h-5 w-5" />}
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" disabled={savingPeriods} onClick={() => setPeriodsOpen(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button type="submit" form="timetable-periods-form" loading={savingPeriods} className="w-full sm:w-auto">
              Save periods
            </Button>
          </div>
        }
      >
        <form id="timetable-periods-form" onSubmit={handleSavePeriods} className="space-y-4">
          <div className="space-y-3">
            {draftPeriods.map((slot, index) => (
              <div
                key={slot.id}
                className={`grid grid-cols-1 gap-3 rounded-2xl border p-3 sm:grid-cols-2 lg:grid-cols-[4.5rem_1fr_1fr_7.5rem_7.5rem_auto] lg:items-end ${slot.kind === 'break'
                  ? 'border-amber-200 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/20'
                  : 'border-slate-200 bg-slate-50/70 dark:border-slate-700 dark:bg-slate-900/40'
                  }`}
              >
                <div>
                  <label className="cms-label">Code</label>
                  <input
                    className={field}
                    value={slot.short}
                    onChange={(e) => updateDraft(index, { short: e.target.value })}
                    placeholder="P1"
                  />
                </div>
                <div>
                  <label className="cms-label">Label</label>
                  <input
                    className={field}
                    value={slot.name}
                    onChange={(e) => updateDraft(index, { name: e.target.value })}
                    placeholder="Period 1"
                  />
                </div>
                <div>
                  <label className="cms-label">Type</label>
                  <Select
                    value={slot.kind}
                    onChange={(value) => updateDraft(index, { kind: value as 'teaching' | 'break' })}
                    options={[
                      { value: 'teaching', label: 'Teaching' },
                      { value: 'break', label: 'Recess / Break' },
                    ]}
                  />
                </div>
                <div>
                  <label className="cms-label">Start</label>
                  <input
                    type="time"
                    className={field}
                    value={slot.startTime}
                    onChange={(e) => updateDraft(index, { startTime: e.target.value })}
                  />
                </div>
                <div>
                  <label className="cms-label">End</label>
                  <input
                    type="time"
                    className={field}
                    value={slot.endTime}
                    onChange={(e) => updateDraft(index, { endTime: e.target.value })}
                  />
                </div>
                <div className="flex items-center justify-end lg:pb-0.5">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => removeDraftPeriod(index)}
                    className="w-full lg:w-auto"
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button type="button" variant="secondary" leftIcon={<Plus className="h-4 w-4" />} onClick={() => addDraftPeriod('teaching')} className="w-full sm:w-auto">
              Add period
            </Button>
            <Button type="button" variant="secondary" leftIcon={<Coffee className="h-4 w-4" />} onClick={() => addDraftPeriod('break')} className="w-full sm:w-auto">
              Add recess
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setDraftPeriods(DEFAULT_PERIODS.map((slot) => ({ ...slot })))}
              className="w-full sm:w-auto"
            >
              Reset defaults
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
