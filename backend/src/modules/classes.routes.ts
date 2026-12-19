
import { Router } from "express";
import { supabaseAdmin } from "../config/supabase";
import { requireAuth } from "../middleware/requireAuth";

const router = Router();

/**
 * GET /api/classes
 * Fetch active classes belonging to the authenticated institution.
 */
router.get("/", requireAuth, async (req, res) => {
  try {
    const accountId = req.auth!.accountId;

    const { data, error } = await supabaseAdmin
      .from("classes")
      .select("id, account_id, name, description, status, created_at, updated_at")
      .eq("account_id", accountId)
      .eq("status", "active")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Fetch classes failed:", error.message);

      return res.status(500).json({
        error: "Could not fetch classes."
      });
    }

    return res.json(data || []);
  } catch (error) {
    console.error("Classes GET error:", error);

    return res.status(500).json({
      error: "Could not fetch classes."
    });
  }
});

/**
 * POST /api/classes
 * Create a new class for the authenticated institution.
 */
router.post("/", requireAuth, async (req, res) => {
  try {
    const accountId = req.auth!.accountId;

    const name =
      typeof req.body?.name === "string"
        ? req.body.name.trim()
        : "";

    const description =
      typeof req.body?.description === "string"
        ? req.body.description.trim()
        : "";

    if (!accountId) {
      return res.status(401).json({
        error: "Institution account not found."
      });
    }

    if (!name) {
      return res.status(400).json({
        error: "Class name is required."
      });
    }

    if (name.length > 100) {
      return res.status(400).json({
        error: "Class name cannot exceed 100 characters."
      });
    }

    const { data, error } = await supabaseAdmin
      .from("classes")
      .insert({
        account_id: accountId,
        name,
        description: description || null,
        status: "active"
      })
      .select(
        "id, account_id, name, description, status, created_at, updated_at"
      )
      .single();

    if (error) {
      console.error("Create class failed:", error.message);

      if (error.code === "23505") {
        return res.status(409).json({
          error: "A class with this name already exists."
        });
      }

      return res.status(500).json({
        error: "Could not create class."
      });
    }

    return res.status(201).json(data);

  } catch (error) {
    console.error("Create class error:", error);

    return res.status(500).json({
      error: "Class creation failed."
    });
  }
});

export default router;
