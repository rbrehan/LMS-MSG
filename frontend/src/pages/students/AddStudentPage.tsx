import React, { useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Select } from '../../components/ui';

export const AddStudentPage: React.FC = () => {
  const { addStudent, setCurrentRoute, academicYear, subjects } = useApp();
  const yearPrefix = academicYear ? academicYear.split('-')[0] : '2026';

  const [formData, setFormData] = useState({
    name: '',
    admissionNo: `ADM-${yearPrefix}-${Math.floor(100 + Math.random() * 900)}`,
    gender: 'Male' as 'Male' | 'Female' | 'Other',
    dob: '2015-06-15',
    className: 'Class 5',
    section: 'A',
    rollNo: '25',
    parentName: '',
    parentPhone: '',
    parentEmail: '',
    address: '',
    bloodGroup: 'B+',
    emergencyContact: '',
    totalFee: 45000,
    paidFee: 0,
    feeStatus: 'Pending' as 'Paid' | 'Partial' | 'Pending',
    avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
    status: 'Active' as 'Active' | 'Inactive' | 'Suspended',
    admissionDate: new Date().toISOString().slice(0, 10),
    attendanceRate: 100,
    referralSource: 'Walk-in',
    referenceName: '',
    referencePhone: '',
    referenceRelation: '',
    hasSiblingEnrolled: false,
    siblingStudentId: '',
    subjectIds: [] as string[],
    subjectNames: [] as string[],
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.parentName) {
      alert('Please fill out student and guardian names.');
      return;
    }
    addStudent({
      ...formData,
      siblingStudentId: formData.hasSiblingEnrolled ? formData.siblingStudentId : '',
    });
    setCurrentRoute('students/student-list');
  };

  const inputClass =
    'w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white';

  return (
    <div className="mx-auto w-full max-w-4xl min-w-0 space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex min-w-0 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            aria-label="Back to student list"
            onClick={() => setCurrentRoute('students/student-list')}
            className="shrink-0 cursor-pointer rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold text-slate-800 dark:text-white sm:text-lg">
              Student Admission Form
            </h2>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              Enter candidate credentials for new academic enrollment
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="min-w-0 space-y-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6"
      >
        {/* Section 1: Academic & Basic Info */}
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 border-b border-slate-100 pb-2 text-sm font-bold text-slate-800 dark:border-slate-800 dark:text-white">
            <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" />
            Academic & Identification Details
          </h3>

          <div className="mt-4 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
            <div className="min-w-0">
              <label className="mb-1 block font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Full Student Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Advait Nair"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Admission Number
              </label>
              <input
                type="text"
                readOnly
                value={formData.admissionNo}
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300"
              />
            </div>

            <div className="min-w-0">
              <Select
                label="Gender"
                value={formData.gender}
                onChange={(v) =>
                  setFormData({
                    ...formData,
                    gender: v as 'Male' | 'Female' | 'Other',
                  })
                }
                className="w-full"
                options={[
                  { value: 'Male', label: 'Male' },
                  { value: 'Female', label: 'Female' },
                  { value: 'Other', label: 'Other' },
                ]}
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Date of Birth
              </label>
              <input
                type="date"
                value={formData.dob}
                onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="min-w-0">
              <Select
                label="Class"
                value={formData.className}
                onChange={(v) => setFormData({ ...formData, className: v })}
                className="w-full"
                options={[
                  { value: 'Nursery', label: 'Nursery' },
                  { value: 'LKG', label: 'LKG' },
                  { value: 'UKG', label: 'UKG' },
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
            </div>

            <div className="min-w-0">
              <Select
                label="Section"
                value={formData.section}
                onChange={(v) => setFormData({ ...formData, section: v })}
                className="w-full"
                options={[
                  { value: 'A', label: 'Section A' },
                  { value: 'B', label: 'Section B' },
                  { value: 'C', label: 'Section C' },
                ]}
              />
            </div>
          </div>
        </div>

        {/* Section 2: Guardian Info */}
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 border-b border-slate-100 pb-2 text-sm font-bold text-slate-800 dark:border-slate-800 dark:text-white">
            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-600" />
            Parent & Guardian Contact
          </h3>

          <div className="mt-4 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
            <div className="min-w-0">
              <label className="mb-1 block font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Parent / Guardian Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Manoj Nair"
                value={formData.parentName}
                onChange={(e) =>
                  setFormData({ ...formData, parentName: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Mobile Contact Phone *
              </label>
              <input
                type="tel"
                required
                placeholder="+91 98765 00000"
                value={formData.parentPhone}
                onChange={(e) =>
                  setFormData({ ...formData, parentPhone: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div className="min-w-0 sm:col-span-2 lg:col-span-1">
              <label className="mb-1 block font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Email Address
              </label>
              <input
                type="email"
                placeholder="guardian@example.com"
                value={formData.parentEmail}
                onChange={(e) =>
                  setFormData({ ...formData, parentEmail: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div className="min-w-0 sm:col-span-2 lg:col-span-3">
              <label className="mb-1 block font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Residential Address
              </label>
              <textarea
                rows={2}
                placeholder="Complete street address, city, pin code..."
                value={formData.address}
                onChange={(e) =>
                  setFormData({ ...formData, address: e.target.value })
                }
                className={inputClass}
              />
            </div>
          </div>
        </div>

        {/* Section 3: Fee & Medical */}
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 border-b border-slate-100 pb-2 text-sm font-bold text-slate-800 dark:border-slate-800 dark:text-white">
            <span className="h-2 w-2 shrink-0 rounded-full bg-amber-500" />
            Tuition Fee Structure & Medical Profile
          </h3>

          <div className="mt-4 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
            <div className="min-w-0">
              <label className="mb-1 block font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Annual Fee (₹)
              </label>
              <input
                type="number"
                value={formData.totalFee}
                onChange={(e) =>
                  setFormData({ ...formData, totalFee: Number(e.target.value) })
                }
                className={`${inputClass} font-bold`}
              />
            </div>

            <div className="min-w-0">
              <Select
                label="Blood Group"
                value={formData.bloodGroup}
                onChange={(v) => setFormData({ ...formData, bloodGroup: v })}
                className="w-full"
                options={[
                  { value: 'A+', label: 'A+' },
                  { value: 'A-', label: 'A-' },
                  { value: 'B+', label: 'B+' },
                  { value: 'B-', label: 'B-' },
                  { value: 'O+', label: 'O+' },
                  { value: 'O-', label: 'O-' },
                  { value: 'AB+', label: 'AB+' },
                  { value: 'AB-', label: 'AB-' },
                ]}
              />
            </div>

            <div className="min-w-0 sm:col-span-2 lg:col-span-1">
              <label className="mb-1 block font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Emergency Contact
              </label>
              <input
                type="tel"
                placeholder="+91 98765 11111"
                value={formData.emergencyContact}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    emergencyContact: e.target.value,
                  })
                }
                className={inputClass}
              />
            </div>
          </div>
        </div>

        {/* Section 4: Reference & Sibling Details */}
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 border-b border-slate-100 pb-2 text-sm font-bold text-slate-800 dark:border-slate-800 dark:text-white">
            <span className="h-2 w-2 shrink-0 rounded-full bg-indigo-600" />
            Reference & Sibling Details
          </h3>

          <div className="mt-4 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
            <div className="min-w-0">
              <Select
                label="Referral Source"
                value={formData.referralSource}
                onChange={(v) =>
                  setFormData({ ...formData, referralSource: v })
                }
                className="w-full"
                options={[
                  'Walk-in',
                  'Website',
                  'Advertisement',
                  'Social Media',
                  'Existing Parent',
                  'Staff Reference',
                  'Other',
                ].map((v) => ({ value: v, label: v }))}
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Referred By
              </label>
              <input
                type="text"
                placeholder="Referrer name"
                value={formData.referenceName}
                onChange={(e) =>
                  setFormData({ ...formData, referenceName: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Reference Phone
              </label>
              <input
                type="tel"
                placeholder="+91 98765 22222"
                value={formData.referencePhone}
                onChange={(e) =>
                  setFormData({ ...formData, referencePhone: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Reference Relation
              </label>
              <input
                type="text"
                placeholder="e.g. Friend, Alumni, Colleague"
                value={formData.referenceRelation}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    referenceRelation: e.target.value,
                  })
                }
                className={inputClass}
              />
            </div>

            <div className="min-w-0">
              <Select
                label="Existing Sibling Enrolled?"
                value={formData.hasSiblingEnrolled ? 'yes' : 'no'}
                onChange={(v) =>
                  setFormData({
                    ...formData,
                    hasSiblingEnrolled: v === 'yes',
                    siblingStudentId: v === 'no' ? '' : formData.siblingStudentId,
                  })
                }
                className="w-full"
                options={[
                  { value: 'no', label: 'No' },
                  { value: 'yes', label: 'Yes' },
                ]}
              />
            </div>

            {formData.hasSiblingEnrolled && (
              <div className="min-w-0">
                <label className="mb-1 block font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Existing Sibling Student ID
                </label>
                <input
                  type="text"
                  placeholder="Existing student ID"
                  value={formData.siblingStudentId}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      siblingStudentId: e.target.value,
                    })
                  }
                  className={inputClass}
                />
              </div>
            )}
          </div>
        </div>

        {/* Section 5: Subject Enrolment */}
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 border-b border-slate-100 pb-2 text-sm font-bold text-slate-800 dark:border-slate-800 dark:text-white">
            <span className="h-2 w-2 shrink-0 rounded-full bg-sky-600" />
            Subject Enrolment
          </h3>

          <div className="mt-4 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map((subject) => {
              const checked = (formData.subjectIds || []).includes(subject.id);

              return (
                <label
                  key={subject.id}
                  className={`flex min-w-0 cursor-pointer items-center gap-2.5 rounded-xl border p-3 transition-colors ${
                    checked
                      ? 'border-blue-300 bg-blue-50/60 text-blue-900 dark:border-blue-700 dark:bg-blue-950/50 dark:text-blue-200'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => {
                      const nextIds = e.target.checked
                        ? [...formData.subjectIds, subject.id]
                        : formData.subjectIds.filter((id) => id !== subject.id);

                      const nextNames = subjects
                        .filter((s) => nextIds.includes(s.id))
                        .map((s) => s.name);

                      setFormData((prev) => ({
                        ...prev,
                        subjectIds: nextIds,
                        subjectNames: nextNames,
                      }));
                    }}
                    className="h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="break-words font-semibold">
                    {subject.name}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Buttons */}
        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={() => setCurrentRoute('students/student-list')}
            className="w-full cursor-pointer rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 sm:w-auto"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/20 transition hover:bg-blue-700 sm:w-auto"
          >
            <Check className="h-4 w-4 shrink-0" />
            <span>Complete Admission</span>
          </button>
        </div>
      </form>
    </div>
  );
};