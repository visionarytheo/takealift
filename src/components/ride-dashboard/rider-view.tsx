//src/components/ride-dashboard/rider-view.tsx
"use client";

import { Navigation, Phone } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { calculateDatabaseFare } from "@/actions/fare.actions";
import { requestRide } from "@/actions/ride.actions";
import AddressAutocomplete, { type PlaceResult } from "@/components/AddressAutocomplete";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import type { Ride } from "@/types/ride.types";

interface RiderViewProps {
    activeTrip?: Ride;
    onCancelRequest: (rideId: string) => void;
}

export function RiderView({ activeTrip, onCancelRequest }: RiderViewProps) {
    const [state, formAction, isPending] = useActionState(requestRide, null);

    const [pickup, setPickup] = useState<PlaceResult | null>(null);
    const [dropoff, setDropoff] = useState<PlaceResult | null>(null);
    const [seats, setSeats] = useState(1);
    const [fare, setFare] = useState("");
    const [routeLabel, setRouteLabel] = useState<string | null>(null);
    const [calculatingFare, setCalculatingFare] = useState(false);

    useEffect(() => {
        if (state?.error) {
            toast.add({
                title: "Could not request ride",
                description: state.error,
                type: "error",
            });
        } else if (state?.success) {
            toast.add({
                title: "Ride requested",
                description: state.success,
                type: "success",
            });
        }
    }, [state]);

    useEffect(() => {
        if (!pickup || !dropoff) return;
        let cancelled = false;
        setCalculatingFare(true);

        calculateDatabaseFare({
            pickupLabel: pickup.label,
            pickupLat: pickup.lat,
            pickupLng: pickup.lng,
            dropoffLabel: dropoff.label,
            dropoffLat: dropoff.lat,
            dropoffLng: dropoff.lng,
            seats,
        })
            .then((res) => {
                if (cancelled) return;
                setRouteLabel(`${res.routeLabel} (R${res.pricePerSeat}/seat)`);
                setFare(res.fare ?? (25 * seats).toFixed(2));
            })
            .catch((err) => {
                console.error("calculateDatabaseFare failed:", err);
                if (cancelled) return;
                setRouteLabel("Estimated Rate");
                setFare((25 * seats).toFixed(2));
            })
            .finally(() => {
                if (!cancelled) setCalculatingFare(false);
            });

        return () => {
            cancelled = true;
        };
    }, [pickup, dropoff, seats]);

    if (activeTrip) {
        return (
            <Card className="rounded-2xl">
                <CardContent className="p-5 space-y-4">
                    <div className="flex justify-between items-center">
                        <Badge variant="secondary" className="uppercase tracking-wider">
                            {activeTrip.status.replace("_", " ")} • {activeTrip.seats || 1}{" "}
                            {(activeTrip.seats || 1) === 1 ? "Seat" : "Seats"}
                        </Badge>
                        <span className="font-bold text-lg">R {activeTrip.fare}</span>
                    </div>

                    <div className="text-sm space-y-1">
                        <p>
                            <span className="opacity-70">From: </span>
                            <span className="font-medium">{activeTrip.pickup_address}</span>
                        </p>
                        <p>
                            <span className="opacity-70">To: </span>
                            <span className="font-medium">{activeTrip.dropoff_address}</span>
                        </p>
                        {activeTrip.rider_phone && (
                            <p>
                                <span className="opacity-70">Contact: </span>
                                <span className="font-medium">{activeTrip.rider_phone}</span>
                            </p>
                        )}
                    </div>

                    {activeTrip.status === "REQUESTED" && (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onCancelRequest(activeTrip.ride_id)}
                            className="w-full rounded-xl"
                        >
                            Cancel Request
                        </Button>
                    )}
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="rounded-2xl">
            <CardHeader className="pb-3">
                <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <Navigation className="w-5 h-5" /> Request a Ride
                </CardTitle>
            </CardHeader>
            <CardContent>
                <form action={formAction} className="space-y-4">
                    <div className="space-y-3">
                        <AddressAutocomplete
                            name="pickup"
                            value={pickup?.label}
                            placeholder="Pickup address or tap Share Location"
                            iconColor=""
                            allowCurrentLocation
                            onSelect={setPickup}
                        />
                        <input type="hidden" name="pickup_lat" value={pickup?.lat ?? ""} />
                        <input type="hidden" name="pickup_lng" value={pickup?.lng ?? ""} />

                        <AddressAutocomplete
                            name="dropoff"
                            value={dropoff?.label}
                            placeholder="Where to?"
                            iconColor=""
                            onSelect={setDropoff}
                        />
                        <input type="hidden" name="dropoff_lat" value={dropoff?.lat ?? ""} />
                        <input type="hidden" name="dropoff_lng" value={dropoff?.lng ?? ""} />

                        <div className="relative">
                            <Phone className="w-4 h-4 absolute left-3 top-3 opacity-50" />
                            <Input
                                name="rider_phone"
                                type="tel"
                                inputMode="tel"
                                placeholder="Cell phone number (e.g. 072 123 4567)"
                                required
                                className="pl-9 rounded-xl"
                            />
                        </div>

                        <div className="space-y-2">
                            <div className="border rounded-xl px-3 py-2">
                                <Label htmlFor="seats" className="text-[11px] opacity-70">
                                    Seats Needed
                                </Label>
                                <select
                                    id="seats"
                                    name="seats"
                                    value={seats}
                                    onChange={(e) => setSeats(Number(e.target.value))}
                                    className="w-full text-sm font-semibold bg-transparent focus:outline-none mt-0.5"
                                >
                                    <option value={1}>1 Seat</option>
                                    <option value={2}>2 Seats</option>
                                    <option value={3}>3 Seats</option>
                                    <option value={4}>4 Seats (Full Car)</option>
                                </select>
                            </div>

                            <div className="border rounded-xl px-3 py-2">
                                <Label htmlFor="departure_time" className="text-[11px] opacity-70">
                                    Departure Date & Time
                                </Label>
                                <input
                                    id="departure_time"
                                    name="departure_time"
                                    type="datetime-local"
                                    className="w-full max-w-full text-sm font-medium bg-transparent focus:outline-none mt-0.5"
                                />
                            </div>
                        </div>

                        <div className="flex items-center justify-between px-3 py-2.5 rounded-xl border text-sm">
                            <span className="text-xs font-medium opacity-75">
                                {calculatingFare
                                    ? "Checking route fare..."
                                    : routeLabel || "Total Fare (ZAR)"}
                            </span>
                            <div className="flex items-center gap-1 font-bold">
                                <span>R</span>
                                <input
                                    name="fare"
                                    type="number"
                                    step="0.01"
                                    value={fare}
                                    onChange={(e) => setFare(e.target.value)}
                                    placeholder="0.00"
                                    required
                                    className="w-20 text-right bg-transparent focus:outline-none"
                                />
                            </div>
                        </div>
                    </div>

                    <Button
                        type="submit"
                        disabled={isPending || calculatingFare}
                        className="w-full rounded-xl"
                    >
                        {isPending
                            ? "Requesting..."
                            : `Confirm Ride (${seats} ${seats === 1 ? "Seat" : "Seats"})`}
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}
