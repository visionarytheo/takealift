import { sql } from "@/lib/db";
import type { Ride } from "@/types/ride.types";

export async function getRidesForUser(userId: string, role: "RIDER" | "DRIVER"): Promise<Ride[]> {
    if (role === "DRIVER") {
        return sql<Ride[]>`
      SELECT
        ride_id,
        rider_id,
        driver_id,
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
      FROM rides
      WHERE status = 'REQUESTED'
         OR (driver_id = ${userId}::uuid AND status IN ('ACCEPTED', 'IN_PROGRESS'))
      ORDER BY created_at DESC
    `;
    }

    return sql<Ride[]>`
    SELECT
      ride_id,
      rider_id,
      driver_id,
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
    FROM rides
    WHERE rider_id = ${userId}::uuid
      AND status IN ('REQUESTED', 'ACCEPTED', 'IN_PROGRESS')
    ORDER BY created_at DESC
    LIMIT 1
  `;
}
