
import type { Request, Response } from 'express';

import {
  listAttendance,
  createAttendance,
  updateAttendance,
  deleteAttendance,
} from './attendance.service';

interface AuthenticatedRequest extends Request {
  auth: NonNullable<Request['auth']>;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unexpected server error.';
}

function sendError(res: Response, error: unknown) {
  const message = getErrorMessage(error);

  if (message.includes('not found')) {
    return res.status(404).json({ error: message });
  }

  if (
    message.includes('already been marked') ||
    message.includes('duplicate')
  ) {
    return res.status(409).json({ error: message });
  }

  if (
    message.includes('required') ||
    message.includes('Invalid') ||
    message.includes('not allowed') ||
    message.includes('No valid')
  ) {
    return res.status(400).json({ error: message });
  }

  console.error('[Attendance API]', error);

  return res.status(500).json({
    error: 'Attendance operation failed.',
  });
}

export async function getAttendanceController(
  req: Request,
  res: Response,
) {
  try {
    const authReq = req as AuthenticatedRequest;

    const records = await listAttendance(authReq.auth.accountId);

    return res.status(200).json(records);
  } catch (error) {
    return sendError(res, error);
  }
}

export async function createAttendanceController(
  req: Request,
  res: Response,
) {
  try {
    const authReq = req as AuthenticatedRequest;

    const record = await createAttendance(
      authReq.auth.accountId,
      authReq.auth.userId,
      req.body,
    );

    return res.status(201).json(record);
  } catch (error) {
    return sendError(res, error);
  }
}

export async function updateAttendanceController(
  req: Request,
  res: Response,
) {
  try {
    const authReq = req as AuthenticatedRequest;

    const record = await updateAttendance(
      authReq.auth.accountId,
      String(req.params.id),
      req.body,
    );

    return res.status(200).json(record);
  } catch (error) {
    return sendError(res, error);
  }
}

export async function deleteAttendanceController(
  req: Request,
  res: Response,
) {
  try {
    const authReq = req as AuthenticatedRequest;

    const result = await deleteAttendance(
      authReq.auth.accountId,
      String(req.params.id),
    );

    return res.status(200).json({
      message: 'Attendance deleted successfully.',
      ...result,
    });
  } catch (error) {
    return sendError(res, error);
  }
}
