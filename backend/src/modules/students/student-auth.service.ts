
import { randomBytes } from "crypto";
import { supabaseAdmin } from "../../config/supabase";
import type { AuthContext } from "../../middleware/requireAuth";

function generateTemporaryPassword(): string {
  return `St@${randomBytes(18).toString("base64url")}9`;
}

export async function provisionStudentLogin(
  auth: AuthContext,
  studentId: string
) {
  const { data: student, error: studentError } = await supabaseAdmin
    .from("students")
    .select("id, account_id, name, email, status")
    .eq("id", studentId)
    .eq("account_id", auth.accountId)
    .maybeSingle();

  if (studentError) throw new Error(studentError.message);
  if (!student) throw new Error("Student not found in your institution.");

  if (String(student.status).toLowerCase() !== "active") {
    throw new Error("Only active students can receive login access.");
  }

  const email = String(student.email || "").trim().toLowerCase();

  if (!email) {
    throw new Error("Add an email address to the student record first.");
  }

  const { data: existingLink, error: linkError } = await supabaseAdmin
    .from("student_auth_links")
    .select("id")
    .eq("student_id", student.id)
    .maybeSingle();

  if (linkError) throw new Error(linkError.message);
  if (existingLink) {
    throw new Error("This student already has a login account.");
  }

  const { data: existingProfile, error: existingProfileError } =
    await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("email", email)
      .maybeSingle();

  if (existingProfileError) {
    throw new Error(existingProfileError.message);
  }

  if (existingProfile) {
    throw new Error(
      "This email is already associated with another LMS profile."
    );
  }

  const temporaryPassword = generateTemporaryPassword();

  const { data: created, error: createError } =
    await supabaseAdmin.auth.admin.createUser({
      email,
      password: temporaryPassword,
      email_confirm: true,
      user_metadata: {
        name: student.name,
        role: "student",
        student_id: student.id,
        account_id: student.account_id
      }
    });

  if (createError || !created.user) {
    throw new Error(
      createError?.message || "Could not create student authentication."
    );
  }

  const authUserId = created.user.id;

  try {
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .insert({
        id: authUserId,
        account_id: student.account_id,
        full_name: student.name,
        email,
        role: "student",
        is_active: true
      });

    if (profileError) throw new Error(profileError.message);

    const { error: mappingError } = await supabaseAdmin
      .from("student_auth_links")
      .insert({
        account_id: student.account_id,
        student_id: student.id,
        auth_user_id: authUserId
      });

    if (mappingError) throw new Error(mappingError.message);

    return {
      success: true,
      studentId: student.id,
      email,
      temporaryPassword
    };
  } catch (error) {
    // Compensate for failed database provisioning.
    await supabaseAdmin
      .from("profiles")
      .delete()
      .eq("id", authUserId);

    await supabaseAdmin.auth.admin.deleteUser(authUserId);

    throw error;
  }
}
