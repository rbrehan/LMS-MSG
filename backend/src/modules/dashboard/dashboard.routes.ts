import { Router } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import { dashboardSummary } from "./dashboard.controller";

const router = Router();

router.use(requireAuth);

router.get("/summary", dashboardSummary);

export default router;