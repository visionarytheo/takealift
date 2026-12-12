// src/lib/fare.ts
export function estimateTrip(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number,
    seats: number = 1,
) {
    const safeSeats = Math.min(4, Math.max(1, Math.round(seats || 1)));

    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const R = 6371; // Earth radius in km

    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);

    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;

    const straightKm = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    if (!Number.isFinite(straightKm)) {
        const pricePerSeat = 25;
        return {
            roadKm: 1,
            pricePerSeat,
            fare: (pricePerSeat * safeSeats).toFixed(2),
        };
    }

    const roadKm = Math.max(1, Number((straightKm * 1.3).toFixed(1)));

    // R15 base + R1.45/km per seat, rounded to nearest R5 (minimum R25/seat)
    const rawPerSeat = 15 + roadKm * 1.45;
    const pricePerSeat = Math.max(25, Math.round(rawPerSeat / 5) * 5);
    const totalFare = pricePerSeat * safeSeats;

    return {
        roadKm,
        pricePerSeat,
        fare: totalFare.toFixed(2),
    };
}
