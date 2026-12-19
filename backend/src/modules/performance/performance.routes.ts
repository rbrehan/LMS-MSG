import { Router, Request, Response } from "express";
import multer from "multer";
import { requireAuth } from "../../middleware/requireAuth";
import {
  listStaffPerformance,
  createAssignment,
  deleteAssignment,
  submitAssignment,
  gradeAssignmentSubmission,
  createQuiz,
  deleteQuiz,
  listStudentPerformance,
  startQuiz,
  submitQuiz,
  publishQuizAttempt,
} from "./performance.service";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

router.use(requireAuth);

function actor(req: Request) {
  if (!req.auth) throw new Error("Authentication required.");
  return req.auth;
}

function paramId(req: Request): string {
  const raw = req.params.id;
  const id = Array.isArray(raw) ? raw[0] : raw;
  if (!id || !id.trim()) {
    throw new Error("Invalid resource id.");
  }
  return id;
}

function parseTargetStudentIds(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === "string") {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error("target_student_ids must be an array.");
    }
    return parsed.map(String);
  }
  throw new Error("Invalid target_student_ids format.");
}

function sendError(res: Response, error: unknown) {
  console.error("PERFORMANCE ROUTE ERROR:", error);
  const message = error instanceof Error ? error.message : "Request failed.";
  const status = /access only|not authorized|not assigned|not currently|already|deadline|inactive|expired/i.test(message)
    ? 403
    : 400;
  return res.status(status).json({ error: message });
}

router.get("/staff", async (req, res) => {
  try {
    return res.json({ success: true, data: await listStaffPerformance(actor(req)) });
  } catch (error) {
    return sendError(res, error);
  }
});

router.post("/assignments", upload.single("file"), async (req, res) => {
  try {
    const input = {
      ...req.body,
      target_student_ids: parseTargetStudentIds(req.body.target_student_ids),
    };
    const data = await createAssignment(actor(req), input, req.file);
    return res.status(201).json({ success: true, data });
  } catch (error) {
    return sendError(res, error);
  }
});

router.delete("/assignments/:id", async (req, res) => {
  try {
    await deleteAssignment(actor(req), paramId(req));
    return res.status(204).send();
  } catch (error) {
    return sendError(res, error);
  }
});

router.post("/assignments/:id/grade", async (req, res) => {
  try {
    const data = await gradeAssignmentSubmission(
      actor(req),
      paramId(req),
      Number(req.body.marks),
      String(req.body.feedback || "")
    );
    return res.json({ success: true, data });
  } catch (error) {
    return sendError(res, error);
  }
});

router.post("/quizzes", async (req, res) => {
  try {
    const data = await createQuiz(actor(req), req.body);
    return res.status(201).json({ success: true, data });
  } catch (error) {
    return sendError(res, error);
  }
});

router.delete("/quizzes/:id", async (req, res) => {
  try {
    await deleteQuiz(actor(req), paramId(req));
    return res.status(204).send();
  } catch (error) {
    return sendError(res, error);
  }
});

router.post("/quiz-attempts/:id/publish", async (req, res) => {
  try {
    const data = await publishQuizAttempt(actor(req), paramId(req), String(req.body.feedback || ""));
    return res.json({ success: true, data });
  } catch (error) {
    return sendError(res, error);
  }
});

// Student endpoints. Student identity is always resolved from the authenticated token.
router.get("/student", async (req, res) => {
  try {
    const auth = actor(req);
    if (auth.role.toLowerCase() !== "student") {
      return res.status(403).json({ error: "Student access only." });
    }
    const data = await listStudentPerformance(auth.userId, auth.accountId);
    return res.json({ success: true, data });
  } catch (error) {
    return sendError(res, error);
  }
});

router.post("/student/assignments/:id/submit", upload.single("file"), async (req, res) => {
  try {
    const auth = actor(req);
    if (auth.role.toLowerCase() !== "student") {
      return res.status(403).json({ error: "Student access only." });
    }
    if (!req.file) return res.status(400).json({ error: "Choose a PDF file." });

    const data = await submitAssignment(
      auth.userId,
      auth.accountId,
      paramId(req),
      req.file
    );
    return res.status(201).json({ success: true, data });
  } catch (error) {
    return sendError(res, error);
  }
});

router.post("/student/quizzes/:id/start", async (req, res) => {
  try {
    const auth = actor(req);
    if (auth.role.toLowerCase() !== "student") {
      return res.status(403).json({ error: "Student access only." });
    }
    const data = await startQuiz(auth.userId, auth.accountId, paramId(req));
    return res.json({ success: true, data });
  } catch (error) {
    return sendError(res, error);
  }
});

router.post("/student/quizzes/:id/submit", async (req, res) => {
  try {
    const auth = actor(req);
    if (auth.role.toLowerCase() !== "student") {
      return res.status(403).json({ error: "Student access only." });
    }
    const data = await submitQuiz(
      auth.userId,
      auth.accountId,
      paramId(req),
      req.body.answers || {}
    );
    return res.json({ success: true, data });
  } catch (error) {
    return sendError(res, error);
  }
});

export default router;