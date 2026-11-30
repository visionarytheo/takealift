// src/actions/user.actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { auth, signOut } from "@/utils/auth";
import { getErrorMessage } from "@/utils/error-message";
import { normalizePhoneNumber } from "@/utils/phone-util";

export interface UpdateUserPhoneInput {
    country_code: string;
    phone: string;
}

export async function updateUserPhoneAction(data: UpdateUserPhoneInput) {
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

    try {
        const updateResult = await sql<{ phone: string }[]>`
            UPDATE users
            SET phone = ${normalizedPhone.trim()}
            WHERE id = ${session.user.id}::uuid
            RETURNING phone
        `;

        if (!updateResult || updateResult.length === 0) {
            return { error: "User not found or update failed" };
        }

        revalidatePath("/");
        revalidatePath("/dashboard");
        revalidatePath("/dashboard/settings");

        await signOut({ redirect: false });

        return {
            success: "Phone number saved. Please sign in again to continue.",
        };
    } catch (error) {
        return { error: getErrorMessage(error) };
    }
}