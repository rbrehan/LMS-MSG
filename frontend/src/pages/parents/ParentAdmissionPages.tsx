import React, { useEffect, useMemo, useState } from "react";
import { Copy, Eye, Pencil, Plus, Trash2, UserPlus } from "lucide-react";
import { getAuthToken } from "../../api/backendClient";
import { useApp } from "../../context/AppContext";

type Mode = "visits" | "feedback" | "enquiries";
type Row = Record<string, any>;

const API = "/api/parent-management";
const PAGE_SIZE = 10;

const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white";

const primaryButton =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50";

const secondaryButton =
    "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200";

async function callApi(path: string, method = "GET", body?: unknown) {
    const token = getAuthToken();

    const response = await fetch(`${API}${path}`, {
        method,
        headers: {
            Accept: "application/json",
            ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Request failed.");
    return data;
}

function formatDate(value?: string) {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? "—"
        : date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
}

function statusClass(status: string) {
    if (["completed", "resolved", "converted"].includes(status)) {
        return "bg-emerald-50 text-emerald-700";
    }
    if (["cancelled", "rejected"].includes(status)) {
        return "bg-red-50 text-red-700";
    }
    if (["scheduled", "contacted", "reviewed", "interested"].includes(status)) {
        return "bg-blue-50 text-blue-700";
    }
    return "bg-amber-50 text-amber-700";
}

function statusLabel(status: string, linkedStudentId?: string) {
    if (linkedStudentId || status === "converted") return "Enrolled";
    return (status || "new").replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export const ParentAdmissionPages: React.FC<{ mode: Mode }> = ({ mode }) => {
    const { parents, students, setCurrentRoute } = useApp();

    const [rows, setRows] = useState<Row[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [page, setPage] = useState(1);
    const [categoryFilter, setCategoryFilter] = useState("Regular");
    const [editingId, setEditingId] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [selectedFeedback, setSelectedFeedback] = useState<Row | null>(null);
    const [confirmDelete, setConfirmDelete] = useState<{
        id: string;
        type: "visit" | "enquiry";
        name: string;
    } | null>(null);

    const [visit, setVisit] = useState({
        parent_id: "",
        student_id: "",
        visit_date: new Date().toISOString().slice(0, 16),
        purpose: "",
        staff_name: "",
        follow_up_date: "",
        status: "completed",
        notes: "",
    });

    const [enquiry, setEnquiry] = useState({
        student_name: "",
        parent_name: "",
        phone: "",
        email: "",
        category: "Regular",
        interested_class: "",
        course_name: "",
        source: "Walk-in",
        notes: "",
    });

    useEffect(() => {
        if (!notice && !error) return;

        const timer = window.setTimeout(() => {
            setNotice("");
            setError("");
        }, 4000);

        return () => window.clearTimeout(timer);
    }, [notice, error]);

    const title =
        mode === "visits"
            ? "Parent Visits"
            : mode === "feedback"
                ? "Parent Feedback"
                : "Admission Enquiries";

    const load = async () => {
        setLoading(true);
        setError("");

        try {
            const path =
                mode === "visits"
                    ? "/visits"
                    : mode === "feedback"
                        ? "/feedback/submissions"
                        : "/admissions/enquiries";

            setRows(await callApi(path));
        } catch (err: any) {
            setError(err.message || `Could not load ${title.toLowerCase()}.`);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void load();
    }, [mode]);

    useEffect(() => {
        setPage(1);
    }, [mode, categoryFilter]);

    const filteredRows = useMemo(() => {
        if (mode !== "enquiries") return rows;

        return rows.filter((row) => {
            const category = row.admission_category || "Regular";
            return category === categoryFilter;
        });
    }, [rows, mode, categoryFilter]);

    const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);
    const visibleRows = filteredRows.slice(
        (safePage - 1) * PAGE_SIZE,
        safePage * PAGE_SIZE,
    );

    const resetVisit = () => {
        setVisit({
            parent_id: "",
            student_id: "",
            visit_date: new Date().toISOString().slice(0, 16),
            purpose: "",
            staff_name: "",
            follow_up_date: "",
            status: "completed",
            notes: "",
        });
    };

    const resetEnquiry = () => {
        setEnquiry({
            student_name: "",
            parent_name: "",
            phone: "",
            email: "",
            category: categoryFilter,
            interested_class: "",
            course_name: "",
            source: "Walk-in",
            notes: "",
        });
    };

    const saveVisit = async (event: React.FormEvent) => {
        event.preventDefault();
        setSaving(true);
        setError("");

        try {
            const payload = {
                ...visit,
                student_id: visit.student_id || null,
                visit_date: new Date(visit.visit_date).toISOString(),
                follow_up_date: visit.follow_up_date || null,
            };

            await callApi(
                editingId ? `/visits/${editingId}` : "/visits",
                editingId ? "PATCH" : "POST",
                payload,
            );

            setNotice("Parent visit saved successfully.");
            setShowForm(false);
            setEditingId("");
            resetVisit();
            await load();
        } catch (err: any) {
            setError(err.message || "Could not save parent visit.");
        } finally {
            setSaving(false);
        }
    };

    const saveEnquiry = async (event: React.FormEvent) => {
        event.preventDefault();
        setSaving(true);
        setError("");

        try {
            await callApi(
                editingId
                    ? `/admissions/enquiries/${editingId}`
                    : "/admissions/enquiries",
                editingId ? "PATCH" : "POST",
                {
                    ...enquiry,
                    email: enquiry.email || "",
                    interested_class: enquiry.interested_class || null,
                    course_name: enquiry.course_name || null,
                },
            );

            setNotice("Admission enquiry saved successfully.");
            setShowForm(false);
            setEditingId("");
            resetEnquiry();
            await load();
        } catch (err: any) {
            setError(err.message || "Could not save admission enquiry.");
        } finally {
            setSaving(false);
        }
    };

    const editVisit = (row: Row) => {
        setEditingId(row.id);
        setVisit({
            parent_id: row.parent_id || "",
            student_id: row.student_id || "",
            visit_date: row.visit_date
                ? new Date(row.visit_date).toISOString().slice(0, 16)
                : new Date().toISOString().slice(0, 16),
            purpose: row.purpose || "",
            staff_name: row.staff_name || "",
            follow_up_date: row.follow_up_date || "",
            status: row.status || "completed",
            notes: row.notes || "",
        });
        setShowForm(true);
    };

    const editEnquiry = (row: Row) => {
        setEditingId(row.id);
        setEnquiry({
            student_name: row.student_name || "",
            parent_name: row.parent_name || "",
            phone: row.phone || "",
            email: row.email || "",
            category: row.admission_category || "Regular",
            interested_class: row.interested_class || "",
            course_name: row.course_name || "",
            source: row.source || "",
            notes: row.notes || "",
        });
        setShowForm(true);
    };

    const deleteVisit = async (id: string) => {
        try {
            await callApi(`/visits/${id}`, "DELETE");

            setConfirmDelete(null);
            setNotice("Parent visit deleted successfully.");
            await load();
        } catch (err: any) {
            setError(err.message || "Could not delete parent visit.");
        }
    };

    const deleteEnquiry = async (id: string) => {
        try {
            await callApi(`/admissions/enquiries/${id}`, "DELETE");

            setConfirmDelete(null);
            setNotice("Admission enquiry deleted successfully.");
            await load();
        } catch (err: any) {
            setError(err.message || "Could not delete admission enquiry.");
        }
    };

    const confirmDeleteRecord = async () => {
        if (!confirmDelete) return;

        if (confirmDelete.type === "visit") {
            await deleteVisit(confirmDelete.id);
        } else {
            await deleteEnquiry(confirmDelete.id);
        }
    };

    const createFeedbackLink = async () => {
        try {
            const form = await callApi("/feedback/share-link", "POST", {});
            const url = `${window.location.origin}/parent-feedback/${form.share_token}`;

            await navigator.clipboard.writeText(url);
            setNotice("Parent feedback link copied. You can share it with parents.");
        } catch (err: any) {
            setError(err.message || "Could not create feedback link.");
        }
    };

    const updateFeedbackStatus = async (id: string, status: string) => {
        try {
            await callApi(`/feedback/submissions/${id}`, "PATCH", { status });
            setNotice("Feedback status updated.");
            await load();
        } catch (err: any) {
            setError(err.message || "Could not update feedback status.");
        }
    };

    const updateEnquiryStatus = async (row: Row, status: string) => {
        try {
            await callApi(`/admissions/enquiries/${row.id}`, "PATCH", { status });
            setNotice("Enquiry status updated.");
            await load();
        } catch (err: any) {
            setError(err.message || "Could not update enquiry status.");
        }
    };

    const addStudentFromEnquiry = (row: Row) => {
        if (row.linked_student_id) {
            setNotice("A student is already linked to this enquiry.");
            return;
        }

        window.sessionStorage.setItem(
            "cms_pending_admission_enquiry",
            JSON.stringify(row),
        );
        setCurrentRoute("students/add-student");
    };

    const parentName = (id: string) =>
        parents.find((parent: any) => parent.id === id)?.name || "—";

    const studentName = (id: string) =>
        students.find((student: any) => student.id === id)?.name || "—";

    const selectedVisitParent = parents.find(
        (parent: any) => String(parent.id) === String(visit.parent_id),
    );

    const normalizePhone = (value?: string) =>
        String(value || "").replace(/\D/g, "");

    const visitStudents = students.filter((student: any) => {
        if (!visit.parent_id || !selectedVisitParent) return false;

        // Prefer the actual database relationship.
        const linkedParentId =
            student.parent_id ??
            student.parentId ??
            student.parent?.id;

        if (linkedParentId) {
            return String(linkedParentId) === String(visit.parent_id);
        }

        // Fallback for student objects that expose parent details
        // but do not expose parent_id in the frontend mapper.
        const sameParentName =
            String(student.parentName || student.parent_name || "")
                .trim()
                .toLowerCase() ===
            String(selectedVisitParent.name || "").trim().toLowerCase();

        const parentPhone = normalizePhone(selectedVisitParent.phone);
        const studentPhone = normalizePhone(
            student.parentPhone || student.parent_phone,
        );

        if (parentPhone && studentPhone) {
            return sameParentName && parentPhone === studentPhone;
        }

        return sameParentName;
    });

    const renderPagination = () => (
        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
            <span>
                Showing {filteredRows.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}
                {"–"}
                {Math.min(safePage * PAGE_SIZE, filteredRows.length)} of {filteredRows.length}
            </span>
            <div className="flex items-center gap-2">
                <button
                    className={secondaryButton}
                    disabled={safePage <= 1}
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                >
                    Previous
                </button>
                <span className="px-2 font-semibold">
                    {safePage} / {totalPages}
                </span>
                <button
                    className={secondaryButton}
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                >
                    Next
                </button>
            </div>
        </div>
    );

    if (loading) {
        return <div className="p-8 text-sm text-slate-500">Loading {title}…</div>;
    }

    return (
        <div className="mx-auto w-full max-w-7xl space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{title}</h1>
                    <p className="mt-1 text-sm text-slate-500">
                        {mode === "visits"
                            ? "Record, update, and track parent visits."
                            : mode === "feedback"
                                ? "Share the feedback form and review submitted responses."
                                : "Record admission enquiries and enrol students directly from an enquiry."}
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    {mode === "feedback" && (
                        <button className={primaryButton} onClick={createFeedbackLink}>
                            <Copy size={16} /> Copy Parent Feedback Link
                        </button>
                    )}

                    {(mode === "visits" || mode === "enquiries") && (
                        <button
                            className={primaryButton}
                            onClick={() => {
                                setEditingId("");
                                mode === "visits" ? resetVisit() : resetEnquiry();
                                setShowForm((value) => !value);
                            }}
                        >
                            <Plus size={16} />
                            {showForm ? "Close Form" : mode === "visits" ? "Add Parent Visit" : "Add Enquiry"}
                        </button>
                    )}
                </div>
            </div>

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {error}
                </div>
            )}
            {notice && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                    {notice}
                </div>
            )}

            {mode === "enquiries" && (
                <div className="flex flex-wrap gap-2">
                    {["Regular", "Competitive Exam Courses"].map((category) => (
                        <button
                            key={category}
                            onClick={() => {
                                setCategoryFilter(category);
                                setEnquiry((old) => ({ ...old, category }));
                                setShowForm(false);
                            }}
                            className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${categoryFilter === category
                                ? "bg-blue-600 text-white"
                                : "border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                                }`}
                        >
                            {category === "Regular" ? "Regular Admission" : "Competitive Exam Admission"}
                        </button>
                    ))}
                </div>
            )}

            {showForm && mode === "visits" && (
                <form onSubmit={saveVisit} className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950 md:grid-cols-2">
                    <label className="text-sm font-semibold">Parent *
                        <select className={inputClass} required value={visit.parent_id} onChange={(e) => setVisit({ ...visit, parent_id: e.target.value, student_id: "" })}>
                            <option value="">Select parent</option>
                            {parents.map((parent: any) => (
                                <option key={parent.id} value={parent.id}>{parent.name} {parent.phone ? `(${parent.phone})` : ""}</option>
                            ))}
                        </select>
                    </label>

                    <label className="text-sm font-semibold">
                        Student
                        <select
                            className={inputClass}
                            value={visit.student_id}
                            disabled={!visit.parent_id}
                            onChange={(e) =>
                                setVisit({ ...visit, student_id: e.target.value })
                            }
                        >
                            <option value="">
                                {!visit.parent_id
                                    ? "Select a parent first"
                                    : visitStudents.length === 0
                                        ? "No linked students found"
                                        : "No specific student"}
                            </option>

                            {visitStudents.map((student: any) => (
                                <option key={student.id} value={student.id}>
                                    {student.name}
                                    {student.rollNo || student.roll_no
                                        ? ` — Roll No: ${student.rollNo || student.roll_no}`
                                        : ""}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="text-sm font-semibold">Visit date and time *
                        <input className={inputClass} type="datetime-local" required value={visit.visit_date} onChange={(e) => setVisit({ ...visit, visit_date: e.target.value })} />
                    </label>

                    <label className="text-sm font-semibold">Purpose of visit *
                        <input className={inputClass} required value={visit.purpose} onChange={(e) => setVisit({ ...visit, purpose: e.target.value })} placeholder="Meeting, progress discussion, fee discussion…" />
                    </label>

                    <label className="text-sm font-semibold">Staff member
                        <input className={inputClass} value={visit.staff_name} onChange={(e) => setVisit({ ...visit, staff_name: e.target.value })} />
                    </label>

                    <label className="text-sm font-semibold">Follow-up date
                        <input className={inputClass} type="date" value={visit.follow_up_date} onChange={(e) => setVisit({ ...visit, follow_up_date: e.target.value })} />
                    </label>

                    <label className="text-sm font-semibold">Visit status
                        <select className={inputClass} value={visit.status} onChange={(e) => setVisit({ ...visit, status: e.target.value })}>
                            <option value="scheduled">Scheduled</option>
                            <option value="completed">Completed</option>
                            <option value="follow-up">Follow-up required</option>
                            <option value="cancelled">Cancelled</option>
                        </select>
                    </label>

                    <label className="text-sm font-semibold md:col-span-2">Visit notes
                        <textarea className={inputClass} rows={3} value={visit.notes} onChange={(e) => setVisit({ ...visit, notes: e.target.value })} />
                    </label>

                    <div className="flex gap-2 md:col-span-2">
                        <button disabled={saving} className={primaryButton}>{saving ? "Saving…" : editingId ? "Update Visit" : "Save Visit"}</button>
                        <button type="button" className={secondaryButton} onClick={() => setShowForm(false)}>Cancel</button>
                    </div>
                </form>
            )}

            {showForm && mode === "enquiries" && (
                <form onSubmit={saveEnquiry} className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950 md:grid-cols-2">
                    <label className="text-sm font-semibold">Admission category
                        <select className={inputClass} value={enquiry.category} onChange={(e) => setEnquiry({ ...enquiry, category: e.target.value })}>
                            <option value="Regular">Regular Admission</option>
                            <option value="Competitive Exam Courses">Competitive Exam Admission</option>
                        </select>
                    </label>

                    <label className="text-sm font-semibold">Student name *
                        <input className={inputClass} required value={enquiry.student_name} onChange={(e) => setEnquiry({ ...enquiry, student_name: e.target.value })} />
                    </label>

                    <label className="text-sm font-semibold">Parent / Guardian name *
                        <input className={inputClass} required value={enquiry.parent_name} onChange={(e) => setEnquiry({ ...enquiry, parent_name: e.target.value })} />
                    </label>

                    <label className="text-sm font-semibold">Contact number *
                        <input className={inputClass} required type="tel" value={enquiry.phone} onChange={(e) => setEnquiry({ ...enquiry, phone: e.target.value })} />
                    </label>

                    <label className="text-sm font-semibold">Email
                        <input className={inputClass} type="email" value={enquiry.email} onChange={(e) => setEnquiry({ ...enquiry, email: e.target.value })} />
                    </label>

                    {enquiry.category === "Regular" ? (
                        <label className="text-sm font-semibold">Class applying for
                            <input className={inputClass} value={enquiry.interested_class} onChange={(e) => setEnquiry({ ...enquiry, interested_class: e.target.value })} placeholder="e.g. Standard 8" />
                        </label>
                    ) : (
                        <label className="text-sm font-semibold">Competitive exam course *
                            <input className={inputClass} required value={enquiry.course_name} onChange={(e) => setEnquiry({ ...enquiry, course_name: e.target.value })} placeholder="e.g. JEE / NEET / MHT-CET" />
                        </label>
                    )}

                    <label className="text-sm font-semibold">Enquiry source
                        <select className={inputClass} value={enquiry.source} onChange={(e) => setEnquiry({ ...enquiry, source: e.target.value })}>
                            <option>Walk-in</option>
                            <option>Website</option>
                            <option>Advertisement</option>
                            <option>Social Media</option>
                            <option>Existing Parent</option>
                            <option>Staff Reference</option>
                            <option>Other</option>
                        </select>
                    </label>

                    <label className="text-sm font-semibold md:col-span-2">Notes
                        <textarea className={inputClass} rows={3} value={enquiry.notes} onChange={(e) => setEnquiry({ ...enquiry, notes: e.target.value })} />
                    </label>

                    <div className="flex gap-2 md:col-span-2">
                        <button disabled={saving} className={primaryButton}>{saving ? "Saving…" : editingId ? "Update Enquiry" : "Save Enquiry"}</button>
                        <button type="button" className={secondaryButton} onClick={() => setShowForm(false)}>Cancel</button>
                    </div>
                </form>
            )}

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[850px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900">
                            <tr>
                                <th className="px-4 py-4 text-center">Sr. No.</th>

                                {mode === "visits" && <>
                                    <th className="px-4 py-4">Parent</th>
                                    <th className="px-4 py-4">Student</th>
                                    <th className="px-4 py-4">Visit date</th>
                                    <th className="px-4 py-4">Purpose</th>
                                    <th className="px-4 py-4">Status</th>
                                    <th className="px-4 py-4">Actions</th>
                                </>}

                                {mode === "feedback" && <>
                                    <th className="px-4 py-4">Parent</th>
                                    <th className="px-4 py-4">Phone</th>
                                    <th className="px-4 py-4">Rating</th>
                                    <th className="px-4 py-4">Category</th>
                                    <th className="px-4 py-4">Submitted</th>
                                    <th className="px-4 py-4">Status</th>
                                    <th className="px-4 py-4">View</th>
                                </>}

                                {mode === "enquiries" && <>
                                    <th className="px-4 py-4">Student</th>
                                    <th className="px-4 py-4">Parent / Guardian</th>
                                    <th className="px-4 py-4">Contact</th>
                                    <th className="px-4 py-4">{categoryFilter === "Regular" ? "Class" : "Course"}</th>
                                    <th className="px-4 py-4">Enquiry date</th>
                                    <th className="px-4 py-4">Status</th>
                                    <th className="px-4 py-4">Actions</th>
                                </>}
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {visibleRows.map((row, index) => (
                                <tr key={row.id} className="text-slate-700 dark:text-slate-200">
                                    <td className="px-4 py-4 text-center font-semibold text-slate-400">
                                        {(safePage - 1) * PAGE_SIZE + index + 1}
                                    </td>

                                    {mode === "visits" && <>
                                        <td className="px-4 py-4 font-semibold">{parentName(row.parent_id)}</td>
                                        <td className="px-4 py-4">{row.student_id ? studentName(row.student_id) : "—"}</td>
                                        <td className="px-4 py-4">{formatDate(row.visit_date)}</td>
                                        <td className="max-w-[220px] truncate px-4 py-4">{row.purpose}</td>
                                        <td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(row.status)}`}>{statusLabel(row.status)}</span></td>
                                        <td className="px-4 py-4">
                                            <div className="flex gap-2">
                                                <button title="Edit visit" className={secondaryButton} onClick={() => editVisit(row)}><Pencil size={14} /></button>
                                                <button
                                                    title="Delete visit"
                                                    className={secondaryButton}
                                                    onClick={() =>
                                                        setConfirmDelete({
                                                            id: row.id,
                                                            type: "visit",
                                                            name: parentName(row.parent_id),
                                                        })
                                                    }
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </td>
                                    </>}

                                    {mode === "feedback" && <>
                                        <td className="px-4 py-4 font-semibold">{row.parent_name}</td>
                                        <td className="px-4 py-4">{row.parent_phone || "—"}</td>
                                        <td className="px-4 py-4">{row.rating} / 5</td>
                                        <td className="px-4 py-4">{row.category}</td>
                                        <td className="px-4 py-4">{formatDate(row.submitted_at)}</td>
                                        <td className="px-4 py-4">
                                            <select className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900" value={row.status || "new"} onChange={(e) => updateFeedbackStatus(row.id, e.target.value)}>
                                                <option value="new">New</option>
                                                <option value="reviewed">Reviewed</option>
                                                <option value="resolved">Resolved</option>
                                            </select>
                                        </td>
                                        <td className="px-4 py-4">
                                            <button className={secondaryButton} onClick={() => setSelectedFeedback(row)}><Eye size={14} /> View</button>
                                        </td>
                                    </>}

                                    {mode === "enquiries" && <>
                                        <td className="px-4 py-4 font-semibold">{row.student_name}</td>
                                        <td className="px-4 py-4">{row.parent_name}</td>
                                        <td className="px-4 py-4">{row.phone}</td>
                                        <td className="px-4 py-4">{categoryFilter === "Regular" ? row.interested_class || "—" : row.course_name || "—"}</td>
                                        <td className="px-4 py-4">{formatDate(row.enquiry_date || row.created_at)}</td>
                                        <td className="px-4 py-4">
                                            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(row.status)}`}>
                                                {statusLabel(row.status, row.linked_student_id)}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4">
                                            <div className="flex items-center gap-2 whitespace-nowrap">
                                                {!row.linked_student_id && (
                                                    <button
                                                        className={`${primaryButton} shrink-0 px-3 py-2 text-xs`}
                                                        onClick={() => addStudentFromEnquiry(row)}
                                                    >
                                                        <UserPlus size={14} /> Add Student
                                                    </button>
                                                )}
                                                {row.linked_student_id && (
                                                    <span className="text-xs font-semibold text-emerald-700">
                                                        Linked: {studentName(row.linked_student_id)}
                                                    </span>
                                                )}
                                                <button
                                                    title="Edit enquiry"
                                                    className={`${secondaryButton} shrink-0 px-2.5 py-2`}
                                                    onClick={() => editEnquiry(row)}
                                                    disabled={!!row.linked_student_id}
                                                >
                                                    <Pencil size={14} />
                                                </button>
                                                <button
                                                    title="Delete enquiry"
                                                    className={`${secondaryButton} shrink-0 px-2.5 py-2`}
                                                    onClick={() =>
                                                        setConfirmDelete({
                                                            id: row.id,
                                                            type: "enquiry",
                                                            name: row.student_name || "this enquiry",
                                                        })
                                                    }
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </td>
                                    </>}
                                </tr>
                            ))}

                            {visibleRows.length === 0 && (
                                <tr>
                                    <td colSpan={mode === "visits" ? 7 : mode === "feedback" ? 8 : 8} className="px-4 py-12 text-center text-sm text-slate-500">
                                        {mode === "feedback"
                                            ? "No parent feedback has been submitted yet."
                                            : mode === "visits"
                                                ? "No parent visit records found."
                                                : `No ${categoryFilter.toLowerCase()} admission enquiries found.`}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                {renderPagination()}
            </div>

            {confirmDelete && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                            Delete {confirmDelete.type === "visit" ? "Parent Visit" : "Admission Enquiry"}
                        </h2>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                            Are you sure you want to delete the {confirmDelete.type} record for{" "}
                            <span className="font-semibold">{confirmDelete.name}</span>? This action cannot be undone.
                        </p>
                        <div className="mt-5 flex justify-end gap-2">
                            <button
                                type="button"
                                className={secondaryButton}
                                onClick={() => setConfirmDelete(null)}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
                                onClick={confirmDeleteRecord}
                            >
                                <Trash2 size={14} /> Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {selectedFeedback && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
                    <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Parent Feedback</h2>
                                <p className="mt-1 text-sm text-slate-500">{selectedFeedback.parent_name}</p>
                            </div>
                            <button className={secondaryButton} onClick={() => setSelectedFeedback(null)}>Close</button>
                        </div>
                        <div className="mt-5 space-y-3 text-sm">
                            <p><strong>Rating:</strong> {selectedFeedback.rating} / 5</p>
                            <p><strong>Category:</strong> {selectedFeedback.category}</p>
                            <p><strong>Submitted:</strong> {formatDate(selectedFeedback.submitted_at)}</p>
                            <div className="rounded-xl bg-slate-50 p-4 leading-6 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                {selectedFeedback.message}
                            </div>
                        </div>
                    </div>
                </div>
            )}
            {confirmDelete && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">

                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
                            <Trash2 size={22} />
                        </div>

                        <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
                            Confirm deletion
                        </h2>

                        <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                            Are you sure you want to delete{" "}
                            <strong className="text-slate-800 dark:text-white">
                                {confirmDelete.name}
                            </strong>
                            {confirmDelete.type === "visit"
                                ? "'s parent visit record?"
                                : "'s admission enquiry?"}
                            {" "}This action cannot be undone.
                        </p>

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                type="button"
                                className={secondaryButton}
                                onClick={() => setConfirmDelete(null)}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                                disabled={saving}
                                onClick={confirmDeleteRecord}
                            >
                                <Trash2 size={15} />
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};