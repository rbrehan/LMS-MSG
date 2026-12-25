import { Router } from "express";
import { randomBytes } from "crypto";
import { z } from "zod";
import { supabaseAdmin } from "../config/supabase";
import { requireAuth } from "../middleware/requireAuth";

const router = Router();

const visitSchema = z.object({
  parent_id: z.string().uuid(),
  student_id: z.string().uuid().nullable().optional(),
  visit_date: z.string().min(1),
  purpose: z.string().trim().min(1).max(2000),
  staff_name: z.string().max(160).nullable().optional(),
  notes: z.string().max(5000).nullable().optional(),
  follow_up_date: z.string().nullable().optional(),
  status: z.enum(["scheduled", "completed", "cancelled", "follow-up"]),
});

const enquirySchema = z.object({
  student_name: z.string().trim().min(1).max(160),
  parent_name: z.string().trim().min(1).max(160),
  phone: z.string().trim().min(5).max(30),
  email: z.string().trim().email().or(z.literal("")).optional(),
  category: z.enum(["Regular", "Competitive Exam Courses"]),
  interested_class: z.string().max(160).nullable().optional(),
  course_name: z.string().max(160).nullable().optional(),
  source: z.string().max(120).nullable().optional(),
  notes: z.string().max(5000).nullable().optional(),
});

const enquiryPatchSchema = z.object({
  student_name: z.string().trim().min(1).max(160).optional(),
  parent_name: z.string().trim().min(1).max(160).optional(),
  phone: z.string().trim().min(5).max(30).optional(),
  email: z.string().trim().email().or(z.literal("")).optional(),
  category: z.enum(["Regular", "Competitive Exam Courses"]).optional(),
  interested_class: z.string().max(160).nullable().optional(),
  course_name: z.string().max(160).nullable().optional(),
  source: z.string().max(120).nullable().optional(),
  notes: z.string().max(5000).nullable().optional(),
  status: z.enum(["new", "contacted", "interested", "converted", "rejected"]).optional(),
  linked_student_id: z.string().uuid().nullable().optional(),
});

function account(req: any): string {
  return req.auth.accountId as string;
}

function fail(res: any, message: string, error: any) {
  console.error(message, error?.message || error);
  return res.status(500).json({ error: message });
}

function validationError(res: any, error: z.ZodError) {
  return res.status(400).json({
    error: "Please check the submitted details.",
    details: error.flatten(),
  });
}

// PUBLIC ROUTES — no requireAuth here.

router.get("/public/feedback/:token", async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("parent_feedback_forms")
      .select("id,title,account_id,is_active,share_token")
      .eq("share_token", req.params.token)
      .eq("is_active", true)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return res.status(404).json({ error: "This feedback link is invalid or inactive." });
    }

    return res.json({
      title: data.title || "Parent Feedback",
    });
  } catch (error) {
    return fail(res, "Could not load the feedback form.", error);
  }
});

router.post("/public/feedback/:token", async (req, res) => {
  try {
    const input = z.object({
      parent_name: z.string().trim().min(1).max(160),
      parent_phone: z.string().trim().max(30).optional().default(""),
      student_id: z.string().uuid().nullable().optional(),
      rating: z.coerce.number().int().min(1).max(5),
      category: z.string().trim().min(1).max(120),
      message: z.string().trim().min(1).max(5000),
    }).parse(req.body);

    const { data: form, error: formError } = await supabaseAdmin
      .from("parent_feedback_forms")
      .select("id,account_id,title")
      .eq("share_token", req.params.token)
      .eq("is_active", true)
      .maybeSingle();

    if (formError) throw formError;
    if (!form) {
      return res.status(404).json({ error: "This feedback link is invalid or inactive." });
    }

    let parentId: string | null = null;

    if (input.parent_phone.trim()) {
      const { data: parent, error } = await supabaseAdmin
        .from("parents")
        .select("id")
        .eq("account_id", form.account_id)
        .eq("phone", input.parent_phone.trim())
        .maybeSingle();

      if (error) throw error;
      parentId = parent?.id || null;
    }

    if (input.student_id) {
      const { data: student, error } = await supabaseAdmin
        .from("students")
        .select("id")
        .eq("account_id", form.account_id)
        .eq("id", input.student_id)
        .maybeSingle();

      if (error) throw error;
      if (!student) {
        return res.status(400).json({ error: "The selected student is invalid." });
      }
    }

    const { data, error } = await supabaseAdmin
      .from("parent_feedback")
      .insert({
        account_id: form.account_id,
        parent_id: parentId,
        student_id: input.student_id || null,
        parent_name: input.parent_name,
        parent_phone: input.parent_phone || null,
        rating: input.rating,
        category: input.category,
        message: input.message,
        status: "new",
      })
      .select("id")
      .single();

    if (error) throw error;

    return res.status(201).json({
      success: true,
      id: data.id,
      message: "Thank you. Your feedback has been submitted.",
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) return validationError(res, error);
    return fail(res, "Could not submit parent feedback.", error);
  }
});

// AUTHENTICATION STARTS HERE.
router.use(requireAuth);

/* -------------------------------------------------------
   PARENT VISITS
------------------------------------------------------- */

async function validateVisitRelationship(
  accountId: string,
  parentId: string,
  studentId: string | null,
) {
  const { data: parent, error: parentError } = await supabaseAdmin
    .from("parents")
    .select("id")
    .eq("id", parentId)
    .eq("account_id", accountId)
    .maybeSingle();

  if (parentError) throw parentError;
  if (!parent) return "The selected parent does not belong to this account.";

  if (studentId) {
    const { data: student, error } = await supabaseAdmin
      .from("students")
      .select("id")
      .eq("id", studentId)
      .eq("account_id", accountId)
      .eq("parent_id", parentId)
      .maybeSingle();

    if (error) throw error;
    if (!student) return "The selected student is not linked to this parent.";
  }

  return null;
}

router.get("/visits", async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("parent_visits")
      .select("*")
      .eq("account_id", account(req))
      .order("visit_date", { ascending: false });

    if (error) throw error;
    return res.json(data || []);
  } catch (error) {
    return fail(res, "Could not load parent visits.", error);
  }
});

router.post("/visits", async (req, res) => {
  try {
    const input = visitSchema.parse(req.body);
    const accountId = account(req);

    const relationshipError = await validateVisitRelationship(
      accountId,
      input.parent_id,
      input.student_id || null,
    );

    if (relationshipError) {
      return res.status(400).json({ error: relationshipError });
    }

    const { data, error } = await supabaseAdmin
      .from("parent_visits")
      .insert({
        ...input,
        student_id: input.student_id || null,
        staff_name: input.staff_name || null,
        notes: input.notes || null,
        follow_up_date: input.follow_up_date || null,
        account_id: accountId,
      })
      .select("*")
      .single();

    if (error) throw error;
    return res.status(201).json(data);
  } catch (error: any) {
    if (error instanceof z.ZodError) return validationError(res, error);
    return fail(res, "Could not save parent visit.", error);
  }
});

router.patch("/visits/:id", async (req, res) => {
  try {
    const input = visitSchema.partial().parse(req.body);
    const accountId = account(req);

    const { data: existing, error: existingError } = await supabaseAdmin
      .from("parent_visits")
      .select("id,parent_id,student_id")
      .eq("id", req.params.id)
      .eq("account_id", accountId)
      .maybeSingle();

    if (existingError) throw existingError;
    if (!existing) return res.status(404).json({ error: "Parent visit not found." });

    const parentId = input.parent_id || existing.parent_id;
    const studentId =
      input.student_id === undefined ? existing.student_id : input.student_id;

    const relationshipError = await validateVisitRelationship(
      accountId,
      parentId,
      studentId || null,
    );

    if (relationshipError) {
      return res.status(400).json({ error: relationshipError });
    }

    const { data, error } = await supabaseAdmin
      .from("parent_visits")
      .update({
        ...input,
        parent_id: parentId,
        student_id: studentId || null,
      })
      .eq("id", req.params.id)
      .eq("account_id", accountId)
      .select("*")
      .single();

    if (error) throw error;
    return res.json(data);
  } catch (error: any) {
    if (error instanceof z.ZodError) return validationError(res, error);
    return fail(res, "Could not update parent visit.", error);
  }
});

router.delete("/visits/:id", async (req, res) => {
  try {
    const { error } = await supabaseAdmin
      .from("parent_visits")
      .delete()
      .eq("id", req.params.id)
      .eq("account_id", account(req));

    if (error) throw error;
    return res.json({ success: true });
  } catch (error) {
    return fail(res, "Could not delete parent visit.", error);
  }
});

/* -------------------------------------------------------
   DEDICATED PARENT FEEDBACK LINK + SUBMISSIONS
------------------------------------------------------- */

router.post("/feedback/share-link", async (req, res) => {
  try {
    const accountId = account(req);

    const { data: existing, error: existingError } = await supabaseAdmin
      .from("parent_feedback_forms")
      .select("id,title,share_token,is_active")
      .eq("account_id", accountId)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingError) throw existingError;
    if (existing?.share_token) return res.json(existing);

    const { data, error } = await supabaseAdmin
      .from("parent_feedback_forms")
      .insert({
        account_id: accountId,
        title: "Parent Feedback",
        share_token: randomBytes(32).toString("hex"),
        is_active: true,
      })
      .select("id,title,share_token,is_active")
      .single();

    if (error) throw error;
    return res.status(201).json(data);
  } catch (error) {
    return fail(res, "Could not create the parent feedback link.", error);
  }
});

router.get("/feedback/submissions", async (req, res) => {
  try {
    let query = supabaseAdmin
      .from("parent_feedback")
      .select("*")
      .eq("account_id", account(req))
      .order("submitted_at", { ascending: false });

    if (typeof req.query.parent_id === "string") {
      query = query.eq("parent_id", req.query.parent_id);
    }

    const { data, error } = await query;
    if (error) throw error;
    return res.json(data || []);
  } catch (error) {
    return fail(res, "Could not load parent feedback.", error);
  }
});

router.patch("/feedback/submissions/:id", async (req, res) => {
  try {
    const { status } = z.object({
      status: z.enum(["new", "reviewed", "resolved"]),
    }).parse(req.body);

    const { data, error } = await supabaseAdmin
      .from("parent_feedback")
      .update({ status })
      .eq("id", req.params.id)
      .eq("account_id", account(req))
      .select("*")
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: "Feedback submission not found." });
    return res.json(data);
  } catch (error: any) {
    if (error instanceof z.ZodError) return validationError(res, error);
    return fail(res, "Could not update feedback status.", error);
  }
});

/* -------------------------------------------------------
   ADMISSION ENQUIRIES
   Both categories are stored in admission_enquiries and
   shown in separate category-filtered tables in the UI.
------------------------------------------------------- */

router.get("/admissions/enquiries", async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("admission_enquiries")
      .select("*")
      .eq("account_id", account(req))
      .order("created_at", { ascending: false });

    if (error) throw error;
    return res.json(data || []);
  } catch (error) {
    return fail(res, "Could not load admission enquiries.", error);
  }
});

router.post("/admissions/enquiries", async (req, res) => {
  try {
    const input = enquirySchema.parse(req.body);

    const { data, error } = await supabaseAdmin
      .from("admission_enquiries")
      .insert({
        account_id: account(req),
        student_name: input.student_name,
        parent_name: input.parent_name,
        phone: input.phone,
        email: input.email || null,
        admission_category: input.category,
        interested_class: input.interested_class || null,
        course_name: input.course_name || null,
        source: input.source || null,
        notes: input.notes || null,
        status: "new",
      })
      .select("*")
      .single();

    if (error) throw error;
    return res.status(201).json(data);
  } catch (error: any) {
    if (error instanceof z.ZodError) return validationError(res, error);
    return fail(res, "Could not save admission enquiry.", error);
  }
});

router.patch("/admissions/enquiries/:id", async (req, res) => {
  try {
    const input = enquiryPatchSchema.parse(req.body);
    const accountId = account(req);

    if (input.linked_student_id) {
      const { data: student, error } = await supabaseAdmin
        .from("students")
        .select("id")
        .eq("id", input.linked_student_id)
        .eq("account_id", accountId)
        .maybeSingle();

      if (error) throw error;
      if (!student) return res.status(400).json({ error: "Linked student not found." });
    }

    const update: Record<string, unknown> = { updated_at: new Date().toISOString() };

    if (input.student_name !== undefined) update.student_name = input.student_name;
    if (input.parent_name !== undefined) update.parent_name = input.parent_name;
    if (input.phone !== undefined) update.phone = input.phone;
    if (input.email !== undefined) update.email = input.email || null;
    if (input.category !== undefined) update.admission_category = input.category;
    if (input.interested_class !== undefined) update.interested_class = input.interested_class;
    if (input.course_name !== undefined) update.course_name = input.course_name;
    if (input.source !== undefined) update.source = input.source;
    if (input.notes !== undefined) update.notes = input.notes;
    if (input.status !== undefined) update.status = input.status;
    if (input.linked_student_id !== undefined) {
      update.linked_student_id = input.linked_student_id;
      if (input.linked_student_id) update.status = "converted";
    }

    const { data, error } = await supabaseAdmin
      .from("admission_enquiries")
      .update(update)
      .eq("id", req.params.id)
      .eq("account_id", accountId)
      .select("*")
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: "Admission enquiry not found." });
    return res.json(data);
  } catch (error: any) {
    if (error instanceof z.ZodError) return validationError(res, error);
    return fail(res, "Could not update admission enquiry.", error);
  }
});

router.delete("/admissions/enquiries/:id", async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("admission_enquiries")
      .delete()
      .eq("id", req.params.id)
      .eq("account_id", account(req))
      .select("id")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        error: "Admission enquiry not found.",
      });
    }

    return res.json({
      success: true,
      message: "Admission enquiry deleted successfully.",
    });
  } catch (error) {
    return fail(res, "Could not delete admission enquiry.", error);
  }
});

export default router;