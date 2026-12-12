//src/queries/user.queries.ts
import { randomBytes } from "node:crypto";
import { sql } from "@/lib/db";
import type { ApprovalStatus, DbUser, UserRole } from "@/types/user.types";

export async function hasSavedPhoneByUserId(userId: string): Promise<boolean> {
    const user = await getUserApprovalById(userId);
    return Boolean(user?.phone && user.phone.trim().length > 0);
}

function generateUserCode(): string {
    const token = randomBytes(3).toString("hex").toUpperCase(); // e.g. "A9F4C2"
    return `TL-${token}`;
}

export async function upsertUserInPostgres({
    email,
    name,
    image,
}: {
    email: string;
    name: string | null;
    image: string | null;
}): Promise<DbUser | undefined> {
    const normalizedEmail = email.trim().toLowerCase();

    // Retry once in the rare event a generated user_code collides with an existing row
    for (let attempt = 0; attempt < 2; attempt++) {
        const userCode = generateUserCode();

        try {
            const result = await sql<DbUser[]>`
        INSERT INTO users (user_code, email, name, image)
        VALUES (${userCode}, ${normalizedEmail}, ${name}, ${image})
        ON CONFLICT (email)
        DO UPDATE SET
          name = COALESCE(EXCLUDED.name, users.name),
          image = COALESCE(EXCLUDED.image, users.image),
          last_login_at = NOW()
          RETURNING id, user_code, email, name, image, phone, role, approval_status, invited_by;
      `;

            return result[0];
        } catch (error: unknown) {
            const pgCode =
                typeof error === "object" && error !== null && "code" in error
                    ? String((error as { code?: unknown }).code)
                    : undefined;

            // 23505 = unique_violation (only retry if user_code collided)
            if (pgCode === "23505" && attempt === 0) {
                continue;
            }

            throw error;
        }
    }

    return undefined;
}

export interface UserApprovalRecord {
    id: string;
    phone: string | null;
    approval_status: ApprovalStatus;
}

// Append / update in src/queries/user.queries.ts
export interface UserApprovalRecord {
    id: string;
    user_code: string;
    phone: string | null;
    approval_status: ApprovalStatus;
}

export async function getUserApprovalById(userId: string): Promise<UserApprovalRecord | undefined> {
    const result = await sql<UserApprovalRecord[]>`
    SELECT id, user_code, phone, approval_status
    FROM users
    WHERE id = ${userId}::uuid
    LIMIT 1
  `;

    return result[0];
}

export interface AdminUserRow {
    id: string;
    user_code: string;
    name: string | null;
    email: string;
    phone: string | null;
    role: UserRole;
    approval_status: ApprovalStatus;
    created_at: string;
    inviter_name: string | null;
    inviter_user_code: string | null;
}

export async function listUsersForAdmin(): Promise<AdminUserRow[]> {
    return await sql<AdminUserRow[]>`
        SELECT
            u.id,
            u.user_code,
            u.name,
            u.email,
            u.phone,
            u.role,
            u.approval_status,
            u.created_at,
            inv.name AS inviter_name,
            inv.user_code AS inviter_user_code
        FROM users u
        LEFT JOIN users inv ON inv.id = u.invited_by
        ORDER BY
            CASE u.approval_status
                WHEN 'PENDING' THEN 0
                WHEN 'APPROVED' THEN 1
                ELSE 2
            END,
            u.created_at DESC
    `;
}
