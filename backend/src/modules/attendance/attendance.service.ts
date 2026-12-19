import { supabaseAdmin } from "../../config/supabase";

export type AttendanceStatus =
  | "present"
  | "absent"
  | "late"
  | "half_day"
  | "leave";

export interface AttendanceInput {
  student_id: string;
  attendance_date: string;
  status: string;
  remarks?: string | null;
}

const ALLOWED_STATUSES: AttendanceStatus[] = [
  "present",
  "absent",
  "late",
  "half_day",
  "leave",
];

function normalizeStatus(value: unknown): AttendanceStatus {
  if (typeof value !== "string") {
    throw new Error("Invalid attendance status.");
  }

  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  if (!ALLOWED_STATUSES.includes(normalized as AttendanceStatus)) {
    throw new Error("Invalid attendance status.");
  }

  return normalized as AttendanceStatus;
}

function validateAttendance(input: AttendanceInput): AttendanceStatus {
  if (
    typeof input.student_id !== "string" ||
    !input.student_id.trim()
  ) {
    throw new Error("Student ID is required.");
  }

  if (
    typeof input.attendance_date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(input.attendance_date)
  ) {
    throw new Error("A valid attendance date is required.");
  }

  const parsedDate = new Date(
    `${input.attendance_date}T00:00:00.000Z`,
  );

  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== input.attendance_date
  ) {
    throw new Error("Invalid attendance date.");
  }

  return normalizeStatus(input.status);
}

export async function listAttendance(accountId: string) {
  const { data, error } = await supabaseAdmin
    .from("attendance")
    .select("*")
    .eq("account_id", accountId)
    .order("attendance_date", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return data ?? [];
}

export async function createAttendance(
  accountId: string,
  userId: string,
  input: AttendanceInput,
) {
  const status = validateAttendance(input);

  // A student can only receive attendance within their own account.
  const { data: student, error: studentError } = await supabaseAdmin
    .from("students")
    .select("id")
    .eq("id", input.student_id)
    .eq("account_id", accountId)
    .maybeSingle();

  if (studentError) {
    throw new Error(studentError.message);
  }

  if (!student) {
    throw new Error("Student not found in this account.");
  }

  const { data, error } = await supabaseAdmin
    .from("attendance")
    .insert({
      account_id: accountId,
      student_id: input.student_id,
      attendance_date: input.attendance_date,
      status,
      remarks:
        typeof input.remarks === "string"
          ? input.remarks.trim() || null
          : null,
      marked_by: userId,
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error(
        "Attendance has already been marked for this student on this date.",
      );
    }

    throw new Error(error.message);
  }

  return data;
}

export async function updateAttendance(
  accountId: string,
  id: string,
  input: Partial<AttendanceInput>,
) {
  const payload: Record<string, unknown> = {};

  if (input.student_id !== undefined) {
    throw new Error(
      "Changing the student of an attendance record is not allowed.",
    );
  }

  if (input.attendance_date !== undefined) {
    throw new Error(
      "Changing the date of an attendance record is not allowed.",
    );
  }

  if (input.status !== undefined) {
    payload.status = normalizeStatus(input.status);
  }

  if (input.remarks !== undefined) {
    payload.remarks =
      typeof input.remarks === "string"
        ? input.remarks.trim() || null
        : null;
  }

  if (Object.keys(payload).length === 0) {
    throw new Error("No valid attendance fields provided.");
  }

  payload.updated_at = new Date().toISOString();

  const { data, error } = await supabaseAdmin
    .from("attendance")
    .update(payload)
    .eq("id", id)
    .eq("account_id", accountId)
    .select("*")
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    throw new Error("Attendance record not found.");
  }

  return data;
}

export async function deleteAttendance(
  accountId: string,
  id: string,
) {
  const { data, error } = await supabaseAdmin
    .from("attendance")
    .delete()
    .eq("id", id)
    .eq("account_id", accountId)
    .select("id")
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    throw new Error("Attendance record not found.");
  }

  return { id: data.id };
}
