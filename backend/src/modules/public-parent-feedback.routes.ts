
import { Router } from "express";
import { z } from "zod";
import { supabaseAdmin } from "../config/supabase";

const router = Router();

/**
 * Public feedback endpoints.
 * Do not add requireAuth to this router.
 * The share token is used to identify the active feedback form.
 */

function sendError(res: any, message: string, error: any) {
  console.error(
    `[Public Parent Feedback] ${message}`,
    error?.message || error
  );

  return res.status(500).json({ error: message });
}

// GET: Load an active public feedback form.
router.get("/:token", async (req, res) => {
  try {
    const token = String(req.params.token || "").trim();

    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(400).json({
        error: "Invalid feedback link."
      });
    }

    const { data, error } = await supabaseAdmin
      .from("parent_feedback_forms")
      .select("id, title, description, fields, is_active")
      .eq("share_token", token)
      .eq("is_active", true)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        error: "This feedback form is unavailable or has been closed."
      });
    }

    return res.json({
      id: data.id,
      title: data.title,
      description: data.description,
      fields: Array.isArray(data.fields) ? data.fields : []
    });
  } catch (error) {
    return sendError(res, "Could not load feedback form.", error);
  }
});

// POST: Submit feedback without staff authentication.
router.post("/:token", async (req, res) => {
  try {
    const token = String(req.params.token || "").trim();

    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(400).json({
        error: "Invalid feedback link."
      });
    }

    const schema = z.object({
      parent_name: z.string().trim().min(1).max(160),
      parent_phone: z.string().trim().max(30).optional().default(""),
      student_id: z.string().uuid().optional().nullable(),
      rating: z.number().int().min(1).max(5).optional().default(5),
      category: z.string().trim().max(120).optional().default("General"),
      message: z.string().trim().max(5000).optional().default(""),
      answers: z.record(z.string(), z.unknown()).optional().default({})
    });

    const body = schema.parse(req.body);

    const { data: form, error: formError } = await supabaseAdmin
      .from("parent_feedback_forms")
      .select("id, account_id, fields, is_active")
      .eq("share_token", token)
      .eq("is_active", true)
      .maybeSingle();

    if (formError) throw formError;

    if (!form) {
      return res.status(404).json({
        error: "This feedback form is unavailable or has been closed."
      });
    }

    const fields = Array.isArray(form.fields) ? form.fields : [];

    // Validate required custom fields.
    for (const field of fields) {
      if (
        field.required &&
        !String(body.answers[field.id] ?? "").trim()
      ) {
        return res.status(400).json({
          error: `${field.label} is required.`
        });
      }

      if (
        field.type === "select" &&
        body.answers[field.id] &&
        Array.isArray(field.options) &&
        !field.options.includes(String(body.answers[field.id]))
      ) {
        return res.status(400).json({
          error: `Invalid selection for ${field.label}.`
        });
      }
    }

    // Link the feedback to an existing parent when the phone matches.
    let parentId: string | null = null;

    if (body.parent_phone) {
      const { data: parent, error } = await supabaseAdmin
        .from("parents")
        .select("id")
        .eq("account_id", form.account_id)
        .eq("phone", body.parent_phone)
        .maybeSingle();

      if (error) throw error;

      parentId = parent?.id || null;
    }

    // Verify that a selected student belongs to this school account.
    if (body.student_id) {
      const { data: student, error } = await supabaseAdmin
        .from("students")
        .select("id")
        .eq("account_id", form.account_id)
        .eq("id", body.student_id)
        .maybeSingle();

      if (error) throw error;

      if (!student) {
        return res.status(400).json({
          error: "Invalid student selected."
        });
      }
    }

    const { data, error } = await supabaseAdmin
      .from("parent_feedback")
      .insert({
        account_id: form.account_id,
        form_id: form.id,
        parent_id: parentId,
        student_id: body.student_id || null,
        parent_name: body.parent_name,
        parent_phone: body.parent_phone || null,
        rating: body.rating,
        category: body.category || "General",
        message: body.message || "",
        answers: body.answers
      })
      .select("id")
      .single();

    if (error) throw error;

    return res.status(201).json({
      success: true,
      message: "Feedback submitted successfully.",
      id: data.id
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: "Please check the submitted feedback details.",
        details: error.flatten()
      });
    }

    return sendError(res, "Could not submit feedback.", error);
  }
});

export default router;
