// src/components/ride-dashboard/use-fare-calculation.ts
"use client";

import { useEffect, useState } from "react";
import { calculateDatabaseFare } from "@/actions/fare.actions";
import type { PlaceResult } from "@/components/AddressAutocomplete";

interface UseFareCalculationParams {
    pickup: PlaceResult | null;
    dropoff: PlaceResult | null;
    seats: number;
    onFareCalculated: (fare: string) => void;
}

export function useFareCalculation({
    pickup,
    dropoff,
    seats,
    onFareCalculated,
}: UseFareCalculationParams) {
    const [routeLabel, setRouteLabel] = useState<string | null>(null);
    const [calculatingFare, setCalculatingFare] = useState(false);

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
                onFareCalculated(res.fare ?? (25 * seats).toFixed(2));
            })
            .catch((err) => {
                console.error("calculateDatabaseFare failed:", err);
                if (cancelled) return;
                setRouteLabel("Estimated Rate");
                onFareCalculated((25 * seats).toFixed(2));
            })
            .finally(() => {
                if (!cancelled) setCalculatingFare(false);
            });

        return () => {
            cancelled = true;
        };
    }, [pickup, dropoff, seats, onFareCalculated]);

    return { routeLabel, calculatingFare };
}
