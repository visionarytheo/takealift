// src/actions/admin.actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import type { ApprovalStatus } from "@/types/user.types";
import { auth } from "@/utils/auth";
import { getErrorMessage } from "@/utils/error-message";

const ADMIN_ROLES = new Set(["ADMIN", "SUPERADMIN"]);

async function requireAdmin() {
    const session = await auth();
    if (!session?.user?.id) {
        return { error: "Unauthorized" as const };
    }

    const rows = await sql<{ role: string }[]>`
        SELECT role FROM users WHERE id = ${session.user.id}::uuid LIMIT 1
    `;

    const role = rows[0]?.role;
    if (!role || !ADMIN_ROLES.has(role)) {
        return { error: "Forbidden: Admin access required." as const };
    }

    return { userId: session.user.id };
}

export async function updateUserApprovalAction(
    targetUserId: string,
    status: Extract<ApprovalStatus, "APPROVED" | "REJECTED">,
) {
    const guard = await requireAdmin();
    if ("error" in guard) {
        return { error: guard.error };
    }

    try {
        const updated = await sql<{ name: string | null; phone: string | null }[]>`
            UPDATE users
            SET approval_status = ${status}
            WHERE id = ${targetUserId}::uuid
            RETURNING name, phone
        `;

        const user = updated[0];
        if (!user) {
            return { error: "User not found." };
        }

        revalidatePath("/");
        revalidatePath("/dashboard/admin");

        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://takealift.vercel.app";
        const firstName = user.name?.trim().split(/\s+/)[0] || "there";
        const digits = user.phone?.replace(/\D/g, "") ?? "";

        let whatsappUrl: string | undefined;
        if (digits) {
            const message =
                status === "APPROVED"
                    ? `Hi ${firstName}, your TakeALift account has been approved! You can now request or offer rides at ${baseUrl}`
                    : `Hi ${firstName}, your TakeALift account application was not approved at this time.`;

            whatsappUrl = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
        }

        return {
            success: `User marked as ${status.toLowerCase()}.`,
            whatsappUrl,
        };
    } catch (error) {
        return { error: getErrorMessage(error) };
    }
}

export async function updateUserRoleAction(targetUserId: string, role: "RIDER" | "DRIVER") {
    const guard = await requireAdmin();
    if ("error" in guard) {
        return { error: guard.error };
    }

    try {
        await sql`
            UPDATE users
            SET role = ${role}
            WHERE id = ${targetUserId}::uuid
        `;

        revalidatePath("/");
        revalidatePath("/dashboard/admin");

        return { success: `Role updated to ${role}.` };
    } catch (error) {
        return { error: getErrorMessage(error) };
    }
}
