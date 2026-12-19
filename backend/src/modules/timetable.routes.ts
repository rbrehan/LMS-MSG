
import { Router, Request, Response } from "express";
import { supabaseAdmin } from "../config/supabase";
import { requireAuth } from "../middleware/requireAuth";

const timetableRouter = Router();
const periodsRouter = Router();

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

type TimetablePayload = {
  class_id?: string | null;
  subject_id?: string | null;
  teacher_id?: string | null;
  day_of_week?: string;
  period_index?: number;
  start_time?: string | null;
  end_time?: string | null;
  room?: string | null;
};

type PeriodPayload = {
  class_id?: string | null;
  class_name?: string | null;
  periods?: unknown[];
};

function errorResponse(
  res: Response,
  message: string,
  status = 400
) {
  return res.status(status).json({ error: message });
}

function getAccountId(req: Request) {
  return req.auth!.accountId;
}

function validTime(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(value);
}

async function ownedRecordExists(
  table: "classes" | "subjects",
  id: string,
  accountId: string
) {
  const { data, error } = await supabaseAdmin
    .from(table)
    .select("id")
    .eq("id", id)
    .eq("account_id", accountId)
    .maybeSingle();

  return !error && Boolean(data);
}

async function validateReferences(
  payload: TimetablePayload,
  account: string
): Promise<string | null> {
  if (
    payload.class_id &&
    !(await ownedRecordExists("classes", payload.class_id, account))
  ) {
    return "Class does not exist in this account.";
  }

  if (
    payload.subject_id &&
    !(await ownedRecordExists("subjects", payload.subject_id, account))
  ) {
    return "Subject does not exist in this account.";
  }

  return null;
}

function validateEntry(payload: TimetablePayload) {
  if (!payload.day_of_week || !DAYS.includes(payload.day_of_week)) {
    return "Invalid day_of_week.";
  }

  if (
    !Number.isInteger(payload.period_index) ||
    payload.period_index! < 0
  ) {
    return "period_index must be a non-negative integer.";
  }

  for (const field of ["start_time", "end_time"] as const) {
    const value = payload[field];

    if (
      value !== undefined &&
      value !== null &&
      (typeof value !== "string" || !validTime(value))
    ) {
      return `Invalid ${field}.`;
    }
  }

  return null;
}

function entryFields(payload: TimetablePayload) {
  return {
    class_id: payload.class_id || null,
    subject_id: payload.subject_id || null,
    teacher_id: payload.teacher_id || null,
    day_of_week: payload.day_of_week,
    period_index: payload.period_index,
    start_time: payload.start_time || null,
    end_time: payload.end_time || null,
    room: payload.room || null,
    updated_at: new Date().toISOString(),
  };
}

// All endpoints require authentication.
timetableRouter.use(requireAuth);
periodsRouter.use(requireAuth);

// =====================================================
// TIMETABLE
// =====================================================

// GET /api/timetable
timetableRouter.get("/", async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("timetable")
      .select("*")
      .eq("account_id", getAccountId(req))
      .order("day_of_week")
      .order("period_index");

    if (error) {
      console.error(error);
      return errorResponse(res, "Could not fetch timetable.", 500);
    }

    return res.json(data ?? []);
  } catch (error) {
    console.error(error);
    return errorResponse(res, "Internal server error.", 500);
  }
});

// POST /api/timetable
timetableRouter.post("/", async (req, res) => {
  try {
    const payload = req.body as TimetablePayload;

    const validation = validateEntry(payload);
    if (validation) return errorResponse(res, validation);

    const referenceError = await validateReferences(
      payload,
      getAccountId(req)
    );

    if (referenceError) {
      return errorResponse(res, referenceError);
    }

    const { data, error } = await supabaseAdmin
      .from("timetable")
      .insert({
        ...entryFields(payload),
        account_id: getAccountId(req),
      })
      .select("*")
      .single();

    if (error) {
      console.error(error);
      return errorResponse(res, "Could not create timetable entry.", 500);
    }

    return res.status(201).json(data);
  } catch (error) {
    console.error(error);
    return errorResponse(res, "Internal server error.", 500);
  }
});

// PUT /api/timetable/:id
timetableRouter.put("/:id", async (req, res) => {
  try {
    const payload = req.body as TimetablePayload;

    const validation = validateEntry(payload);
    if (validation) return errorResponse(res, validation);

    const referenceError = await validateReferences(
      payload,
      getAccountId(req)
    );

    if (referenceError) {
      return errorResponse(res, referenceError);
    }

    const { data, error } = await supabaseAdmin
      .from("timetable")
      .update(entryFields(payload))
      .eq("id", req.params.id)
      .eq("account_id", getAccountId(req))
      .select("*")
      .maybeSingle();

    if (error) {
      console.error(error);
      return errorResponse(res, "Could not update timetable entry.", 500);
    }

    if (!data) {
      return errorResponse(res, "Timetable entry not found.", 404);
    }

    return res.json(data);
  } catch (error) {
    console.error(error);
    return errorResponse(res, "Internal server error.", 500);
  }
});

// DELETE /api/timetable/:id
timetableRouter.delete("/:id", async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("timetable")
      .delete()
      .eq("id", req.params.id)
      .eq("account_id", getAccountId(req))
      .select("id")
      .maybeSingle();

    if (error) {
      console.error(error);
      return errorResponse(res, "Could not delete timetable entry.", 500);
    }

    if (!data) {
      return errorResponse(res, "Timetable entry not found.", 404);
    }

    return res.status(204).send();
  } catch (error) {
    console.error(error);
    return errorResponse(res, "Internal server error.", 500);
  }
});

// =====================================================
// TIMETABLE PERIOD CONFIGURATIONS
// =====================================================

// GET /api/timetable_periods
periodsRouter.get("/", async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("timetable_periods")
      .select("*")
      .eq("account_id", getAccountId(req))
      .order("created_at");

    if (error) {
      console.error(error);
      return errorResponse(
        res,
        "Could not fetch period configurations.",
        500
      );
    }

    return res.json(data ?? []);
  } catch (error) {
    console.error(error);
    return errorResponse(res, "Internal server error.", 500);
  }
});

// POST /api/timetable_periods
periodsRouter.post("/", async (req, res) => {
  try {
    const payload = req.body as PeriodPayload;

    if (!Array.isArray(payload.periods)) {
      return errorResponse(res, "periods must be an array.");
    }

    if (
      payload.class_id &&
      !(await ownedRecordExists(
        "classes",
        payload.class_id,
        getAccountId(req)
      ))
    ) {
      return errorResponse(res, "Invalid class for this account.");
    }

    const { data, error } = await supabaseAdmin
      .from("timetable_periods")
      .insert({
        account_id: getAccountId(req),
        class_id: payload.class_id || null,
        class_name: payload.class_name || null,
        periods: payload.periods,
        updated_at: new Date().toISOString(),
      })
      .select("*")
      .single();

    if (error) {
      console.error(error);
      return errorResponse(
        res,
        "Could not create period configuration.",
        500
      );
    }

    return res.status(201).json(data);
  } catch (error) {
    console.error(error);
    return errorResponse(res, "Internal server error.", 500);
  }
});

// PUT /api/timetable_periods/:id
periodsRouter.put("/:id", async (req, res) => {
  try {
    const payload = req.body as PeriodPayload;

    if (!Array.isArray(payload.periods)) {
      return errorResponse(res, "periods must be an array.");
    }

    if (
      payload.class_id &&
      !(await ownedRecordExists(
        "classes",
        payload.class_id,
        getAccountId(req)
      ))
    ) {
      return errorResponse(res, "Invalid class for this account.");
    }

    const { data, error } = await supabaseAdmin
      .from("timetable_periods")
      .update({
        class_id: payload.class_id || null,
        class_name: payload.class_name || null,
        periods: payload.periods,
        updated_at: new Date().toISOString(),
      })
      .eq("id", req.params.id)
      .eq("account_id", getAccountId(req))
      .select("*")
      .maybeSingle();

    if (error) {
      console.error(error);
      return errorResponse(
        res,
        "Could not update period configuration.",
        500
      );
    }

    if (!data) {
      return errorResponse(res, "Period configuration not found.", 404);
    }

    return res.json(data);
  } catch (error) {
    console.error(error);
    return errorResponse(res, "Internal server error.", 500);
  }
});

// DELETE /api/timetable_periods/:id
periodsRouter.delete("/:id", async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("timetable_periods")
      .delete()
      .eq("id", req.params.id)
      .eq("account_id", getAccountId(req))
      .select("id")
      .maybeSingle();

    if (error) {
      console.error(error);
      return errorResponse(
        res,
        "Could not delete period configuration.",
        500
      );
    }

    if (!data) {
      return errorResponse(res, "Period configuration not found.", 404);
    }

    return res.status(204).send();
  } catch (error) {
    console.error(error);
    return errorResponse(res, "Internal server error.", 500);
  }
});

export { periodsRouter };
export default timetableRouter;
