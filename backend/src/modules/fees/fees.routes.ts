import { Router } from "express";
import { supabaseAdmin } from "../../config/supabase";
import { requireAuth } from "../../middleware/requireAuth";

const router = Router();

router.use(requireAuth);

const staffRoles = ["admin", "superadmin", "principal", "accountant"];

function authorizeStaff(req: any, res: any): boolean {
  if (!staffRoles.includes(String(req.auth?.role || "").toLowerCase())) {
    res.status(403).json({ error: "You are not authorized to manage fees." });
    return false;
  }
  return true;
}

function getError(error: unknown): string {
  return error instanceof Error ? error.message : "Fee operation failed.";
}

function statusFromAmounts(total: number, paid: number): string {
  if (paid >= total && total > 0) return "Paid";
  if (paid > 0) return "Partial";
  return "Pending";
}

async function getStudentPaid(accountId: string, studentId: string) {
  const { data, error } = await supabaseAdmin
    .from("fee_payments")
    .select("amount, status")
    .eq("account_id", accountId)
    .eq("student_id", studentId);

  if (error) throw error;

  return (data || [])
    .filter((p: any) =>
      ["paid", "success"].includes(String(p.status || "").toLowerCase())
    )
    .reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);
}


// =========================================================
// INSTALLMENT OPTIONS
// Returns ALL active students, including students without
// fee assignments, plus their outstanding fee assignments.
// =========================================================

router.get("/fees/installment-options", async (req, res) => {
  if (!authorizeStaff(req, res)) return;

  try {
    const accountId = req.auth!.accountId;

    const [
      studentsResult,
      feesResult,
      paymentsResult,
      installmentsResult
    ] = await Promise.all([
      supabaseAdmin
        .from("students")
        .select("id, name, email, class_id, status")
        .eq("account_id", accountId)
        .eq("status", "active")
        .order("name"),

      supabaseAdmin
        .from("fees")
        .select("*")
        .eq("account_id", accountId),

      supabaseAdmin
        .from("fee_payments")
        .select("fee_id, student_id, amount, status")
        .eq("account_id", accountId),

      supabaseAdmin
        .from("fee_installments")
        .select("id, fee_id")
        .eq("account_id", accountId)
    ]);

    if (studentsResult.error) throw studentsResult.error;
    if (feesResult.error) throw feesResult.error;
    if (paymentsResult.error) throw paymentsResult.error;
    if (installmentsResult.error) throw installmentsResult.error;

    const students = studentsResult.data || [];
    const fees = feesResult.data || [];
    const payments = paymentsResult.data || [];
    const installments = installmentsResult.data || [];

    const paidByFee = new Map<string, number>();
    const legacyPaidByStudent = new Map<string, number>();

    for (const payment of payments) {
      if (!["paid", "success"].includes(
        String(payment.status || "").toLowerCase()
      )) continue;

      const amount = Number(payment.amount || 0);

      if (payment.fee_id) {
        paidByFee.set(
          payment.fee_id,
          (paidByFee.get(payment.fee_id) || 0) + amount
        );
      } else if (payment.student_id) {
        legacyPaidByStudent.set(
          payment.student_id,
          (legacyPaidByStudent.get(payment.student_id) || 0) + amount
        );
      }
    }

    // Preserve the existing legacy payment allocation logic.
    const orderedFees = [...fees].sort((a: any, b: any) =>
      String(a.created_at || "").localeCompare(
        String(b.created_at || "")
      )
    );

    for (const fee of orderedFees) {
      let remaining =
        legacyPaidByStudent.get(fee.student_id) || 0;

      if (remaining <= 0) continue;

      const currentPaid = paidByFee.get(fee.id) || 0;

      const balance = Math.max(
        0,
        Number(fee.total_due || 0) - currentPaid
      );

      const allocated = Math.min(balance, remaining);

      paidByFee.set(fee.id, currentPaid + allocated);

      legacyPaidByStudent.set(
        fee.student_id,
        remaining - allocated
      );
    }

    const installmentFeeIds = new Set(
      installments.map((item: any) => item.fee_id)
    );

    const studentOptions = students.map((student: any) => {
      const studentFees = fees
        .filter((fee: any) => fee.student_id === student.id)
        .map((fee: any) => {
          const paid = paidByFee.get(fee.id) || 0;

          const balance = Math.max(
            0,
            Number(fee.total_due || 0) - paid
          );

          return {
            id: fee.id,
            student_id: student.id,
            student_name: student.name,
            class_name: fee.class_name || "",
            total_due: Number(fee.total_due || 0),
            paid_amount: paid,
            balance,
            due_date: fee.due_date,
            has_installments: installmentFeeIds.has(fee.id)
          };
        });

      return {
        id: student.id,
        name: student.name,
        email: student.email,
        class_id: student.class_id,
        fee_assignments: studentFees
      };
    });

    return res.json({
      success: true,
      data: studentOptions
    });

  } catch (error) {
    console.error("Installment options error:", error);

    return res.status(500).json({
      error: getError(error)
    });
  }
});

// ---------------------------------------------------------
// GET ADMIN FEE OVERVIEW
// ---------------------------------------------------------

router.get("/fees/overview", async (req, res) => {
  if (!authorizeStaff(req, res)) return;

  try {
    const accountId = req.auth!.accountId;

    const [feesResult, paymentsResult, studentsResult] = await Promise.all([
      supabaseAdmin
        .from("fees")
        .select("*")
        .eq("account_id", accountId)
        .order("created_at", { ascending: false }),

      supabaseAdmin
        .from("fee_payments")
        .select("*")
        .eq("account_id", accountId)
        .order("date", { ascending: false }),

      supabaseAdmin
        .from("students")
        .select("id, name, email, class_id, status")
        .eq("account_id", accountId)
    ]);

    if (feesResult.error) throw feesResult.error;
    if (paymentsResult.error) throw paymentsResult.error;
    if (studentsResult.error) throw studentsResult.error;

    const fees = feesResult.data || [];
    const payments = paymentsResult.data || [];
    const students = studentsResult.data || [];

    const studentMap = new Map(
      students.map((s: any) => [s.id, s])
    );

    const paidByFee = new Map<string, number>();
    const legacyPaidByStudent = new Map<string, number>();

    for (const payment of payments) {
      if (!["paid", "success"].includes(
        String(payment.status || "").toLowerCase()
      )) continue;

      const amount = Number(payment.amount || 0);

      if (payment.fee_id) {
        paidByFee.set(
          payment.fee_id,
          (paidByFee.get(payment.fee_id) || 0) + amount
        );
      } else if (payment.student_id) {
        legacyPaidByStudent.set(
          payment.student_id,
          (legacyPaidByStudent.get(payment.student_id) || 0) + amount
        );
      }
    }

    // Allocate older unlinked payments to that student's
    // oldest fee assignments for display purposes.
    const orderedFees = [...fees].sort((a: any, b: any) =>
      String(a.created_at || "").localeCompare(
        String(b.created_at || "")
      )
    );

    for (const fee of orderedFees) {
      let remaining = legacyPaidByStudent.get(fee.student_id) || 0;
      if (remaining <= 0) continue;

      const currentPaid = paidByFee.get(fee.id) || 0;
      const balance = Math.max(
        0,
        Number(fee.total_due || 0) - currentPaid
      );

      const allocated = Math.min(balance, remaining);

      paidByFee.set(fee.id, currentPaid + allocated);
      legacyPaidByStudent.set(
        fee.student_id,
        remaining - allocated
      );
    }

    const feeRows = fees.map((fee: any) => {
      const student = studentMap.get(fee.student_id);
      const paid = paidByFee.get(fee.id) || 0;

      return {
        ...fee,
        student_name: student?.name || fee.student_name || "Unknown student",
        paid_amount: paid,
        balance: Math.max(0, Number(fee.total_due || 0) - paid),
        calculated_status: statusFromAmounts(
          Number(fee.total_due || 0),
          paid
        )
      };
    });

    const totalDue = fees.reduce(
      (sum: number, f: any) => sum + Number(f.total_due || 0),
      0
    );

    const totalCollected = payments
      .filter((p: any) =>
        ["paid", "success"].includes(String(p.status || "").toLowerCase())
      )
      .reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);

    const totalPending = feeRows.reduce(
      (sum: number, f: any) => sum + Number(f.balance || 0),
      0
    );

    return res.json({
      success: true,
      data: {
        fees: feeRows,
        payments,
        summary: {
          totalStudents: students.filter(
            (s: any) => String(s.status).toLowerCase() === "active"
          ).length,
          totalDue,
          totalCollected,
          totalPending,
          collectionPercentage: totalDue
            ? Math.round((totalCollected / totalDue) * 100)
            : 0
        }
      }
    });
  } catch (error) {
    console.error("Fee overview error:", error);
    return res.status(500).json({ error: getError(error) });
  }
});

// ---------------------------------------------------------
// GET FEE RECORDS
// ---------------------------------------------------------

router.get("/fees", async (req, res) => {
  if (!authorizeStaff(req, res)) return;

  const { data, error } = await supabaseAdmin
    .from("fees")
    .select("*")
    .eq("account_id", req.auth!.accountId)
    .order("created_at", { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  return res.json(data || []);
});

// ---------------------------------------------------------
// BULK CLASS-WISE FEE ASSIGNMENT
// ---------------------------------------------------------

router.post("/fees/bulk", async (req, res) => {
  if (!authorizeStaff(req, res)) return;

  try {
    const accountId = req.auth!.accountId;
    const classId = String(req.body?.class_id || "");
    const amount = Number(req.body?.total_due);
    const dueDate = req.body?.due_date || null;

    if (!classId || !Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        error: "Select a class and enter a valid fee."
      });
    }

    const { data: classRow, error: classError } = await supabaseAdmin
      .from("classes")
      .select("id, name")
      .eq("id", classId)
      .eq("account_id", accountId)
      .single();

    if (classError || !classRow) {
      return res.status(404).json({ error: "Class not found." });
    }

    const { data: students, error: studentError } = await supabaseAdmin
      .from("students")
      .select("id, name")
      .eq("account_id", accountId)
      .eq("class_id", classId)
      .eq("status", "active");

    if (studentError) throw studentError;

    if (!students?.length) {
      return res.status(400).json({
        error: "No active students found in this class."
      });
    }

    const rows = students.map((student: any) => ({
      account_id: accountId,
      student_id: student.id,
      student_name: student.name,
      class_name: classRow.name,
      total_due: amount,
      due_date: dueDate,
      status: "Pending"
    }));

    const { data, error } = await supabaseAdmin
      .from("fees")
      .insert(rows)
      .select();

    if (error) throw error;

    return res.status(201).json({
      success: true,
      assignedCount: data?.length || 0,
      data: data || []
    });
  } catch (error) {
    return res.status(400).json({ error: getError(error) });
  }
});

// ---------------------------------------------------------
// CREATE FEE ASSIGNMENT
// ---------------------------------------------------------

router.post("/fees", async (req, res) => {
  if (!authorizeStaff(req, res)) return;

  try {
    const accountId = req.auth!.accountId;
    const {
      student_id,
      student_name,
      class_name,
      total_due,
      due_date,
      contact
    } = req.body || {};

    const amount = Number(total_due);

    if (!student_id || !Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        error: "Select a student and enter a valid fee amount."
      });
    }

    const { data: student, error: studentError } = await supabaseAdmin
      .from("students")
      .select("id, name, status")
      .eq("id", student_id)
      .eq("account_id", accountId)
      .single();

    if (studentError || !student) {
      return res.status(404).json({ error: "Student not found." });
    }

    if (String(student.status).toLowerCase() !== "active") {
      return res.status(400).json({ error: "Cannot assign fees to an inactive student." });
    }

    const { data, error } = await supabaseAdmin
      .from("fees")
      .insert({
        account_id: accountId,
        student_id,
        student_name: student.name || student_name || "",
        class_name: class_name || "",
        total_due: amount,
        due_date: due_date || null,
        status: "Pending",
        contact: contact || null
      })
      .select()
      .single();

    if (error) throw error;

    return res.status(201).json(data);
  } catch (error) {
    return res.status(400).json({ error: getError(error) });
  }
});

// ---------------------------------------------------------
// UPDATE FEE ASSIGNMENT
// ---------------------------------------------------------

router.put("/fees/:id", async (req, res) => {
  if (!authorizeStaff(req, res)) return;

  const allowed = ["total_due", "due_date", "class_name", "contact"];
  const payload: Record<string, any> = {};

  for (const key of allowed) {
    if (req.body?.[key] !== undefined) payload[key] = req.body[key];
  }

  if (payload.total_due !== undefined) {
    const amount = Number(payload.total_due);
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: "Invalid fee amount." });
    }
    payload.total_due = amount;
  }

  const { data, error } = await supabaseAdmin
    .from("fees")
    .update(payload)
    .eq("id", req.params.id)
    .eq("account_id", req.auth!.accountId)
    .select()
    .single();

  if (error) return res.status(400).json({ error: error.message });
  return res.json(data);
});

// ---------------------------------------------------------
// DELETE FEE ASSIGNMENT
// ---------------------------------------------------------

router.delete("/fees/:id", async (req, res) => {
  if (!authorizeStaff(req, res)) return;

  const { data: existing, error: readError } = await supabaseAdmin
    .from("fees")
    .select("id")
    .eq("id", req.params.id)
    .eq("account_id", req.auth!.accountId)
    .single();

  if (readError || !existing) {
    return res.status(404).json({ error: "Fee record not found." });
  }

  const { error } = await supabaseAdmin
    .from("fees")
    .delete()
    .eq("id", req.params.id)
    .eq("account_id", req.auth!.accountId);

  if (error) return res.status(400).json({ error: error.message });

  return res.json({ success: true });
});

// ---------------------------------------------------------
// FEE STRUCTURES
// ---------------------------------------------------------

router.get("/fee_structures", async (req, res) => {
  if (!authorizeStaff(req, res)) return;

  const { data, error } = await supabaseAdmin
    .from("fee_structures")
    .select("*")
    .eq("account_id", req.auth!.accountId)
    .order("grade");

  if (error) return res.status(500).json({ error: error.message });
  return res.json(data || []);
});

router.post("/fee_structures", async (req, res) => {
  if (!authorizeStaff(req, res)) return;

  const body = req.body || {};
  const grade = String(body.grade || "").trim();

  const heads = ["tuition", "lab", "sports", "library", "exam"];
  const values: Record<string, number> = {};

  for (const head of heads) {
    const amount = Number(body[head] || 0);
    if (!Number.isFinite(amount) || amount < 0) {
      return res.status(400).json({ error: `Invalid ${head} amount.` });
    }
    values[head] = amount;
  }

  if (!grade) return res.status(400).json({ error: "Grade is required." });

  const total = heads.reduce((sum, key) => sum + values[key], 0);

  const { data, error } = await supabaseAdmin
    .from("fee_structures")
    .insert({
      account_id: req.auth!.accountId,
      grade,
      ...values,
      total,
      academic_year: body.academic_year || null
    })
    .select()
    .single();

  if (error) return res.status(400).json({ error: error.message });
  return res.status(201).json(data);
});

router.delete("/fee_structures/:id", async (req, res) => {
  if (!authorizeStaff(req, res)) return;

  const { error } = await supabaseAdmin
    .from("fee_structures")
    .delete()
    .eq("id", req.params.id)
    .eq("account_id", req.auth!.accountId);

  if (error) return res.status(400).json({ error: error.message });
  return res.json({ success: true });
});

// ---------------------------------------------------------
// PAYMENT HISTORY
// ---------------------------------------------------------

router.get("/fee_payments", async (req, res) => {
  if (!authorizeStaff(req, res)) return;

  const { data, error } = await supabaseAdmin
    .from("fee_payments")
    .select("*")
    .eq("account_id", req.auth!.accountId)
    .order("date", { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  return res.json(data || []);
});

// ---------------------------------------------------------
// RECORD PAYMENT
// ---------------------------------------------------------

router.post("/fee_payments", async (req, res) => {
  if (!authorizeStaff(req, res)) return;

  try {
    const accountId = req.auth!.accountId;
    const {
      student_id,
      student_name,
      class_name,
      fee_id,
      amount,
      mode,
      receipt_no,
      date,
      notes
    } = req.body || {};

    const paymentAmount = Number(amount);

    if (!student_id || !Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      return res.status(400).json({
        error: "Select a student and enter a valid payment amount."
      });
    }

    const { data: student, error: studentError } = await supabaseAdmin
      .from("students")
      .select("id, name, status")
      .eq("id", student_id)
      .eq("account_id", accountId)
      .single();

    if (studentError || !student) {
      return res.status(404).json({ error: "Student not found." });
    }

    let fee: any = null;

    if (fee_id) {
      const { data, error } = await supabaseAdmin
        .from("fees")
        .select("*")
        .eq("id", fee_id)
        .eq("student_id", student_id)
        .eq("account_id", accountId)
        .single();

      if (error || !data) {
        return res.status(404).json({ error: "Fee assignment not found." });
      }

      fee = data;

      const { data: previous, error: previousError } = await supabaseAdmin
        .from("fee_payments")
        .select("amount, status")
        .eq("account_id", accountId)
        .eq("fee_id", fee_id);

      if (previousError) throw previousError;

      const alreadyPaid = (previous || [])
        .filter((p: any) =>
          ["paid", "success"].includes(String(p.status || "").toLowerCase())
        )
        .reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);

      const balance = Math.max(0, Number(fee.total_due) - alreadyPaid);

      if (paymentAmount > balance) {
        return res.status(400).json({
          error: `Payment exceeds outstanding balance of ₹${balance.toLocaleString("en-IN")}.`
        });
      }
    }

    const receiptNo = String(receipt_no || (
      `RCP-${Date.now()}`
    ));

    const { data, error } = await supabaseAdmin
      .from("fee_payments")
      .insert({
        account_id: accountId,
        student_id,
        student_name: student.name || student_name || "",
        class_name: class_name || "",
        fee_id: fee_id || null,
        amount: paymentAmount,
        mode: mode || "Cash",
        receipt_no: receiptNo,
        date: date || new Date().toISOString().slice(0, 10),
        status: "Paid",
        notes: notes || null
      })
      .select()
      .single();

    if (error) throw error;

    if (fee) {
      const { data: feePayments, error: paymentReadError } =
        await supabaseAdmin
          .from("fee_payments")
          .select("amount, status")
          .eq("account_id", accountId)
          .eq("fee_id", fee.id);

      if (paymentReadError) throw paymentReadError;

      const paid = (feePayments || [])
        .filter((p: any) =>
          ["paid", "success"].includes(
            String(p.status || "").toLowerCase()
          )
        )
        .reduce(
          (sum: number, p: any) => sum + Number(p.amount || 0),
          0
        );

      const { error: updateError } = await supabaseAdmin
        .from("fees")
        .update({
          status: statusFromAmounts(
            Number(fee.total_due),
            paid
          )
        })
        .eq("id", fee.id)
        .eq("account_id", accountId);

      if (updateError) throw updateError;
    }

    return res.status(201).json(data);
  } catch (error) {
    console.error("Record fee payment:", error);
    return res.status(400).json({ error: getError(error) });
  }
});


// =========================================================
// STUDENT-WISE FEE INSTALLMENTS
// =========================================================

// GET ALL INSTALLMENTS WITH LIVE PAYMENT BALANCES

router.get("/fees/installments", async (req, res) => {
  if (!authorizeStaff(req, res)) return;

  try {
    const accountId = req.auth!.accountId;

    const [installmentsResult, feesResult, paymentsResult] =
      await Promise.all([
        supabaseAdmin
          .from("fee_installments")
          .select("*")
          .eq("account_id", accountId)
          .order("due_date", { ascending: true }),

        supabaseAdmin
          .from("fees")
          .select("id, student_id, student_name, class_name")
          .eq("account_id", accountId),

        supabaseAdmin
          .from("fee_payments")
          .select("installment_id, amount, status")
          .eq("account_id", accountId)
      ]);

    if (installmentsResult.error) throw installmentsResult.error;
    if (feesResult.error) throw feesResult.error;
    if (paymentsResult.error) throw paymentsResult.error;

    const feeMap = new Map(
      (feesResult.data || []).map((fee: any) => [fee.id, fee])
    );

    const paidMap = new Map<string, number>();

    for (const payment of paymentsResult.data || []) {
      if (
        !payment.installment_id ||
        !["paid", "success"].includes(
          String(payment.status || "").toLowerCase()
        )
      ) continue;

      paidMap.set(
        payment.installment_id,
        (paidMap.get(payment.installment_id) || 0) +
        Number(payment.amount || 0)
      );
    }

    const today = new Date().toISOString().slice(0, 10);

    const data = (installmentsResult.data || []).map(
      (installment: any) => {
        const fee: any = feeMap.get(installment.fee_id);

        const paid = paidMap.get(installment.id) || 0;

        const balance = Math.max(
          0,
          Number(installment.amount) - paid
        );

        let status = "Pending";

        if (balance <= 0) {
          status = "Paid";
        } else if (paid > 0) {
          status = "Partial";
        }

        const calculatedStatus =
          balance > 0 && installment.due_date < today
            ? "Overdue"
            : status;

        return {
          ...installment,
          student_name:
            fee?.student_name || "Unknown student",
          class_name: fee?.class_name || "",
          paid_amount: paid,
          balance,
          calculated_status: calculatedStatus
        };
      }
    );

    return res.json({
      success: true,
      data
    });

  } catch (error) {
    console.error("Installment fetch error:", error);

    return res.status(500).json({
      error: getError(error)
    });
  }
});


// CREATE INSTALLMENT STRUCTURE FOR ONE STUDENT

router.post("/fees/installments", async (req, res) => {
  if (!authorizeStaff(req, res)) return;

  try {
    const accountId = req.auth!.accountId;

    const feeId = String(req.body?.fee_id || "");
    const installments = req.body?.installments;

    if (!feeId || !Array.isArray(installments) ||
      installments.length === 0) {
      return res.status(400).json({
        error: "Select a student fee assignment and installments."
      });
    }

    if (installments.length > 24) {
      return res.status(400).json({
        error: "Maximum 24 installments are allowed."
      });
    }

    const { data: fee, error: feeError } = await supabaseAdmin
      .from("fees")
      .select("*")
      .eq("id", feeId)
      .eq("account_id", accountId)
      .single();

    if (feeError || !fee) {
      return res.status(404).json({
        error: "Fee assignment not found."
      });
    }

    const { data: existingPlan, error: planError } =
      await supabaseAdmin
        .from("fee_installments")
        .select("id")
        .eq("account_id", accountId)
        .eq("fee_id", feeId)
        .limit(1);

    if (planError) throw planError;

    if (existingPlan?.length) {
      return res.status(409).json({
        error: "An installment structure already exists for this fee assignment."
      });
    }

    const { data: previousPayments, error: paymentError } =
      await supabaseAdmin
        .from("fee_payments")
        .select("amount, status")
        .eq("account_id", accountId)
        .eq("fee_id", feeId);

    if (paymentError) throw paymentError;

    const alreadyPaid = (previousPayments || [])
      .filter((payment: any) =>
        ["paid", "success"].includes(
          String(payment.status || "").toLowerCase()
        )
      )
      .reduce(
        (sum: number, payment: any) =>
          sum + Number(payment.amount || 0),
        0
      );

    const remainingBalance = Math.max(
      0,
      Number(fee.total_due || 0) - alreadyPaid
    );

    const rows = installments.map((item: any, index: number) => {
      const amount = Number(item.amount);
      const dueDate = String(item.due_date || "");

      if (
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) ||
        !Number.isFinite(Date.parse(dueDate))
      ) {
        throw new Error(
          `Invalid installment ${index + 1}.`
        );
      }

      return {
        account_id: accountId,
        fee_id: feeId,
        student_id: fee.student_id,
        installment_number: index + 1,
        installment_name: String(
          item.installment_name ||
          `Installment ${index + 1}`
        ).slice(0, 100),
        amount,
        due_date: dueDate,
        status: "Pending",
        created_by: req.auth!.userId
      };
    });

    const totalInstallments = rows.reduce(
      (sum: number, row: any) => sum + row.amount,
      0
    );

    if (
      Math.abs(totalInstallments - remainingBalance) > 0.01
    ) {
      return res.status(400).json({
        error:
          `Installment total must equal the outstanding balance of ₹${remainingBalance.toLocaleString("en-IN")}.`
      });
    }

    const { data, error } = await supabaseAdmin
      .from("fee_installments")
      .insert(rows)
      .select();

    if (error) throw error;

    // Notify institution administrators.
    // A notification is created for each scheduled installment.
    const notifications = (data || []).map((item: any) => ({
      account_id: accountId,
      title: `Fee installment pending: ${fee.student_name}`,
      type: "fee",
      body:
        `${item.installment_name} of ₹${Number(item.amount).toLocaleString("en-IN")} ` +
        `is scheduled for ${item.due_date}. Student: ${fee.student_name}.`,
      route: "/fees/pending-fees",
      target_role: "admin",
      target_user_id: null,
      created_by: req.auth!.userId,
      event_timestamp: new Date().toISOString()
    }));

    const { error: notificationError } = await supabaseAdmin
      .from("notifications")
      .insert(notifications);

    if (notificationError) {
      // Preserve the successfully created financial schedule.
      console.error(
        "Installment notification error:",
        notificationError.message
      );
    }

    return res.status(201).json({
      success: true,
      message: "Installment structure created successfully.",
      data: data || []
    });

  } catch (error) {
    console.error("Create installment error:", error);

    return res.status(400).json({
      error: getError(error)
    });
  }
});


/* =========================================================
   EDIT ONE INSTALLMENT
   PATCH /fees/installments/:id
========================================================= */

router.patch("/fees/installments/:id", async (req, res) => {
  if (!authorizeStaff(req, res)) return;

  try {
    const accountId = req.auth!.accountId;
    const installmentId = String(req.params.id);

    const { data: installment, error: installmentError } =
      await supabaseAdmin
        .from("fee_installments")
        .select("*")
        .eq("id", installmentId)
        .eq("account_id", accountId)
        .single();

    if (installmentError || !installment) {
      return res.status(404).json({
        error: "Installment not found."
      });
    }

    const name =
      req.body.installment_name !== undefined
        ? String(req.body.installment_name).trim()
        : installment.installment_name;

    const amount =
      req.body.amount !== undefined
        ? Number(req.body.amount)
        : Number(installment.amount);

    const dueDate =
      req.body.due_date !== undefined
        ? String(req.body.due_date)
        : installment.due_date;

    if (!name || !Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        error: "Enter a valid installment name and amount."
      });
    }

    if (
      !dueDate ||
      !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) ||
      Number.isNaN(Date.parse(`${dueDate}T00:00:00Z`))
    ) {
      return res.status(400).json({
        error: "Select a valid installment due date."
      });
    }

    const { data: payments, error: paymentError } =
      await supabaseAdmin
        .from("fee_payments")
        .select("amount,status")
        .eq("account_id", accountId)
        .eq("installment_id", installmentId);

    if (paymentError) throw paymentError;

    const paidAmount = (payments || [])
      .filter((p: any) =>
        ["paid", "success"].includes(
          String(p.status || "").toLowerCase()
        )
      )
      .reduce(
        (sum: number, p: any) => sum + Number(p.amount || 0),
        0
      );

    if (amount < paidAmount) {
      return res.status(400).json({
        error: `Amount cannot be less than the already paid amount (${paidAmount}).`
      });
    }

    const status = statusFromAmounts(amount, paidAmount);

    const { data: updated, error: updateError } =
      await supabaseAdmin
        .from("fee_installments")
        .update({
          installment_name: name,
          amount,
          due_date: dueDate,
          status
        })
        .eq("id", installmentId)
        .eq("account_id", accountId)
        .select("*")
        .single();

    if (updateError) throw updateError;

    return res.json({
      success: true,
      message: "Installment updated successfully.",
      data: {
        ...updated,
        paid_amount: paidAmount,
        balance: Math.max(0, amount - paidAmount),
        calculated_status: status
      }
    });
  } catch (error) {
    console.error("Update installment error:", error);
    return res.status(500).json({ error: getError(error) });
  }
});


/* =========================================================
   DELETE ONE INSTALLMENT
   DELETE /fees/installments/:id
========================================================= */

router.delete("/fees/installments/:id", async (req, res) => {
  if (!authorizeStaff(req, res)) return;

  try {
    const accountId = req.auth!.accountId;
    const installmentId = String(req.params.id);

    const { data: installment, error: installmentError } =
      await supabaseAdmin
        .from("fee_installments")
        .select("id,fee_id,installment_name")
        .eq("id", installmentId)
        .eq("account_id", accountId)
        .single();

    if (installmentError || !installment) {
      return res.status(404).json({
        error: "Installment not found."
      });
    }

    const { data: payments, error: paymentError } =
      await supabaseAdmin
        .from("fee_payments")
        .select("id,amount,status")
        .eq("account_id", accountId)
        .eq("installment_id", installmentId);

    if (paymentError) throw paymentError;

    if ((payments || []).length > 0) {
      return res.status(409).json({
        error:
          "This installment has payment history. It cannot be deleted because receipts and accounting records must be preserved."
      });
    }

    const { error: deleteError } = await supabaseAdmin
      .from("fee_installments")
      .delete()
      .eq("id", installmentId)
      .eq("account_id", accountId);

    if (deleteError) throw deleteError;

    return res.json({
      success: true,
      message: "Installment deleted successfully.",
      data: { id: installmentId }
    });
  } catch (error) {
    console.error("Delete installment error:", error);
    return res.status(500).json({ error: getError(error) });
  }
});


/* =========================================================
   EDIT A STUDENT'S COMPLETE INSTALLMENT PLAN
   PUT /fees/installments/plan/:feeId

   Body:
   {
     "installments": [
       {
         "id": "existing-installment-uuid",
         "installment_name": "Installment 1",
         "amount": 3000,
         "due_date": "2027-01-15"
       }
     ]
   }
========================================================= */

router.put("/fees/installments/plan/:feeId", async (req, res) => {
  if (!authorizeStaff(req, res)) return;

  try {
    const accountId = req.auth!.accountId;
    const feeId = String(req.params.feeId);
    const rows = req.body?.installments;

    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({
        error: "At least one installment is required."
      });
    }

    const { data: fee, error: feeError } = await supabaseAdmin
      .from("fees")
      .select("id,total_due,student_id")
      .eq("id", feeId)
      .eq("account_id", accountId)
      .single();

    if (feeError || !fee) {
      return res.status(404).json({ error: "Fee assignment not found." });
    }

    const { data: existing, error: existingError } =
      await supabaseAdmin
        .from("fee_installments")
        .select("*")
        .eq("account_id", accountId)
        .eq("fee_id", feeId)
        .order("installment_number", { ascending: true });

    if (existingError) throw existingError;

    if (!existing?.length) {
      return res.status(404).json({
        error: "No installment plan exists for this fee."
      });
    }

    if (rows.length !== existing.length) {
      return res.status(400).json({
        error:
          "The number of installments cannot be changed while editing this plan. Edit individual installments instead."
      });
    }

    const existingMap = new Map(
      existing.map((item: any) => [item.id, item])
    );

    const seen = new Set<string>();

    const prepared = [];

    for (const row of rows) {
      const id = String(row.id || "");
      const current: any = existingMap.get(id);

      if (!current || seen.has(id)) {
        return res.status(400).json({
          error: "Invalid or duplicate installment in this plan."
        });
      }

      seen.add(id);

      const name = String(row.installment_name || "").trim();
      const amount = Number(row.amount);
      const dueDate = String(row.due_date || "");

      if (
        !name ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) ||
        Number.isNaN(Date.parse(`${dueDate}T00:00:00Z`))
      ) {
        return res.status(400).json({
          error: "Every installment needs a valid name, amount and date."
        });
      }

      const { data: payments, error: paymentError } =
        await supabaseAdmin
          .from("fee_payments")
          .select("amount,status")
          .eq("account_id", accountId)
          .eq("installment_id", id);

      if (paymentError) throw paymentError;

      const paid = (payments || [])
        .filter((p: any) =>
          ["paid", "success"].includes(
            String(p.status || "").toLowerCase()
          )
        )
        .reduce(
          (sum: number, p: any) => sum + Number(p.amount || 0),
          0
        );

      if (amount < paid) {
        return res.status(400).json({
          error: `${name} cannot be less than its paid amount (${paid}).`
        });
      }

      prepared.push({
        id,
        installment_name: name,
        amount,
        due_date: dueDate,
        status: statusFromAmounts(amount, paid)
      });
    }

    // Keep the total planned amount equal to the assigned fee.
    const totalPlan = prepared.reduce(
      (sum, item) => sum + item.amount,
      0
    );

    if (Math.abs(totalPlan - Number(fee.total_due)) > 0.01) {
      return res.status(400).json({
        error: `Installment total must equal the assigned fee of ${Number(fee.total_due).toFixed(2)}. Current plan total: ${totalPlan.toFixed(2)}.`
      });
    }

    // Validate all rows before writing any updates.
    // Each existing row is updated; no payment records are touched.
    const updatedRows = [];

    for (const item of prepared) {
      const { data, error } = await supabaseAdmin
        .from("fee_installments")
        .update({
          installment_name: item.installment_name,
          amount: item.amount,
          due_date: item.due_date,
          status: item.status
        })
        .eq("id", item.id)
        .eq("account_id", accountId)
        .eq("fee_id", feeId)
        .select("*")
        .single();

      if (error) throw error;
      updatedRows.push(data);
    }

    return res.json({
      success: true,
      message: "Student installment plan updated successfully.",
      data: updatedRows
    });
  } catch (error) {
    console.error("Update installment plan error:", error);
    return res.status(500).json({ error: getError(error) });
  }
});

// RECORD PAYMENT AGAINST A PARTICULAR INSTALLMENT

router.post(
  "/fees/installments/:id/payments",
  async (req, res) => {
    if (!authorizeStaff(req, res)) return;

    try {
      const accountId = req.auth!.accountId;
      const installmentId = req.params.id;
      const amount = Number(req.body?.amount);

      if (!Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({
          error: "Enter a valid payment amount."
        });
      }

      const { data: installment, error: installmentError } =
        await supabaseAdmin
          .from("fee_installments")
          .select("*")
          .eq("id", installmentId)
          .eq("account_id", accountId)
          .single();

      if (installmentError || !installment) {
        return res.status(404).json({
          error: "Installment not found."
        });
      }

      const { data: fee, error: feeError } = await supabaseAdmin
        .from("fees")
        .select("id, student_id, student_name, class_name, total_due")
        .eq("id", installment.fee_id)
        .eq("account_id", accountId)
        .single();

      if (feeError || !fee) {
        return res.status(404).json({
          error: "Associated fee assignment not found."
        });
      }

      const { data: previous, error: previousError } =
        await supabaseAdmin
          .from("fee_payments")
          .select("amount, status")
          .eq("account_id", accountId)
          .eq("installment_id", installmentId);

      if (previousError) throw previousError;

      const alreadyPaid = (previous || [])
        .filter((payment: any) =>
          ["paid", "success"].includes(
            String(payment.status || "").toLowerCase()
          )
        )
        .reduce(
          (sum: number, payment: any) =>
            sum + Number(payment.amount || 0),
          0
        );

      const balance = Math.max(
        0,
        Number(installment.amount) - alreadyPaid
      );

      if (balance <= 0) {
        return res.status(400).json({
          error: "This installment has already been paid."
        });
      }

      if (amount > balance) {
        return res.status(400).json({
          error:
            `Payment exceeds installment balance of ₹${balance.toLocaleString("en-IN")}.`
        });
      }

      const receiptNo = `RCP-${Date.now()}`;

      const { data: payment, error: insertError } =
        await supabaseAdmin
          .from("fee_payments")
          .insert({
            account_id: accountId,
            student_id: fee.student_id,
            student_name: fee.student_name,
            class_name: fee.class_name || "",
            fee_id: fee.id,
            installment_id: installment.id,
            installment_name: installment.installment_name,
            amount,
            mode: req.body?.mode || "Cash",
            receipt_no: receiptNo,
            date:
              req.body?.date ||
              new Date().toISOString().slice(0, 10),
            status: "Paid",
            notes: req.body?.notes || null
          })
          .select()
          .single();

      if (insertError) throw insertError;

      const totalInstallmentPaid = alreadyPaid + amount;

      const installmentStatus =
        totalInstallmentPaid >= Number(installment.amount)
          ? "Paid"
          : "Partial";

      // Recalculate parent fee assignment status.
      const { data: allFeePayments, error: allPaymentsError } =
        await supabaseAdmin
          .from("fee_payments")
          .select("amount, status")
          .eq("account_id", accountId)
          .eq("fee_id", fee.id);

      if (allPaymentsError) throw allPaymentsError;

      const totalPaid = (allFeePayments || [])
        .filter((item: any) =>
          ["paid", "success"].includes(
            String(item.status || "").toLowerCase()
          )
        )
        .reduce(
          (sum: number, item: any) =>
            sum + Number(item.amount || 0),
          0
        );

      const { error: installmentUpdateError } =
        await supabaseAdmin
          .from("fee_installments")
          .update({ status: installmentStatus })
          .eq("id", installment.id)
          .eq("account_id", accountId);

      if (installmentUpdateError) {
        console.error(installmentUpdateError);
      }

      const { error: feeUpdateError } = await supabaseAdmin
        .from("fees")
        .update({
          status: statusFromAmounts(
            Number(fee.total_due),
            totalPaid
          )
        })
        .eq("id", fee.id)
        .eq("account_id", accountId);

      if (feeUpdateError) {
        console.error(feeUpdateError);
      }

      return res.status(201).json({
        success: true,
        message: "Installment payment recorded successfully.",
        data: {
          ...payment,
          installment_status: installmentStatus,
          installment_paid: totalInstallmentPaid,
          installment_balance: Math.max(
            0,
            Number(installment.amount) - totalInstallmentPaid
          )
        }
      });

    } catch (error) {
      console.error("Installment payment error:", error);

      return res.status(400).json({
        error: getError(error)
      });
    }
  }
);

export default router;