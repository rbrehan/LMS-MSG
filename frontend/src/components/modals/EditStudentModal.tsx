import { useEffect, useState, type FormEvent } from "react";
import type { Student } from "../../types";
import { backendClient } from "../../api/backendClient";
import { useApp } from "../../context/AppContext";
import { Button, Modal, Select } from "../ui";

type Props = {
    open: boolean;
    student: Student;
    onClose: () => void;
    onSave: (changes: Partial<Student>) => Promise<void>;
    onPhotoUploaded?: (photoUrl: string) => void;
};

export function EditStudentModal({
    open,
    student,
    onClose,
    onSave,
    onPhotoUploaded
}: Props) {
    const { subjects } = useApp();
    const [form, setForm] = useState<Partial<Student>>({});
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [photoFile, setPhotoFile] = useState<File | null>(null);
    const [photoPreview, setPhotoPreview] = useState("");

    useEffect(() => {
        if (open) {
            setForm({ ...student, avatar: "" });
            setPhotoFile(null);
            setError("");
        }
    }, [open, student]);

    useEffect(() => {
        if (!photoFile) {
            setPhotoPreview(student.avatar || "");
            return;
        }

        const url = URL.createObjectURL(photoFile);
        setPhotoPreview(url);

        return () => URL.revokeObjectURL(url);
    }, [photoFile, student.avatar]);

    const field =
        "w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-400 focus:bg-white";

    const textField = (
        label: string,
        key: keyof Student,
        type = "text"
    ) => (
        <label className="block space-y-1">
            <span className="cms-label">{label}</span>
            <input
                className={field}
                type={type}
                value={String(form[key] ?? "")}
                onChange={(e) =>
                    setForm((prev) => ({
                        ...prev,
                        [key]: type === "number" ? Number(e.target.value) : e.target.value
                    }))
                }
            />
        </label>
    );

    const submit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        setSaving(true);
        setError("");

        try {
            const changes = { ...form };

            // Never send an expiring signed URL as the Storage path.
            delete changes.avatar;

            await onSave(changes);

            if (photoFile) {
                const uploaded = await backendClient.uploadStudentPhoto(
                    student.id,
                    photoFile
                );

                // Keep the permanent Storage path in PostgreSQL, and push the fresh signed URL to React state.
                onPhotoUploaded?.(uploaded.profile_photo_url);
            }
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not update student."
            );
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="xl"
            title="Edit Student Record"
            description={`Update the saved details for ${student.name}.`}
            footer={
                <>
                    <Button type="button" variant="secondary" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button type="submit" form="edit-student-form" disabled={saving}>
                        {saving ? "Saving..." : "Save Changes"}
                    </Button>
                </>
            }
        >
            <form
                id="edit-student-form"
                onSubmit={submit}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
                {textField("Student name", "name")}
                {textField("Admission number", "admissionNo")}
                {textField("Roll number", "rollNo")}
                {textField("Class name", "className")}
                {textField("Section", "section")}
                {textField("Date of birth", "dob", "date")}
                {textField("Admission date", "admissionDate", "date")}
                {textField("Parent / guardian", "parentName")}
                {textField("Parent phone", "parentPhone")}
                {textField("Parent email", "parentEmail", "email")}
                {textField("Parent occupation", "parentOccupation")}
                {textField("Blood group", "bloodGroup")}
                {textField("Emergency contact", "emergencyContact")}
                {textField("Student email", "loginEmail", "email")}
                <label className="block space-y-1">
                    <span className="cms-label">Gender</span>
                    <Select
                        value={String(form.gender || "Male")}
                        onChange={(v) => setForm((p) => ({ ...p, gender: v as Student["gender"] }))}
                        options={[
                            { value: "Male", label: "Male" },
                            { value: "Female", label: "Female" },
                            { value: "Other", label: "Other" }
                        ]}
                    />
                </label>
                <label className="block space-y-1">
                    <span className="cms-label">Student status</span>
                    <Select
                        value={String(form.status || "Active")}
                        onChange={(v) => setForm((p) => ({ ...p, status: v as Student["status"] }))}
                        options={[
                            { value: "Active", label: "Active" },
                            { value: "Inactive", label: "Inactive" },
                            { value: "Suspended", label: "Suspended" }
                        ]}
                    />
                </label>

                {/* Student Academic Details */}
                <div className="sm:col-span-2 mt-3 border-t border-slate-200 pt-4 dark:border-slate-700">
                    <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                        Student Academic Details
                    </h3>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {textField("School name", "schoolName")}
                        {textField("Standard (Std.)", "schoolStandard")}
                        {textField("Division", "schoolDivision")}
                        {textField("School timing (Monday–Friday)", "weekdaySchoolTiming")}
                        {textField("School timing (Saturday)", "saturdaySchoolTiming")}

                        <label className="block space-y-1">
                            <span className="cms-label">Academic level</span>
                            <Select
                                value={String(form.academicLevel || "")}
                                onChange={(value) =>
                                    setForm((p) => ({
                                        ...p,
                                        academicLevel: value as Student["academicLevel"],
                                    }))
                                }
                                options={[
                                    { value: "", label: "Select academic level" },
                                    { value: "Low", label: "Low" },
                                    { value: "Medium", label: "Medium" },
                                    { value: "High", label: "High" },
                                ]}
                            />
                        </label>

                        <label className="block space-y-1 sm:col-span-2">
                            <span className="cms-label">Subjects</span>
                            <input
                                className={field}
                                placeholder="Mathematics, Science, English"
                                value={(form.subjectNames || []).join(", ")}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        subjectNames: e.target.value
                                            .split(",")
                                            .map((v) => v.trim())
                                            .filter(Boolean),
                                    }))
                                }
                            />
                        </label>
                    </div>
                </div>

                {textField("Annual fee", "totalFee", "number")}
                {textField("Fee paid", "paidFee", "number")}
                <label className="block space-y-1">
                    <span className="cms-label">Fee status</span>
                    <Select
                        value={String(form.feeStatus || "Pending")}
                        onChange={(v) => setForm((p) => ({ ...p, feeStatus: v as Student["feeStatus"] }))}
                        options={[
                            { value: "Paid", label: "Paid" },
                            { value: "Partial", label: "Partial" },
                            { value: "Pending", label: "Pending" }
                        ]}
                    />
                </label>
                <label className="block space-y-1 sm:col-span-2">
                    <span className="cms-label">Address</span>
                    <textarea
                        rows={2}
                        className={field}
                        value={String(form.address || "")}
                        onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                    />
                </label>

                {/* Reference Details */}
                <div className="sm:col-span-2 border-t border-slate-100 pt-4 space-y-3">
                    <h3 className="text-sm font-bold text-slate-800">
                        Reference Details
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="block space-y-1">
                            <span className="cms-label">Referral Source</span>
                            <Select
                                value={String(form.referralSource || "Walk-in")}
                                onChange={(v) => setForm((p) => ({
                                    ...p,
                                    referralSource: v
                                }))}
                                options={[
                                    "Walk-in",
                                    "Website",
                                    "Advertisement",
                                    "Social Media",
                                    "Existing Parent",
                                    "Staff Reference",
                                    "Other"
                                ].map((v) => ({ value: v, label: v }))}
                            />
                        </label>

                        {textField("Referred By", "referenceName")}
                        {textField("Reference Phone", "referencePhone")}
                        {textField("Reference Relation", "referenceRelation")}
                    </div>

                    <label className="block space-y-1">
                        <span className="cms-label">Existing Sibling Enrolled?</span>
                        <Select
                            value={form.hasSiblingEnrolled ? "yes" : "no"}
                            onChange={(v) => setForm((p) => ({
                                ...p,
                                hasSiblingEnrolled: v === "yes",
                                siblingStudentId: v === "no" ? "" : p.siblingStudentId
                            }))}
                            options={[
                                { value: "no", label: "No" },
                                { value: "yes", label: "Yes" }
                            ]}
                        />
                    </label>

                    {form.hasSiblingEnrolled && (
                        <label className="block space-y-1">
                            <span className="cms-label">Existing Sibling Student ID</span>
                            <input
                                className={field}
                                value={String(form.siblingStudentId || "")}
                                onChange={(e) => setForm((p) => ({
                                    ...p,
                                    siblingStudentId: e.target.value
                                }))}
                                placeholder="Existing student ID"
                            />
                        </label>
                    )}
                </div>

                {/* Subject Enrolment */}
                {/* <div className="sm:col-span-2 border-t border-slate-100 pt-4 space-y-3">
                    <h3 className="text-sm font-bold text-slate-800">
                        Subject Enrolment
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {subjects.map((subject) => (
                            <label
                                key={subject.id}
                                className="flex items-center gap-2 rounded-xl border border-slate-200 p-3"
                            >
                                <input
                                    type="checkbox"
                                    checked={(form.subjectIds || []).includes(subject.id)}
                                    onChange={(e) => {
                                        setForm((p) => {
                                            const ids = p.subjectIds || [];

                                            return {
                                                ...p,
                                                subjectIds: e.target.checked
                                                    ? [...ids, subject.id]
                                                    : ids.filter((id) => id !== subject.id)
                                            };
                                        });
                                    }}
                                />
                                <span className="text-xs font-semibold">
                                    {subject.name}
                                </span>
                            </label>
                        ))}
                    </div>
                </div> */}

                <div className="sm:col-span-2">
                    <label className="cms-label">
                        Student Profile Picture
                    </label>

                    <div className="flex items-center gap-4 mt-2">
                        <div className="w-20 h-20 rounded-full overflow-hidden border border-slate-200 bg-slate-100">
                            {photoPreview ? (
                                <img
                                    src={photoPreview}
                                    alt={student.name}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-slate-400 text-xl font-bold">
                                    {student.name?.charAt(0)?.toUpperCase()}
                                </div>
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
                                Select a new picture to replace the current one.
                                Maximum 5 MB.
                            </p>
                        </div>
                    </div>
                </div>
                {error ? (
                    <p className="sm:col-span-2 text-xs text-rose-600">{error}</p>
                ) : null}
            </form>
        </Modal>
    );
}