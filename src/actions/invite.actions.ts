// src/actions/invite.actions.ts
"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import {
    getInviteByToken,
    getInviterEligibility,
    hasActiveInviteForPhone,
    insertInvite,
    isPhoneRegistered,
    redeemInviteToken,
} from "@/queries/invite.queries";
import { getUserApprovalById } from "@/queries/user.queries";
import { auth } from "@/utils/auth";
import { getErrorMessage } from "@/utils/error-message";
import { normalizePhoneNumber } from "@/utils/phone-util";

export interface CreateInviteInput {
    country_code: string;
    phone: string;
}

export async function createInviteAction(data: CreateInviteInput) {
    const session = await auth();

    if (!session?.user?.id) {
        return { error: "Unauthorized" };
    }

    const { country_code, phone } = data;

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

    const cleanPhone = normalizedPhone.trim();
    const whatsappPhone = cleanPhone.replace(/\D/g, "");

    try {
        const alreadyRegistered = await isPhoneRegistered(cleanPhone);

        if (alreadyRegistered) {
            return { error: "This phone number is already registered on TakeALift." };
        }

        const inviter = await getInviterEligibility(session.user.id);

        if (!inviter) {
            return { error: "User not found" };
        }

        if (inviter.approval_status !== "APPROVED") {
            return { error: "Your account must be approved before sending invites" };
        }

        if (inviter.role === "RIDER" && inviter.completed_rides < 2) {
            return { error: "Complete at least 2 rides before inviting friends" };
        }

        if (inviter.active_invites >= 5) {
            return { error: "Active invite limit reached (max 5)" };
        }

        const alreadyInvited = await hasActiveInviteForPhone(cleanPhone);

        if (alreadyInvited) {
            return { error: "An active invite already exists for this number" };
        }

        const token = randomBytes(16).toString("hex");

        await insertInvite({
            token,
            inviterId: session.user.id,
            phoneNumber: cleanPhone,
        });

        revalidatePath("/dashboard");

        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
        const message = `Hey! Use my private TakeALift invite link to join: ${baseUrl}/invite/${token}`;

        return {
            whatsappUrl: `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(message)}`,
        };
    } catch (error) {
        return { error: getErrorMessage(error) };
    }
}

export async function redeemInviteAction(token: string) {
    const session = await auth();

    if (!session?.user?.id) {
        return { error: "Please sign in first to accept this invite." };
    }

    const cleanToken = token.trim();
    if (!cleanToken) {
        return { error: "Invalid invite link." };
    }

    try {
        const invite = await getInviteByToken(cleanToken);

        if (!invite) {
            return { error: "This invite link does not exist." };
        }

        if (invite.used_at) {
            return { error: "This invite link has already been used." };
        }

        if (new Date(invite.expires_at).getTime() <= Date.now()) {
            return { error: "This invite link has expired." };
        }

        if (invite.inviter_id === session.user.id) {
            return { error: "You cannot accept your own invite." };
        }

        const user = await getUserApprovalById(session.user.id);

        if (!user) {
            return { error: "User account not found." };
        }

        if (!user.phone) {
            return {
                error: "Add your phone number in Settings first so we can verify your invite.",
                needsPhone: true,
            };
        }

        if (user.phone.trim() !== invite.phone_number.trim()) {
            return {
                error: "This invite is locked to a different phone number than the one on your account.",
            };
        }

        const didRedeem = await redeemInviteToken({
            token: cleanToken,
            userId: session.user.id,
            phoneNumber: user.phone.trim(),
        });

        if (!didRedeem) {
            return {
                error: "Invite could no longer be redeemed. Check expiration or phone match.",
            };
        }

        revalidatePath("/dashboard");
        revalidatePath("/dashboard/settings");

        return {
            success:
                "Invite accepted and linked to your inviter. Your account is now pending admin approval before you can book or post rides.",
        };
    } catch (error) {
        return { error: getErrorMessage(error) };
    }
}

export async function assertUserApproved(
    userId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
    const user = await getUserApprovalById(userId);

    if (!user) {
        return { ok: false, error: "User account not found." };
    }

    if (user.approval_status !== "APPROVED") {
        return {
            ok: false,
            error: "Your account is pending admin approval. Once an admin or super admin reviews your invite and ride history and approves your account, you can book or post rides.",
        };
    }

    return { ok: true };
}
