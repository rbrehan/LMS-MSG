import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { UserPlus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { backendClient } from '../../api/backendClient';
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

  const photoPreviewUrl = useMemo(
    () => (photoFile ? URL.createObjectURL(photoFile) : null),
    [photoFile],
  );

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  useEffect(() => {
    if (open) {
      setFormData(buildInitial(yearPrefix));
      setLoginEmail('');
      setPhotoFile(null);
    }
  }, [open, yearPrefix]);

  const field =
    'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-800 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white';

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
      const selectedSubjectNames = (subjects || [])
        .filter((subj) => formData.subjectIds.includes(subj.id))
        .map((subj) => subj.name);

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
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="add-student-modal-form" disabled={saving}>
            {saving ? 'Saving…' : 'Admit Student'}
          </Button>
        </>
      }
    >
      <form id="add-student-modal-form" onSubmit={handleSubmit} className="space-y-5">
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">Student</h3>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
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
              <input readOnly className={`${field} font-mono text-slate-500`} value={formData.admissionNo} />
            </div>
            <Select
              label="Gender"
              value={formData.gender}
              onChange={(v) => setFormData({ ...formData, gender: v as 'Male' | 'Female' | 'Other' })}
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
          </div>

          <div className="sm:col-span-3">
            <label className="cms-label">
              Student Profile Picture
            </label>

            <div className="flex items-center gap-4 mt-2">
              <div className="w-20 h-20 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Student preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <UserPlus className="w-8 h-8 text-slate-400" />
                )}
              </div>

              <div>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) =>
                    setPhotoFile(e.target.files?.[0] || null)
                  }
                  className="text-xs"
                />

                <p className="text-[11px] text-slate-400 mt-1">
                  JPG, PNG or WEBP. Maximum 5 MB.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">Guardian</h3>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
            <div>
              <label className="cms-label">Email</label>
              <input
                type="email"
                className={field}
                placeholder="guardian@example.com"
                value={formData.parentEmail}
                onChange={(e) => setFormData({ ...formData, parentEmail: e.target.value })}
              />
            </div>
            <div className="sm:col-span-3">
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
        <section className="space-y-3 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
              Reference & Sibling Details
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="cms-label">Referral Source</span>
              <Select
                value={formData.referralSource}
                onChange={(v) => setFormData({ ...formData, referralSource: v })}
                options={REFERRAL_SOURCES.map((v) => ({ value: v, label: v }))}
              />
            </label>

            <label className="block space-y-1">
              <span className="cms-label">Referred By</span>
              <input
                className={field}
                placeholder="Referrer name"
                value={formData.referenceName}
                onChange={(e) => setFormData({ ...formData, referenceName: e.target.value })}
              />
            </label>

            <label className="block space-y-1">
              <span className="cms-label">Reference Phone</span>
              <input
                type="tel"
                className={field}
                placeholder="+91 98765 00000"
                value={formData.referencePhone}
                onChange={(e) => setFormData({ ...formData, referencePhone: e.target.value })}
              />
            </label>

            <label className="block space-y-1">
              <span className="cms-label">Reference Relation</span>
              <input
                className={field}
                placeholder="e.g. Uncle, Colleague"
                value={formData.referenceRelation}
                onChange={(e) => setFormData({ ...formData, referenceRelation: e.target.value })}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="cms-label">Existing Sibling Enrolled?</span>
              <Select
                value={formData.hasSiblingEnrolled ? 'yes' : 'no'}
                onChange={(v) =>
                  setFormData((prev) => ({
                    ...prev,
                    hasSiblingEnrolled: v === 'yes',
                    siblingStudentId: v === 'no' ? '' : prev.siblingStudentId,
                  }))
                }
                options={[
                  { value: 'no', label: 'No' },
                  { value: 'yes', label: 'Yes' },
                ]}
              />
            </label>

            {formData.hasSiblingEnrolled && (
              <label className="block space-y-1">
                <span className="cms-label">Existing Sibling Student ID</span>
                <input
                  className={field}
                  placeholder="Existing student UUID"
                  value={formData.siblingStudentId}
                  onChange={(e) =>
                    setFormData({ ...formData, siblingStudentId: e.target.value })
                  }
                />
              </label>
            )}
          </div>
        </section>

        {/* Subject Enrolment */}
        <section className="space-y-3 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-violet-500" />
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
              Subject Enrolment
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {(subjects || []).map((subject) => (
              <label
                key={subject.id}
                className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700"
              >
                <input
                  type="checkbox"
                  checked={formData.subjectIds.includes(subject.id)}
                  onChange={(e) => {
                    setFormData((prev) => {
                      const ids = prev.subjectIds || [];
                      return {
                        ...prev,
                        subjectIds: e.target.checked
                          ? [...ids, subject.id]
                          : ids.filter((id) => id !== subject.id),
                      };
                    });
                  }}
                />
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {subject.name}
                </span>
              </label>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">Fee baseline</h3>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="cms-label">Annual fee (₹)</label>
              <input
                type="number"
                className={field}
                value={formData.totalFee}
                onChange={(e) => setFormData({ ...formData, totalFee: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="cms-label">Blood group</label>
              <input
                className={field}
                value={formData.bloodGroup}
                onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
              />
            </div>
            <div>
              <label className="cms-label">Emergency contact</label>
              <input
                className={field}
                placeholder="Alternate phone"
                value={formData.emergencyContact}
                onChange={(e) => setFormData({ ...formData, emergencyContact: e.target.value })}
              />
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
              Student contact
            </h3>
          </div>

          <p className="text-[11px] text-slate-500">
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