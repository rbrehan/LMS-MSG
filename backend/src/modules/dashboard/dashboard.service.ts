import { supabaseAdmin } from "../../config/supabase";
import type { AuthContext } from "../../middleware/requireAuth";

const STAFF_ROLES = [
  "admin",
  "principal",
  "accountant",
  "teacher",
];

export async function getDashboardSummary(auth: AuthContext) {
  const { data: staff, error } = await supabaseAdmin
    .from("staff_users")
    .select("id, role, status")
    .eq("account_id", auth.accountId);

  if (error) {
    throw new Error(error.message);
  }

  const counts = {
    total: 0,
    admin: 0,
    principal: 0,
    accountant: 0,
    teacher: 0,
  };

  for (const member of staff || []) {
    const role = String(member.role || "")
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, "_");

    if (!STAFF_ROLES.includes(role)) continue;

    // Do not count inactive staff.
    if (
      member.status &&
      !["active", "enabled"].includes(
        String(member.status).toLowerCase()
      )
    ) {
      continue;
    }

    counts.total++;

    if (role === "admin") counts.admin++;
    if (role === "principal") counts.principal++;
    if (role === "accountant") counts.accountant++;
    if (role === "teacher") counts.teacher++;
  }

  return {
    staff: counts,
    totalStaff: counts.total,
  };
}