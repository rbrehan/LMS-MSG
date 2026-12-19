
import express from "express";
import cors from "cors";
import helmet from "helmet";

import { env } from "./config/env";
import { supabaseAdmin } from "./config/supabase";

import authRoutes from "./modules/auth.routes";
import studentRoutes from "./modules/students/students.routes";
import parentRoutes from "./modules/parents/parents.routes";
import classRoutes from "./modules/classes.routes";
import attendanceRoutes from "./modules/attendance.routes";
import subjectRoutes from "./modules/subjects/subjects.routes";
import staffRoutes from "./modules/staff/staff.routes";
import studentAuthRoutes from "./modules/student-auth/student-auth.routes";
import studentPortalRoutes from "./modules/student-portal/student-portal.routes";
import performanceRoutes from "./modules/performance/performance.routes";
import feesRoutes from "./modules/fees/fees.routes";
import notificationRoutes from "./modules/notifications/notifications.routes";
import expenseRoutes from "./modules/expenses.routes";
import profileRoutes from "./modules/profile/profile.routes";
import dashboardRoutes from "./modules/dashboard/dashboard.routes";

import timetableRoutes, {
  periodsRouter,
} from "./modules/timetable.routes";

const app = express();

app.disable("x-powered-by");

app.use(helmet());

app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  })
);

app.use(express.json({ limit: "8mb" }));

// Health check
app.get("/api/health", async (_req, res) => {
  const { error } = await supabaseAdmin
    .from("accounts")
    .select("id")
    .limit(1);

  if (error) {
    console.error("Supabase health check failed:", error.message);

    return res.status(503).json({
      ok: false,
      message: "Backend is running but database connection failed.",
    });
  }

  return res.json({
    ok: true,
    message: "Backend and Supabase connection are healthy.",
  });
});

// Existing modules
app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/parents", parentRoutes);
app.use("/api/classes", classRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/timetable", timetableRoutes);
app.use("/api/timetable_periods", periodsRouter);
app.use("/api/staff_users", staffRoutes);
app.use("/api/student-auth", studentAuthRoutes);
app.use("/api/student-portal", studentPortalRoutes);
app.use("/api/performance", performanceRoutes);
app.use("/api", feesRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/dashboard", dashboardRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({
    error: "API route not found.",
  });
});

// Global error handler
app.use((
  error: unknown,
  _req: express.Request,
  res: express.Response,
  _next: express.NextFunction
) => {
  console.error("Unhandled API error:", error);

  res.status(500).json({
    error: "Internal server error.",
  });
});

app.listen(env.PORT, () => {
  console.log(
    `Campus LMS API running at http://localhost:${env.PORT}`
  );
});
