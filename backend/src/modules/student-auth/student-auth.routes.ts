import { Router, Request, Response } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import {
  provisionStudentLogin,
  revokeStudentLogin,
  reactivateStudentLogin
} from "./student-auth.service";

const router = Router();

router.use(requireAuth);

function getAccountId(req: Request): string {
  const auth = (req as any).auth;

  if (!auth?.accountId) {
    throw new Error("Authenticated institution is required.");
  }

  if (auth.role === "student") {
    throw new Error("Only staff can manage student login accounts.");
  }

  return auth.accountId;
}

function getStudentId(req: Request): string {
  const studentId = req.params.studentId;

  if (typeof studentId !== "string" || !studentId.trim()) {
    throw new Error("Valid student ID is required.");
  }

  return studentId;
}

// POST /api/student-auth/:studentId/provision
router.post("/:studentId/provision", async (req: Request, res: Response) => {
  try {
    const accountId = getAccountId(req);

    const result = await provisionStudentLogin({
      accountId,
      studentId: getStudentId(req),
      password: req.body.password
    });

    return res.status(201).json({
      success: true,
      message: "Student login created successfully.",
      data: result
    });
  } catch (error) {
    return res.status(400).json({
      error: error instanceof Error ? error.message : "Provisioning failed."
    });
  }
});

// POST /api/student-auth/:studentId/revoke
router.post("/:studentId/revoke", async (req: Request, res: Response) => {
  try {
    const result = await revokeStudentLogin(
      getAccountId(req),
      getStudentId(req)
    );

    return res.json(result);
  } catch (error) {
    return res.status(400).json({
      error: error instanceof Error ? error.message : "Revocation failed."
    });
  }
});

// POST /api/student-auth/:studentId/reactivate
router.post("/:studentId/reactivate", async (req: Request, res: Response) => {
  try {
    const result = await reactivateStudentLogin(
      getAccountId(req),
      getStudentId(req)
    );

    return res.json(result);
  } catch (error) {
    return res.status(400).json({
      error: error instanceof Error ? error.message : "Reactivation failed."
    });
  }
});

export default router;