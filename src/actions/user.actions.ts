// src/actions/user.actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { redeemActiveInviteByPhone, redeemInviteToken } from "@/queries/invite.queries";
import { auth } from "@/utils/auth";
import { getErrorMessage } from "@/utils/error-message";
import { normalizePhoneNumber } from "@/utils/phone-util";

export interface UpdateUserPhoneInput {
    country_code: string;
    phone: string;
    invite_token?: string;
}

export async function updateUserPhoneAction(data: UpdateUserPhoneInput) {
    const session = await auth();

    if (!session?.user?.id) {
        return { error: "Unauthorized" };
    }

    const { country_code, phone, invite_token } = data;

    if (!country_code || country_code.trim() === "") {
        return { error: "Country code is required" };
    }

    if (!phone || phone.trim() === "") {
        return { error: "Phone number is required" };
    }

    const normalizedPhone = normalizePhoneNumber(phone, country_code);

    if (!normalizedPhone || normalizedPhone.trim() === "") {
        return { error: "Please enter a valid phone number" };
    }

    try {
        const savedPhone = normalizedPhone.trim();

        const existingOwner = await sql<{ id: string }[]>`
            SELECT id
            FROM users
            WHERE phone = ${savedPhone}
              AND id <> ${session.user.id}::uuid
            LIMIT 1
        `;

        if (existingOwner.length > 0) {
            return { error: "This phone number is already linked to another account." };
        }

        const updateResult = await sql<{ phone: string }[]>`
            UPDATE users
            SET phone = ${savedPhone}
            WHERE id = ${session.user.id}::uuid
            RETURNING phone
        `;

        if (!updateResult || updateResult.length === 0) {
            return { error: "User not found or update failed" };
        }

        let inviteMessage = "";

        if (invite_token && invite_token.trim() !== "") {
            const redeemed = await redeemInviteToken({
                token: invite_token.trim(),
                userId: session.user.id,
                phoneNumber: savedPhone,
            });

            if (redeemed) {
                revalidatePath(`/invite/${invite_token.trim()}`);
                inviteMessage =
                    " Invite accepted and linked to your inviter (pending admin approval).";
            } else {
                inviteMessage = " Note: Your phone number did not match an active invite link.";
            }
        } else {
            const redeemedByPhone = await redeemActiveInviteByPhone({
                userId: session.user.id,
                phoneNumber: savedPhone,
            });

            if (redeemedByPhone) {
                inviteMessage =
                    " Invite accepted and linked to your inviter (pending admin approval).";
            }
        }

        revalidatePath("/");
        revalidatePath("/dashboard");
        revalidatePath("/dashboard/settings");

        return {
            success: `Phone number saved.${inviteMessage}`,
        };
    } catch (error) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "23505"
        ) {
            return { error: "This phone number is already linked to another account." };
        }

        return { error: getErrorMessage(error) };
    }
}
