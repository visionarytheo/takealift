// src/actions/ride.actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { getUserApprovalById } from "@/queries/user.queries";
import type { RideStatus } from "@/types/ride.types";
import { auth } from "@/utils/auth";
import { getErrorMessage } from "@/utils/error-message";
import { normalizePhoneNumber } from "@/utils/phone-util";
import { assertUserApproved } from "./invite.actions";

export async function requestRide(_prevState: unknown, formData: FormData) {
    const session = await auth();

    if (!session?.user?.id) {
        return { error: "You must be signed in to request a ride." };
    }

    const dbUser = await getUserApprovalById(session.user.id);
    if (!dbUser?.phone || dbUser.phone.trim().length === 0) {
        redirect("/dashboard/settings");
    }

    const pickup = String(formData.get("pickup") || "").trim();
    const dropoff = String(formData.get("dropoff") || "").trim();
    const pickupLat = formData.get("pickup_lat") ? Number(formData.get("pickup_lat")) : null;
    const pickupLng = formData.get("pickup_lng") ? Number(formData.get("pickup_lng")) : null;
    const dropoffLat = formData.get("dropoff_lat") ? Number(formData.get("dropoff_lat")) : null;
    const dropoffLng = formData.get("dropoff_lng") ? Number(formData.get("dropoff_lng")) : null;

    const rawRiderPhone = String(formData.get("rider_phone") || dbUser.phone).trim();
    const seats = Math.min(4, Math.max(1, Number(formData.get("seats") || 1)));
    const rawDeparture = String(formData.get("departure_time") || "").trim();
    const departureTime = rawDeparture
        ? new Date(rawDeparture).toISOString()
        : new Date().toISOString();
    const fare = Number(formData.get("fare") || 0);

    if (!pickup || !dropoff) {
        return { error: "Please select both pickup and dropoff addresses." };
    }

    if (!rawRiderPhone) {
        redirect("/dashboard/settings");
    }

    if (Number.isNaN(fare) || fare <= 0) {
        return { error: "Invalid fare amount." };
    }

    try {
        const approval = await assertUserApproved(session.user.id);
        if (!approval.ok) {
            return { error: approval.error };
        }

        const riderPhone = normalizePhoneNumber(rawRiderPhone, "ZA");

        const result = await sql<{ ride_id: string }[]>`
      INSERT INTO rides (
        rider_id,
        rider_phone,
        pickup_address,
        dropoff_address,
        pickup_lat,
        pickup_lng,
        dropoff_lat,
        dropoff_lng,
        seats,
        departure_time,
        fare,
        status
      )
      VALUES (
        ${session.user.id}::uuid,
        ${riderPhone},
        ${pickup},
        ${dropoff},
        ${pickupLat},
        ${pickupLng},
        ${dropoffLat},
        ${dropoffLng},
        ${seats},
        ${departureTime},
        ${fare.toFixed(2)},
        'REQUESTED'
      )
      RETURNING ride_id
    `;

        if (!result || result.length === 0) {
            return { error: "Failed to create ride request." };
        }

        revalidatePath("/");
        revalidatePath("/dashboard");

        return {
            success: "Ride requested successfully.",
            data: { rideId: result[0].ride_id },
        };
    } catch (error) {
        return { error: getErrorMessage(error) };
    }
}

export async function updateRideStatus(rideId: string, status: Exclude<RideStatus, "REQUESTED">) {
    const session = await auth();

    if (!session?.user?.id) {
        return { error: "Unauthorized" };
    }

    if (!rideId || rideId.trim() === "") {
        return { error: "Ride ID is missing." };
    }

    try {
        if (status === "ACCEPTED") {
            const approval = await assertUserApproved(session.user.id);
            if (!approval.ok) {
                return { error: approval.error };
            }

            const updated = await sql<{ ride_id: string }[]>`
        UPDATE rides
        SET status = 'ACCEPTED', driver_id = ${session.user.id}::uuid, updated_at = NOW()
        WHERE ride_id = ${rideId}::uuid
          AND status = 'REQUESTED'
          AND rider_id <> ${session.user.id}::uuid
          AND driver_id IS NULL
        RETURNING ride_id
      `;

            if (!updated || updated.length === 0) {
                return { error: "This ride is no longer available to accept." };
            }
        } else if (status === "CANCELLED") {
            const updated = await sql<{ ride_id: string }[]>`
        UPDATE rides
        SET status = 'CANCELLED', updated_at = NOW()
        WHERE ride_id = ${rideId}::uuid
          AND status IN ('REQUESTED', 'ACCEPTED', 'IN_PROGRESS')
          AND (rider_id = ${session.user.id}::uuid OR driver_id = ${session.user.id}::uuid)
        RETURNING ride_id
      `;

            if (!updated || updated.length === 0) {
                return { error: "Unable to cancel this ride." };
            }
        } else {
            const updated = await sql<{ ride_id: string }[]>`
        UPDATE rides
        SET status = ${status}, updated_at = NOW()
        WHERE ride_id = ${rideId}::uuid
          AND driver_id = ${session.user.id}::uuid
        RETURNING ride_id
      `;

            if (!updated || updated.length === 0) {
                return { error: "Ride not found or not assigned to you." };
            }
        }

        revalidatePath("/");
        revalidatePath("/dashboard");

        return { success: `Ride marked as ${status.toLowerCase().replace("_", " ")}.` };
    } catch (error) {
        return { error: getErrorMessage(error) };
    }
}
