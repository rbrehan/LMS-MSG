import type { Request, Response } from "express";
import { getDashboardSummary } from "./dashboard.service";

export async function dashboardSummary(
  req: Request,
  res: Response
) {
  try {
    const data = await getDashboardSummary(req.auth!);

    return res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Dashboard summary error:", error);

    return res.status(500).json({
      error: "Unable to load dashboard statistics.",
    });
  }
}