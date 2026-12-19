
import { Router } from "express";
import { z } from "zod";
import { supabaseAdmin } from "../../config/supabase";
import { requireAuth } from "../../middleware/requireAuth";

const router = Router();

router.use(requireAuth);

const parentSchema = z.object({
  name: z.string().trim().min(1).max(160),
  email: z.string().trim().email().optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  alternatePhone: z.string().trim().max(30).optional().or(z.literal("")),
  occupation: z.string().trim().max(120).optional().or(z.literal("")),
  address: z.string().trim().max(1000).optional().or(z.literal(""))
});

function toApiParent(parent: any, children: any[] = [], classes: any[] = []) {
  const classMap = new Map(
    classes.map((item: any) => [item.id, item])
  );

  const linkedChildren = children.map((student: any) => {
    const classRow: any = classMap.get(student.class_id);

    return {
      studentId: student.id,
      studentName: student.name || "",
      className: classRow?.name || "",
      section: student.section || ""
    };
  });

  const totalPaid = children.reduce(
    (sum: number, student: any) =>
      sum + Number(student.paid_fee || 0),
    0
  );

  const pendingDue = children.reduce(
    (sum: number, student: any) =>
      sum + Math.max(
        0,
        Number(student.total_fee || 0) -
        Number(student.paid_fee || 0)
      ),
    0
  );

  return {
    id: parent.id,
    name: parent.name || "",
    email: parent.email || "",
    phone: parent.phone || "",
    occupation: parent.occupation || "",
    address: parent.address || "",
    children: linkedChildren,
    totalPaid,
    pendingDue
  };
}

// GET /api/parents
router.get("/", async (req, res) => {
  try {
    const accountId = req.auth!.accountId;

    const { data: parents, error: parentError } = await supabaseAdmin
      .from("parents")
      .select("*")
      .eq("account_id", accountId)
      .order("created_at", { ascending: false });

    if (parentError) throw parentError;

    const parentRows = parents || [];

    if (parentRows.length === 0) {
      return res.json([]);
    }

    const parentIds = parentRows.map((parent: any) => parent.id);

    const { data: students, error: studentError } = await supabaseAdmin
      .from("students")
      .select("id, parent_id, name, class_id, section, total_fee, paid_fee")
      .eq("account_id", accountId)
      .in("parent_id", parentIds);

    if (studentError) throw studentError;

    const studentRows = students || [];

    const classIds = [
      ...new Set(
        studentRows
          .map((student: any) => student.class_id)
          .filter(Boolean)
      )
    ];

    let classRows: any[] = [];

    if (classIds.length > 0) {
      const { data, error } = await supabaseAdmin
        .from("classes")
        .select("id, name")
        .eq("account_id", accountId)
        .in("id", classIds);

      if (error) throw error;

      classRows = data || [];
    }

    const childrenByParent = new Map<string, any[]>();

    for (const student of studentRows) {
      const existing = childrenByParent.get(student.parent_id) || [];
      existing.push(student);
      childrenByParent.set(student.parent_id, existing);
    }

    const result = parentRows.map((parent: any) =>
      toApiParent(
        parent,
        childrenByParent.get(parent.id) || [],
        classRows
      )
    );

    return res.json(result);
  } catch (error: any) {
    console.error("List parents:", error.message);

    return res.status(500).json({
      error: "Could not load parent records."
    });
  }
});

// POST /api/parents
router.post("/", async (req, res) => {
  try {
    const parsed = parentSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid parent details.",
        details: parsed.error.flatten()
      });
    }

    const accountId = req.auth!.accountId;
    const input = parsed.data;

    // Reuse an existing guardian with the same name and phone.
    if (input.phone) {
      const { data: existing, error: findError } = await supabaseAdmin
        .from("parents")
        .select("*")
        .eq("account_id", accountId)
        .eq("name", input.name)
        .eq("phone", input.phone)
        .maybeSingle();

      if (findError) throw findError;

      if (existing) {
        return res.status(200).json(
          toApiParent(existing)
        );
      }
    }

    const record = {
      account_id: accountId,
      name: input.name,
      email: input.email || null,
      phone: input.phone || null,
      alternate_phone: input.alternatePhone || null,
      occupation: input.occupation || null,
      address: input.address || null
    };

    const { data: created, error } = await supabaseAdmin
      .from("parents")
      .insert(record)
      .select("*")
      .single();

    if (error) throw error;

    return res.status(201).json(
      toApiParent(created)
    );
  } catch (error: any) {
    console.error("Create parent:", error.message);

    return res.status(500).json({
      error: "Could not save parent to the database."
    });
  }
});

export default router;
