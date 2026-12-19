
import { Router } from "express";
import { supabaseAdmin } from "../../config/supabase";
import { requireAuth } from "../../middleware/requireAuth";

const router = Router();

router.use(requireAuth);

const STAFF_ROLES = [
    "admin",
    "principal",
    "teacher",
    "accountant",
    "superadmin"
];

const ALLOWED_ROLES = [
    ...STAFF_ROLES,
    "student"
];

function canManageNotifications(role: string) {
    return STAFF_ROLES.includes(role);
}

function recipientFilter(role: string, userId: string) {
    const filters = [
        `target_user_id.eq.${userId}`,
        `and(target_user_id.is.null,target_role.eq.${role})`
    ];

    if (role !== "student") {
        filters.push(
            "and(target_user_id.is.null,target_role.eq.staff)"
        );
    }

    return filters.join(",");
}

// GET: only notifications addressed to this user or role.
router.get("/", async (req, res) => {
    try {
        const auth = req.auth!;

        const { data, error } = await supabaseAdmin
            .from("notifications")
            .select(`
        id,
        account_id,
        title,
        type,
        event_timestamp,
        target_role,
        target_user_id,
        body,
        route,
        created_at
      `)
            .eq("account_id", auth.accountId)
            .or(recipientFilter(auth.role, auth.userId))
            .order("created_at", { ascending: false })
            .limit(50);

        if (error) throw error;

        const ids = (data || []).map(row => row.id);

        let readIds = new Set<string>();

        if (ids.length) {
            const { data: reads, error: readError } = await supabaseAdmin
                .from("notification_reads")
                .select("notification_id")
                .eq("user_id", auth.userId)
                .in("notification_id", ids);

            if (readError) throw readError;

            readIds = new Set(
                (reads || []).map(row => row.notification_id)
            );
        }

        return res.json(
            (data || []).map(row => ({
                ...row,
                is_read: readIds.has(row.id),
                read: readIds.has(row.id)
            }))
        );
    } catch (error) {
        console.error("Notification fetch failed:", error);
        return res.status(500).json({
            error: "Could not load notifications."
        });
    }
});

// CREATE: staff can publish to a role or individual user.
router.post("/", async (req, res) => {
    try {
        const auth = req.auth!;

        if (!canManageNotifications(auth.role)) {
            return res.status(403).json({
                error: "You cannot create notifications."
            });
        }

        const title = String(req.body?.title || "").trim();
        const type = String(req.body?.type || "general");
        const targetRole = String(req.body?.target_role || "");
        const targetUserId = req.body?.target_user_id || null;

        if (!title || title.length > 200) {
            return res.status(400).json({
                error: "Enter a valid notification title."
            });
        }

        if (
            !ALLOWED_ROLES.includes(targetRole) &&
            targetRole !== "staff"
        ) {
            return res.status(400).json({
                error: "Select a valid notification recipient."
            });
        }

        if (targetUserId) {
            if (
                typeof targetUserId !== "string" ||
                !/^[0-9a-f-]{36}$/i.test(targetUserId)
            ) {
                return res.status(400).json({
                    error: "Invalid recipient."
                });
            }

            const { data: recipient, error: recipientError } =
                await supabaseAdmin
                    .from("profiles")
                    .select("id")
                    .eq("id", targetUserId)
                    .eq("account_id", auth.accountId)
                    .eq("is_active", true)
                    .maybeSingle();

            if (recipientError) throw recipientError;

            if (!recipient) {
                return res.status(404).json({
                    error: "Recipient not found in your institution."
                });
            }
        }

        const { data, error } = await supabaseAdmin
            .from("notifications")
            .insert({
                account_id: auth.accountId,
                title,
                type,
                body: String(req.body?.body || "").slice(0, 2000),
                route: String(req.body?.route || "").slice(0, 200),
                target_role: targetRole || null,
                target_user_id: targetUserId,
                created_by: auth.userId,
                event_timestamp: new Date().toISOString()
            })
            .select()
            .single();

        if (error) throw error;

        return res.status(201).json({
            ...data,
            is_read: false,
            read: false
        });
    } catch (error) {
        console.error("Notification creation failed:", error);
        return res.status(400).json({
            error: error instanceof Error
                ? error.message
                : "Could not create notification."
        });
    }
});

// Mark one notification as read for the current user.
router.post("/:id/read", async (req, res) => {
    try {
        const auth = req.auth!;
        const id = req.params.id;

        const { data: notification, error } = await supabaseAdmin
            .from("notifications")
            .select("id")
            .eq("id", id)
            .eq("account_id", auth.accountId)
            .or(recipientFilter(auth.role, auth.userId))
            .maybeSingle();

        if (error) throw error;

        if (!notification) {
            return res.status(404).json({
                error: "Notification not found."
            });
        }

        const { error: saveError } = await supabaseAdmin
            .from("notification_reads")
            .upsert({
                notification_id: id,
                user_id: auth.userId,
                read_at: new Date().toISOString()
            }, {
                onConflict: "notification_id,user_id"
            });

        if (saveError) throw saveError;

        return res.json({ success: true });
    } catch (error) {
        console.error("Mark notification read failed:", error);
        return res.status(500).json({
            error: "Could not update notification."
        });
    }
});

// Mark all currently visible notifications as read.
router.post("/read-all", async (req, res) => {
    try {
        const auth = req.auth!;

        const { data, error } = await supabaseAdmin
            .from("notifications")
            .select("id")
            .eq("account_id", auth.accountId)
            .or(recipientFilter(auth.role, auth.userId));

        if (error) throw error;

        const rows = (data || []).map(row => ({
            notification_id: row.id,
            user_id: auth.userId,
            read_at: new Date().toISOString()
        }));

        if (rows.length) {
            const { error: saveError } = await supabaseAdmin
                .from("notification_reads")
                .upsert(rows, {
                    onConflict: "notification_id,user_id"
                });

            if (saveError) throw saveError;
        }

        return res.json({
            success: true,
            updated: rows.length
        });
    } catch (error) {
        console.error("Mark all notifications failed:", error);
        return res.status(500).json({
            error: "Could not update notifications."
        });
    }
});

export default router;
