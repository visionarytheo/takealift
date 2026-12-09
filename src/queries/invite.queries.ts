// src/queries/invite.queries.ts
import { sql } from "@/lib/db";
import type { ApprovalStatus, UserRole } from "@/types/user.types";

export interface InviterEligibility {
    role: UserRole;
    approval_status: ApprovalStatus;
    completed_rides: number;
    active_invites: number;
}

export interface InviteDetails {
    token: string;
    inviter_id: string;
    inviter_name: string | null;
    inviter_user_code: string;
    phone_number: string;
    used_by: string | null;
    used_at: string | null;
    expires_at: string;
}

export async function getInviterEligibility(
    userId: string,
): Promise<InviterEligibility | undefined> {
    const result = await sql<InviterEligibility[]>`
    SELECT
      u.role,
      u.approval_status,
      COUNT(DISTINCT CASE WHEN r.status = 'COMPLETED' THEN r.ride_id END)::int AS completed_rides,
      COUNT(DISTINCT CASE WHEN i.used_at IS NULL AND i.expires_at > NOW() THEN i.token END)::int AS active_invites
    FROM users u
    LEFT JOIN rides r ON (r.rider_id = u.id OR r.driver_id = u.id)
    LEFT JOIN invites i ON i.inviter_id = u.id
    WHERE u.id = ${userId}::uuid
    GROUP BY u.id, u.role, u.approval_status
  `;

    return result[0];
}

export async function isPhoneRegistered(phoneNumber: string): Promise<boolean> {
    const result = await sql<{ id: string }[]>`
    SELECT id
    FROM users
    WHERE phone = ${phoneNumber}
    LIMIT 1
  `;

    return result.length > 0;
}

export async function hasActiveInviteForPhone(phoneNumber: string): Promise<boolean> {
    const result = await sql<{ token: string }[]>`
    SELECT token
    FROM invites
    WHERE phone_number = ${phoneNumber}
      AND used_at IS NULL
      AND expires_at > NOW()
    LIMIT 1
  `;

    return result.length > 0;
}

export async function insertInvite({
    token,
    inviterId,
    phoneNumber,
}: {
    token: string;
    inviterId: string;
    phoneNumber: string;
}): Promise<void> {
    await sql`
    INSERT INTO invites (token, inviter_id, phone_number)
    VALUES (${token}, ${inviterId}::uuid, ${phoneNumber})
  `;
}

export async function getInviteByToken(token: string): Promise<InviteDetails | undefined> {
    const result = await sql<InviteDetails[]>`
    SELECT
      i.token,
      i.inviter_id,
      u.name AS inviter_name,
      u.user_code AS inviter_user_code,
      i.phone_number,
      i.used_by,
      i.used_at,
      i.expires_at
    FROM invites i
    INNER JOIN users u ON u.id = i.inviter_id
    WHERE i.token = ${token}
    LIMIT 1
  `;

    return result[0];
}

export async function redeemInviteToken({
    token,
    userId,
    phoneNumber,
}: {
    token: string;
    userId: string;
    phoneNumber: string;
}): Promise<boolean> {
    const redeemed = await sql.begin(async (tx) => {
        const updatedInvite = await tx<{ token: string; inviter_id: string }[]>`
      UPDATE invites
      SET used_by = ${userId}::uuid,
          used_at = NOW()
      WHERE token = ${token}
        AND used_at IS NULL
        AND expires_at > NOW()
        AND phone_number = ${phoneNumber}
        AND inviter_id <> ${userId}::uuid
      RETURNING token, inviter_id
    `;

        if (updatedInvite.length === 0) {
            return false;
        }

        const inviterId = updatedInvite[0].inviter_id;

        await tx`
      UPDATE users
      SET invited_by = COALESCE(invited_by, ${inviterId}::uuid)
      WHERE id = ${userId}::uuid
    `;

        return true;
    });

    return redeemed;
}

export async function redeemActiveInviteByPhone({
    userId,
    phoneNumber,
}: {
    userId: string;
    phoneNumber: string;
}): Promise<boolean> {
    const redeemed = await sql.begin(async (tx) => {
        const updatedInvite = await tx<{ token: string; inviter_id: string }[]>`
      UPDATE invites
      SET used_by = ${userId}::uuid,
          used_at = NOW()
      WHERE token = (
        SELECT token
        FROM invites
        WHERE phone_number = ${phoneNumber}
          AND used_at IS NULL
          AND expires_at > NOW()
          AND inviter_id <> ${userId}::uuid
        ORDER BY created_at DESC
        LIMIT 1
      )
      RETURNING token, inviter_id
    `;

        if (updatedInvite.length === 0) {
            return false;
        }

        const inviterId = updatedInvite[0].inviter_id;

        await tx`
      UPDATE users
      SET invited_by = COALESCE(invited_by, ${inviterId}::uuid)
      WHERE id = ${userId}::uuid
    `;

        return true;
    });

    return redeemed;
}
