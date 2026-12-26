import React, { useCallback, useEffect, useState } from "react";
import { CalendarDays, IndianRupee, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { backendClient } from "../../api/backendClient";
import { Button, PageHeader } from "../../components/ui";
import { FeeConfirmDialog } from "../../components/fees/FeeConfirmDialog";

const field =
    "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

const money = (value: number) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;

const getInstallmentDueDate = (
  startDate: string,
  installmentIndex: number
): string => {
  const parts = startDate.split("-");

  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);

  if (
    parts.length !== 3 ||
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day) ||
    year < 1 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    !Number.isInteger(installmentIndex) ||
    installmentIndex < 0
  ) {
    throw new Error("Invalid starting date or installment index.");
  }

  // Reject impossible dates such as February 31.
  const originalDate = new Date(year, month - 1, day);

  if (
    originalDate.getFullYear() !== year ||
    originalDate.getMonth() !== month - 1 ||
    originalDate.getDate() !== day
  ) {
    throw new Error("Invalid starting date.");
  }

  const targetMonth = month - 1 + installmentIndex;
  const targetYear = year + Math.floor(targetMonth / 12);
  const normalizedMonth = targetMonth % 12;

  const lastDay = new Date(
    targetYear,
    normalizedMonth + 1,
    0
  ).getDate();

  const date = new Date(
    targetYear,
    normalizedMonth,
    Math.min(day, lastDay)
  );

  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");

  return `${yyyy}-${mm}-${dd}`;
};

function getInstallmentName(date: string, index: number) {
    const month = new Date(`${date}T00:00:00`).toLocaleDateString(
        "en-IN",
        { month: "long", year: "numeric" }
    );

    return `Installment ${index + 1} - ${month}`;
}

function Status({ value }: { value: string }) {
    const status = String(value || "Pending");

    const style =
        status === "Paid"
            ? "bg-emerald-100 text-emerald-700"
            : status === "Partial"
                ? "bg-amber-100 text-amber-700"
                : status === "Overdue"
                    ? "bg-rose-100 text-rose-700"
                    : "bg-blue-100 text-blue-700";

    return (
        <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${style}`}>
            {status}
        </span>
    );
}

interface Props {
    pendingOnly?: boolean;
}

const InstallmentManagementPageBase: React.FC<Props> = ({
    pendingOnly = false
}) => {
    const { showToast } = useApp();

    const [students, setStudents] = useState<any[]>([]);
    const [installments, setInstallments] = useState<any[]>([]);

    const [studentId, setStudentId] = useState("");
    const [feeId, setFeeId] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [paymentTarget, setPaymentTarget] = useState<any>(null);
    const [paymentAmount, setPaymentAmount] = useState("");
    const [paymentMode, setPaymentMode] = useState("Cash");

    const [editingInstallment, setEditingInstallment] = useState<any | null>(null);
    const [editInstallmentName, setEditInstallmentName] = useState("");
    const [editInstallmentAmount, setEditInstallmentAmount] = useState("");
    const [editInstallmentDate, setEditInstallmentDate] = useState("");
    const [installmentActionLoading, setInstallmentActionLoading] = useState(false);

    const [editingPlanFee, setEditingPlanFee] = useState<any | null>(null);
    const [planDraft, setPlanDraft] = useState<any[]>([]);

    const [count, setCount] = useState("4");
    const [startingMonth, setStartingMonth] = useState("");

    // Delete installment confirmation dialog
    const [deleteInstallmentTarget, setDeleteInstallmentTarget] =
        useState<any | null>(null);

    const [deletingInstallment, setDeletingInstallment] =
        useState(false);

    const loadData = useCallback(async () => {
        setLoading(true);

        try {
            const [studentResult, installmentResult] = await Promise.all([
                backendClient.getFeeInstallmentOptions(),
                backendClient.getFeeInstallments()
            ]);

            setStudents(studentResult.data || []);
            setInstallments(installmentResult.data || []);
        } catch (error) {
            showToast(
                "Loading failed",
                error instanceof Error
                    ? error.message
                    : "Could not load students and installments.",
                "danger"
            );
        } finally {
            setLoading(false);
        }
    }, [showToast]);

    const confirmDeleteInstallment = async () => {
        if (!deleteInstallmentTarget || deletingInstallment) return;

        setDeletingInstallment(true);

        try {
            await backendClient.deleteFeeInstallment(
                deleteInstallmentTarget.id
            );

            setDeleteInstallmentTarget(null);

            await loadData();

            showToast(
                "Installment Deleted",
                "The installment was deleted successfully.",
                "success"
            );
        } catch (error) {
            showToast(
                "Delete Failed",
                error instanceof Error
                    ? error.message
                    : "Could not delete installment.",
                "danger"
            );
        } finally {
            setDeletingInstallment(false);
        }
    };

    useEffect(() => {
        void loadData();
    }, [loadData]);

    const selectedStudent = students.find(
        (student) => student.id === studentId
    );

    const studentFeeAssignments =
        selectedStudent?.fee_assignments || [];

    const availableFees = studentFeeAssignments.filter(
        (fee: any) =>
            Number(fee.balance) > 0 || fee.has_installments
    );

    const selectedFee = availableFees.find(
        (fee: any) => fee.id === feeId
    );

    const visibleInstallments = pendingOnly
        ? installments.filter(
            (item) => item.calculated_status !== "Paid"
        )
        : installments;

    const totalOutstanding = visibleInstallments.reduce(
        (sum, item) => sum + Number(item.balance || 0),
        0
    );

    const createPlan = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!studentId || !feeId || !selectedFee) {
            showToast(
                "Validation",
                "Select a student and an eligible fee assignment.",
                "warning"
            );
            return;
        }

        if (selectedFee.has_installments) {
            showToast(
                "Plan already exists",
                "Use Edit Student Installment Plan to modify an existing schedule.",
                "warning"
            );
            return;
        }

        const numberOfInstallments = Number(count);
        const total = Number(selectedFee.balance);

        if (
            !Number.isInteger(numberOfInstallments) ||
            numberOfInstallments < 1 ||
            numberOfInstallments > 24 ||
            total <= 0 ||
            !startingMonth
        ) {
            showToast("Validation", "Enter valid installment details.", "warning");
            return;
        }

        const perInstallment =
            Math.floor((total / numberOfInstallments) * 100) / 100;

        let allocated = 0;

        const schedule = Array.from(
            { length: numberOfInstallments },
            (_, installmentIndex) => {
                const dueDate = getInstallmentDueDate(
                    startingMonth,
                    installmentIndex
                );

                const amount =
                    installmentIndex === numberOfInstallments - 1
                        ? Math.round((total - allocated) * 100) / 100
                        : perInstallment;

                allocated += amount;

                return {
                    installment_name: getInstallmentName(dueDate, installmentIndex),
                    amount,
                    due_date: dueDate
                };
            }
        );

        setSaving(true);

        try {
            await backendClient.createFeeInstallmentPlan({
                fee_id: feeId,
                installments: schedule
            });

            showToast(
                "Installment structure created",
                `${numberOfInstallments} installments created for ${selectedStudent?.name || selectedFee.student_name}.`,
                "success"
            );

            setStudentId("");
            setFeeId("");
            await loadData();
        } catch (error) {
            showToast(
                "Creation failed",
                error instanceof Error ? error.message : "Could not create installment plan.",
                "danger"
            );
        } finally {
            setSaving(false);
        }
    };

    const recordPayment = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!paymentTarget) return;

        const amount = Number(paymentAmount);

        if (
            !Number.isFinite(amount) ||
            amount <= 0 ||
            amount > Number(paymentTarget.balance)
        ) {
            showToast(
                "Invalid amount",
                "Payment must be within the outstanding installment balance.",
                "warning"
            );
            return;
        }

        setSaving(true);

        try {
            await backendClient.recordInstallmentPayment(
                paymentTarget.id,
                {
                    amount,
                    mode: paymentMode,
                    date: new Date().toISOString().slice(0, 10),
                    notes: "Installment payment"
                }
            );

            showToast(
                "Payment successful",
                `${money(amount)} received. Receipt generated successfully.`,
                "success"
            );

            setPaymentTarget(null);
            setPaymentAmount("");

            await loadData();
        } catch (error) {
            showToast(
                "Payment failed",
                error instanceof Error ? error.message : "Could not record payment.",
                "danger"
            );
        } finally {
            setSaving(false);
        }
    };

    const openInstallmentEdit = (item: any) => {
        setEditingInstallment(item);
        setEditInstallmentName(item.installment_name || "");
        setEditInstallmentAmount(String(item.amount ?? ""));
        setEditInstallmentDate(
            String(item.due_date || "").slice(0, 10)
        );
    };

    const saveInstallmentEdit = async () => {
        if (!editingInstallment) return;

        const amount = Number(editInstallmentAmount);

        if (!editInstallmentName.trim()) {
            showToast("Validation", "Enter installment name.", "warning");
            return;
        }

        if (!Number.isFinite(amount) || amount <= 0) {
            showToast("Validation", "Enter a valid installment amount.", "warning");
            return;
        }

        if (!editInstallmentDate) {
            showToast("Validation", "Select installment due date.", "warning");
            return;
        }

        try {
            setInstallmentActionLoading(true);

            await backendClient.updateFeeInstallment(
                editingInstallment.id,
                {
                    installment_name: editInstallmentName.trim(),
                    amount,
                    due_date: editInstallmentDate
                }
            );

            setEditingInstallment(null);
            await loadData();

            showToast("Installment Updated", "Installment updated successfully.", "success");
        } catch (error: any) {
            showToast("Update Failed", error?.message || "Unable to update installment.", "danger");
        } finally {
            setInstallmentActionLoading(false);
        }
    };

    const openPlanEdit = (fee: any) => {
        const rows = installments
            .filter((item: any) => item.fee_id === fee.id)
            .sort(
                (a: any, b: any) =>
                    Number(a.installment_number) -
                    Number(b.installment_number)
            );

        if (!rows.length) {
            showToast("Plan Not Found", "No existing installment plan was found.", "warning");
            return;
        }

        setEditingPlanFee(fee);

        setPlanDraft(
            rows.map((item: any) => ({
                id: item.id,
                installment_name: item.installment_name,
                amount: String(item.amount),
                due_date: String(item.due_date || "").slice(0, 10)
            }))
        );
    };

    const savePlanEdit = async () => {
        if (!editingPlanFee) return;

        const payload = planDraft.map((item: any) => ({
            id: item.id,
            installment_name: String(item.installment_name).trim(),
            amount: Number(item.amount),
            due_date: item.due_date
        }));

        if (
            payload.some(
                (item) =>
                    !item.installment_name ||
                    !Number.isFinite(item.amount) ||
                    item.amount <= 0 ||
                    !item.due_date
            )
        ) {
            showToast("Validation", "Enter a valid name, amount and due date for every installment.", "warning");
            return;
        }

        const total = payload.reduce(
            (sum, item) => sum + item.amount,
            0
        );

        if (Math.abs(total - Number(editingPlanFee.total_due)) > 0.01) {
            showToast("Invalid Installment Total", `The installment total must equal the assigned fee of ₹${Number(editingPlanFee.total_due).toLocaleString("en-IN")}.`, "warning");
            return;
        }

        try {
            setInstallmentActionLoading(true);

            await backendClient.updateFeeInstallmentPlan(
                editingPlanFee.id,
                payload
            );

            setEditingPlanFee(null);
            setPlanDraft([]);

            await loadData();

            showToast("Plan Updated", "Student installment plan updated successfully.", "success");
        } catch (error: any) {
            showToast("Plan Update Failed", error?.message || "Unable to update installment plan.", "danger");
        } finally {
            setInstallmentActionLoading(false);
        }
    };

    return (
        <div className="cms-page min-w-0 space-y-5">
            <PageHeader
                title={
                    pendingOnly
                        ? "Pending & Partial Installments"
                        : "Student Installment Structure"
                }
                description={
                    pendingOnly
                        ? "Track outstanding installment balances and collect payments."
                        : "Create student-wise monthly installment schedules and manage collections."
                }
                actions={
                    <button
                        type="button"
                        onClick={() => void loadData()}
                        className="rounded-xl border border-slate-200 p-2.5 text-blue-600 hover:bg-blue-50 dark:border-slate-700"
                    >
                        <RefreshCw size={17} />
                    </button>
                }
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="cms-panel p-4">
                    <p className="text-xs text-slate-500">Installments</p>
                    <p className="mt-2 text-2xl font-extrabold">
                        {installments.length}
                    </p>
                </div>

                <div className="cms-panel p-4">
                    <p className="text-xs text-slate-500">Outstanding</p>
                    <p className="mt-2 text-2xl font-extrabold text-rose-600">
                        {money(totalOutstanding)}
                    </p>
                </div>

                <div className="cms-panel p-4">
                    <p className="text-xs text-slate-500">Fully Paid</p>
                    <p className="mt-2 text-2xl font-extrabold text-emerald-600">
                        {installments.filter(
                            (item) => item.calculated_status === "Paid"
                        ).length}
                    </p>
                </div>
            </div>

            {!pendingOnly && (
                <div className="cms-panel space-y-4 p-4 sm:p-5">
                    <div>
                        <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                            Create Student Installment Plan
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                            The installment total must equal the student's outstanding fee.
                        </p>
                    </div>

                    <form onSubmit={createPlan} className="grid gap-4 md:grid-cols-2">
                        <div>
                            <label className="cms-label">
                                Select Student
                            </label>

                            <select
                                required
                                className={field}
                                value={studentId}
                                onChange={(e) => {
                                    setStudentId(e.target.value);
                                    setFeeId("");
                                }}
                            >
                                <option value="">
                                    Select Student
                                </option>

                                {students.map((student: any) => (
                                    <option
                                        key={student.id}
                                        value={student.id}
                                    >
                                        {student.name}
                                        {student.email ? ` — ${student.email}` : ""}
                                    </option>
                                ))}
                            </select>

                            <p className="mt-1 text-xs text-slate-500">
                                {students.length} active students available.
                            </p>
                        </div>

                        <div>
                            <label className="cms-label">
                                Select Fee Assignment
                            </label>

                            <select
                                required
                                className={field}
                                value={feeId}
                                disabled={!studentId || !availableFees.length}
                                onChange={(e) => setFeeId(e.target.value)}
                            >
                                <option value="">
                                    Select outstanding fee assignment
                                </option>

                                {availableFees.map((fee: any) => (
                                    <option
                                        key={fee.id}
                                        value={fee.id}
                                    >
                                        {fee.class_name || "Fee"}
                                        {" — "}
                                        Outstanding: {money(fee.balance)}
                                        {fee.has_installments ? " (Has Plan)" : ""}
                                    </option>
                                ))}
                            </select>

                            {selectedFee?.has_installments && (
                                <button
                                    type="button"
                                    onClick={() => openPlanEdit(selectedFee)}
                                    className="mt-3 inline-flex items-center gap-2 rounded-lg border border-blue-200 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
                                >
                                    <Pencil size={16} />
                                    Edit Student Installment Plan
                                </button>
                            )}

                            {studentId && !studentFeeAssignments.length && (
                                <p className="mt-2 text-xs text-amber-600">
                                    No fee assignment exists for this student.
                                    Create one in Fee Management → Student Fees first.
                                </p>
                            )}

                            {studentId &&
                                studentFeeAssignments.length > 0 &&
                                !availableFees.length && (
                                    <p className="mt-2 text-xs text-amber-600">
                                        No eligible fee assignment found for this student.
                                    </p>
                                )}
                        </div>

                        {selectedFee && (
                            <div className="rounded-xl bg-blue-50 p-3 dark:bg-blue-950/40 md:col-span-2">
                                <p className="text-xs text-slate-500">
                                    Outstanding Fee
                                </p>

                                <p className="mt-1 font-extrabold text-blue-700 dark:text-blue-300">
                                    {money(selectedFee.balance)}
                                </p>

                                <p className="mt-1 text-xs text-slate-500">
                                    Total Fee: {money(selectedFee.total_due)}
                                    {" · "}
                                    Already Paid: {money(selectedFee.paid_amount)}
                                </p>
                            </div>
                        )}

                        <div>
                            <label className="cms-label">Number of Installments</label>
                            <select
                                className={field}
                                value={count}
                                onChange={(e) => setCount(e.target.value)}
                            >
                                {Array.from({ length: 24 }, (_, i) => i + 1).map((n) => (
                                    <option key={n} value={n}>
                                        {n} {n === 1 ? "Installment" : "Installments"}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700">
                                Starting Date
                            </label>

                            <input
                                type="date"
                                value={startingMonth}
                                onChange={(e) => setStartingMonth(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2"
                                required
                            />

                            <p className="mt-1 text-xs text-gray-500">
                                Select the exact starting day, month and year.
                            </p>
                        </div>

                        {!selectedFee?.has_installments && (
                            <div className="md:col-span-2">
                                <Button
                                    type="submit"
                                    loading={saving}
                                    className="w-full"
                                    leftIcon={<CalendarDays size={16} />}
                                >
                                    Create Installment Structure
                                </Button>
                            </div>
                        )}
                    </form>
                </div>
            )}

            <div className="cms-panel overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 p-4 dark:border-slate-800">
                    <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                        Installment Records
                    </h3>

                    <span className="text-xs text-slate-500">
                        {visibleInstallments.length} records
                    </span>
                </div>

                {loading ? (
                    <div className="p-10 text-center text-sm text-slate-500">
                        Loading installments...
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[1050px] text-left text-xs">
                            <thead className="bg-slate-50 text-slate-500 dark:bg-slate-900">
                                <tr>
                                    {[
                                        "Student",
                                        "Installment",
                                        "Due Date",
                                        "Amount",
                                        "Paid",
                                        "Balance",
                                        "Status",
                                        "Action"
                                    ].map((heading) => (
                                        <th key={heading} className="px-4 py-3.5 font-bold">
                                            {heading}
                                        </th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {visibleInstallments.map((item) => (
                                    <tr key={item.id}>
                                        <td className="px-4 py-3.5 font-bold">
                                            {item.student_name}
                                            <p className="mt-1 text-[10px] font-normal text-slate-400">
                                                {item.class_name}
                                            </p>
                                        </td>

                                        <td className="px-4 py-3.5">
                                            {item.installment_name}
                                        </td>

                                        <td className="px-4 py-3.5">
                                            {item.due_date}
                                        </td>

                                        <td className="px-4 py-3.5 font-semibold">
                                            {money(item.amount)}
                                        </td>

                                        <td className="px-4 py-3.5 font-bold text-emerald-600">
                                            {money(item.paid_amount)}
                                        </td>

                                        <td className="px-4 py-3.5 font-bold text-rose-600">
                                            {money(item.balance)}
                                        </td>

                                        <td className="px-4 py-3.5">
                                            <Status value={item.calculated_status} />
                                        </td>

                                        <td className="whitespace-nowrap px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                {item.calculated_status !== "Paid" && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setPaymentTarget(item);
                                                            setPaymentAmount(String(item.balance));
                                                        }}
                                                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 font-bold text-white hover:bg-blue-700"
                                                    >
                                                        <IndianRupee size={13} />
                                                        Collect
                                                    </button>
                                                )}

                                                <button
                                                    type="button"
                                                    title="Edit installment"
                                                    onClick={() => openInstallmentEdit(item)}
                                                    disabled={installmentActionLoading}
                                                    className="rounded-lg border border-blue-200 p-2 text-blue-600 hover:bg-blue-50 disabled:opacity-50"
                                                >
                                                    <Pencil size={16} />
                                                </button>

                                                <button
                                                    type="button"
                                                    title="Delete installment"
                                                    onClick={() => setDeleteInstallmentTarget(item)}
                                                    className="rounded-lg p-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}

                                {!visibleInstallments.length && (
                                    <tr>
                                        <td colSpan={8} className="p-10 text-center text-slate-400">
                                            No installment records found.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {paymentTarget && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
                    <form
                        onSubmit={recordPayment}
                        className="w-full max-w-md space-y-4 rounded-2xl bg-white p-5 shadow-2xl dark:bg-slate-900"
                    >
                        <h3 className="text-base font-extrabold">
                            Collect Installment Payment
                        </h3>

                        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                            <p className="text-xs text-slate-500">
                                {paymentTarget.student_name}
                            </p>
                            <p className="mt-1 font-bold">
                                {paymentTarget.installment_name}
                            </p>
                            <p className="mt-2 text-sm font-bold text-rose-600">
                                Outstanding: {money(paymentTarget.balance)}
                            </p>
                        </div>

                        <div>
                            <label className="cms-label">Payment Amount</label>
                            <input
                                required
                                type="number"
                                min="0.01"
                                max={paymentTarget.balance}
                                step="0.01"
                                className={field}
                                value={paymentAmount}
                                onChange={(e) => setPaymentAmount(e.target.value)}
                            />
                        </div>

                        <div>
                            <label className="cms-label">Payment Mode</label>
                            <select
                                className={field}
                                value={paymentMode}
                                onChange={(e) => setPaymentMode(e.target.value)}
                            >
                                {["Cash", "UPI", "Bank Transfer", "Cheque", "Card"].map((mode) => (
                                    <option key={mode}>{mode}</option>
                                ))}
                            </select>
                        </div>

                        <div className="flex gap-2">
                            <Button
                                type="button"
                                variant="secondary"
                                className="flex-1"
                                onClick={() => setPaymentTarget(null)}
                            >
                                Cancel
                            </Button>

                            <Button
                                type="submit"
                                loading={saving}
                                className="flex-1"
                            >
                                Confirm Payment
                            </Button>
                        </div>
                    </form>
                </div>
            )}

            {editingInstallment && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
                        <div className="mb-5 flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-gray-900">
                                Edit Installment
                            </h2>

                            <button
                                type="button"
                                onClick={() => setEditingInstallment(null)}
                                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="mb-1 block text-sm font-medium text-gray-700">
                                    Installment Name
                                </label>

                                <input
                                    type="text"
                                    value={editInstallmentName}
                                    onChange={(e) => setEditInstallmentName(e.target.value)}
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium text-gray-700">
                                    Installment Amount (₹)
                                </label>

                                <input
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    value={editInstallmentAmount}
                                    onChange={(e) => setEditInstallmentAmount(e.target.value)}
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                                />

                                <p className="mt-1 text-xs text-gray-500">
                                    The amount cannot be lower than the amount already paid.
                                </p>
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium text-gray-700">
                                    Due Date
                                </label>

                                <input
                                    type="date"
                                    value={editInstallmentDate}
                                    onChange={(e) => setEditInstallmentDate(e.target.value)}
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                                />
                            </div>
                        </div>

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setEditingInstallment(null)}
                                disabled={installmentActionLoading}
                                className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50"
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                onClick={saveInstallmentEdit}
                                disabled={installmentActionLoading}
                                className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                                {installmentActionLoading ? "Saving..." : "Save Changes"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {editingPlanFee && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
                    <div className="my-6 w-full max-w-3xl rounded-2xl bg-white p-6 shadow-xl">
                        <div className="mb-5 flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900">
                                    Edit Student Installment Plan
                                </h2>
                                <p className="mt-1 text-sm text-gray-500">
                                    {selectedStudent?.name || editingPlanFee.student_name}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setEditingPlanFee(null)}
                                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="space-y-3">
                            {planDraft.map((item: any, index: number) => (
                                <div
                                    key={item.id}
                                    className="grid grid-cols-1 gap-3 rounded-xl border border-gray-200 p-4 md:grid-cols-3"
                                >
                                    <div>
                                        <label className="mb-1 block text-xs font-medium text-gray-600">
                                            Installment Name
                                        </label>

                                        <input
                                            value={item.installment_name}
                                            onChange={(e) =>
                                                setPlanDraft((previous) =>
                                                    previous.map((row, i) =>
                                                        i === index
                                                            ? { ...row, installment_name: e.target.value }
                                                            : row
                                                    )
                                                )
                                            }
                                            className="w-full rounded-lg border border-gray-300 px-3 py-2"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-xs font-medium text-gray-600">
                                            Amount (₹)
                                        </label>

                                        <input
                                            type="number"
                                            min="0.01"
                                            step="0.01"
                                            value={item.amount}
                                            onChange={(e) =>
                                                setPlanDraft((previous) =>
                                                    previous.map((row, i) =>
                                                        i === index
                                                            ? { ...row, amount: e.target.value }
                                                            : row
                                                    )
                                                )
                                            }
                                            className="w-full rounded-lg border border-gray-300 px-3 py-2"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-xs font-medium text-gray-600">
                                            Due Date
                                        </label>

                                        <input
                                            type="date"
                                            value={item.due_date}
                                            onChange={(e) =>
                                                setPlanDraft((previous) =>
                                                    previous.map((row, i) =>
                                                        i === index
                                                            ? { ...row, due_date: e.target.value }
                                                            : row
                                                    )
                                                )
                                            }
                                            className="w-full rounded-lg border border-gray-300 px-3 py-2"
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                            <p className="text-sm font-semibold text-gray-700">
                                Plan Total: ₹
                                {planDraft
                                    .reduce(
                                        (sum: number, row: any) =>
                                            sum + (Number(row.amount) || 0),
                                        0
                                    )
                                    .toLocaleString("en-IN")}
                            </p>

                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setEditingPlanFee(null)}
                                    disabled={installmentActionLoading}
                                    className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="button"
                                    onClick={savePlanEdit}
                                    disabled={installmentActionLoading}
                                    className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
                                >
                                    {installmentActionLoading ? "Saving..." : "Save Plan"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <FeeConfirmDialog
                open={!!deleteInstallmentTarget}
                title="Delete Installment?"
                message={`Are you sure you want to delete "${
                    deleteInstallmentTarget?.installment_name || "this installment"
                }"? Its payment history must remain protected.`}
                confirmText="Delete Installment"
                loading={deletingInstallment}
                onCancel={() => setDeleteInstallmentTarget(null)}
                onConfirm={confirmDeleteInstallment}
            />
        </div>
    );
};

export const InstallmentManagementPage: React.FC = () => (
    <InstallmentManagementPageBase />
);

export const PendingInstallmentsPage: React.FC = () => (
    <InstallmentManagementPageBase pendingOnly />
);