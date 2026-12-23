import React, { useState } from 'react';
import { Award, CheckCircle2, X, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Select } from '../../components/ui';

export const StudentHistoryPage: React.FC = () => {
  const { students, recentReceipts, showToast, studentHistoryEvents, addStudentHistoryEvent } = useApp();
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id || '');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const customEvents = studentHistoryEvents;

  // Modal form fields
  const [eventTitle, setEventTitle] = useState('');
  const [eventDesc, setEventDesc] = useState('');
  const [eventType, setEventType] = useState('academic');

  const selectedStudent = students.find(s => s.id === selectedStudentId) || students[0];

  // Derive dynamic timeline events for the selected student
  const studentTimeline: Array<{ date: string; event: string; desc: string; type: string }> = [];

  if (selectedStudent) {
    // 1. Enrollment Milestone
    studentTimeline.push({
      date: selectedStudent.admissionDate || 'Current Academic Year',
      event: `Enrolled in Class ${selectedStudent.className || 'General'}`,
      desc: `Official enrollment registered under Admission #${selectedStudent.admissionNo || selectedStudent.id}. Contact: ${selectedStudent.parentPhone || 'N/A'}.`,
      type: 'admission'
    });

    // 2. Fee Receipts for this student
    const studentReceipts = recentReceipts.filter(r => r.studentId === selectedStudent.id || r.studentName === selectedStudent.name);
    studentReceipts.forEach(r => {
      studentTimeline.push({
        date: r.date || 'Recent',
        event: 'Tuition Fee Payment Recorded',
        desc: `Collected ₹${Number(r.amount || 0).toLocaleString()} via ${r.mode || 'Cash'} (Receipt #${r.receiptNo || r.id}).`,
        type: 'fee'
      });
    });

    // 3. User-created milestones
    const userEvents = customEvents.filter(e => e.studentId === selectedStudent.id);
    studentTimeline.push(...userEvents);
  }

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim()) {
      showToast('Title Required', 'Please enter a milestone title.', 'warning');
      return;
    }

    const newMilestone = {
      studentId: selectedStudent?.id || '',
      date: new Date().toISOString().slice(0, 10),
      event: eventTitle.trim(),
      desc: eventDesc.trim() || 'Recorded by school administration.',
      type: eventType
    };

    setSaving(true);
    void (async () => {
      try {
        await addStudentHistoryEvent(newMilestone);
        setEventTitle('');
        setEventDesc('');
        setIsModalOpen(false);
        showToast('Milestone Added', `Recorded milestone for ${selectedStudent?.name || 'Student'}.`, 'success');
      } catch {
        // toast handled in context
      } finally {
        setSaving(false);
      }
    })();
  };

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:p-5">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-slate-800 dark:text-white sm:text-lg">
            Student Academic Progression & History
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Live chronological audit of admissions, fee receipts, promotions, and achievements
          </p>
        </div>

        <div className="flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
          {students.length > 0 && (
            <div className="flex w-full min-w-0 flex-col gap-1.5 sm:w-auto sm:flex-row sm:items-center sm:gap-2">
              <label className="shrink-0 text-xs font-bold text-slate-600 dark:text-slate-400">
                Student:
              </label>
              <Select
                value={selectedStudentId}
                onChange={setSelectedStudentId}
                size="sm"
                className="w-full sm:w-56"
                options={students.map(s => ({
                  value: s.id,
                  label: `${s.name} (${s.className})`,
                }))}
              />
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      {!selectedStudent ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900 sm:p-12">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/40">
            <User className="h-7 w-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800 dark:text-white">
            No Students Registered
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
            Register students in the Student Directory. Once enrolled, their chronological milestones, fee records, and achievements will appear here live.
          </p>
        </div>
      ) : (
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="mb-5 flex flex-col gap-3 border-b border-slate-100 pb-4 dark:border-slate-800 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h3 className="break-words text-sm font-bold text-slate-900 dark:text-white">
                Progression Log: {selectedStudent.name}
              </h3>
              <p className="mt-0.5 break-words text-xs text-slate-400">
                Class {selectedStudent.className || 'N/A'} • Admission #{selectedStudent.admissionNo || selectedStudent.id}
              </p>
            </div>
            <span className="inline-flex w-fit shrink-0 items-center rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-400">
              Active Student
            </span>
          </div>

          <div className="relative space-y-6 pl-7 before:absolute before:bottom-2 before:left-2.5 before:top-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-700 sm:space-y-8 sm:pl-8 sm:before:left-3">
            {studentTimeline.map((item, idx) => (
              <div key={idx} className="relative min-w-0">
                <div
                  className={`absolute -left-7 top-1 flex h-5 w-5 items-center justify-center rounded-full ring-4 ring-white dark:ring-slate-900 sm:-left-8 sm:h-6 sm:w-6 ${
                    item.type === 'promotion'
                      ? 'bg-emerald-500 text-white'
                      : item.type === 'award'
                        ? 'bg-amber-500 text-white'
                        : item.type === 'fee'
                          ? 'bg-blue-500 text-white'
                          : 'bg-indigo-500 text-white'
                  }`}
                >
                  {item.type === 'award' ? (
                    <Award className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  ) : (
                    <CheckCircle2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  )}
                </div>

                <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/60 sm:p-4">
                  <div className="mb-1 flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                    <h4 className="break-words text-xs font-bold text-slate-900 dark:text-white">
                      {item.event}
                    </h4>
                    <span className="shrink-0 text-[11px] font-semibold text-slate-400">
                      {item.date}
                    </span>
                  </div>
                  <p className="break-words text-xs text-slate-600 dark:text-slate-300">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Milestone Modal */}
      {isModalOpen && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-xs animate-in fade-in duration-200 sm:p-4">
          <div className="max-h-[90vh] w-full max-w-md space-y-5 overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50">
                  <Award className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Record Milestone
                  </h3>
                  <p className="truncate text-xs text-slate-400">
                    For {selectedStudent.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="shrink-0 cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddMilestone} className="space-y-4">
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Milestone Event Title *
                </label>
                <input
                  type="text"
                  required
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="e.g. Mid-Term Examination 1st Rank"
                  className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="min-w-0">
                <Select
                  label="Category"
                  value={eventType}
                  onChange={setEventType}
                  className="w-full"
                  options={[
                    { value: 'academic', label: 'Academic Achievement' },
                    { value: 'promotion', label: 'Class Promotion' },
                    { value: 'award', label: 'Extracurricular / Sports Award' },
                    { value: 'discipline', label: 'Official Note / Commendation' },
                  ]}
                />
              </div>

              <div className="min-w-0">
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Description / Remarks
                </label>
                <textarea
                  rows={3}
                  value={eventDesc}
                  onChange={(e) => setEventDesc(e.target.value)}
                  placeholder="Enter details about marks, award certificate, or promotion..."
                  className="w-full min-w-0 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 cursor-pointer rounded-xl bg-slate-100 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-200 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 cursor-pointer rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-600/20 transition-all hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save Milestone'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};