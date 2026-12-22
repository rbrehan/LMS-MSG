import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  IndianRupee, Plus, Search, Trash2, RefreshCw,
  CreditCard, Printer, Pencil, Wallet
} from "lucide-react";
import { useApp } from "../../context/AppContext";
import { backendClient } from "../../api/backendClient";
import { Button, Modal, PageHeader } from "../../components/ui";
import { FeeCollectionModal } from "@/src/components/modals/FeeCollectionModal";

const money = (value: number) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;

const field =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:bg-slate-800 dark:border-slate-700";

function useFeeOverview() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await backendClient.getFeeOverview();
      setData(result.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load fees.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { data, loading, error, refresh };
}

function SummaryCards({ summary }: { summary: any }) {
  const cards = [
    { label: "Total fee demand", value: summary.totalDue, icon: IndianRupee },
    { label: "Collected", value: summary.totalCollected, icon: Wallet },
    { label: "Pending", value: summary.totalPending, icon: CreditCard },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {cards.map((card, index) => {
        const Icon = card.icon;
        return (
          <div key={card.label} className="cms-panel p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-500">{card.label}</p>
              <div className="rounded-xl bg-blue-50 p-2 text-blue-600">
                <Icon size={18} />
              </div>
            </div>
            <p className={`mt-3 text-2xl font-extrabold ${index === 1 ? "text-emerald-600" :
              index === 2 ? "text-rose-600" : "text-slate-900 dark:text-white"
              }`}>
              {money(card.value)}
            </p>
          </div>
        );
      })}
    </div>
  );
}

function Status({ value }: { value: string }) {
  const status = String(value || "Pending").toLowerCase();
  const style =
    status === "paid" || status === "success"
      ? "bg-emerald-100 text-emerald-700"
      : status === "partial"
        ? "bg-amber-100 text-amber-700"
        : "bg-rose-100 text-rose-700";

  return (
    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${style}`}>
      {status.toUpperCase()}
    </span>
  );
}

// =========================================================
// 1. FEE STRUCTURES
// =========================================================

const emptyStructure = {
  grade: "",
  tuition: "",
  lab: "",
  sports: "",
  library: "",
  exam: "",
};

export const FeeStructurePage: React.FC = () => {
  const {
    academicYear,
    feeStructures,
    addFeeStructure,
    deleteFeeStructure,
    showToast,
  } = useApp();

  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyStructure);

  const total = Object.keys(form)
    .filter((key) => key !== "grade")
    .reduce((sum, key) => sum + Number(form[key as keyof typeof form] || 0), 0);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.grade.trim() || Number(form.tuition) < 0) {
      showToast("Validation", "Enter a valid grade and tuition amount.", "warning");
      return;
    }

    setSaving(true);
    try {
      await addFeeStructure({
        grade: form.grade.trim(),
        tuition: Number(form.tuition || 0),
        lab: Number(form.lab || 0),
        sports: Number(form.sports || 0),
        library: Number(form.library || 0),
        exam: Number(form.exam || 0),
        total,
        academicYear: academicYear || "2026-2027",
      });
      setOpen(false);
      setForm(emptyStructure);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="cms-page space-y-5">
      <PageHeader
        eyebrow="Finance"
        title="Fee Structures"
        description="Manage academic fee structures."
        actions={<Button leftIcon={<Plus size={16} />} onClick={() => setOpen(true)}>Add Structure</Button>}
      />

      <div className="cms-panel overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900">
            <tr>
              {["Grade", "Tuition", "Lab", "Sports", "Library", "Exam", "Total", "Action"].map(x =>
                <th key={x} className="p-4">{x}</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {feeStructures.map((f: any) => (
              <tr key={f.id}>
                <td className="p-4 font-bold">{f.grade}<span className="block text-slate-400">{f.academicYear}</span></td>
                <td className="p-4">{money(f.tuition)}</td>
                <td className="p-4">{money(f.lab)}</td>
                <td className="p-4">{money(f.sports)}</td>
                <td className="p-4">{money(f.library)}</td>
                <td className="p-4">{money(f.exam)}</td>
                <td className="p-4 font-bold text-blue-600">{money(f.total)}</td>
                <td className="p-4">
                  <button onClick={() => void deleteFeeStructure(f.id)} className="text-rose-600">
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
            {!feeStructures.length && (
              <tr><td colSpan={8} className="p-8 text-center text-slate-400">No fee structures created.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => !saving && setOpen(false)} title="Create Fee Structure">
        <form onSubmit={save} className="space-y-3">
          <input className={field} placeholder="Grade / Class" value={form.grade}
            onChange={e => setForm({ ...form, grade: e.target.value })} />
          {(["tuition", "lab", "sports", "library", "exam"] as const).map(key => (
            <input key={key} type="number" min="0" className={field}
              placeholder={`${key.charAt(0).toUpperCase() + key.slice(1)} fee`}
              value={form[key]}
              onChange={e => setForm({ ...form, [key]: e.target.value })} />
          ))}
          <p className="font-bold text-blue-600">Total: {money(total)}</p>
          <Button type="submit" loading={saving} className="w-full">Save Structure</Button>
        </form>
      </Modal>
    </div>
  );
};

// =========================================================
// 2. STUDENT-WISE FEE ASSIGNMENTS
// =========================================================

export const StudentFeesPage: React.FC = () => {
  const { students, classes, showToast } = useApp();
  const { data, loading, error, refresh } = useFeeOverview();

  const [assignmentMode, setAssignmentMode] = useState<"individual" | "class">("individual");
  const [classId, setClassId] = useState("");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const [form, setForm] = useState({
    student_id: "",
    total_due: "",
    due_date: "",
  });

  const feeRows = data?.fees || [];

  const filtered = useMemo(() => feeRows.filter((f: any) => {
    const term = search.toLowerCase();
    return String(f.student_name || "").toLowerCase().includes(term) ||
      String(f.class_name || "").toLowerCase().includes(term);
  }), [feeRows, search]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!editing && assignmentMode === "individual" && !form.student_id) {
      showToast("Validation", "Select a student.", "warning");
      return;
    }

    if (!editing && assignmentMode === "class" && !classId) {
      showToast("Validation", "Select a class.", "warning");
      return;
    }

    const amount = Number(form.total_due);

    if (!Number.isFinite(amount) || amount <= 0) {
      showToast("Validation", "Enter a valid fee amount.", "warning");
      return;
    }

    setSaving(true);

    try {
      if (editing) {
        await backendClient.updateFeeAssignment(editing.id, {
          total_due: amount,
          due_date: form.due_date || null,
        });
      } else if (assignmentMode === "class") {
        const result = await backendClient.createBulkFeeAssignments({
          class_id: classId,
          total_due: amount,
          due_date: form.due_date || undefined,
        });

        showToast(
          "Class Fees Assigned",
          `Fees assigned to ${result.assignedCount} students.`,
          "success"
        );
      } else {
        const student = students.find(s => s.id === form.student_id);

        await backendClient.createFeeAssignment({
          student_id: form.student_id,
          total_due: amount,
          due_date: form.due_date || undefined,
          class_name: student?.className || "",
          contact: student?.parentPhone || "",
        });
      }

      await refresh();
      setOpen(false);
      setEditing(null);
      setClassId("");
      setForm({ student_id: "", total_due: "", due_date: "" });

      if (editing) {
        showToast("Saved", "Fee record updated successfully.", "success");
      } else if (assignmentMode === "individual") {
        showToast("Saved", "Fee assigned successfully.", "success");
      }
    } catch (e) {
      showToast(
        "Fee error",
        e instanceof Error ? e.message : "Could not save fee.",
        "danger"
      );
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm("Delete this fee assignment?")) return;
    try {
      await backendClient.deleteFeeAssignment(id);
      await refresh();
      showToast("Deleted", "Fee assignment deleted.", "success");
    } catch (e) {
      showToast("Error", e instanceof Error ? e.message : "Delete failed.", "danger");
    }
  };

  return (
    <div className="cms-page space-y-5">
      <PageHeader
        title="Student Fee Records"
        description="Assign, edit and monitor individual or class-wide student fees."
        actions={
          <Button leftIcon={<Plus size={16} />} onClick={() => {
            setEditing(null);
            setAssignmentMode("individual");
            setClassId("");
            setForm({ student_id: "", total_due: "", due_date: "" });
            setOpen(true);
          }}>Assign Fee</Button>
        }
      />

      {data && <SummaryCards summary={data.summary} />}

      <div className="cms-panel flex flex-wrap items-center gap-3 p-4">
        <Search size={17} className="text-slate-400" />
        <input className="min-w-[220px] flex-1 bg-transparent text-sm outline-none"
          placeholder="Search student or class..."
          value={search} onChange={e => setSearch(e.target.value)} />
        <button onClick={() => void refresh()} className="text-blue-600"><RefreshCw size={17} /></button>
      </div>

      {loading ? <div className="cms-panel p-10 text-center">Loading fee records...</div> :
        error ? <div className="cms-panel p-8 text-center text-rose-600">{error}
          <button onClick={() => void refresh()} className="ml-3 underline">Retry</button>
        </div> :
          <div className="cms-panel overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900">
                <tr>
                  {["Student", "Class", "Total Fee", "Paid", "Balance", "Due Date", "Status", "Actions"].map(x =>
                    <th key={x} className="p-4">{x}</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((f: any) => (
                  <tr key={f.id}>
                    <td className="p-4 font-bold">{f.student_name}</td>
                    <td className="p-4">{f.class_name || "—"}</td>
                    <td className="p-4">{money(f.total_due)}</td>
                    <td className="p-4 font-bold text-emerald-600">{money(f.paid_amount)}</td>
                    <td className="p-4 font-bold text-rose-600">{money(f.balance)}</td>
                    <td className="p-4">{f.due_date || "—"}</td>
                    <td className="p-4"><Status value={f.calculated_status} /></td>
                    <td className="p-4">
                      <div className="flex gap-3">
                        <button className="text-blue-600" title="Edit" onClick={() => {
                          setEditing(f);
                          setForm({
                            student_id: f.student_id,
                            total_due: String(f.total_due),
                            due_date: f.due_date || ""
                          });
                          setOpen(true);
                        }}><Pencil size={15} /></button>
                        <button className="text-rose-600" title="Delete" onClick={() => void remove(f.id)}>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!filtered.length && <tr><td colSpan={8} className="p-8 text-center text-slate-400">No fee assignments found.</td></tr>}
              </tbody>
            </table>
          </div>}

      <Modal open={open} onClose={() => !saving && setOpen(false)}
        title={editing ? "Edit Fee Assignment" : "Assign Fee to Student"}>
        <form onSubmit={save} className="space-y-4">
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!!editing}
              onClick={() => setAssignmentMode("individual")}
              className={`flex-1 rounded-xl border p-3 text-xs font-bold ${assignmentMode === "individual"
                ? "border-blue-500 bg-blue-50 text-blue-700"
                : "border-slate-200"
                }`}
            >
              Individual Student
            </button>

            <button
              type="button"
              disabled={!!editing}
              onClick={() => setAssignmentMode("class")}
              className={`flex-1 rounded-xl border p-3 text-xs font-bold ${assignmentMode === "class"
                ? "border-blue-500 bg-blue-50 text-blue-700"
                : "border-slate-200"
                }`}
            >
              Entire Class
            </button>
          </div>

          {!editing && assignmentMode === "class" && (
            <select
              required
              className={field}
              value={classId}
              onChange={e => setClassId(e.target.value)}
            >
              <option value="">Select Class</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          )}

          {!editing && assignmentMode === "individual" && (
            <select
              className={field}
              required
              value={form.student_id}
              onChange={e => setForm({ ...form, student_id: e.target.value })}
            >
              <option value="">Select Student</option>
              {students
                .filter(s => String(s.status).toLowerCase() !== "inactive")
                .map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {s.className}
                  </option>
                ))}
            </select>
          )}

          <div>
            <label className="cms-label">Total Fee (₹)</label>
            <input required min="1" type="number" className={field}
              value={form.total_due}
              onChange={e => setForm({ ...form, total_due: e.target.value })} />
          </div>
          <div>
            <label className="cms-label">Due Date</label>
            <input type="date" className={field} value={form.due_date}
              onChange={e => setForm({ ...form, due_date: e.target.value })} />
          </div>
          <Button type="submit" loading={saving} className="w-full">{editing ? "Update Fee" : "Assign Fee"}</Button>
        </form>
      </Modal>
    </div>
  );
};

// =========================================================
// 3. FEE COLLECTION
// =========================================================

export const FeeCollectionPage: React.FC = () => {
  const { students, showToast } = useApp();
  const { data, loading, error, refresh } = useFeeOverview();

  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    student_id: "",
    fee_id: "",
    amount: "",
    mode: "Cash",
    date: new Date().toISOString().slice(0, 10),
    notes: ""
  });

  const studentFees = (data?.fees || []).filter((f: any) =>
    f.student_id === form.student_id && Number(f.balance) > 0
  );

  const selectedFee = studentFees.find((f: any) => f.id === form.fee_id);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(form.amount);
    if (!form.student_id || !form.fee_id || !Number.isFinite(amount) || amount <= 0) {
      showToast("Validation", "Select a fee record and enter a valid amount.", "warning");
      return;
    }
    if (selectedFee && amount > Number(selectedFee.balance)) {
      showToast("Validation", "Payment cannot exceed outstanding balance.", "warning");
      return;
    }

    const student = students.find(s => s.id === form.student_id);
    setSaving(true);
    try {
      await backendClient.createFeePayment({
        student_id: form.student_id,
        student_name: student?.name || "",
        class_name: student?.className || "",
        fee_id: form.fee_id,
        amount,
        mode: form.mode,
        date: form.date,
        notes: form.notes,
        status: "Paid",
        receipt_no: `RCP-${Date.now()}`
      });
      await refresh();
      setOpen(false);
      setForm({
        student_id: "", fee_id: "", amount: "", mode: "Cash",
        date: new Date().toISOString().slice(0, 10), notes: ""
      });
      showToast("Payment recorded", "Payment and receipt saved successfully.", "success");
    } catch (e) {
      showToast("Payment failed", e instanceof Error ? e.message : "Could not record payment.", "danger");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="cms-page space-y-5">
      <PageHeader title="Fee Collection"
        description="Record full or partial payments and generate receipt numbers."
        actions={<Button leftIcon={<CreditCard size={16} />} onClick={() => setOpen(true)}>Record Payment</Button>} />
      {data && <SummaryCards summary={data.summary} />}
      {loading ? <div className="cms-panel p-8 text-center">Loading...</div> :
        error ? <div className="cms-panel p-8 text-rose-600">{error}</div> :
          <div className="cms-panel overflow-x-auto">
            <h3 className="p-4 font-bold">Recent Payments</h3>
            <table className="w-full min-w-[650px] text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900">
                <tr>{["Receipt", "Student", "Amount", "Mode", "Date", "Status"].map(x => <th key={x} className="p-4">{x}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(data?.payments || []).map((p: any) => (
                  <tr key={p.id}>
                    <td className="p-4 font-mono font-bold text-blue-600">{p.receipt_no || p.id}</td>
                    <td className="p-4 font-semibold">{p.student_name || "—"}</td>
                    <td className="p-4 font-bold text-emerald-600">{money(p.amount)}</td>
                    <td className="p-4">{p.mode || "—"}</td>
                    <td className="p-4">{p.date}</td>
                    <td className="p-4"><Status value={p.status} /></td>
                  </tr>
                ))}
                {!data?.payments?.length && <tr><td colSpan={6} className="p-8 text-center text-slate-400">No payments recorded.</td></tr>}
              </tbody>
            </table>
          </div>}

      <Modal open={open} onClose={() => !saving && setOpen(false)} title="Record Fee Payment">
        <form onSubmit={save} className="space-y-3">
          <label className="cms-label">Student</label>
          <select required className={field} value={form.student_id}
            onChange={e => setForm({ ...form, student_id: e.target.value, fee_id: "", amount: "" })}>
            <option value="">Select Student</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.name} — {s.className}</option>)}
          </select>

          <label className="cms-label">Fee Assignment</label>
          <select required className={field} value={form.fee_id}
            onChange={e => {
              const f = studentFees.find((x: any) => x.id === e.target.value);
              setForm({ ...form, fee_id: e.target.value, amount: f ? String(f.balance) : "" });
            }}>
            <option value="">Select outstanding fee</option>
            {studentFees.map((f: any) => <option key={f.id} value={f.id}>
              {f.class_name || "Fee"} — Balance {money(f.balance)}
            </option>)}
          </select>

          {selectedFee && <p className="text-xs text-slate-500">Outstanding balance: <b>{money(selectedFee.balance)}</b></p>}

          <input required type="number" min="1" className={field}
            placeholder="Payment amount"
            value={form.amount}
            onChange={e => setForm({ ...form, amount: e.target.value })} />
          <select className={field} value={form.mode}
            onChange={e => setForm({ ...form, mode: e.target.value })}>
            {["Cash", "UPI", "Bank Transfer", "Cheque", "Card"].map(x => <option key={x}>{x}</option>)}
          </select>
          <input required type="date" className={field} value={form.date}
            onChange={e => setForm({ ...form, date: e.target.value })} />
          <textarea className={field} placeholder="Payment notes (optional)"
            value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
          <Button type="submit" loading={saving} className="w-full">Save Payment</Button>
        </form>
      </Modal>
    </div>
  );
};

// =========================================================
// 4. PENDING FEES
// =========================================================
/** Pending + Partial dues with search, class filter and direct payment recording. */
export const PendingFeesPage: React.FC = () => {
  const { students } = useApp();

  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState('All');
  const [feeModalOpen, setFeeModalOpen] = useState(false);
  const [activeStudent, setActiveStudent] =
    useState<(typeof students)[number] | null>(null);

  // Dynamically derive available classes from enrolled students.
  const classOptions = useMemo(() => {
    return [
      'All',
      ...Array.from(
        new Set(
          students
            .map((s) => s.className?.trim())
            .filter((value): value is string => Boolean(value))
        )
      ).sort(),
    ];
  }, [students]);

  // Only students with outstanding balances are displayed.
  const duesList = useMemo(() => {
    const query = search.trim().toLowerCase();

    return students
      .filter((student) => {
        const total = Number(student.totalFee || 0);
        const paid = Number(student.paidFee || 0);
        const due = Math.max(0, total - paid);

        if (due <= 0) return false;

        const matchesSearch =
          !query ||
          student.name.toLowerCase().includes(query) ||
          student.admissionNo.toLowerCase().includes(query);

        const matchesClass =
          selectedClass === 'All' ||
          student.className === selectedClass;

        return matchesSearch && matchesClass;
      })
      .map((student) => {
        const totalFee = Number(student.totalFee || 0);
        const paidFee = Number(student.paidFee || 0);
        const totalDue = Math.max(0, totalFee - paidFee);

        const paymentStatus: 'Partial' | 'Overdue' | 'Pending' =
          paidFee > 0
            ? 'Partial'
            : totalDue > 20000
              ? 'Overdue'
              : 'Pending';

        return {
          ...student,
          totalFee,
          paidFee,
          totalDue,
          paymentStatus,
        };
      })
      .sort((a, b) => b.totalDue - a.totalDue);
  }, [students, search, selectedClass]);

  const totalOutstanding = duesList.reduce(
    (sum, item) => sum + item.totalDue,
    0
  );

  const pendingCount = duesList.filter(
    (item) =>
      item.paymentStatus === 'Pending' ||
      item.paymentStatus === 'Overdue'
  ).length;

  const partialCount = duesList.filter(
    (item) => item.paymentStatus === 'Partial'
  ).length;

  const openPaymentModal = (
    student: (typeof students)[number]
  ) => {
    setActiveStudent(student);
    setFeeModalOpen(true);
  };

  return (
    <div className="cms-page space-y-5">

      <PageHeader
        title="Pending & Partial Payments"
        description="Track outstanding student balances and record payments directly."
      />

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        <div className="cms-panel p-4">
          <p className="text-xs font-semibold text-slate-500">
            Total Outstanding
          </p>
          <p className="mt-2 text-xl font-extrabold text-rose-600">
            ₹{totalOutstanding.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="cms-panel p-4">
          <p className="text-xs font-semibold text-slate-500">
            Pending Accounts
          </p>
          <p className="mt-2 text-xl font-extrabold text-blue-600">
            {pendingCount}
          </p>
        </div>

        <div className="cms-panel p-4">
          <p className="text-xs font-semibold text-slate-500">
            Partial Payments
          </p>
          <p className="mt-2 text-xl font-extrabold text-amber-600">
            {partialCount}
          </p>
        </div>

      </div>

      {/* Search and class filter */}
      <div className="cms-panel p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">

          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name or admission number..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
            />
          </div>

          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-blue-500"
          >
            {classOptions.map((className) => (
              <option key={className} value={className}>
                {className === 'All' ? 'All Classes' : className}
              </option>
            ))}
          </select>

        </div>

        <div className="mt-3 flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Showing {duesList.length} outstanding student accounts
          </p>

          {(search || selectedClass !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedClass('All');
              }}
              className="text-xs font-bold text-blue-600 hover:text-blue-800"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Outstanding accounts */}
      <div className="cms-panel overflow-hidden">

        {duesList.length === 0 ? (
          <div className="p-12 text-center">
            <CreditCard className="mx-auto mb-3 h-8 w-8 text-slate-300" />

            <p className="text-sm font-bold text-slate-700">
              No outstanding payments found
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Try changing your search or class filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left text-xs">

              <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3.5">Student</th>
                  <th className="px-3 py-3.5">Class</th>
                  <th className="px-3 py-3.5">Total Fee</th>
                  <th className="px-3 py-3.5">Paid</th>
                  <th className="px-3 py-3.5">Balance Due</th>
                  <th className="px-3 py-3.5">Contact</th>
                  <th className="px-3 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">

                {duesList.map((item) => (
                  <tr
                    key={item.id}
                    className="transition hover:bg-slate-50/70"
                  >

                    <td className="px-4 py-3.5">
                      <p className="font-bold text-slate-800">
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-[10px] text-slate-400">
                        {item.admissionNo}
                      </p>
                    </td>

                    <td className="px-3 py-3.5 font-semibold text-slate-600">
                      {item.className} {item.section}
                    </td>

                    <td className="px-3 py-3.5 font-semibold text-slate-700">
                      ₹{item.totalFee.toLocaleString('en-IN')}
                    </td>

                    <td className="px-3 py-3.5 font-bold text-emerald-600">
                      ₹{item.paidFee.toLocaleString('en-IN')}
                    </td>

                    <td className="px-3 py-3.5 font-extrabold text-rose-600">
                      ₹{item.totalDue.toLocaleString('en-IN')}
                    </td>

                    <td className="px-3 py-3.5 text-slate-600">
                      {item.parentPhone || '—'}
                    </td>

                    <td className="px-3 py-3.5">
                      <span
                        className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                          item.paymentStatus === 'Overdue'
                            ? 'border-rose-200 bg-rose-100 text-rose-700'
                            : item.paymentStatus === 'Partial'
                              ? 'border-amber-200 bg-amber-100 text-amber-700'
                              : 'border-blue-200 bg-blue-100 text-blue-700'
                        }`}
                      >
                        {item.paymentStatus}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          const originalStudent = students.find(
                            (student) => student.id === item.id
                          );
                          if (originalStudent) {
                            openPaymentModal(originalStudent);
                          }
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700"
                      >
                        <IndianRupee className="h-3.5 w-3.5" />
                        Record Payment
                      </button>
                    </td>

                  </tr>
                ))}

              </tbody>
            </table>
          </div>
        )}

      </div>

      {/* Existing payment and receipt workflow */}
      {feeModalOpen && activeStudent && (
        <FeeCollectionModal
          isOpen={feeModalOpen}
          onClose={() => {
            setFeeModalOpen(false);
            setActiveStudent(null);
          }}
          defaultStudentId={activeStudent.id}
          defaultStudentName={activeStudent.name}
          defaultAmount={Math.max(
            0,
            Number(activeStudent.totalFee || 0) - Number(activeStudent.paidFee || 0)
          )}
        />
      )}

    </div>
  );
};


// =========================================================
// 5. PAYMENT HISTORY AND RECEIPTS
// =========================================================

export const PaymentHistoryPage: React.FC = () => {
  const { data, loading, error, refresh } = useFeeOverview();

  const payments = data?.payments || [];

  const printReceipt = (p: any) => {
    const win = window.open("", "_blank");
    if (!win) return;

    win.document.write(`
      <!DOCTYPE html>
      <html><head><title>Fee Receipt</title>
      <style>
        body{font-family:Arial;padding:40px;color:#172033}
        h1{text-align:center}
        .row{display:flex;justify-content:space-between;border-bottom:1px solid #ddd;padding:14px 0}
      </style></head><body>
      <h1>Fee Payment Receipt</h1>
      <p>Receipt: ${String(p.receipt_no || p.id)}</p>
      <div class="row"><span>Student</span><b>${String(p.student_name || "—")}</b></div>
      <div class="row"><span>Class</span><b>${String(p.class_name || "—")}</b></div>
      <div class="row"><span>Date</span><b>${String(p.date || "—")}</b></div>
      <div class="row"><span>Payment Mode</span><b>${String(p.mode || "—")}</b></div>
      <div class="row"><span>Amount</span><b>₹${Number(p.amount).toLocaleString("en-IN")}</b></div>
      <div class="row"><span>Status</span><b>${String(p.status || "Paid")}</b></div>
      </body></html>
    `);
    win.document.close();
    win.print();
  };

  return (
    <div className="cms-page space-y-5">
      <PageHeader title="Payment History & Receipts"
        description="All payment transactions recorded in your institution." />
      <div className="cms-panel overflow-x-auto">
        <table className="w-full min-w-[750px] text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900">
            <tr>{["Receipt No.", "Student", "Class", "Amount", "Mode", "Date", "Status", "Receipt"].map(x => <th key={x} className="p-4">{x}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {payments.map((p: any) => (
              <tr key={p.id}>
                <td className="p-4 font-mono font-bold text-blue-600">{p.receipt_no || p.id}</td>
                <td className="p-4 font-bold">{p.student_name || "—"}</td>
                <td className="p-4">{p.class_name || "—"}</td>
                <td className="p-4 font-bold text-emerald-600">{money(p.amount)}</td>
                <td className="p-4">{p.mode || "—"}</td>
                <td className="p-4">{p.date}</td>
                <td className="p-4"><Status value={p.status} /></td>
                <td className="p-4">
                  <button onClick={() => printReceipt(p)} className="inline-flex items-center gap-1 text-blue-600 font-bold">
                    <Printer size={14} /> Print
                  </button>
                </td>
              </tr>
            ))}
            {!loading && !error && !payments.length && <tr><td colSpan={8} className="p-8 text-center text-slate-400">No payment transactions yet.</td></tr>}
            {loading && <tr><td colSpan={8} className="p-8 text-center">Loading...</td></tr>}
            {error && <tr><td colSpan={8} className="p-8 text-center text-rose-600">{error} <button onClick={() => void refresh()} className="underline">Retry</button></td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// Legacy aliases
export const PartialPaymentsPage = PendingFeesPage;
export const ReceiptsPage = PaymentHistoryPage;