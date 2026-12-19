
import type { Request, Response, NextFunction } from "express";
import { supabaseAuth, supabaseAdmin } from "../config/supabase";

export type AuthContext = {
  userId: string;
  accountId: string;
  email: string;
  name: string;
  role: string;
};

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const header = req.headers.authorization;
    const token = header?.startsWith("Bearer ")
      ? header.slice(7).trim()
      : "";

    if (!token) {
      return res.status(401).json({
        error: "Authentication required."
      });
    }

    const { data, error } =
      await supabaseAuth.auth.getUser(token);

    if (error || !data.user) {
      return res.status(401).json({
        error: "Invalid or expired session."
      });
    }

    const user = data.user;

    const { data: profile, error: profileError } =
      await supabaseAdmin
        .from("profiles")
        .select("id, account_id, full_name, email, role, is_active")
        .eq("id", user.id)
        .maybeSingle();

    if (profileError) {
      console.error("Profile lookup:", profileError.message);
      return res.status(500).json({
        error: "Could not verify profile."
      });
    }

    if (!profile || !profile.is_active || !profile.account_id) {
      return res.status(403).json({
        error: "Account is inactive or unavailable."
      });
    }

    req.auth = {
      userId: user.id,
      accountId: profile.account_id,
      email: profile.email || user.email || "",
      name: profile.full_name || user.email || "User",
      role: profile.role || "teacher"
    };

    return next();
  } catch (error) {
    console.error("Authentication error:", error);

    return res.status(500).json({
      error: "Authentication verification failed."
    });
  }
}

export function requireStaffManagement(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const role = req.auth?.role?.toLowerCase();

  if (!role || !["admin", "superadmin"].includes(role)) {
    return res.status(403).json({
      error: "You are not authorized to manage staff accounts."
    });
  }

  return next();
}
