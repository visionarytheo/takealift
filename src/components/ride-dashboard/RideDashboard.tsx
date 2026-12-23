//src/components/RideDashboard.tsx
"use client";

import { useEffect, useOptimistic, useState, useTransition } from "react";
import { updateRideStatus } from "@/actions/ride.actions";
import { DriverView } from "@/components/ride-dashboard/driver-view";
import { RiderView } from "@/components/ride-dashboard/rider-view";
import { toast } from "@/components/ui/toast";
import type { Ride, RideStatus } from "@/types/ride.types";

type TransitionStatus = Exclude<RideStatus, "REQUESTED">;

export default function RideDashboard({
    initialRides,
    role,
    phone
}: {
    initialRides: Ride[];
    role: "RIDER" | "DRIVER";
    phone: string; // Add this parameter
}) {
    const [rides, setRides] = useState<Ride[]>(initialRides);
    const [, startTransition] = useTransition();

    const [optimisticRides, setOptimisticRides] = useOptimistic(
        rides,
        (currentRides, { rideId, status }: { rideId: string; status: TransitionStatus }) =>
            currentRides.map((r) => (r.ride_id === rideId ? { ...r, status } : r)),
    );

    useEffect(() => {
        const eventSource = new EventSource("/api/rides/stream");
        eventSource.onmessage = (event: MessageEvent<string>) => {
            const parsed: Ride[] = JSON.parse(event.data);
            setRides(parsed);
        };
        return () => eventSource.close();
    }, []);

    const handleStatusChange = (rideId: string, status: TransitionStatus) => {
        startTransition(async () => {
            setOptimisticRides({ rideId, status });
            const res = await updateRideStatus(rideId, status);

            if (res?.error) {
                toast.add({
                    title: "Action failed",
                    description: res.error,
                    type: "error",
                });
            } else if (res?.success) {
                toast.add({
                    title: "Trip updated",
                    description: res.success,
                    type: "success",
                });
            }
        });
    };

    const activeRiderTrip = optimisticRides.find(
        (r) => r.status === "REQUESTED" || r.status === "ACCEPTED" || r.status === "IN_PROGRESS",
    );

    return (
        <div className="max-w-md mx-auto p-4 space-y-6">
            {role === "RIDER" ? (
                <RiderView
                    activeTrip={activeRiderTrip}
                    defaultPhone={phone}
                    onCancelRequest={(rideId) => handleStatusChange(rideId, "CANCELLED")}
                />
            ) : (
                <DriverView rides={optimisticRides} onStatusChange={handleStatusChange} />
            )}
        </div>
    );
}
