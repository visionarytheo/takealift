// src/types/ride.types.ts
export type RideStatus = "REQUESTED" | "ACCEPTED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

export type Ride = {
    ride_id: string;
    rider_id: string;
    driver_id: string | null;
    rider_phone: string | null;
    pickup_address: string;
    dropoff_address: string;
    pickup_lat: number | null;
    pickup_lng: number | null;
    dropoff_lat: number | null;
    dropoff_lng: number | null;
    seats: number;
    departure_time: string;
    fare: string;
    status: RideStatus;
    created_at?: string;
    updated_at?: string;
};
