import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ClipboardList, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Button, EmptyState, Modal, PageHeader, Select } from '../../components/ui';
import type { AssignmentItem, QuizItem, QuizAttempt, QuizQuestion, Student } from '../../types';

const CLASS_LEVELS = [
  'Nursery', 'LKG', 'UKG',
  'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
  'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
];

const field =
  'w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-800 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white';

function audienceLabel(item: AssignmentItem) {
  if (item.audience === 'students') {
    return `${item.studentIds.length} selected student${item.studentIds.length === 1 ? '' : 's'}`;
  }
  return item.section && item.section !== 'All'
    ? `${item.className} · Section ${item.section}`
    : `${item.className} · All sections`;
}

export function AssignmentsPage() {
  const {
    students,
    subjects,
    assignments,
    submissions,
    addAssignment,
    deleteAssignment,
    gradeSubmission,
    currentUser,
    showToast,
  } = useApp();
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(assignments[0]?.id ?? null);
  const [title, setTitle] = useState('');
  const [question, setQuestion] = useState('');
  const [assignmentFile, setAssignmentFile] = useState<File | null>(null);
  const [dueDate, setDueDate] = useState('');
  const [maxMarks, setMaxMarks] = useState('10');
  const [audience, setAudience] = useState<'class' | 'students'>('class');
  const [className, setClassName] = useState('Class 5');
  const [subjectName, setSubjectName] = useState('');
  const [section, setSection] = useState('All');
  const [picked, setPicked] = useState<string[]>([]);
  const [gradeDraft, setGradeDraft] = useState<Record<string, { marks: string; feedback: string }>>({});
  const [classFilter, setClassFilter] = useState('All');
  const [assignmentFilter, setAssignmentFilter] = useState('All');
  const [assignmentPage, setAssignmentPage] = useState(1);
  const PAGE_SIZE = 10;

  useEffect(() => {
    if (!assignments.some((item) => item.id === activeId)) {
      setActiveId(assignments[0]?.id ?? null);
    }
  }, [assignments, activeId]);

  const classOptions = useMemo(() => {
    const extra = students.map((student) => student.className).filter(Boolean);
    return Array.from(new Set([...CLASS_LEVELS, ...extra]));
  }, [students]);

  const active = assignments.find((item) => item.id === activeId) ?? null;
  const activeSubs = submissions.filter((item) => item.assignmentId === active?.id);

  const assignmentClasses = useMemo(
    () => ['All', ...Array.from(new Set(assignments.map((a) => a.className).filter(Boolean)))],
    [assignments],
  );

  const assignmentRows = useMemo(() => {
    return assignments.flatMap((assignment) => {
      const assignedStudents = students.filter((student) => {
        if (assignment.audience === 'students') {
          return assignment.studentIds.includes(student.id);
        }

        return (
          student.className === assignment.className &&
          (!assignment.section ||
            assignment.section === 'All' ||
            assignment.section === student.section)
        );
      });

      return assignedStudents.map((student) => {
        const submission = submissions.find(
          (item) =>
            item.assignmentId === assignment.id &&
            item.studentId === student.id,
        );

        const status = !submission
          ? 'Not submitted'
          : submission.marks == null
            ? 'Submitted'
            : 'Verified';

        return {
          id: `${assignment.id}-${student.id}`,
          assignment,
          student,
          submission,
          status,
        };
      });
    });
  }, [assignments, students, submissions]);

  const filteredAssignmentRows = assignmentRows.filter((row) => {
    const classMatches =
      classFilter === 'All' ||
      row.student.className === classFilter;

    const assignmentMatches =
      assignmentFilter === 'All' ||
      row.assignment.id === assignmentFilter;

    return classMatches && assignmentMatches;
  });

  const assignmentPageCount = Math.max(
    1,
    Math.ceil(filteredAssignmentRows.length / PAGE_SIZE),
  );

  const paginatedAssignmentRows = filteredAssignmentRows.slice(
    (assignmentPage - 1) * PAGE_SIZE,
    assignmentPage * PAGE_SIZE,
  );

  const toggleStudent = (id: string) => {
    setPicked((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleCreate = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !question.trim() || !dueDate) {
      showToast('Missing details', 'Title, question, and due date are required.', 'warning');
      return;
    }
    if (audience === 'students' && picked.length === 0) {
      showToast('Pick students', 'Choose at least one student, or switch to the whole class.', 'warning');
      return;
    }
    void addAssignment({
      title: title.trim(),
      question: question.trim(),
      assignmentFile,
      dueDate,
      maxMarks: Math.max(1, Number(maxMarks) || 10),
      audience,
      className: audience === 'class' ? className : 'Selected',
      subjectName,
      section: audience === 'class' ? section : 'All',
      studentIds: audience === 'students' ? picked : [],
      createdBy: currentUser?.name || 'Teacher',
    } as any);
    setOpen(false);
    setTitle('');
    setQuestion('');
    setAssignmentFile(null);
    setSubjectName('');
    setPicked([]);
  };

  const saveGrade = (id: string, max: number) => {
    const draft = gradeDraft[id];
    const marks = Number(draft?.marks);
    if (!Number.isFinite(marks) || marks < 0 || marks > max) {
      showToast('Check the marks', `Enter a number from 0 to ${max}.`, 'warning');
      return;
    }
    void gradeSubmission(id, marks, draft?.feedback?.trim() || '', currentUser?.name || 'Teacher');
  };

  return (
    <div className="min-w-0 space-y-4 sm:space-y-5">
      <PageHeader
        eyebrow="Student performance"
        title="Assignments"
        description="Give one task to a whole class, or a different task to chosen students. Students upload a PDF. You enter the grade."
        actions={
          <Button
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setOpen(true)}
            className="w-full sm:w-auto"
          >
            New assignment
          </Button>
        }
      />

      {assignments.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-7 w-7" />}
          title="No assignments yet"
          description="Create the first assignment. Students will see it after they sign in."
          action={<Button onClick={() => setOpen(true)}>New assignment</Button>}
        />
      ) : (
        <div className="space-y-4 sm:space-y-5">
          <div className="cms-panel overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-800 lg:flex-row lg:items-end lg:justify-between">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Assignment submissions
                </h3>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Track submissions and verify student work.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
                <div className="min-w-0">
                  <label className="cms-label">Class filter</label>
                  <select
                    className={field}
                    value={classFilter}
                    onChange={(event) => {
                      setClassFilter(event.target.value);
                      setAssignmentPage(1);
                    }}
                  >
                    {assignmentClasses.map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </div>

                <div className="min-w-0">
                  <label className="cms-label">Assignment filter</label>
                  <select
                    className={field}
                    value={assignmentFilter}
                    onChange={(event) => {
                      setAssignmentFilter(event.target.value);
                      setAssignmentPage(1);
                    }}
                  >
                    <option value="All">All assignments</option>
                    {assignments.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1330px] text-left text-xs">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                  <tr>
                    <th className="whitespace-nowrap px-4 py-3">Sr. No.</th>
                    <th className="whitespace-nowrap px-4 py-3">Student</th>
                    <th className="whitespace-nowrap px-4 py-3">Roll No.</th>
                    <th className="whitespace-nowrap px-4 py-3">Class</th>
                    <th className="whitespace-nowrap px-4 py-3">Assignment</th>
                    <th className="whitespace-nowrap px-4 py-3">Due date</th>
                    <th className="whitespace-nowrap px-4 py-3">Uploaded PDF</th>
                    <th className="whitespace-nowrap px-4 py-3">Submitted at</th>
                    <th className="whitespace-nowrap px-4 py-3">Status</th>
                    <th className="whitespace-nowrap px-4 py-3">Marks</th>
                    <th className="whitespace-nowrap px-4 py-3">Insert mark</th>
                    <th className="whitespace-nowrap px-4 py-3">Remark</th>
                    <th className="whitespace-nowrap px-4 py-3">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {paginatedAssignmentRows.map((row, index) => {
                    const submission = row.submission;
                    const assignment = row.assignment;

                    return (
                      <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-500 dark:text-slate-400">
                          {(assignmentPage - 1) * PAGE_SIZE + index + 1}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 font-bold text-slate-800 dark:text-white">
                          {row.student.name}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">
                          {row.student.rollNo || '—'}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">
                          {row.student.className}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-700 dark:text-slate-200">
                          {assignment.title}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-slate-500 dark:text-slate-400">
                          {assignment.dueDate || '—'}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3">
                          {submission?.fileData ? (
                            <a
                              href={submission.fileData}
                              target="_blank"
                              rel="noreferrer"
                              className="font-bold text-blue-600 hover:underline dark:text-blue-400"
                            >
                              {submission.fileName || 'Open PDF'}
                            </a>
                          ) : (
                            <span className="text-slate-400">Not uploaded</span>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-slate-500 dark:text-slate-400">
                          {submission?.submittedAt
                            ? new Date(submission.submittedAt).toLocaleString()
                            : '—'}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${
                              row.status === 'Verified'
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : row.status === 'Submitted'
                                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                                  : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                            }`}
                          >
                            {row.status}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 font-bold text-slate-700 dark:text-slate-200">
                          {submission?.marks != null
                            ? `${submission.marks}/${assignment.maxMarks}`
                            : '—'}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3">
                          {submission ? (
                            <input
                              type="number"
                              min={0}
                              max={assignment.maxMarks}
                              placeholder={`0-${assignment.maxMarks}`}
                              className={`${field} w-24`}
                              value={
                                gradeDraft[submission.id]?.marks ??
                                (submission.marks ?? '')
                              }
                              onChange={(event) =>
                                setGradeDraft((prev) => ({
                                  ...prev,
                                  [submission.id]: {
                                    marks: event.target.value,
                                    feedback:
                                      prev[submission.id]?.feedback ??
                                      submission.feedback,
                                  },
                                }))
                              }
                            />
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3">
                          {submission ? (
                            <input
                              placeholder="Remark for the student"
                              className={`${field} min-w-[160px]`}
                              value={
                                gradeDraft[submission.id]?.feedback ??
                                submission.feedback
                              }
                              onChange={(event) =>
                                setGradeDraft((prev) => ({
                                  ...prev,
                                  [submission.id]: {
                                    marks:
                                      prev[submission.id]?.marks ??
                                      String(submission.marks ?? ''),
                                    feedback: event.target.value,
                                  },
                                }))
                              }
                            />
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3">
                          {submission ? (
                            <Button
                              size="sm"
                              onClick={() =>
                                saveGrade(submission.id, assignment.maxMarks)
                              }
                            >
                              Save
                            </Button>
                          ) : (
                            <span className="text-slate-400">Awaiting PDF</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}

                  {paginatedAssignmentRows.length === 0 && (
                    <tr>
                      <td colSpan={13} className="px-4 py-10 text-center text-slate-500">
                        No assignment records match these filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Showing {filteredAssignmentRows.length === 0 ? 0 : (assignmentPage - 1) * PAGE_SIZE + 1}
                {' '}to{' '}
                {Math.min(assignmentPage * PAGE_SIZE, filteredAssignmentRows.length)}
                {' '}of {filteredAssignmentRows.length} records
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={assignmentPage <= 1}
                  onClick={() => setAssignmentPage((page) => Math.max(1, page - 1))}
                >
                  Previous
                </Button>

                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  Page {assignmentPage} / {assignmentPageCount}
                </span>

                <Button
                  size="sm"
                  variant="secondary"
                  disabled={assignmentPage >= assignmentPageCount}
                  onClick={() =>
                    setAssignmentPage((page) =>
                      Math.min(assignmentPageCount, page + 1),
                    )
                  }
                >
                  Next
                </Button>
              </div>
            </div>
          </div>

          <div className="cms-panel space-y-3 p-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Assignment Management
              </h3>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Manage assignment questions and delete assignments here.
              </p>
            </div>

            <div className="space-y-3">
              {assignments.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/60 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      Class: {item.className} · Division/Section: {item.section || 'All'}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Due date: {item.dueDate || '—'}
                    </p>
                  </div>

                  <Button
                    size="sm"
                    variant="danger"
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    className="w-full shrink-0 sm:w-auto"
                    onClick={() => {
                      if (window.confirm(`Delete assignment "${item.title}"?`)) {
                        void deleteAssignment(item.id);
                      }
                    }}
                  >
                    Delete
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New assignment"
        description="One task for the class, or different students one by one"
        size="lg"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" form="assignment-form">Save assignment</Button>
          </>
        }
      >
        <form id="assignment-form" onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="cms-label">Title</label>
            <input required className={field} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Chapter 4 worksheet" />
          </div>
          <div>
            <label className="cms-label">Question</label>
            <textarea required rows={4} className={field} value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Write the question students will answer in their PDF." />
          </div>
          <div>
            <label className="cms-label">Assignment PDF (optional)</label>
            <input
              type="file"
              accept="application/pdf,.pdf"
              className={field}
              onChange={(event) => setAssignmentFile(event.target.files?.[0] || null)}
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Students can open this PDF from their assignment page.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="cms-label">Due date</label>
              <input required type="date" className={field} value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
            </div>
            <div>
              <label className="cms-label">Max marks</label>
              <input required type="number" min={1} className={field} value={maxMarks} onChange={(event) => setMaxMarks(event.target.value)} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setAudience('class')}
              className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-bold ${
                audience === 'class'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              Whole class
            </button>
            <button
              type="button"
              onClick={() => setAudience('students')}
              className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-bold ${
                audience === 'students'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              Chosen students
            </button>
          </div>
          {audience === 'class' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Select label="Class" value={className} onChange={setClassName} options={classOptions.map((item) => ({ value: item, label: item }))} />
              <Select
                label="Subject"
                value={subjectName}
                onChange={setSubjectName}
                options={[
                  { value: '', label: 'Select subject' },
                  ...subjects.map((item: any) => ({
                    value: item.name,
                    label: item.name,
                  })),
                ]}
              />
              <Select
                label="Section"
                value={section}
                onChange={setSection}
                options={[
                  { value: 'All', label: 'All sections' },
                  { value: 'A', label: 'Section A' },
                  { value: 'B', label: 'Section B' },
                  { value: 'C', label: 'Section C' },
                ]}
              />
            </div>
          ) : (
            <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-slate-200 p-2 dark:border-slate-700">
              {students.length === 0 ? <p className="p-2 text-xs text-slate-500">Admit students first.</p> : null}
              {students.map((student) => (
                <label key={student.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800">
                  <input type="checkbox" checked={picked.includes(student.id)} onChange={() => toggleStudent(student.id)} />
                  <span className="font-semibold text-slate-800 dark:text-white">{student.name}</span>
                  <span className="text-slate-400">{student.className} {student.section}</span>
                </label>
              ))}
            </div>
          )}
        </form>
      </Modal>
    </div>
  );
}

const emptyQuestion = (): QuizQuestion => ({
  id: `q-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
  prompt: '',
  options: ['', '', '', ''],
  correctIndex: 0,
  marks: 1,
});

type QuizPerformanceRow = {
  id: string;
  quiz: QuizItem;
  attempt: QuizAttempt | null;
  studentName: string;
  status: 'Published' | 'Awaiting publication' | 'Not attempted';
};

export function QuizzesPage() {
  const {
    students,
    subjects,
    quizzes,
    quizAttempts,
    addQuiz,
    deleteQuiz,
    publishQuizAttempt,
    currentUser,
    showToast,
  } = useApp();
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(quizzes[0]?.id ?? null);
  const [title, setTitle] = useState('');
  const [className, setClassName] = useState('Class 5');
  const [subjectName, setSubjectName] = useState('');
  const [section, setSection] = useState('All');
  const [instructions, setInstructions] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('30');
  const [positiveMarks, setPositiveMarks] = useState('1');
  const [negativeMarks, setNegativeMarks] = useState('0');
  const [questions, setQuestions] = useState<QuizQuestion[]>([emptyQuestion()]);
  const [quizClassFilter, setQuizClassFilter] = useState('All');
  const [quizFilter, setQuizFilter] = useState('All');
  const [quizPage, setQuizPage] = useState(1);
  const [publishingIds, setPublishingIds] = useState<Record<string, boolean>>({});
  const PAGE_SIZE = 10;

  useEffect(() => {
    if (!quizzes.some((item) => item.id === activeId)) {
      setActiveId(quizzes[0]?.id ?? null);
    }
  }, [quizzes, activeId]);

  const classOptions = useMemo(() => {
    const extra = students.map((student) => student.className).filter(Boolean);
    return Array.from(new Set([...CLASS_LEVELS, ...extra]));
  }, [students]);

  const active = quizzes.find((item) => item.id === activeId) ?? null;
  const attempts = quizAttempts.filter((item) => item.quizId === active?.id);

  const quizClasses = useMemo(
    () => [
      'All',
      ...Array.from(
        new Set(
          quizzes
            .map((q) => q.className)
            .filter((className): className is string => Boolean(className))
        )
      ),
    ],
    [quizzes]
  );

  const quizRows = useMemo<QuizPerformanceRow[]>(() => {
    const rows: QuizPerformanceRow[] = [];

    quizzes.forEach((quiz) => {
      const quizAttemptsForQuiz = quizAttempts.filter(
        (attempt) => attempt.quizId === quiz.id
      );

      if (quizAttemptsForQuiz.length === 0) {
        rows.push({
          id: `${quiz.id}-not-attempted`,
          quiz,
          attempt: null,
          studentName: 'No student attempt',
          status: 'Not attempted',
        });

        return;
      }

      quizAttemptsForQuiz.forEach((attempt) => {
        rows.push({
          id: attempt.id,
          quiz,
          attempt,
          studentName: attempt.studentName,
          status: attempt.published
            ? 'Published'
            : 'Awaiting publication',
        });
      });
    });

    return rows;
  }, [quizzes, quizAttempts]);

  const filteredQuizRows = useMemo(
    () =>
      quizRows.filter((row) => {
        const classMatches =
          quizClassFilter === 'All' ||
          row.quiz.className === quizClassFilter;

        const quizMatches =
          quizFilter === 'All' ||
          row.quiz.id === quizFilter;

        return classMatches && quizMatches;
      }),
    [quizRows, quizClassFilter, quizFilter]
  );

  const quizPageCount = Math.max(
    1,
    Math.ceil(filteredQuizRows.length / PAGE_SIZE)
  );

  const paginatedQuizRows = useMemo(
    () =>
      filteredQuizRows.slice(
        (quizPage - 1) * PAGE_SIZE,
        quizPage * PAGE_SIZE
      ),
    [filteredQuizRows, quizPage]
  );

  const handlePublishResult = async (attemptId: string) => {
    if (publishingIds[attemptId]) return;
    setPublishingIds((prev) => ({ ...prev, [attemptId]: true }));
    try {
      await publishQuizAttempt(attemptId, '');
    } finally {
      setPublishingIds((prev) => {
        const next = { ...prev };
        delete next[attemptId];
        return next;
      });
    }
  };

  const handleCreate = (event: FormEvent) => {
    event.preventDefault();
    const clean = questions
      .map((question) => ({
        ...question,
        prompt: question.prompt.trim(),
        options: question.options.map((option) => option.trim()),
        marks: Math.max(0.5, Number(question.marks) || Number(positiveMarks) || 1),
      }))
      .filter((question) => question.prompt && question.options.every(Boolean));

    const resolvedEndTime = endTime || '';
    if (!title.trim() || !resolvedEndTime || clean.length === 0) {
      showToast('Quiz incomplete', 'Add a title, end time, and at least one question with four options.', 'warning');
      return;
    }

    const dueDate = resolvedEndTime.slice(0, 10);
    void addQuiz({
      title: title.trim(),
      className,
      subjectName,
      section,
      dueDate,
      instructions: instructions.trim(),
      startTime: startTime || new Date().toISOString(),
      endTime: resolvedEndTime,
      durationMinutes: Math.max(1, Number(durationMinutes) || 30),
      positiveMarks: Number(positiveMarks) || 1,
      negativeMarks: Number(negativeMarks) || 0,
      questions: clean,
      createdBy: currentUser?.name || 'Teacher',
    } as any);
    setOpen(false);
    setTitle('');
    setSubjectName('');
    setInstructions('');
    setStartTime('');
    setEndTime('');
    setDurationMinutes('30');
    setPositiveMarks('1');
    setNegativeMarks('0');
    setQuestions([emptyQuestion()]);
  };

  return (
    <div className="min-w-0 space-y-4 sm:space-y-5">
      <PageHeader
        eyebrow="Student performance"
        title="Quizzes"
        description="Set a quiz for one class. Students answer from their login. The score is counted from the correct options."
        actions={
          <Button
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setOpen(true)}
            className="w-full sm:w-auto"
          >
            New quiz
          </Button>
        }
      />

      {quizzes.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-7 w-7" />}
          title="No quizzes yet"
          description="Create a quiz for a class. Students can take it from their portal."
          action={<Button onClick={() => setOpen(true)}>New quiz</Button>}
        />
      ) : (
        <div className="cms-panel overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-800 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Quiz performance
              </h3>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                View student attempts, marks and publication status.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
              <div className="min-w-0">
                <label className="cms-label">Class filter</label>
                <select
                  className={field}
                  value={quizClassFilter}
                  onChange={(event) => {
                    setQuizClassFilter(event.target.value);
                    setQuizPage(1);
                  }}
                >
                  {quizClasses.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </div>

              <div className="min-w-0">
                <label className="cms-label">Quiz filter</label>
                <select
                  className={field}
                  value={quizFilter}
                  onChange={(event) => {
                    setQuizFilter(event.target.value);
                    setQuizPage(1);
                  }}
                >
                  <option value="All">All quizzes</option>
                  {quizzes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left text-xs">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3">Sr. No.</th>
                  <th className="whitespace-nowrap px-4 py-3">Quiz</th>
                  <th className="whitespace-nowrap px-4 py-3">Class</th>
                  <th className="whitespace-nowrap px-4 py-3">Student</th>
                  <th className="whitespace-nowrap px-4 py-3">Questions</th>
                  <th className="whitespace-nowrap px-4 py-3">Submitted at</th>
                  <th className="whitespace-nowrap px-4 py-3">Score</th>
                  <th className="whitespace-nowrap px-4 py-3">Status</th>
                  <th className="whitespace-nowrap px-4 py-3">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {paginatedQuizRows.map((row, index) => {
                  const attempt = row.attempt;
                  const total =
                    row.quiz.total_marks ||
                    row.quiz.questions.length;
                  const isPublishing = attempt ? Boolean(publishingIds[attempt.id]) : false;

                  return (
                    <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-500 dark:text-slate-400">
                        {(quizPage - 1) * PAGE_SIZE + index + 1}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 font-bold text-slate-800 dark:text-white">
                        {row.quiz.title}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">
                        {row.quiz.className}
                        {row.quiz.section !== 'All'
                          ? ` · ${row.quiz.section}`
                          : ''}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-700 dark:text-slate-200">
                        {row.studentName}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">
                        {row.quiz.questions.length}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-slate-500 dark:text-slate-400">
                        {attempt?.submittedAt
                          ? new Date(attempt.submittedAt).toLocaleString()
                          : '—'}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 font-bold text-blue-700 dark:text-blue-400">
                        {attempt ? `${attempt.score}/${total}` : '—'}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            row.status === 'Published'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : row.status === 'Awaiting publication'
                                ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        {attempt && !attempt.published ? (
                          <Button
                            size="sm"
                            loading={isPublishing}
                            onClick={() => void handlePublishResult(attempt.id)}
                          >
                            Publish result
                          </Button>
                        ) : attempt?.published ? (
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            Published
                          </span>
                        ) : (
                          <span className="text-slate-400">No action</span>
                        )}
                      </td>
                    </tr>
                  );
                })}

                {paginatedQuizRows.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-slate-500">
                      No quiz records match these filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Showing {filteredQuizRows.length === 0 ? 0 : (quizPage - 1) * PAGE_SIZE + 1}
              {' '}to{' '}
              {Math.min(quizPage * PAGE_SIZE, filteredQuizRows.length)}
              {' '}of {filteredQuizRows.length} records
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={quizPage <= 1}
                onClick={() => setQuizPage((page) => Math.max(1, page - 1))}
              >
                Previous
              </Button>

              <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                Page {quizPage} / {quizPageCount}
              </span>

              <Button
                size="sm"
                variant="secondary"
                disabled={quizPage >= quizPageCount}
                onClick={() =>
                  setQuizPage((page) => Math.min(quizPageCount, page + 1))
                }
              >
                Next
              </Button>
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-100 p-4 dark:border-slate-800">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400">
              Quiz management
            </h4>

            {quizzes.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-100 p-3 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-800 dark:text-white">
                    {item.title}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {item.className} · {item.questions.length} questions · Due {item.dueDate}
                  </p>
                </div>

                <Button
                  size="sm"
                  variant="danger"
                  leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                  className="w-full shrink-0 sm:w-auto"
                  onClick={() => {
                    if (window.confirm(`Delete quiz "${item.title}"?`)) {
                      void deleteQuiz(item.id);
                    }
                  }}
                >
                  Delete
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New quiz"
        description="Students in this class will see the quiz after they sign in"
        size="xl"
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button type="submit" form="quiz-form" className="w-full sm:w-auto">
              Save quiz
            </Button>
          </div>
        }
      >
        <form id="quiz-form" onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="cms-label">Title</label>
              <input required className={field} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Science quiz 1" />
            </div>
            <Select label="Class" value={className} onChange={setClassName} options={classOptions.map((item) => ({ value: item, label: item }))} />
            <Select
              label="Subject"
              value={subjectName}
              onChange={setSubjectName}
              options={[
                { value: '', label: 'Select subject' },
                ...subjects.map((item: any) => ({
                  value: item.name,
                  label: item.name,
                })),
              ]}
            />
            <Select
              label="Section"
              value={section}
              onChange={setSection}
              options={[
                { value: 'All', label: 'All sections' },
                { value: 'A', label: 'Section A' },
                { value: 'B', label: 'Section B' },
                { value: 'C', label: 'Section C' },
              ]}
            />
            <div>
              <label className="cms-label">Duration (minutes)</label>
              <input required type="number" min={1} className={field} value={durationMinutes} onChange={(event) => setDurationMinutes(event.target.value)} />
            </div>
            <div>
              <label className="cms-label">Start time</label>
              <input required type="datetime-local" className={field} value={startTime} onChange={(event) => setStartTime(event.target.value)} />
            </div>
            <div>
              <label className="cms-label">End time</label>
              <input required type="datetime-local" className={field} value={endTime} onChange={(event) => setEndTime(event.target.value)} />
            </div>
            <div>
              <label className="cms-label">Positive marks</label>
              <input type="number" step="0.5" min={0} className={field} value={positiveMarks} onChange={(event) => setPositiveMarks(event.target.value)} />
            </div>
            <div>
              <label className="cms-label">Negative marks</label>
              <input type="number" step="0.5" min={0} className={field} value={negativeMarks} onChange={(event) => setNegativeMarks(event.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="cms-label">Instructions (optional)</label>
              <textarea rows={2} className={field} value={instructions} onChange={(event) => setInstructions(event.target.value)} placeholder="Rules or notes for students." />
            </div>
          </div>

          {questions.map((question, index) => (
            <div key={question.id} className="space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Question {index + 1}</p>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>Marks</span>
                    <input
                      type="number"
                      step="0.5"
                      min={0.5}
                      className="w-16 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-800 outline-none focus:border-blue-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      value={question.marks ?? 1}
                      onChange={(event) =>
                        setQuestions((prev) =>
                          prev.map((item) =>
                            item.id === question.id ? { ...item, marks: Number(event.target.value) || 1 } : item,
                          ),
                        )
                      }
                    />
                  </label>
                  {questions.length > 1 ? (
                    <button
                      type="button"
                      className="cursor-pointer text-[11px] font-bold text-rose-600 hover:underline"
                      onClick={() => setQuestions((prev) => prev.filter((item) => item.id !== question.id))}
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
              </div>
              <input
                className={field}
                placeholder="Question"
                value={question.prompt}
                onChange={(event) => setQuestions((prev) => prev.map((item) => item.id === question.id ? { ...item, prompt: event.target.value } : item))}
              />
              {question.options.map((option, optionIndex) => (
                <label key={optionIndex} className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name={`correct-${question.id}`}
                    checked={question.correctIndex === optionIndex}
                    onChange={() => setQuestions((prev) => prev.map((item) => item.id === question.id ? { ...item, correctIndex: optionIndex } : item))}
                    className="shrink-0"
                  />
                  <input
                    className={field}
                    placeholder={`Option ${optionIndex + 1}`}
                    value={option}
                    onChange={(event) => setQuestions((prev) => prev.map((item) => {
                      if (item.id !== question.id) return item;
                      const options = [...item.options];
                      options[optionIndex] = event.target.value;
                      return { ...item, options };
                    }))}
                  />
                </label>
              ))}
              <p className="text-[11px] text-slate-400">Select the radio button next to the correct option.</p>
            </div>
          ))}

          <Button
            type="button"
            variant="secondary"
            onClick={() => setQuestions((prev) => [...prev, emptyQuestion()])}
            className="w-full sm:w-auto"
          >
            Add question
          </Button>
        </form>
      </Modal>
    </div>
  );
}

function assignmentForStudent(item: AssignmentItem, student: Student) {
  if (item.audience === 'students') return item.studentIds.includes(student.id);
  if (item.className !== student.className) return false;
  return !item.section || item.section === 'All' || item.section === student.section;
}

function quizForStudent(item: QuizItem, student: Student) {
  if (item.className !== student.className) return false;
  return !item.section || item.section === 'All' || item.section === student.section;
}

export function StudentResultsPage() {
  const { students, assignments, submissions, quizzes, quizAttempts } = useApp();
  const [selectedId, setSelectedId] = useState(students[0]?.id || '');

  useEffect(() => {
    if (!students.some((student) => student.id === selectedId)) {
      setSelectedId(students[0]?.id || '');
    }
  }, [students, selectedId]);

  const rows = useMemo(
    () =>
      students.map((student) => {
        const graded = assignments.flatMap((item) => {
          if (!assignmentForStudent(item, student)) return [];
          const submission = submissions.find(
            (sub) => sub.assignmentId === item.id && sub.studentId === student.id,
          );
          if (!submission || submission.marks == null) return [];
          return [
            {
              id: item.id,
              title: item.title,
              marks: submission.marks,
              max: item.maxMarks,
              feedback: submission.feedback,
            },
          ];
        });
        const quizResults = quizzes.flatMap((quiz) => {
          if (!quizForStudent(quiz, student)) return [];
          const attempt = quizAttempts.find(
            (item) => item.quizId === quiz.id && item.studentId === student.id,
          );
          if (!attempt) return [];
          return [
            {
              id: quiz.id,
              title: quiz.title,
              score: attempt.score,
              total: quiz.total_marks || quiz.questions.length,
            },
          ];
        });
        const percents = [
          ...graded.filter((item) => item.max > 0).map((item) => (item.marks / item.max) * 100),
          ...quizResults
            .filter((item) => item.total > 0)
            .map((item) => (item.score / item.total) * 100),
        ];
        const average =
          percents.length === 0
            ? null
            : Math.round(percents.reduce((sum, value) => sum + value, 0) / percents.length);
        return { student, graded, quizResults, average };
      }),
    [assignments, quizAttempts, quizzes, students, submissions],
  );

  const active = rows.find((row) => row.student.id === selectedId) ?? rows[0] ?? null;

  return (
    <div className="min-w-0 space-y-4 sm:space-y-5">
      <PageHeader
        eyebrow="Student performance"
        title="Results"
        description="See each student’s assignment grades and quiz scores. This is the same performance the student sees after they sign in."
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-7 w-7" />}
          title="No students yet"
          description="Admit a student first. Their grades will appear here after you mark an assignment or they submit a quiz."
        />
      ) : (
        <div className="space-y-4">
          {active ? (
            <>
              <div className="cms-panel grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)_auto] lg:items-center">
                <div className="w-full min-w-0">
                  <Select
                    label="Student"
                    value={active.student.id}
                    onChange={setSelectedId}
                    options={rows.map((row) => ({
                      value: row.student.id,
                      label: row.student.name,
                      hint: `${row.student.className} · ${row.student.section}${
                        row.average == null ? '' : ` · ${row.average}%`
                      }`,
                    }))}
                  />
                </div>

                <div className="min-w-0">
                  <h3 className="truncate text-base font-bold text-slate-900 dark:text-white">
                    {active.student.name}
                  </h3>
                  <p className="mt-1 break-words text-xs text-slate-500 dark:text-slate-400">
                    {active.student.className} · Section {active.student.section} · Roll{' '}
                    {active.student.rollNo || '—'} · {active.student.admissionNo}
                  </p>
                </div>

                <div className="flex items-center justify-between rounded-2xl bg-blue-50 px-4 py-3 dark:bg-blue-950/60 lg:block lg:shrink-0 lg:text-right">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-blue-500 dark:text-blue-300">
                    Average
                  </p>
                  <p className="text-xl font-extrabold text-blue-800 dark:text-blue-200 sm:text-2xl">
                    {active.average == null ? '—' : `${active.average}%`}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="cms-panel min-w-0 p-4 sm:p-5">
                  <p className="mb-3 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                    Assignments
                  </p>
                  {active.graded.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400">
                      No graded assignment yet.
                    </p>
                  ) : (
                    <ul className="space-y-2.5">
                      {active.graded.map((item) => {
                        const percent =
                          item.max > 0
                            ? Math.min(100, Math.max(0, Math.round((item.marks / item.max) * 100)))
                            : 0;
                        return (
                          <li
                            key={item.id}
                            className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <p className="min-w-0 break-words font-bold text-slate-800 dark:text-white">
                                {item.title}
                              </p>
                              <p className="shrink-0 font-extrabold text-emerald-700 dark:text-emerald-400">
                                {item.marks}/{item.max}
                              </p>
                            </div>
                            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white dark:bg-slate-900">
                              <div
                                className="h-full rounded-full bg-emerald-500"
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                            {item.feedback ? (
                              <p className="mt-2 break-words text-slate-500 dark:text-slate-400">
                                {item.feedback}
                              </p>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                <div className="cms-panel min-w-0 p-4 sm:p-5">
                  <p className="mb-3 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                    Quizzes
                  </p>
                  {active.quizResults.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400">
                      No quiz submitted yet.
                    </p>
                  ) : (
                    <ul className="space-y-2.5">
                      {active.quizResults.map((item) => {
                        const percent =
                          item.total > 0
                            ? Math.min(100, Math.max(0, Math.round((item.score / item.total) * 100)))
                            : 0;
                        return (
                          <li
                            key={item.id}
                            className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <p className="min-w-0 break-words font-bold text-slate-800 dark:text-white">
                                {item.title}
                              </p>
                              <p className="shrink-0 font-extrabold text-blue-700 dark:text-blue-400">
                                {item.score}/{item.total}
                              </p>
                            </div>
                            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white dark:bg-slate-900">
                              <div
                                className="h-full rounded-full bg-blue-500"
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}