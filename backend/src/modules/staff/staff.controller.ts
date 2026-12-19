import type { Request, Response } from "express";
import * as staffService from "./staff.service";

function errorResponse(error: unknown, res: Response) {
  const message =
    error instanceof Error ? error.message : "Unexpected server error.";

  const status =
    /not found/i.test(message) ? 404 :
    /already exists|invalid|cannot|must|email changes/i.test(message) ? 400 :
    500;

  return res.status(status).json({ error: message });
}

export async function getStaff(req: Request, res: Response) {
  try {
    return res.json(await staffService.listStaff(req.auth!));
  } catch (error) {
    return errorResponse(error, res);
  }
}

export async function postStaff(req: Request, res: Response) {
  try {
    const result = await staffService.createStaff(req.auth!, req.body || {});
    return res.status(201).json(result);
  } catch (error) {
    return errorResponse(error, res);
  }
}

export async function putStaff(req: Request<{ id: string }>, res: Response) {
  try {
    const result = await staffService.updateStaff(
      req.auth!,
      req.params.id,
      req.body || {}
    );

    return res.json(result);
  } catch (error) {
    return errorResponse(error, res);
  }
}

export async function removeStaff(req: Request<{ id: string }>, res: Response) {
  try {
    return res.json(
      await staffService.deleteStaff(req.auth!, req.params.id)
    );
  } catch (error) {
    return errorResponse(error, res);
  }
}

export async function passwordReset(req: Request, res: Response) {
  try {
    const email = req.body?.email;

    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({
        error: "Email is required."
      });
    }

    return res.json(
      await staffService.resetStaffPassword(req.auth!, email)
    );
  } catch (error) {
    return errorResponse(error, res);
  }
}
