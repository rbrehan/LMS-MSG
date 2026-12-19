import { Router } from "express";
import { supabaseAuth, supabaseAdmin } from "../config/supabase";
import {
  requireAuth,
  requireStaffManagement
} from "../middleware/requireAuth";
import { provisionStudentLogin } from "./students/student-auth.service";

const router = Router();

router.post("/signin", async (req, res) => {
  try {
    const email = typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
    const password = typeof req.body?.password === "string"
      ? req.body.password
      : "";

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const { data, error } = await supabaseAuth.auth.signInWithPassword({
      email,
      password
    });

    if (error || !data.user || !data.session) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("id, account_id, full_name, email, role, is_active")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Sign-in profile lookup failed:", profileError.message);
      return res.status(500).json({ error: "Could not load user profile." });
    }

    if (!profile || !profile.is_active || !profile.account_id) {
      return res.status(403).json({
        error: "Your account profile is inactive or not configured. Contact your administrator."
      });
    }

    if (profile.role === "student") {
  const { data: link, error: linkError } = await supabaseAdmin
    .from("student_auth_links")
    .select("student_id")
    .eq("auth_user_id", data.user.id)
    .eq("account_id", profile.account_id)
    .maybeSingle();

  if (linkError) {
    console.error("Student mapping lookup failed:", linkError.message);
    return res.status(500).json({
      error: "Could not verify student account."
    });
  }

  if (!link) {
    return res.status(403).json({
      error: "Student account is not linked to an existing student record."
    });
  }

  const { data: student, error: studentError } = await supabaseAdmin
    .from("students")
    .select("id, status")
    .eq("id", link.student_id)
    .eq("account_id", profile.account_id)
    .maybeSingle();

  if (studentError) {
    return res.status(500).json({
      error: "Could not verify student status."
    });
  }

  if (!student || String(student.status).toLowerCase() !== "active") {
    return res.status(403).json({
      error: "Student account is inactive."
    });
  }
}

    return res.json({
      session: { access_token: data.session.access_token },
      user: {
        id: data.user.id,
        email: data.user.email,
        user_metadata: data.user.user_metadata
      },
      profile: {
        id: profile.id,
        name: profile.full_name || data.user.email || "Administrator",
        email: profile.email || data.user.email || "",
        role: profile.role || "admin"
      }
    });
  } catch (error) {
    console.error("Sign-in error:", error);
    return res.status(500).json({ error: "Sign-in failed." });
  }
});

router.get("/me", requireAuth, async (req, res) => {
  return res.json({
    user: {
      id: req.auth!.userId,
      email: req.auth!.email
    },
    profile: {
      id: req.auth!.userId,
      name: req.auth!.name,
      email: req.auth!.email,
      role: req.auth!.role
    }
  });
});

router.post("/signout", (_req, res) => {
  // Access tokens are stateless on this API. The client clears its token.
  return res.json({ message: "Signed out." });
});

import {
  createStaff,
  resetStaffPassword
} from "./staff/staff.service";

router.post(
  "/invite",
  requireAuth,
  requireStaffManagement,
  async (req, res) => {
    try {
      const result = await createStaff(req.auth!, req.body || {});
      return res.status(201).json(result);
    } catch (error) {
      return res.status(400).json({
        error: error instanceof Error
          ? error.message
          : "Staff invitation failed."
      });
    }
  }
);

router.post(
  "/reset-password",
  requireAuth,
  requireStaffManagement,
  async (req, res) => {
    try {
      const result = await resetStaffPassword(
        req.auth!,
        String(req.body?.email || "")
      );

      return res.json(result);
    } catch (error) {
      return res.status(400).json({
        error: error instanceof Error
          ? error.message
          : "Password reset failed."
      });
    }
  }
);


router.post(
  "/students/:studentId/provision-login",
  requireAuth,
  requireStaffManagement,
  async (req, res) => {
    try {
      const result = await provisionStudentLogin(
        req.auth!,
        String(req.params.studentId)
      );

      return res.status(201).json(result);
    } catch (error) {
      console.error("Student provisioning failed:", error);

      return res.status(400).json({
        error: error instanceof Error
          ? error.message
          : "Student login provisioning failed."
      });
    }
  }
);

export default router;
