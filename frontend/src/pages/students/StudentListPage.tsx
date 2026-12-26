import React, { useEffect, useMemo, useState } from 'react';
import { GraduationCap, Plus, Search, Filter, Download, Trash2, KeyRound, Pencil, AlertTriangle, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Student } from '../../types';
import { Button, EmptyState, Modal, PageHeader, Select } from '../../components/ui';
import { AddStudentModal } from '../../components/modals/AddStudentModal';
import { EditStudentModal } from '../../components/modals/EditStudentModal';

type StudentListPageProps = {
  openAddOnMount?: boolean;
};

const PAGE_SIZE = 10;

const SUBJECT_SHORTFORMS: Record<string, string> = {
  mathematics: 'MATH',
  math: 'MATH',
  maths: 'MATH',
  physics: 'PHY',
  chemistry: 'CHEM',
  biology: 'BIO',
  english: 'ENG',
  history: 'HIST',
  geography: 'GEO',
  economics: 'ECON',
  'computer science': 'CS',
  computers: 'CS',
  'information technology': 'IT',
  'physical education': 'PE',
  hindi: 'HIN',
  marathi: 'MAR',
  sanskrit: 'SAN',
};

function toSubjectShortform(name: string, code?: string): string {
  if (code && code.trim()) {
    return code.trim().toUpperCase();
  }
  const normalized = name.trim().toLowerCase();
  if (SUBJECT_SHORTFORMS[normalized]) {
    return SUBJECT_SHORTFORMS[normalized];
  }

  const words = name
    .trim()
    .split(/\s+/)
    .filter(word => !['and', 'of', 'the', '&'].includes(word.toLowerCase()));
  if (words.length >= 2) {
    return words
      .slice(0, 3)
      .map(word => word[0])
      .join('')
      .toUpperCase();
  }

  return name.trim().slice(0, 4).toUpperCase();
}

export const StudentListPage: React.FC<StudentListPageProps> = ({
  openAddOnMount = false,
}) => {
  const {
    students,
    subjects,
    setStudents,
    setCurrentRoute,
    updateStudent,
    deleteStudent,
    grantStudentLogin,
    showToast,
  } = useApp();

  // Search and filters
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);

  // Add student
  const [addOpen, setAddOpen] = useState(openAddOnMount);
  // Edit student
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editSubmitting, setEditSubmitting] = useState(false);
  // Delete confirmation
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  // Student login
  const [loginStudent, setLoginStudent] = useState<Student | null>(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const [, setLoginShare] = useState<{
    email: string;
    temporaryPassword: string;
  } | null>(null);
  const [generatedCredentials, setGeneratedCredentials] =
    useState<{ email: string; password: string } | null>(null);
  const [showCredentials, setShowCredentials] = useState(false);

  useEffect(() => {
    if (openAddOnMount) {
      setAddOpen(true);
    }
  }, [openAddOnMount]);

  const subjectById = useMemo(
    () => new Map((subjects || []).map(subject => [subject.id, subject])),
    [subjects],
  );

  const getStudentSubjectBadges = (student: Student) => {
    const ids = student.subjectIds || [];
    const names = student.subjectNames || [];

    const linkedSubjects = ids.map((id) => {
      const subject = subjectById.get(id);
      const label = subject?.name || id;
      const code = (subject as { code?: string } | undefined)?.code;

      return {
        id,
        label,
        shortform: toSubjectShortform(label, code),
      };
    });

    const linkedNames = new Set(
      linkedSubjects.map((item) => item.label.trim().toLowerCase())
    );

    const typedSubjects = names
      .filter((name) => !linkedNames.has(name.trim().toLowerCase()))
      .map((name, index) => ({
        id: `typed-${student.id}-${index}`,
        label: name,
        shortform: toSubjectShortform(name),
      }));

    return [...linkedSubjects, ...typedSubjects];
  };

  // Admission date formatter
  const formatAdmissionDate = (date?: string | null) => {
    if (!date) return '—';
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) {
      return '—';
    }
    return parsedDate.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    });
  };

  // Filter students
  const filtered = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return students.filter(student => {
      const matchSearch =
        !searchValue ||
        (student.name || '').toLowerCase().includes(searchValue) ||
        (student.admissionNo || '').toLowerCase().includes(searchValue) ||
        String(student.rollNo || '').toLowerCase().includes(searchValue);

      const matchClass =
        classFilter === 'All' || student.className === classFilter;
      const matchStatus =
        statusFilter === 'All' || student.feeStatus === statusFilter;

      return matchSearch && matchClass && matchStatus;
    });
  }, [students, search, classFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  useEffect(() => {
    setCurrentPage(1);
  }, [search, classFilter, statusFilter]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const paginatedStudents = filtered.slice(startIndex, startIndex + PAGE_SIZE);

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      'Sr No',
      'Admission No',
      'Student Name',
      'Admission Date',
      'Class',
      'Section',
      'Roll No',
      'Subjects',
      "School Name",
      "School Standard",
      "School Division",
      'Parent Name',
      'Parent Phone',
      'Fee Status',
      'Attendance Rate',
    ];

    const escapeCSV = (value: unknown) =>
      `"${String(value ?? '').replace(/"/g, '""')}"`;

    const rows = filtered.map((student, index) => [
      index + 1,
      student.admissionNo,
      student.name,
      formatAdmissionDate(student.admissionDate),
      student.className,
      student.section,
      student.rollNo,
      getStudentSubjectBadges(student)
        .map(badge => badge.shortform)
        .join(' | '),
      student.schoolName || "",
      student.schoolStandard || "",
      student.schoolDivision || "",
      student.parentName,
      student.parentPhone,
      student.feeStatus,
      `${student.attendanceRate}%`,
    ]);

    const csvContent = [
      headers.map(escapeCSV).join(','),
      ...rows.map(row => row.map(escapeCSV).join(',')),
    ].join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], {
      type: 'text/csv;charset=utf-8;',
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Student_List_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(
      'Export Complete',
      `Exported ${filtered.length} student records to CSV.`,
      'info'
    );
  };

  // Add student handlers
  const openAdd = () => setAddOpen(true);
  const closeAdd = () => {
    setAddOpen(false);

    if (openAddOnMount) {
      setCurrentRoute('students/student-list');
    }
  };

  // Edit student handlers
  const openEdit = (student: Student) => {
    setEditingStudent(student);
  };

  const closeEdit = () => {
    if (!editSubmitting) {
      setEditingStudent(null);
    }
  };

  const handleEditSave = async (changes: Partial<Student>) => {
    if (!editingStudent || editSubmitting) return;
    setEditSubmitting(true);
    try {
      await updateStudent(editingStudent.id, changes);
      showToast(
        'Student Updated',
        `${editingStudent.name}'s details have been updated successfully.`,
        'success'
      );
      setEditingStudent(null);
    } catch (error) {
      showToast(
        'Update Failed',
        error instanceof Error
          ? error.message
          : 'Unable to update student details.',
        'warning'
      );
    } finally {
      setEditSubmitting(false);
    }
  };

  // Update student photo after upload
  const handlePhotoUploaded = (photoUrl: string) => {
    if (!editingStudent) return;
    setStudents(previousStudents =>
      previousStudents.map(student =>
        student.id === editingStudent.id
          ? { ...student, avatar: photoUrl }
          : student
      )
    );
    setEditingStudent(previous => {
      if (!previous) return null;
      return {
        ...previous,
        avatar: photoUrl,
      };
    });
  };

  // Delete confirmation handlers
  const openDelete = (student: Student) => {
    setDeletingStudent(student);
  };

  const closeDelete = () => {
    if (!deleteSubmitting) {
      setDeletingStudent(null);
    }
  };

  const handleDelete = async () => {
    if (!deletingStudent || deleteSubmitting) return;
    setDeleteSubmitting(true);
    try {
      await deleteStudent(deletingStudent.id);
      showToast(
        'Student Archived',
        `${deletingStudent.name}'s record has been archived successfully.`,
        'success'
      );
      setDeletingStudent(null);
    } catch (error) {
      showToast(
        'Archive Failed',
        error instanceof Error
          ? error.message
          : 'Unable to archive this student.',
        'warning'
      );
    } finally {
      setDeleteSubmitting(false);
    }
  };

  // Student login
  const openLogin = (student: Student) => {
    setLoginStudent(student);
    setLoginEmail(student.loginEmail || '');
    setLoginPassword('');
    setLoginShare(null);
  };

  const closeLogin = () => {
    if (!loginSubmitting) {
      setLoginStudent(null);
      setLoginShare(null);
    }
  };

  const handleLoginSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    if (!loginStudent || loginSubmitting) return;
    setLoginSubmitting(true);
    try {
      const credentials = await grantStudentLogin(
        loginStudent.id,
        loginEmail,
        loginPassword,
        loginStudent
      );
      setLoginShare(credentials);
      setGeneratedCredentials({
        email: credentials.email,
        password: credentials.temporaryPassword,
      });
      setShowCredentials(true);
      showToast(
        'Login Provisioned',
        `Portal access created for ${loginStudent.name}.`,
        'success'
      );
    } catch (error) {
      showToast(
        'Login Not Created',
        error instanceof Error
          ? error.message
          : 'Could not create the student login.',
        'warning'
      );
    } finally {
      setLoginSubmitting(false);
    }
  };

  return (
    <div className="min-w-0 space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Student Directory"
        description="Manage enrolled student records, attendance rates, and admission details."
        actions={
          <>
            <Button
              variant="secondary"
              leftIcon={<Download className="w-4 h-4" />}
              onClick={handleExportCSV}
            >
              Export CSV
            </Button>
            <Button
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={openAdd}
            >
              Add Student
            </Button>
          </>
        }
      />

      {/* Add Student Modal */}
      <AddStudentModal open={addOpen} onClose={closeAdd} />

      {/* Edit Student Modal */}
      {editingStudent && (
        <EditStudentModal
          open={Boolean(editingStudent)}
          student={editingStudent}
          onClose={closeEdit}
          onSave={handleEditSave}
          onPhotoUploaded={handlePhotoUploaded}
        />
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deletingStudent)}
        onClose={closeDelete}
        title="Archive Student"
        description="Please review this action before proceeding."
        size="md"
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={deleteSubmitting}
              onClick={closeDelete}
            >
              Cancel
            </Button>

            <Button
              type="button"
              disabled={deleteSubmitting}
              onClick={handleDelete}
            >
              {deleteSubmitting ? 'Archiving...' : 'Yes, Archive'}
            </Button>
          </>
        }
      >
        {deletingStudent && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-rose-800">
                  Are you sure?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-rose-700">
                  You are about to archive the student record of{' '}
                  <strong>{deletingStudent.name}</strong>.
                </p>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-slate-500">Student Name</span>
                <span className="text-right font-bold text-slate-800">
                  {deletingStudent.name}
                </span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-slate-500">Admission Number</span>
                <span className="font-bold text-slate-800">
                  {deletingStudent.admissionNo}
                </span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-slate-500">Class</span>
                <span className="font-bold text-slate-800">
                  {deletingStudent.className} - {deletingStudent.section}
                </span>
              </div>
            </div>
            <p className="text-[11px] text-slate-500">
              This action archives the student record. It does not represent
              permanent deletion of the database record.
            </p>
          </div>
        )}
      </Modal>

      {/* Student Login Modal */}
      <Modal
        open={Boolean(loginStudent)}
        onClose={closeLogin}
        title="Student Login"
        description={loginStudent ? `Portal access for ${loginStudent.name}` : ''}
        size="md"
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={loginSubmitting}
              onClick={closeLogin}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="student-login-form"
              disabled={loginSubmitting}
            >
              {loginSubmitting ? 'Provisioning...' : 'Save Login'}
            </Button>
          </>
        }
      >
        <form
          id="student-login-form"
          className="space-y-4"
          onSubmit={handleLoginSubmit}
        >
          <div>
            <label className="cms-label">Login Email</label>
            <input
              required
              type="email"
              value={loginEmail}
              onChange={event => setLoginEmail(event.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              placeholder="student@school.edu"
            />
          </div>

          <div>
            <label className="cms-label">Temporary Password</label>
            <input
              required
              minLength={8}
              type="text"
              value={loginPassword}
              onChange={event => setLoginPassword(event.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              placeholder="At least 8 characters"
            />
          </div>
        </form>
      </Modal>

      {/* Search and Filter Bar */}
      <div className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900 md:flex-row md:items-center">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by student name, adm no..."
            value={search}
            onChange={event => setSearch(event.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Filter className="h-3.5 w-3.5" />
            <span>Class:</span>
          </div>
          <Select
            value={classFilter}
            onChange={setClassFilter}
            size="sm"
            className="w-36"
            options={[
              { value: 'All', label: 'All Classes' },
              { value: 'Class 1', label: 'Class 1' },
              { value: 'Class 2', label: 'Class 2' },
              { value: 'Class 3', label: 'Class 3' },
              { value: 'Class 4', label: 'Class 4' },
              { value: 'Class 5', label: 'Class 5' },
              { value: 'Class 6', label: 'Class 6' },
              { value: 'Class 7', label: 'Class 7' },
              { value: 'Class 8', label: 'Class 8' },
              { value: 'Class 9', label: 'Class 9' },
              { value: 'Class 10', label: 'Class 10' },
            ]}
          />
          {/* <Select
            value={statusFilter}
            onChange={setStatusFilter}
            size="sm"
            className="w-32"
            options={[
              { value: 'All', label: 'All Fee Status' },
              { value: 'Paid', label: 'Paid' },
              { value: 'Partial', label: 'Partial' },
              { value: 'Pending', label: 'Pending' },
            ]}
          /> */}
        </div>
      </div>

      {/* Student Directory Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1080px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase tracking-wider text-slate-400 dark:border-slate-800 dark:bg-slate-800/60">
              <tr>
                <th className="w-16 px-4 py-3.5">Sr. No.</th>
                <th className="px-4 py-3.5">Student</th>
                <th className="px-3 py-3.5">Admission No / Roll</th>
                <th className="px-3 py-3.5">Admission Date</th>
                <th className="px-3 py-3.5">Class</th>
                <th className="px-3 py-3.5">Subjects</th>
                <th className="px-3 py-3.5">School Information</th>
                <th className="px-3 py-3.5">Guardian</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedStudents.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-0">
                    <EmptyState
                      icon={<GraduationCap className="h-7 w-7" />}
                      title="No student records found"
                      description="Register new students through the admission form."
                      action={
                        <Button
                          size="sm"
                          leftIcon={<Plus className="h-4 w-4" />}
                          onClick={openAdd}
                        >
                          Enroll Student Now
                        </Button>
                      }
                    />
                  </td>
                </tr>
              ) : (
                paginatedStudents.map((student, index) => {
                  const subjectBadges = getStudentSubjectBadges(student);

                  return (
                    <tr
                      key={student.id}
                      className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/50"
                    >
                      <td className="px-4 py-3">
                        <span className="font-bold text-slate-500 dark:text-slate-400">
                          {startIndex + index + 1}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {student.avatar ? (
                            <img
                              src={student.avatar}
                              alt={student.name}
                              className="h-9 w-9 shrink-0 rounded-full border border-slate-200 object-cover shadow-xs dark:border-slate-700"
                            />
                          ) : (
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-xs font-bold text-slate-500 dark:border-slate-700 dark:bg-slate-800">
                              {student.name?.charAt(0)?.toUpperCase() || 'S'}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-slate-800 dark:text-white">
                              {student.name}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {student.gender} • DOB: {student.dob}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3 font-semibold text-slate-700 dark:text-slate-300">
                        <div>{student.admissionNo}</div>
                        <div className="text-[10px] text-slate-400">
                          Roll: {student.rollNo}
                        </div>
                      </td>

                      <td className="px-3 py-3">
                        <span className="whitespace-nowrap font-semibold text-slate-600 dark:text-slate-300">
                          {formatAdmissionDate(student.admissionDate)}
                        </span>
                      </td>

                      <td className="px-3 py-3">
                        <span className="whitespace-nowrap rounded-md bg-slate-100 px-2 py-1 font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {student.className || '—'}
                        </span>
                      </td>

                      <td className="px-3 py-3">
                        {subjectBadges.length > 0 ? (
                          <div className="flex max-w-[200px] flex-wrap gap-1">
                            {subjectBadges.map(badge => (
                              <span
                                key={badge.id}
                                title={badge.label}
                                className="rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
                              >
                                {badge.shortform}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="px-3 py-3">
                        <div className="min-w-[150px]">
                          <p className="font-semibold text-slate-800 dark:text-slate-200">
                            {student.schoolName || "Not provided"}
                          </p>

                          {student.schoolStandard || student.schoolDivision ? (
                            <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                              {[
                                student.schoolStandard
                                  ? `Std. ${student.schoolStandard}`
                                  : "",
                                student.schoolDivision
                                  ? `Division ${student.schoolDivision}`
                                  : "",
                              ]
                                .filter(Boolean)
                                .join(" • ")}
                            </p>
                          ) : null}

                          {student.academicLevel ? (
                            <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                              <span className="font-semibold text-slate-600 dark:text-slate-300">
                                Academic level:
                              </span>{" "}
                              {student.academicLevel}
                            </p>
                          ) : null}

                          <div className="mt-2 space-y-1">
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">
                              <span className="font-bold text-slate-600 dark:text-slate-300">
                                Mon-Fri:
                              </span>{" "}
                              {student.weekdaySchoolTiming || "Not provided"}
                            </p>

                            <p className="text-[10px] text-slate-500 dark:text-slate-400">
                              <span className="font-bold text-slate-600 dark:text-slate-300">
                                Saturday:
                              </span>{" "}
                              {student.saturdaySchoolTiming || "Not provided"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3">
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          {student.parentName}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {student.parentPhone}
                        </p>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(student)}
                            className="cursor-pointer rounded-lg p-2 text-slate-500 transition-colors hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-900/30"
                            title="Edit Student"
                            aria-label={`Edit ${student.name}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => openLogin(student)}
                            className="cursor-pointer rounded-lg p-2 text-slate-500 transition-colors hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-900/30"
                            title="Student Login"
                            aria-label={`Manage login for ${student.name}`}
                          >
                            <KeyRound className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => openDelete(student)}
                            className="cursor-pointer rounded-lg p-2 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-900/30"
                            title="Archive Student"
                            aria-label={`Archive ${student.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer with 10-record Pagination */}
        {filtered.length > 0 && (
          <div className="flex flex-col items-start justify-between gap-3 border-t border-slate-100 px-4 py-3 dark:border-slate-800 sm:flex-row sm:items-center">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Showing{' '}
              <span className="font-bold text-slate-800 dark:text-white">
                {startIndex + 1}–{Math.min(startIndex + PAGE_SIZE, filtered.length)}
              </span>{' '}
              of{' '}
              <span className="font-bold text-slate-800 dark:text-white">
                {filtered.length}
              </span>{' '}
              students
              {filtered.length !== students.length && (
                <span className="text-slate-400">
                  {' '}
                  (filtered from {students.length})
                </span>
              )}
            </p>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Prev</span>
              </button>

              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(page => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`h-8 min-w-8 cursor-pointer rounded-lg px-2 text-xs font-bold transition ${page === currentPage
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                >
                  {page}
                </button>
              ))}

              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() =>
                  setCurrentPage(page => Math.min(totalPages, page + 1))
                }
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Generated Login Credentials */}
      {showCredentials && generatedCredentials && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Student Login Created
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShowCredentials(false);
                  setGeneratedCredentials(null);
                }}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close credentials"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2 text-xs text-slate-500">
              Share these credentials securely with the student.
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Student Email
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    readOnly
                    value={generatedCredentials.email}
                    className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      navigator.clipboard.writeText(generatedCredentials.email)
                    }
                    className="rounded-xl border border-slate-200 px-3 text-xs font-bold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                  >
                    Copy
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Temporary Password
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    readOnly
                    value={generatedCredentials.password}
                    className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      navigator.clipboard.writeText(generatedCredentials.password)
                    }
                    className="rounded-xl border border-slate-200 px-3 text-xs font-bold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                  >
                    Copy
                  </button>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowCredentials(false);
                setGeneratedCredentials(null);
              }}
              className="mt-6 w-full rounded-xl bg-blue-600 p-3 text-sm font-bold text-white transition-colors hover:bg-blue-700"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};