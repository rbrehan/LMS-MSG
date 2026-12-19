import { Router, Request, Response } from "express";
import { requireAuth } from "../../middleware/requireAuth";

import {
  getStudentDashboard,
  getStudentProfile,
  getStudentAttendance,
  getStudentResults,
  getStudentSubmissions,
  getStudentAssignments,
  submitStudentAssignment,
  getStudentQuizzes,
  getStudentQuizQuestions,
  submitStudentQuiz,
  getStudentFees
} from "./student-portal.service";

const router = Router();

router.use(requireAuth);

async function execute(
  req: Request,
  res: Response,
  action: (
    userId: string,
    accountId: string
  ) => Promise<unknown>
) {
  try {
    const auth = req.auth;

    if (!auth?.userId || !auth?.accountId) {
      return res.status(401).json({
        error: "Authentication required."
      });
    }

    if (auth.role !== "student") {
      return res.status(403).json({
        error: "Student portal access only."
      });
    }

    const data = await action(auth.userId, auth.accountId);

    return res.json({ success: true, data });
  } catch (error) {
    console.error("STUDENT PORTAL ERROR:", error);
    console.error(
      "DETAIL:",
      error instanceof Error ? error.stack : error
    );

    const message =
      error instanceof Error
        ? error.message
        : (error as { message?: string } | null)?.message ||
          "Could not process student request.";

    return res.status(400).json({
      error: message
    });
  }
}

router.get("/dashboard", (req, res) =>
  execute(req, res, getStudentDashboard)
);

router.get("/profile", (req, res) =>
  execute(req, res, getStudentProfile)
);

router.get("/attendance", (req, res) =>
  execute(req, res, getStudentAttendance)
);

router.get("/results", (req, res) =>
  execute(req, res, getStudentResults)
);

router.get("/submissions", (req, res) =>
  execute(req, res, getStudentSubmissions)
);

router.get("/assignments", (req, res) =>
  execute(req, res, getStudentAssignments)
);

router.post("/assignments/:examId/submit", (req, res) =>
  execute(req, res, (userId, accountId) =>
    submitStudentAssignment(
      userId,
      accountId,
      req.params.examId,
      String(req.body?.fileName || ""),
      String(req.body?.base64 || "")
    )
  )
);

router.get("/quizzes", (req, res) =>
  execute(req, res, getStudentQuizzes)
);

router.get("/quizzes/:quizId/questions", (req, res) =>
  execute(req, res, (userId, accountId) =>
    getStudentQuizQuestions(userId, accountId, req.params.quizId)
  )
);

router.post("/quizzes/:quizId/submit", (req, res) =>
  execute(req, res, (userId, accountId) =>
    submitStudentQuiz(
      userId,
      accountId,
      req.params.quizId,
      req.body?.answers || {}
    )
  )
);

router.get("/fees", (req, res) =>
  execute(req, res, getStudentFees)
);

export default router;