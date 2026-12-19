









import { supabaseAdmin } from "../../config/supabase";

type ProvisionStudentInput = {
  accountId: string;
  studentId: string;
  password: string;
};

export async function provisionStudentLogin(
  input: ProvisionStudentInput
) {
  const { accountId, studentId, password } = input;

  if (!accountId || !studentId || !password) {
    throw new Error("Account, student and password are required.");
  }

  if (password.length < 8) {
    throw new Error("Password must contain at least 8 characters.");
  }

  const { data: student, error: studentError } =
    await supabaseAdmin
      .from("students")
      .select("id, account_id, name, email, status")
      .eq("id", studentId)
      .eq("account_id", accountId)
      .maybeSingle();

  if (studentError) throw studentError;

  if (!student) {
    throw new Error("Student does not belong to this institution.");
  }

  if (!student.email?.trim()) {
    throw new Error("Student email is required before login provisioning.");
  }

  if (String(student.status).toLowerCase() !== "active") {
    throw new Error("Inactive students cannot receive login access.");
  }

  const email = student.email.trim().toLowerCase();

  const { data: existingLink, error: linkError } =
    await supabaseAdmin
      .from("student_auth_links")
      .select("id")
      .eq("account_id", accountId)
      .eq("student_id", studentId)
      .maybeSingle();

  if (linkError) throw linkError;

  if (existingLink) {
    throw new Error("This student already has login access.");
  }

  const { data: authUser, error: authError } =
    await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        name: student.name,
        role: "student",
        account_id: accountId
      }
    });

  if (authError) throw authError;

  const authUserId = authUser.user.id;

  try {
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .insert({
        id: authUserId,
        account_id: accountId,
        full_name: student.name,
        email,
        role: "student",
        is_active: true
      });

    if (profileError) throw profileError;

    const { error: mappingError } = await supabaseAdmin
      .from("student_auth_links")
      .insert({
        account_id: accountId,
        student_id: studentId,
        auth_user_id: authUserId
      });

    if (mappingError) throw mappingError;

    return {
      studentId,
      authUserId,
      email,
      name: student.name,
      role: "student"
    };
  } catch (error) {
    // Roll back partially created account.
    await supabaseAdmin
      .from("profiles")
      .delete()
      .eq("id", authUserId);

    await supabaseAdmin.auth.admin.deleteUser(authUserId);

    throw error;
  }
}

export async function revokeStudentLogin(
  accountId: string,
  studentId: string
) {
  const { data: link, error } = await supabaseAdmin
    .from("student_auth_links")
    .select("auth_user_id")
    .eq("account_id", accountId)
    .eq("student_id", studentId)
    .maybeSingle();

  if (error) throw error;

  if (!link) {
    throw new Error("Student login does not exist.");
  }

  const { error: profileError } = await supabaseAdmin
    .from("profiles")
    .update({ is_active: false })
    .eq("id", link.auth_user_id)
    .eq("account_id", accountId);

  if (profileError) throw profileError;

  const { error: authError } =
    await supabaseAdmin.auth.admin.updateUserById(
      link.auth_user_id,
      { ban_duration: "876000h" }
    );

  if (authError) throw authError;

  return { success: true };
}

export async function reactivateStudentLogin(
  accountId: string,
  studentId: string
) {
  const { data: link, error } = await supabaseAdmin
    .from("student_auth_links")
    .select("auth_user_id")
    .eq("account_id", accountId)
    .eq("student_id", studentId)
    .maybeSingle();

  if (error) throw error;
  if (!link) throw new Error("Student login does not exist.");

  const { data: student, error: studentError } =
    await supabaseAdmin
      .from("students")
      .select("status")
      .eq("id", studentId)
      .eq("account_id", accountId)
      .single();

  if (studentError) throw studentError;

  if (String(student.status).toLowerCase() !== "active") {
    throw new Error("Reactivate the student record first.");
  }

  const { error: authError } =
    await supabaseAdmin.auth.admin.updateUserById(
      link.auth_user_id,
      { ban_duration: "none" }
    );

  if (authError) throw authError;

  const { error: profileError } = await supabaseAdmin
    .from("profiles")
    .update({ is_active: true })
    .eq("id", link.auth_user_id)
    .eq("account_id", accountId);

  if (profileError) throw profileError;

  return { success: true };
}
