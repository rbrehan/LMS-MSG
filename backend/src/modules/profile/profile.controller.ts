import type { Request, Response } from "express";
import * as profileService from "./profile.service";

export async function getMyProfile(
  req: Request,
  res: Response
) {
  try {
    const data = await profileService.getMyProfile(req.auth!);

    return res.json({
      success: true,
      data,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to load profile.";

    return res.status(500).json({ error: message });
  }
}

export async function updateMyProfile(
  req: Request,
  res: Response
) {
  try {
    const data = await profileService.updateMyProfile(
      req.auth!,
      req.body || {}
    );

    return res.json({
      success: true,
      message: "Profile updated successfully.",
      data,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to update profile.";

    const status = /not found/i.test(message)
      ? 404
      : /cannot be empty|invalid/i.test(message)
        ? 400
        : 500;

    return res.status(status).json({ error: message });
  }
}