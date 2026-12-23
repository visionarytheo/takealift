// src/components/ride-dashboard/active-trip-card.tsx
"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Ride } from "@/types/ride.types";

interface ActiveTripCardProps {
    trip: Ride;
    onCancelRequest: (rideId: string) => void;
}

export function ActiveTripCard({ trip, onCancelRequest }: ActiveTripCardProps) {
    const seats = trip.seats || 1;

    return (
        <Card className="rounded-2xl">
            <CardContent className="p-5 space-y-4">
                <div className="flex justify-between items-center">
                    <Badge variant="secondary" className="uppercase tracking-wider">
                        {trip.status.replace("_", " ")} • {seats}{" "}
                        {seats === 1 ? "Seat" : "Seats"}
                    </Badge>
                    <span className="font-bold text-lg">R {trip.fare}</span>
                </div>

                <div className="text-sm space-y-1">
                    <p>
                        <span className="opacity-70">From: </span>
                        <span className="font-medium">{trip.pickup_address}</span>
                    </p>
                    <p>
                        <span className="opacity-70">To: </span>
                        <span className="font-medium">{trip.dropoff_address}</span>
                    </p>
                    {trip.rider_phone && (
                        <p>
                            <span className="opacity-70">Contact: </span>
                            <span className="font-medium">{trip.rider_phone}</span>
                        </p>
                    )}
                </div>

                {trip.status === "REQUESTED" && (
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onCancelRequest(trip.ride_id)}
                        className="w-full rounded-xl"
                    >
                        Cancel Request
                    </Button>
                )}
            </CardContent>
        </Card>
    );
}
