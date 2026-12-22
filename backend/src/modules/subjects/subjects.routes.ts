
import { Router } from "express";
import { z } from "zod";
import { supabaseAdmin } from "../../config/supabase";
import { requireAuth } from "../../middleware/requireAuth";

const router = Router();

router.use(requireAuth);

const subjectSchema = z.object({
  name: z.string().trim().min(1).max(160),
  code: z.string().trim().min(1).max(80),
  dept: z.string().trim().max(120).optional().default("General"),
  classes: z.string().trim().min(1).max(50),
  periodsPerWeek: z.coerce.number().int().min(1).max(60),
  leadTeacher: z.string().trim().min(1).max(160),
  status: z.enum(["active", "inactive"]).optional()
});

function toApiSubject(row: any) {
  return {
    id: row.id,
    name: row.name,
    code: row.code || "",
    dept: row.dept || row.description || "General",
    description: row.description || "",
    classes: row.classes || "",
    periodsPerWeek: Number(row.periods_per_week || 5),
    leadTeacher: row.lead_teacher || "",
    status: row.status
  };
}

router.get("/", async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("subjects")
      .select("*")
      .eq("account_id", req.auth!.accountId)
      .eq("status", "active")
      .order("name");

    if (error) throw error;

    return res.json((data || []).map(toApiSubject));
  } catch (error: any) {
    console.error("List subjects:", error.message);
    return res.status(500).json({
      error: "Could not load subjects."
    });
  }
});

router.post("/", async (req, res) => {
  try {
    const parsed = subjectSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid subject details.",
        details: parsed.error.flatten()
      });
    }

    const input = parsed.data;
    const accountId = req.auth!.accountId;

    const { data: existing, error: duplicateError } =
      await supabaseAdmin
        .from("subjects")
        .select("id")
        .eq("account_id", accountId)
        .eq("status", "active")
        .or(`name.eq.${input.name},code.eq.${input.code}`)
        .limit(1);

    if (duplicateError) throw duplicateError;

    if (existing?.length) {
      return res.status(409).json({
        error: "Subject name or code already exists."
      });
    }

    const { data, error } = await supabaseAdmin
      .from("subjects")
      .insert({
        account_id: accountId,
        name: input.name,
        code: input.code,
        description: input.dept,
        classes: input.classes,
        periods_per_week: input.periodsPerWeek,
        lead_teacher: input.leadTeacher,
        status: "active"
      })
      .select("*")
      .single();

    if (error) throw error;

    return res.status(201).json(toApiSubject(data));
  } catch (error: any) {
    console.error("Create subject:", error.message);

    if (error.code === "23505") {
      return res.status(409).json({
        error: "Subject name or code already exists."
      });
    }

    return res.status(500).json({
      error: "Could not save subject."
    });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const parsed = subjectSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid subject details.",
        details: parsed.error.flatten()
      });
    }

    const input = parsed.data;
    const accountId = req.auth!.accountId;

    const { data: duplicate, error: duplicateError } =
      await supabaseAdmin
        .from("subjects")
        .select("id")
        .eq("account_id", accountId)
        .eq("status", "active")
        .neq("id", req.params.id)
        .or(`name.eq.${input.name},code.eq.${input.code}`)
        .limit(1);

    if (duplicateError) throw duplicateError;

    if (duplicate?.length) {
      return res.status(409).json({
        error: "Another subject already uses this name or code."
      });
    }

    const { data, error } = await supabaseAdmin
      .from("subjects")
      .update({
        name: input.name,
        code: input.code,
        description: input.dept,
        classes: input.classes,
        periods_per_week: input.periodsPerWeek,
        lead_teacher: input.leadTeacher,
        updated_at: new Date().toISOString()
      })
      .eq("id", req.params.id)
      .eq("account_id", accountId)
      .eq("status", "active")
      .select("*")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        error: "Subject not found."
      });
    }

    return res.json(toApiSubject(data));
  } catch (error: any) {
    console.error("Update subject:", error.message);

    if (error.code === "23505") {
      return res.status(409).json({
        error: "Subject name or code already exists."
      });
    }

    return res.status(500).json({
      error: "Could not update subject."
    });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("subjects")
      .update({
        status: "inactive",
        updated_at: new Date().toISOString()
      })
      .eq("id", req.params.id)
      .eq("account_id", req.auth!.accountId)
      .eq("status", "active")
      .select("id")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        error: "Subject not found."
      });
    }

    return res.json({
      message: "Subject archived successfully."
    });
  } catch (error: any) {
    console.error("Delete subject:", error.message);

    return res.status(500).json({
      error: "Could not archive subject."
    });
  }
});

export default router;
