
import { randomBytes } from "crypto";
import { supabaseAdmin } from "../../config/supabase";
import type { AuthContext } from "../../middleware/requireAuth";

const STAFF_ROLES = [
  "admin",
  "principal",
  "accountant",
  "teacher",
  "parent",
  "student"
];

const STAFF_SELECT =
  "id, account_id, name, email, role, phone, status, department, assigned_branch, avatar, last_login, permissions, created_at";

function validateRole(role: string) {
  if (!STAFF_ROLES.includes(role)) {
    throw new Error("Invalid staff role.");
  }
}

function validateStatus(status: string) {
  if (!["Active", "Suspended", "Pending"].includes(status)) {
    throw new Error("Invalid account status.");
  }
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function generatePassword() {
  return `Ap!${randomBytes(18).toString("base64url")}9`;
}

export async function listStaff(auth: AuthContext) {
  const { data, error } = await supabaseAdmin
    .from("staff_users")
    .select(STAFF_SELECT)
    .eq("account_id", auth.accountId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return data || [];
}

export async function createStaff(
  auth: AuthContext,
  input: any
) {
  const name = String(input.name || "").trim();
  const email = normalizeEmail(String(input.email || ""));
  const role = String(input.role || "teacher");

  if (!name || !email || !email.includes("@")) {
    throw new Error("Valid name and email are required.");
  }

  validateRole(role);

  const { data: existing } = await supabaseAdmin
    .from("staff_users")
    .select("id")
    .eq("account_id", auth.accountId)
    .eq("email", email)
    .maybeSingle();

  if (existing) {
    throw new Error("A staff account with this email already exists.");
  }

  const password =
    typeof input.password === "string" && input.password.length >= 12
      ? input.password
      : generatePassword();

  const { data: created, error: authError } =
    await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        name,
        role,
        account_id: auth.accountId
      }
    });

  if (authError || !created.user) {
    throw new Error(authError?.message || "Could not create authentication account.");
  }

  const userId = created.user.id;

  try {
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .insert({
        id: userId,
        account_id: auth.accountId,
        full_name: name,
        email,
        role,
        is_active: true
      });

    if (profileError) throw new Error(profileError.message);

    const { data: staff, error: staffError } = await supabaseAdmin
      .from("staff_users")
      .insert({
        id: userId,
        account_id: auth.accountId,
        name,
        email,
        role,
        phone: input.phone || null,
        department: input.department || null,
        assigned_branch: input.assigned_branch || null,
        status: "Active",
        permissions: []
      })
      .select(STAFF_SELECT)
      .single();

    if (staffError) throw new Error(staffError.message);

    return {
      staff,
      temporaryPassword: password
    };
  } catch (error) {
    // Compensate for a partially completed account creation.
    await supabaseAdmin.auth.admin.deleteUser(userId);
    throw error;
  }
}

export async function updateStaff(
  auth: AuthContext,
  id: string,
  input: any
) {
  const { data: existing, error: lookupError } =
    await supabaseAdmin
      .from("staff_users")
      .select("id, email")
      .eq("id", id)
      .eq("account_id", auth.accountId)
      .maybeSingle();

  if (lookupError) throw new Error(lookupError.message);
  if (!existing) throw new Error("Staff account not found.");

  const updates: Record<string, any> = {};

  if (input.name !== undefined) {
    updates.name = String(input.name).trim();
    if (!updates.name) throw new Error("Name cannot be empty.");
  }

  if (input.email !== undefined) {
    updates.email = normalizeEmail(String(input.email));
    if (!updates.email.includes("@")) {
      throw new Error("Invalid email address.");
    }
  }

  if (input.role !== undefined) {
    validateRole(input.role);
    updates.role = input.role;
  }

  for (const field of [
    "phone",
    "department",
    "assigned_branch",
    "avatar"
  ]) {
    if (input[field] !== undefined) {
      updates[field] = input[field] || null;
    }
  }

  if (input.status !== undefined) {
    validateStatus(input.status);
    updates.status = input.status;
  }

  if (input.permissions !== undefined) {
    if (!Array.isArray(input.permissions)) {
      throw new Error("Permissions must be an array.");
    }
    updates.permissions = input.permissions;
  }

  if (updates.email && updates.email !== existing.email) {
    throw new Error(
      "Email changes require a separate Supabase Auth email-update workflow."
    );
  }

  const profileUpdates: Record<string, any> = {};

  if (updates.name !== undefined) {
    profileUpdates.full_name = updates.name;
  }

  if (updates.role !== undefined) {
    profileUpdates.role = updates.role;
  }

  if (updates.status !== undefined) {
    profileUpdates.is_active = updates.status === "Active";
  }

  if (Object.keys(profileUpdates).length) {
    const { error } = await supabaseAdmin
      .from("profiles")
      .update(profileUpdates)
      .eq("id", id)
      .eq("account_id", auth.accountId);

    if (error) throw new Error(error.message);
  }

  const { data, error } = await supabaseAdmin
    .from("staff_users")
    .update(updates)
    .eq("id", id)
    .eq("account_id", auth.accountId)
    .select(STAFF_SELECT)
    .single();

  if (error) throw new Error(error.message);

  return data;
}

export async function deleteStaff(
  auth: AuthContext,
  id: string
) {
  if (id === auth.userId) {
    throw new Error("You cannot delete your own account.");
  }

  const { data: staff, error: lookupError } =
    await supabaseAdmin
      .from("staff_users")
      .select("id")
      .eq("id", id)
      .eq("account_id", auth.accountId)
      .maybeSingle();

  if (lookupError) throw new Error(lookupError.message);
  if (!staff) throw new Error("Staff account not found.");

  // Remove the directory record first.
  const { error: deleteError } = await supabaseAdmin
    .from("staff_users")
    .delete()
    .eq("id", id)
    .eq("account_id", auth.accountId);

  if (deleteError) throw new Error(deleteError.message);

  // Supabase Auth user deletion removes its linked profile
  // when the profiles.id foreign key has ON DELETE CASCADE.
  const { error: authDeleteError } =
    await supabaseAdmin.auth.admin.deleteUser(id);

  if (authDeleteError) {
    console.error("Auth deletion failed:", authDeleteError.message);

    // Prevent the orphaned Auth user from logging in.
    await supabaseAdmin
      .from("profiles")
      .update({ is_active: false })
      .eq("id", id)
      .eq("account_id", auth.accountId);

    throw new Error(
      "Staff directory entry removed, but authentication cleanup failed. Contact the administrator."
    );
  }

  return { success: true };
}

export async function resetStaffPassword(
  auth: AuthContext,
  email: string
) {
  const normalizedEmail = normalizeEmail(email);

  const { data: staff, error } = await supabaseAdmin
    .from("staff_users")
    .select("id")
    .eq("account_id", auth.accountId)
    .eq("email", normalizedEmail)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!staff) throw new Error("Staff account not found.");

  const { data, error: recoveryError } =
    await supabaseAdmin.auth.admin.generateLink({
      type: "recovery",
      email: normalizedEmail
    });

  if (recoveryError) throw new Error(recoveryError.message);

  return {
    ok: true as const,
    recoveryLink: data.properties?.action_link || null
  };
}
