import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { UserPlus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { backendClient, getAuthToken } from '../../api/backendClient';
import { Button, Modal, Select } from '../ui';

type AddStudentModalProps = {
  open: boolean;
  onClose: () => void;
};

const REFERRAL_SOURCES = [
  'Walk-in',
  'Website',
  'Advertisement',
  'Social Media',
  'Existing Parent',
  'Staff Reference',
  'Other',
];

function buildInitial(yearPrefix: string) {
  return {
    name: '',
    admissionNo: `ADM-${yearPrefix}-${Math.floor(100 + Math.random() * 900)}`,
    gender: 'Male' as 'Male' | 'Female' | 'Other',
    dob: '',
    className: '',
    section: 'A',
    rollNo: '',
    parentName: '',
    parentPhone: '',
    parentEmail: '',
    parentOccupation: '',
    address: '',
    bloodGroup: 'B+',
    emergencyContact: '',
    totalFee: 45000,
    paidFee: 0,
    feeStatus: 'Pending' as 'Paid' | 'Partial' | 'Pending',
    avatar: '',
    status: 'Active' as 'Active' | 'Inactive' | 'Suspended',
    admissionDate: new Date().toISOString().slice(0, 10),
    attendanceRate: 100,
    referralSource: 'Walk-in',
    referenceName: '',
    referencePhone: '',
    referenceRelation: '',
    hasSiblingEnrolled: false,
    siblingStudentId: '',
    schoolName: '',
    schoolStandard: '',
    schoolDivision: '',
    weekdaySchoolTiming: '',
    saturdaySchoolTiming: '',
    academicLevel: '' as '' | 'Low' | 'Medium' | 'High',
    subjectIds: [] as string[],
    subjectNames: [] as string[],
  };
}

export function AddStudentModal({ open, onClose }: AddStudentModalProps) {
  const {
    addStudent,
    academicYear,
    showToast,
    classes,
    subjects,
    setStudents,
  } = useApp();

  const yearPrefix = (academicYear ? academicYear.split('-')[0] : '2026') || '2026';

  const [formData, setFormData] = useState(() => buildInitial(yearPrefix));
  const [saving, setSaving] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState('');

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreview('');
      return;
    }

    const url = URL.createObjectURL(photoFile);
    setPhotoPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [photoFile]);

  useEffect(() => {
    if (!open) return;

    const initial = buildInitial(yearPrefix);
    const pendingRaw = window.sessionStorage.getItem(
      'cms_pending_admission_enquiry',
    );

    if (pendingRaw) {
      try {
        const enquiry = JSON.parse(pendingRaw);

        setFormData({
          ...initial,
          name: enquiry.student_name || '',
          parentName: enquiry.parent_name || '',
          parentPhone: enquiry.phone || '',
          parentEmail: enquiry.email || '',
          className: enquiry.interested_class || '',
        });

        setLoginEmail(enquiry.email || '');
      } catch {
        setFormData(initial);
        setLoginEmail('');
      }
    } else {
      setFormData(initial);
      setLoginEmail('');
    }

    setPhotoFile(null);
  }, [open, yearPrefix]);

  const field =
    'w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-800 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white';

  const classOptions = useMemo(
    () => classes.map((item) => ({ value: item.name, label: item.name })),
    [classes],
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim() || !formData.parentName.trim()) {
      showToast(
        'Missing details',
        'Student name and guardian name are required.',
        'warning',
      );
      return;
    }

    setSaving(true);

    try {
      const selectedSubjectNames = [
        ...new Set([
          ...(formData.subjectNames || []),
          ...(subjects || [])
            .filter((subj) => formData.subjectIds.includes(subj.id))
            .map((subj) => subj.name),
        ]),
      ];

      const created = await addStudent({
        ...formData,
        name: formData.name.trim(),
        parentName: formData.parentName.trim(),
        rollNo: formData.rollNo || '—',
        loginEmail: loginEmail.trim().toLowerCase() || undefined,
        referenceName: formData.referenceName.trim() || undefined,
        referencePhone: formData.referencePhone.trim() || undefined,
        referenceRelation: formData.referenceRelation.trim() || undefined,
        siblingStudentId: formData.hasSiblingEnrolled
          ? formData.siblingStudentId.trim() || undefined
          : undefined,
        subjectNames: selectedSubjectNames,
      });

      const pendingRaw = window.sessionStorage.getItem(
        'cms_pending_admission_enquiry',
      );

      if (pendingRaw) {
        try {
          const pendingEnquiry = JSON.parse(pendingRaw);
          const token = getAuthToken();

          const linkResponse = await fetch(
            `/api/parent-management/admissions/enquiries/${pendingEnquiry.id}`,
            {
              method: 'PATCH',
              headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
              },
              body: JSON.stringify({
                linked_student_id: created.id,
                status: 'converted',
              }),
            },
          );

          if (linkResponse.ok) {
            window.sessionStorage.removeItem('cms_pending_admission_enquiry');
          } else {
            const linkError = await linkResponse.json().catch(() => ({}));
            showToast(
              'Student Created — Enquiry Link Pending',
              linkError.error ||
                'The student was created, but the enquiry could not be linked. Please contact the administrator.',
              'warning',
            );
          }
        } catch (error) {
          console.error('Admission enquiry linking failed:', error);
          showToast(
            'Student Created — Enquiry Link Pending',
            'The student was created, but the enquiry could not be linked.',
            'warning',
          );
        }
      }

      if (photoFile) {
        const uploaded = await backendClient.uploadStudentPhoto(
          created.id,
          photoFile,
        );

        setStudents((prev) =>
          prev.map((student) =>
            student.id === created.id
              ? {
                  ...student,
                  avatar: uploaded.profile_photo_url,
                }
              : student,
          ),
        );
      }

      showToast(
        'Student Profile Saved',
        'Student details and profile picture saved successfully.',
        'success',
      );

      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title="Admit New Student"
      description="Quick enrollment — academic details, guardian contact, references, subjects, and fee baseline"
      icon={<UserPlus className="h-5 w-5" />}
      footer={
        <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:items-center sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button
            type="submit"
            form="add-student-modal-form"
            disabled={saving}
            className="w-full sm:w-auto"
          >
            {saving ? 'Saving…' : 'Admit Student'}
          </Button>
        </div>
      }
    >
      <form id="add-student-modal-form" onSubmit={handleSubmit} className="space-y-5">
        {/* Student Details */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
              Student
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2 lg:col-span-2">
              <label className="cms-label">Full name *</label>
              <input
                required
                className={field}
                placeholder="e.g. Advait Nair"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div>
              <label className="cms-label">Admission no.</label>
              <input
                readOnly
                className={`${field} font-mono text-slate-500`}
                value={formData.admissionNo}
              />
            </div>

            <Select
              label="Gender"
              value={formData.gender}
              onChange={(v) =>
                setFormData({ ...formData, gender: v as 'Male' | 'Female' | 'Other' })
              }
              className="w-full"
              options={[
                { value: 'Male', label: 'Male' },
                { value: 'Female', label: 'Female' },
                { value: 'Other', label: 'Other' },
              ]}
            />

            <Select
              label="Class"
              value={formData.className}
              onChange={(v) => setFormData({ ...formData, className: v })}
              className="w-full"
              options={classOptions}
            />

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

            <div>
              <label className="cms-label">Roll no.</label>
              <input
                className={field}
                placeholder="e.g. 25"
                value={formData.rollNo}
                onChange={(e) => setFormData({ ...formData, rollNo: e.target.value })}
              />
            </div>

            <div>
              <label className="cms-label">Date of birth</label>
              <input
                type="date"
                className={field}
                value={formData.dob}
                onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
              />
            </div>

            <div>
              <label className="cms-label">Blood group</label>
              <input
                className={field}
                placeholder="e.g. B+"
                value={formData.bloodGroup}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, bloodGroup: e.target.value }))
                }
              />
            </div>

            <div>
              <label className="cms-label">Emergency contact</label>
              <input
                className={field}
                type="tel"
                placeholder="Emergency contact number"
                value={formData.emergencyContact}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, emergencyContact: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="pt-1">
            <label className="cms-label">Student Profile Picture</label>

            <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Student preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserPlus className="h-8 w-8 text-slate-400" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                  className="block w-full max-w-full cursor-pointer text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100 dark:text-slate-300 dark:file:bg-blue-950/60 dark:file:text-blue-300"
                />

                <p className="mt-1.5 text-[11px] text-slate-400">
                  JPG, PNG or WEBP. Maximum 5 MB.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Guardian Details */}
        <section className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
              Guardian
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="cms-label">Parent / guardian *</label>
              <input
                required
                className={field}
                placeholder="e.g. Manoj Nair"
                value={formData.parentName}
                onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
              />
            </div>

            <div>
              <label className="cms-label">Phone *</label>
              <input
                required
                type="tel"
                className={field}
                placeholder="+91 98765 00000"
                value={formData.parentPhone}
                onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })}
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-1">
              <label className="cms-label">Email</label>
              <input
                type="email"
                className={field}
                placeholder="guardian@example.com"
                value={formData.parentEmail}
                onChange={(e) => setFormData({ ...formData, parentEmail: e.target.value })}
              />
            </div>

            <div>
              <label className="cms-label">Parent Occupation</label>
              <input
                type="text"
                className={field}
                placeholder="e.g. Business, Teacher, Engineer"
                value={formData.parentOccupation}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    parentOccupation: e.target.value,
                  })
                }
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="cms-label">Address</label>
              <textarea
                rows={2}
                className={field}
                placeholder="Street, city, pin code"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              />
            </div>
          </div>
        </section>

        {/* Reference & Sibling Details */}
        <section className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
              Reference &amp; Sibling Details
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Select
                label="Referral Source"
                value={formData.referralSource}
                onChange={(v) => setFormData({ ...formData, referralSource: v })}
                className="w-full"
                options={REFERRAL_SOURCES.map((v) => ({ value: v, label: v }))}
              />
            </div>

            <div className="space-y-1">
              <label className="cms-label">Referred By</label>
              <input
                className={field}
                placeholder="Referrer name"
                value={formData.referenceName}
                onChange={(e) => setFormData({ ...formData, referenceName: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <label className="cms-label">Reference Phone</label>
              <input
                type="tel"
                className={field}
                placeholder="+91 98765 00000"
                value={formData.referencePhone}
                onChange={(e) => setFormData({ ...formData, referencePhone: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <label className="cms-label">Reference Relation</label>
              <input
                className={field}
                placeholder="e.g. Uncle, Colleague"
                value={formData.referenceRelation}
                onChange={(e) =>
                  setFormData({ ...formData, referenceRelation: e.target.value })
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Select
                label="Existing Sibling Enrolled?"
                value={formData.hasSiblingEnrolled ? 'yes' : 'no'}
                onChange={(v) =>
                  setFormData((prev) => ({
                    ...prev,
                    hasSiblingEnrolled: v === 'yes',
                    siblingStudentId: v === 'no' ? '' : prev.siblingStudentId,
                  }))
                }
                className="w-full"
                options={[
                  { value: 'no', label: 'No' },
                  { value: 'yes', label: 'Yes' },
                ]}
              />
            </div>

            {formData.hasSiblingEnrolled && (
              <div className="space-y-1">
                <label className="cms-label">Existing Sibling Student ID</label>
                <input
                  className={field}
                  placeholder="Existing student UUID"
                  value={formData.siblingStudentId}
                  onChange={(e) =>
                    setFormData({ ...formData, siblingStudentId: e.target.value })
                  }
                />
              </div>
            )}
          </div>
        </section>

        {/* Student Academic Details */}
        <section className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
              Student Academic Details
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="cms-label">School name</label>
              <input
                className={field}
                placeholder="Enter school name"
                value={formData.schoolName}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, schoolName: e.target.value }))
                }
              />
            </div>

            <div>
              <label className="cms-label">Standard (Std.)</label>
              <input
                className={field}
                placeholder="e.g. 10th"
                value={formData.schoolStandard}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, schoolStandard: e.target.value }))
                }
              />
            </div>

            <div>
              <label className="cms-label">Division</label>
              <input
                className={field}
                placeholder="e.g. A"
                value={formData.schoolDivision}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, schoolDivision: e.target.value }))
                }
              />
            </div>

            <div>
              <label className="cms-label">School timing (Monday–Friday)</label>
              <input
                className={field}
                placeholder="e.g. 8:00 AM – 2:00 PM"
                value={formData.weekdaySchoolTiming}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, weekdaySchoolTiming: e.target.value }))
                }
              />
            </div>

            <div>
              <label className="cms-label">School timing (Saturday)</label>
              <input
                className={field}
                placeholder="e.g. 8:00 AM – 12:00 PM"
                value={formData.saturdaySchoolTiming}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, saturdaySchoolTiming: e.target.value }))
                }
              />
            </div>

            <div>
              <label className="cms-label">Academic level</label>
              <Select
                value={formData.academicLevel}
                onChange={(value) =>
                  setFormData((p) => ({
                    ...p,
                    academicLevel: value as '' | 'Low' | 'Medium' | 'High',
                  }))
                }
                options={[
                  { value: '', label: 'Select academic level' },
                  { value: 'Low', label: 'Low' },
                  { value: 'Medium', label: 'Medium' },
                  { value: 'High', label: 'High' },
                ]}
              />
            </div>
          </div>
        </section>

        {/* Subject Enrolment */}
        <section className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500" />
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
              Subject Enrolment
            </h3>
          </div>

          <div>
            <label className="cms-label">Subjects</label>
            <input
              className={field}
              placeholder="Enter subjects separated by commas"
              value={(formData.subjectNames || []).join(', ')}
              onChange={(e) =>
                setFormData((p) => ({
                  ...p,
                  subjectNames: e.target.value
                    .split(',')
                    .map((subject) => subject.trim())
                    .filter(Boolean),
                }))
              }
            />
            <p className="mt-1 text-[10px] text-slate-500">
              Example: Mathematics, Science, English
            </p>
          </div>
        </section>

        {/* Fee Baseline */}
        <section className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
              Fee baseline
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="cms-label">Annual fee (₹)</label>
              <input
                type="number"
                className={field}
                value={formData.totalFee}
                onChange={(e) =>
                  setFormData({ ...formData, totalFee: Number(e.target.value) })
                }
              />
            </div>
          </div>
        </section>

        {/* Student Contact */}
        <section className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
              Student contact
            </h3>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Student email is important for password generation and will be saved as contact information.
          </p>

          <div>
            <label className="cms-label">Student email (Important)</label>
            <input
              type="email"
              className={field}
              placeholder="student@school.edu"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
            />
          </div>
        </section>
      </form>
    </Modal>
  );
}