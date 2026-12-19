
import { Router } from "express";
import { z } from "zod";
import { supabaseAdmin } from "../../config/supabase";
import { requireAuth } from "../../middleware/requireAuth";

const router = Router();

router.use(requireAuth);

/**
 * Subject validation
 *
 * Existing database columns:
 * id, account_id, name, code,
 * description, status, created_at, updated_at
 */
const subjectSchema = z.object({
  name: z.string().trim().min(1).max(160),
  code: z.string().trim().max(80).optional().nullable(),
  dept: z.string().trim().max(120).optional(),
  description: z.string().trim().max(1000).optional(),
  status: z.enum(["active", "inactive"]).optional()
});

/**
 * Convert database subject into frontend-compatible object.
 */
function toApiSubject(row: any) {
  return {
    id: row.id,
    name: row.name,
    code: row.code || "",
    dept: row.dept || row.description || "General",
    description: row.description || "",
    classes: row.classes || "",
    periodsPerWeek: Number(row.periods_per_week || 0),
    leadTeacher: row.lead_teacher || "",
    status: row.status
  };
}

/**
 * GET /api/subjects
 * List subjects belonging to authenticated institution.
 */
router.get("/", async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("subjects")
      .select("*")
      .eq("account_id", req.auth!.accountId)
      .eq("status", "active")
      .order("name", { ascending: true });

    if (error) throw error;

    return res.json((data || []).map(toApiSubject));
  } catch (error: any) {
    console.error("List subjects:", error.message);

    return res.status(500).json({
      error: "Could not load subjects."
    });
  }
});

/**
 * POST /api/subjects
 * Create subject.
 */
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

    const subjectName = input.name.trim();

    // Prevent duplicate subject names within the same institution.
    const { data: existing, error: duplicateError } =
      await supabaseAdmin
        .from("subjects")
        .select("id")
        .eq("account_id", accountId)
        .eq("name", subjectName)
        .eq("status", "active")
        .maybeSingle();

    if (duplicateError) throw duplicateError;

    if (existing) {
      return res.status(409).json({
        error: "Subject already exists."
      });
    }

    // The existing subjects table does not have a dept column.
    // Preserve the department value in description for now.
    const record = {
      account_id: accountId,
      name: subjectName,
      code: input.code || null,
      description: input.dept || input.description || null,
      status: input.status || "active"
    };

    const { data, error } = await supabaseAdmin
      .from("subjects")
      .insert(record)
      .select("*")
      .single();

    if (error) throw error;

    return res.status(201).json(toApiSubject(data));
  } catch (error: any) {
    console.error("Create subject:", error.message);

    if (error.code === "23505") {
      return res.status(409).json({
        error: "Subject already exists."
      });
    }

    return res.status(500).json({
      error: "Could not save subject to the database."
    });
  }
});

/**
 * DELETE /api/subjects/:id
 *
 * Soft delete:
 * Changes status to inactive instead of physically deleting.
 */
router.delete("/:id", async (req, res) => {
  try {
    const accountId = req.auth!.accountId;
    const subjectId = req.params.id;

    const { data, error } = await supabaseAdmin
      .from("subjects")
      .update({
        status: "inactive",
        updated_at: new Date().toISOString()
      })
      .eq("id", subjectId)
      .eq("account_id", accountId)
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
    console.error("Archive subject:", error.message);

    return res.status(500).json({
      error: "Could not archive subject."
    });
  }
});

export default router;
