
import { Router } from "express";
import { supabaseAdmin } from "../config/supabase";
import { requireAuth } from "../middleware/requireAuth";

const router = Router();

router.use(requireAuth);

const categories = [
  "Utilities",
  "Salaries",
  "Maintenance",
  "Lab & Sports",
  "Events",
  "Stationery",
  "Transport",
  "Other"
];

const paymentModes = [
  "Bank Transfer",
  "Cash",
  "Cheque",
  "UPI"
];

const normalize = (body: any) => ({
  title: String(body.title || "").trim(),
  category: String(body.category || "Other").trim(),
  amount: Number(body.amount),
  date: String(body.date || "").slice(0, 10),
  paid_to: String(body.paid_to ?? body.paidTo ?? body.vendor ?? "").trim() || null,
  payment_mode: String(body.payment_mode ?? body.paymentMode ?? "Bank Transfer"),
  status: String(body.status || "paid").toLowerCase(),
  receipt_no: String(body.receipt_no ?? body.receiptNo ?? "").trim() || null
});

function validate(body: any): string | null {
  if (!body.title) return "Expense title is required.";
  if (!categories.includes(body.category)) return "Invalid expense category.";
  if (!Number.isFinite(body.amount) || body.amount <= 0) {
    return "Enter a valid positive amount.";
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
    return "A valid expense date is required.";
  }
  if (!paymentModes.includes(body.payment_mode)) {
    return "Invalid payment mode.";
  }
  if (!["paid", "pending"].includes(body.status)) {
    return "Invalid expense status.";
  }
  return null;
}

function canManage(role: string) {
  return !["student", "parent"].includes(role.toLowerCase());
}

function canDelete(role: string) {
  return ["admin", "principal", "superadmin"].includes(role.toLowerCase());
}

// GET /api/expenses
router.get("/", async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("expenses")
      .select("*")
      .eq("account_id", req.auth!.accountId)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) throw error;

    return res.json(data || []);
  } catch (error) {
    console.error("Get expenses:", error);
    return res.status(500).json({
      error: "Could not load expenses."
    });
  }
});

// POST /api/expenses
router.post("/", async (req, res) => {
  try {
    if (!canManage(req.auth!.role)) {
      return res.status(403).json({
        error: "You cannot create expenses."
      });
    }

    const payload = normalize(req.body);
    const validation = validate(payload);

    if (validation) {
      return res.status(400).json({ error: validation });
    }

    if (!payload.receipt_no) {
      payload.receipt_no =
        `EXP-${Date.now()}`;
    }

    const { data, error } = await supabaseAdmin
      .from("expenses")
      .insert({
        ...payload,
        account_id: req.auth!.accountId
      })
      .select("*")
      .single();

    if (error) throw error;

    return res.status(201).json(data);
  } catch (error) {
    console.error("Create expense:", error);
    return res.status(500).json({
      error: "Could not create expense."
    });
  }
});

// PUT /api/expenses/:id
router.put("/:id", async (req, res) => {
  try {
    if (!canManage(req.auth!.role)) {
      return res.status(403).json({
        error: "You cannot edit expenses."
      });
    }

    const payload = normalize(req.body);
    const validation = validate(payload);

    if (validation) {
      return res.status(400).json({ error: validation });
    }

    const { data, error } = await supabaseAdmin
      .from("expenses")
      .update({
        ...payload,
        updated_at: new Date().toISOString()
      })
      .eq("id", req.params.id)
      .eq("account_id", req.auth!.accountId)
      .select("*")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        error: "Expense not found."
      });
    }

    return res.json(data);
  } catch (error) {
    console.error("Update expense:", error);
    return res.status(500).json({
      error: "Could not update expense."
    });
  }
});

// DELETE /api/expenses/:id
router.delete("/:id", async (req, res) => {
  try {
    if (!canDelete(req.auth!.role)) {
      return res.status(403).json({
        error: "Only administrators can delete expenses."
      });
    }

    const { data, error } = await supabaseAdmin
      .from("expenses")
      .delete()
      .eq("id", req.params.id)
      .eq("account_id", req.auth!.accountId)
      .select("id")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        error: "Expense not found."
      });
    }

    return res.status(204).send();
  } catch (error) {
    console.error("Delete expense:", error);
    return res.status(500).json({
      error: "Could not delete expense."
    });
  }
});

export default router;
