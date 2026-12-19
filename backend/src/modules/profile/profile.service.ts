import { supabaseAdmin } from "../../config/supabase";
import type { AuthContext } from "../../middleware/requireAuth";

type ProfilePayload = {
  name?: string;
  phone?: string;
  department?: string;
  assigned_branch?: string;
  designation?: string;
};

export async function getMyProfile(auth: AuthContext) {
  const { data: profile, error } = await supabaseAdmin
    .from("profiles")
    .select("*")
    .eq("id", auth.userId)
    .eq("account_id", auth.accountId)
    .single();

  if (error || !profile) {
    throw new Error("Profile not found.");
  }

  const { data: staff, error: staffError } = await supabaseAdmin
    .from("staff_users")
    .select("*")
    .eq("account_id", auth.accountId)
    .eq("email", auth.email)
    .maybeSingle();

  if (staffError) {
    throw new Error(staffError.message);
  }

  return {
    id: auth.userId,
    account_id: auth.accountId,
    name: profile.full_name || staff?.name || auth.name,
    email: profile.email || auth.email,
    phone: staff?.phone || profile.phone || "",
    role: profile.role || auth.role,
    department: staff?.department || profile.department || "",
    assigned_branch:
      staff?.assigned_branch || profile.assigned_branch || "",
    designation: staff?.role || profile.designation || "",
    avatar: staff?.avatar || null,
    staff_id: staff?.id || null,
  };
}

export async function updateMyProfile(
  auth: AuthContext,
  payload: ProfilePayload
) {
  const name =
    typeof payload.name === "string"
      ? payload.name.trim()
      : undefined;

  const phone =
    typeof payload.phone === "string"
      ? payload.phone.trim()
      : undefined;

  const department =
    typeof payload.department === "string"
      ? payload.department.trim()
      : undefined;

  const assignedBranch =
    typeof payload.assigned_branch === "string"
      ? payload.assigned_branch.trim()
      : undefined;

  const designation =
    typeof payload.designation === "string"
      ? payload.designation.trim()
      : undefined;

  if (name !== undefined && !name) {
    throw new Error("Name cannot be empty.");
  }

  const { data: existing, error: lookupError } =
    await supabaseAdmin
      .from("profiles")
      .select("id, account_id, role")
      .eq("id", auth.userId)
      .eq("account_id", auth.accountId)
      .maybeSingle();

  if (lookupError || !existing) {
    throw new Error("Profile not found.");
  }

  const profileUpdate: Record<string, unknown> = {};

  if (name !== undefined) profileUpdate.full_name = name;
  if (phone !== undefined) profileUpdate.phone = phone;
  if (department !== undefined) {
    profileUpdate.department = department;
  }
  if (assignedBranch !== undefined) {
    profileUpdate.assigned_branch = assignedBranch;
  }
  if (designation !== undefined) {
    profileUpdate.designation = designation;
  }

  if (Object.keys(profileUpdate).length) {
    const { error } = await supabaseAdmin
      .from("profiles")
      .update(profileUpdate)
      .eq("id", auth.userId)
      .eq("account_id", auth.accountId);

    if (error) throw new Error(error.message);
  }

  // Synchronize the matching staff record.
  const { data: staff, error: staffLookupError } =
    await supabaseAdmin
      .from("staff_users")
      .select("id")
      .eq("account_id", auth.accountId)
      .eq("email", auth.email)
      .maybeSingle();

  if (staffLookupError) {
    throw new Error(staffLookupError.message);
  }

  if (staff) {
    const staffUpdate: Record<string, unknown> = {};

    if (name !== undefined) staffUpdate.name = name;
    if (phone !== undefined) staffUpdate.phone = phone;
    if (department !== undefined) {
      staffUpdate.department = department;
    }
    if (assignedBranch !== undefined) {
      staffUpdate.assigned_branch = assignedBranch;
    }

    if (Object.keys(staffUpdate).length) {
      const { error } = await supabaseAdmin
        .from("staff_users")
        .update(staffUpdate)
        .eq("id", staff.id)
        .eq("account_id", auth.accountId);

      if (error) throw new Error(error.message);
    }
  }

  return getMyProfile(auth);
}