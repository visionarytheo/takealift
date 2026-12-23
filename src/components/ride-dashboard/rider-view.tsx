// src/components/ride-dashboard/rider-view.tsx
"use client";

import { Navigation } from "lucide-react";
import { useCallback, useEffect, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { requestRide } from "@/actions/ride.actions";
import AddressAutocomplete, { type PlaceResult } from "@/components/AddressAutocomplete";
import { CustomInput, CustomSelect, DatePicker } from "@/components/custom-input";
import { ActiveTripCard } from "@/components/ride-dashboard/active-trip-card";
import { FareSummaryRow } from "@/components/ride-dashboard/fare-summary-row";
import { useFareCalculation } from "@/components/ride-dashboard/use-fare-calculation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/components/ui/toast";
import type { Ride } from "@/types/ride.types";

interface RiderViewProps {
    activeTrip?: Ride;
    defaultPhone?: string;
    onCancelRequest: (rideId: string) => void;
}

interface RideRequestFormValues {
    rider_phone: string;
    seats: string;
    departure_date?: Date;
    departure_time: string;
    fare: string;
}

const SEAT_OPTIONS = [
    { label: "1 Seat", value: "1" },
    { label: "2 Seats", value: "2" },
    { label: "3 Seats", value: "3" },
    { label: "4 Seats (Full Car)", value: "4" },
];

function buildRideFormData(
    values: RideRequestFormValues,
    pickup: PlaceResult,
    dropoff: PlaceResult,
): FormData {
    const d = values.departure_date as Date;
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const time = values.departure_time || "08:00";

    const formData = new FormData();
    formData.set("pickup", pickup.label);
    formData.set("pickup_lat", String(pickup.lat));
    formData.set("pickup_lng", String(pickup.lng));
    formData.set("dropoff", dropoff.label);
    formData.set("dropoff_lat", String(dropoff.lat));
    formData.set("dropoff_lng", String(dropoff.lng));
    formData.set("rider_phone", values.rider_phone);
    formData.set("seats", values.seats);
    formData.set("departure_time", `${yyyy}-${mm}-${dd}T${time}`);
    formData.set("fare", values.fare);
    return formData;
}

export function RiderView({ activeTrip, defaultPhone, onCancelRequest }: RiderViewProps) {
    const [isPending, startTransition] = useTransition();
    const [pickup, setPickup] = useState<PlaceResult | null>(null);
    const [dropoff, setDropoff] = useState<PlaceResult | null>(null);

    const { control, handleSubmit, setValue } = useForm<RideRequestFormValues>({
        defaultValues: {
            rider_phone: defaultPhone,
            seats: "1",
            departure_date: undefined,
            departure_time: "08:00",
            fare: "",
        },
    });

    const watchedSeats = useWatch({ control, name: "seats" });
    const watchedFare = useWatch({ control, name: "fare" });
    const seats = Number(watchedSeats || 1);

    useEffect(() => {
        if (defaultPhone) setValue("rider_phone", defaultPhone);
    }, [defaultPhone, setValue]);

    const handleFareCalculated = useCallback(
        (nextFare: string) => setValue("fare", nextFare),
        [setValue],
    );

    const { routeLabel, calculatingFare } = useFareCalculation({
        pickup,
        dropoff,
        seats,
        onFareCalculated: handleFareCalculated,
    });

    if (activeTrip) {
        return <ActiveTripCard trip={activeTrip} onCancelRequest={onCancelRequest} />;
    }

    const numericFare = Number(watchedFare);
    const canSubmit =
        !isPending &&
        !calculatingFare &&
        Boolean(pickup) &&
        Boolean(dropoff) &&
        Number.isFinite(numericFare) &&
        numericFare > 0;

    const onSubmit = (values: RideRequestFormValues) => {
        if (!pickup || !dropoff) {
            toast.add({
                title: "Missing location",
                description: "Please select both a pickup and drop-off address.",
                type: "error",
            });
            return;
        }
        if (!values.departure_date) {
            toast.add({
                title: "Missing departure date",
                description: "Please pick a departure date.",
                type: "error",
            });
            return;
        }
        if (!Number.isFinite(Number(values.fare)) || Number(values.fare) <= 0) {
            toast.add({
                title: "Invalid fare",
                description: "Wait for the route fare to calculate or enter a valid amount.",
                type: "error",
            });
            return;
        }

        const formData = buildRideFormData(values, pickup, dropoff);
        startTransition(async () => {
            const res = await requestRide(null, formData);
            toast.add({
                title: res?.error ? "Could not request ride" : "Ride requested",
                description: res?.error ?? res?.success ?? "",
                type: res?.error ? "error" : "success",
            });
        });
    };

    return (
        <Card className="rounded-2xl">
            <CardHeader className="pb-3">
                <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <Navigation className="w-5 h-5" /> Request a Ride
                </CardTitle>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="space-y-3">
                        <AddressAutocomplete
                            name="pickup"
                            value={pickup?.label}
                            placeholder="Pickup address or tap Share Location"
                            iconColor=""
                            allowCurrentLocation
                            onSelect={setPickup}
                        />
                        <AddressAutocomplete
                            name="dropoff"
                            value={dropoff?.label}
                            placeholder="Where to?"
                            iconColor=""
                            onSelect={setDropoff}
                        />
                        <CustomInput
                            control={control}
                            name="rider_phone"
                            label="Cell Phone Number"
                            type="tel"
                            placeholder="e.g. 072 123 4567"
                        />
                        <CustomSelect
                            control={control}
                            name="seats"
                            label="Seats Needed"
                            placeholder="Select seats"
                            options={SEAT_OPTIONS}
                        />
                        <div className="grid grid-cols-2 gap-3">
                            <DatePicker
                                control={control}
                                name="departure_date"
                                label="Departure Date"
                                placeholder="Pick a date"
                                fromYear={2026}
                                toYear={2028}
                            />
                            <CustomInput
                                control={control}
                                name="departure_time"
                                label="Time"
                                type="time"
                                placeholder="08:00"
                            />
                        </div>
                        <FareSummaryRow
                            calculatingFare={calculatingFare}
                            routeLabel={routeLabel}
                            fare={watchedFare}
                            onFareChange={(val) => setValue("fare", val)}
                        />
                    </div>
                    <Button type="submit" disabled={!canSubmit} className="w-full rounded-xl">
                        {isPending
                            ? "Requesting..."
                            : `Confirm Ride (${seats} ${seats === 1 ? "Seat" : "Seats"})`}
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}
