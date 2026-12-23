import React, { useState } from 'react';
import {
  User,
  Phone,
  Mail,
  CreditCard,
  CalendarCheck,
  Award,
  Printer,
  Edit,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { FeeCollectionModal } from '../../components/modals/FeeCollectionModal';
import { EditStudentModal } from '../../components/modals/EditStudentModal';

export const StudentProfilePage: React.FC = () => {
  const {
    selectedStudent,
    students,
    setStudents,
    setCurrentRoute,
    updateStudent,
  } = useApp();
  const [editOpen, setEditOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<
    'overview' | 'attendance' | 'fees' | 'academic' | 'documents'
  >('overview');
  const [feeModalOpen, setFeeModalOpen] = useState(false);

  const student = selectedStudent || students[0];

  if (!student) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          No student selected.
        </p>
        <button
          type="button"
          onClick={() => setCurrentRoute('students/student-list')}
          className="mt-4 cursor-pointer rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-700"
        >
          Return to Student List
        </button>
      </div>
    );
  }

  const totalFee = Number(student.totalFee || 0);
  const paidFee = Number(student.paidFee || 0);
  const outstandingFee = Math.max(0, totalFee - paidFee);

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      {/* Top Banner Card */}
      <div className="relative min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col items-start justify-between gap-5 md:flex-row md:items-center md:gap-6">
          <div className="flex min-w-0 flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-white bg-slate-100 shadow-md ring-4 ring-blue-50 dark:border-slate-800 dark:bg-slate-800 dark:ring-blue-950/60 sm:h-20 sm:w-20">
              {student.avatar ? (
                <img
                  src={student.avatar}
                  alt={student.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-xl font-bold text-slate-500 dark:text-slate-300 sm:text-2xl">
                  {student.name?.charAt(0)?.toUpperCase() || 'S'}
                </span>
              )}
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="break-words text-lg font-extrabold text-slate-800 dark:text-white sm:text-xl">
                  {student.name}
                </h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    student.status === 'Active'
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {student.status}
                </span>
                <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                  {student.admissionNo}
                </span>
              </div>

              <p className="break-words text-xs font-medium text-slate-500 dark:text-slate-400">
                {student.className} • Section {student.section} • Roll Number: #{student.rollNo} • Blood Group: {student.bloodGroup}
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-slate-400">
                <span className="flex items-center gap-1 break-all">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  {student.parentPhone || '—'}
                </span>
                <span className="flex items-center gap-1 break-all">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  {student.parentEmail || '—'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end md:w-auto">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 sm:w-auto"
            >
              <Printer className="h-4 w-4 shrink-0" />
              <span>Print Dossier</span>
            </button>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 sm:w-auto"
            >
              <Edit className="h-4 w-4 shrink-0" />
              <span>Edit Student</span>
            </button>
            <button
              type="button"
              onClick={() => setFeeModalOpen(true)}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-500/20 transition hover:bg-blue-700 sm:w-auto"
            >
              <CreditCard className="h-4 w-4 shrink-0" />
              <span>Collect Fee</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-5 flex items-center gap-2 overflow-x-auto border-t border-slate-100 pt-4 text-xs font-bold text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:mt-6">
          {[
            { id: 'overview', label: 'Overview & Profile', icon: User },
            { id: 'attendance', label: 'Attendance Record', icon: CalendarCheck },
            { id: 'fees', label: 'Fee Statement', icon: CreditCard },
            { id: 'academic', label: 'Academic Performance', icon: Award },
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 transition-all sm:px-4 ${
                  active
                    ? 'border border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                    : 'hover:bg-slate-50 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
          <div className="min-w-0 space-y-4 sm:space-y-6 lg:col-span-2">
            {/* General Info Card */}
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
              <h3 className="border-b border-slate-100 pb-2 text-sm font-bold text-slate-800 dark:border-slate-800 dark:text-white">
                Personal & Enrollment Details
              </h3>
              <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
                <div className="min-w-0">
                  <span className="block font-medium text-slate-400">Date of Birth</span>
                  <span className="break-words font-bold text-slate-800 dark:text-slate-100">
                    {student.dob || '—'}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="block font-medium text-slate-400">Gender</span>
                  <span className="break-words font-bold text-slate-800 dark:text-slate-100">
                    {student.gender || '—'}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="block font-medium text-slate-400">Admission Date</span>
                  <span className="break-words font-bold text-slate-800 dark:text-slate-100">
                    {student.admissionDate || '—'}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="block font-medium text-slate-400">Emergency Contact</span>
                  <span className="break-all font-bold text-slate-800 dark:text-slate-100">
                    {student.emergencyContact || '—'}
                  </span>
                </div>
                <div className="min-w-0 sm:col-span-2">
                  <span className="block font-medium text-slate-400">Residential Address</span>
                  <span className="break-words font-bold text-slate-800 dark:text-slate-100">
                    {student.address || '—'}
                  </span>
                </div>
              </div>
            </div>

            {/* Parent Info Card */}
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
              <h3 className="border-b border-slate-100 pb-2 text-sm font-bold text-slate-800 dark:border-slate-800 dark:text-white">
                Guardian Information
              </h3>
              <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-3">
                <div className="min-w-0">
                  <span className="block font-medium text-slate-400">Parent / Guardian Name</span>
                  <span className="break-words font-bold text-slate-800 dark:text-slate-100">
                    {student.parentName || '—'}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="block font-medium text-slate-400">Primary Mobile</span>
                  <span className="break-all font-bold text-slate-800 dark:text-slate-100">
                    {student.parentPhone || '—'}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="block font-medium text-slate-400">Guardian Email</span>
                  <span className="break-all font-bold text-slate-800 dark:text-slate-100">
                    {student.parentEmail || '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Metrics Column */}
          <div className="min-w-0 space-y-4 sm:space-y-6">
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                Academic Standing
              </h3>
              <div className="space-y-2 rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
                <div className="flex justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-500 dark:text-slate-400">
                    Attendance Rate
                  </span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {student.attendanceRate ?? 0}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-2 rounded-full bg-emerald-500"
                    style={{
                      width: `${Math.min(100, Math.max(0, Number(student.attendanceRate || 0)))}%`,
                    }}
                  />
                </div>
              </div>

              <div className="space-y-1 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/60">
                <span className="block font-medium text-slate-500 dark:text-slate-400">
                  Tuition Fee Status
                </span>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="font-bold text-slate-800 dark:text-white">
                    ₹{paidFee.toLocaleString('en-IN')} / ₹{totalFee.toLocaleString('en-IN')}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      student.feeStatus === 'Paid'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                    }`}
                  >
                    {student.feeStatus}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'fees' && (
        <div className="min-w-0 space-y-4 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800 sm:flex-row sm:items-center">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white">
              Fee Ledger & Transaction Records
            </h3>
            <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
              Total Outstanding: ₹{outstandingFee.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[580px] text-left text-xs">
              <thead className="bg-slate-50 font-bold uppercase tracking-wider text-slate-400 dark:bg-slate-950">
                <tr>
                  <th className="whitespace-nowrap p-3">Fee Head</th>
                  <th className="whitespace-nowrap p-3">Due Date</th>
                  <th className="whitespace-nowrap p-3">Amount</th>
                  <th className="whitespace-nowrap p-3">Paid</th>
                  <th className="whitespace-nowrap p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                <tr>
                  <td className="p-3 font-bold text-slate-800 dark:text-white">
                    Term 1 Tuition & Computer Fee
                  </td>
                  <td className="whitespace-nowrap p-3 text-slate-500 dark:text-slate-400">
                    10 May 2024
                  </td>
                  <td className="whitespace-nowrap p-3 font-semibold text-slate-800 dark:text-slate-200">
                    ₹25,000
                  </td>
                  <td className="whitespace-nowrap p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                    ₹25,000
                  </td>
                  <td className="whitespace-nowrap p-3">
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      PAID
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="p-3 font-bold text-slate-800 dark:text-white">
                    Term 2 Tuition & Exam Fee
                  </td>
                  <td className="whitespace-nowrap p-3 text-slate-500 dark:text-slate-400">
                    15 Oct 2024
                  </td>
                  <td className="whitespace-nowrap p-3 font-semibold text-slate-800 dark:text-slate-200">
                    ₹20,000
                  </td>
                  <td className="whitespace-nowrap p-3 font-semibold text-slate-400">
                    ₹{paidFee > 25000 ? (paidFee - 25000).toLocaleString('en-IN') : 0}
                  </td>
                  <td className="whitespace-nowrap p-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        paidFee >= totalFee
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                      }`}
                    >
                      {paidFee >= totalFee ? 'PAID' : 'DUE'}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'attendance' && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <h3 className="border-b border-slate-100 pb-2 text-sm font-bold text-slate-800 dark:border-slate-800 dark:text-white">
            Monthly Attendance Summary
          </h3>
          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4 sm:gap-4">
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
              <span className="block text-slate-500 dark:text-slate-400">Total Working Days</span>
              <span className="text-lg font-bold">180 Days</span>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
              <span className="block text-slate-500 dark:text-slate-400">Present</span>
              <span className="text-lg font-bold">171 Days</span>
            </div>
            <div className="rounded-xl bg-rose-50 p-3 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
              <span className="block text-slate-500 dark:text-slate-400">Absent</span>
              <span className="text-lg font-bold">7 Days</span>
            </div>
            <div className="rounded-xl bg-amber-50 p-3 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
              <span className="block text-slate-500 dark:text-slate-400">Approved Leave</span>
              <span className="text-lg font-bold">2 Days</span>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'academic' && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <h3 className="border-b border-slate-100 pb-2 text-sm font-bold text-slate-800 dark:border-slate-800 dark:text-white">
            Term 1 Assessment Scores
          </h3>
          <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
            {[
              { sub: 'Mathematics', marks: '92/100', grade: 'A+' },
              { sub: 'Science', marks: '88/100', grade: 'A' },
              { sub: 'English Language', marks: '94/100', grade: 'A+' },
              { sub: 'Social Studies', marks: '85/100', grade: 'A' },
              { sub: 'Computer Science', marks: '98/100', grade: 'A+' },
              { sub: 'Second Language', marks: '90/100', grade: 'A+' },
            ].map(item => (
              <div
                key={item.sub}
                className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60"
              >
                <span className="truncate font-semibold text-slate-700 dark:text-slate-200">
                  {item.sub}
                </span>
                <span className="shrink-0 whitespace-nowrap font-bold text-blue-600 dark:text-blue-400">
                  {item.marks} ({item.grade})
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Fee Modal */}
      <FeeCollectionModal
        isOpen={feeModalOpen}
        onClose={() => setFeeModalOpen(false)}
        defaultStudentName={student.name}
        defaultAmount={outstandingFee || 15000}
      />
      <EditStudentModal
        open={editOpen}
        student={student}
        onClose={() => setEditOpen(false)}
        onSave={async changes => {
          await updateStudent(student.id, changes);
          setEditOpen(false);
        }}
        onPhotoUploaded={(photoUrl: string) => {
          setStudents(prev =>
            prev.map(item =>
              item.id === student.id ? { ...item, avatar: photoUrl } : item
            )
          );
        }}
      />
    </div>
  );
};