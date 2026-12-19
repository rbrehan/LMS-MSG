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

export default router;