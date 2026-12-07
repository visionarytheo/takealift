//src/queries/user.queries.ts
import { randomBytes } from "node:crypto";
import { sql } from "@/lib/db";
import type { ApprovalStatus, DbUser } from "@/types/user.types";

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

export async function getUserApprovalById(userId: string): Promise<UserApprovalRecord | undefined> {
    const result = await sql<UserApprovalRecord[]>`
    SELECT id, phone, approval_status
    FROM users
    WHERE id = ${userId}::uuid
    LIMIT 1
  `;

    return result[0];
}
