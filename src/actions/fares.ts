'use server';

import { sql } from '@/lib/db';
import { extractTownName } from '@/lib/towns';
import { estimateTrip } from '@/lib/fare';

interface RouteFareRow {
  origin_town: string;
  destination_town: string;
  price_per_seat: string | number;
  private_car_price: string | number | null;
}

export async function calculateDatabaseFare(params: {
  pickupLabel: string;
  pickupLat: number;
  pickupLng: number;
  dropoffLabel: string;
  dropoffLat: number;
  dropoffLng: number;
  seats: number;
}) {
  const originTown = extractTownName({
    label: params.pickupLabel,
    lat: params.pickupLat,
    lng: params.pickupLng,
  });

  const destinationTown = extractTownName({
    label: params.dropoffLabel,
    lat: params.dropoffLat,
    lng: params.dropoffLng,
  });

  const seats = Math.min(4, Math.max(1, params.seats || 1));

  // 1. Exact town match first, then fallback to whole-word town match in the full address label
  const [route] = await sql<RouteFareRow[]>`
    SELECT origin_town, destination_town, price_per_seat, private_car_price
    FROM route_fares
    WHERE active = TRUE
      AND (
        (LOWER(origin_town) = LOWER(${originTown}) AND LOWER(destination_town) = LOWER(${destinationTown}))
        OR (
          ${params.pickupLabel} ~* ('\m' || origin_town || '\M')
          AND ${params.dropoffLabel} ~* ('\m' || destination_town || '\M')
        )
      )
    ORDER BY
      (LOWER(origin_town) = LOWER(${originTown}) AND LOWER(destination_town) = LOWER(${destinationTown})) DESC
    LIMIT 1
  `;

  if (route) {
    const perSeat = Number(route.price_per_seat);
    const total = perSeat * seats;

    return {
      source: 'database' as const,
      originTown: route.origin_town,
      destinationTown: route.destination_town,
      routeLabel: `${route.origin_town} → ${route.destination_town}`,
      pricePerSeat: perSeat,
      fare: total.toFixed(2),
    };
  }

  // 2. Fallback to distance calculation if town pair is not in route_fares yet
  const fallback = estimateTrip(
    params.pickupLat,
    params.pickupLng,
    params.dropoffLat,
    params.dropoffLng,
    seats
  );

  return {
    source: 'distance' as const,
    originTown,
    destinationTown,
    routeLabel: `${originTown} → ${destinationTown}`,
    pricePerSeat: fallback.pricePerSeat,
    fare: fallback.fare,
  };
}