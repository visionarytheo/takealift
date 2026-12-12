//src/lib/towns.ts
import type { PlaceResult } from "@/components/AddressAutocomplete";

const TOWN_ALIASES: Record<string, string[]> = {
    Reitz: ["reitz", "petsana", "nketoana"],
    Bethlehem: ["bethlehem", "bohlokong", "vuka", "dihlabeng", "panorama", "jordania"],
    Vereeniging: ["vereeniging", "vanderbijlpark", "emfuleni", "meyerton", "sharpeville", "vaal"],
    Johannesburg: [
        "johannesburg",
        "joburg",
        "sandton",
        "soweto",
        "midrand",
        "randburg",
        "roodepoort",
        "germiston",
        "kempton park",
        "benoni",
        "boksburg",
    ],
    Pretoria: [
        "pretoria",
        "tshwane",
        "centurion",
        "hatfield",
        "menlyn",
        "mamelodi",
        "soshanguve",
        "atteridgeville",
    ],
};

const TOWN_CENTERS: { town: string; lat: number; lng: number; radiusKm: number }[] = [
    { town: "Reitz", lat: -27.8014, lng: 28.4272, radiusKm: 15 },
    { town: "Bethlehem", lat: -28.2308, lng: 28.3071, radiusKm: 20 },
    { town: "Vereeniging", lat: -26.6731, lng: 27.9261, radiusKm: 25 },
    { town: "Johannesburg", lat: -26.2041, lng: 28.0473, radiusKm: 35 },
    { town: "Pretoria", lat: -25.7479, lng: 28.2293, radiusKm: 35 },
];

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number) {
    const toRad = (d: number) => (d * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function extractTownName(place: Pick<PlaceResult, "label" | "lat" | "lng">): string {
    const lower = place.label.toLowerCase();

    // 1. Match known town/suburb aliases in the address text
    for (const [canonicalTown, keywords] of Object.entries(TOWN_ALIASES)) {
        if (keywords.some((kw) => lower.includes(kw))) {
            return canonicalTown;
        }
    }

    // 2. Match by GPS coordinates if the address string didn't include the city name
    if (place.lat != null && place.lng != null && (place.lat !== 0 || place.lng !== 0)) {
        for (const hub of TOWN_CENTERS) {
            if (haversineKm(place.lat, place.lng, hub.lat, hub.lng) <= hub.radiusKm) {
                return hub.town;
            }
        }
    }

    // 3. Fallback: strip municipality/province noise (e.g., "Clarens, Dihlabeng Local Municipality, Free State" -> "Clarens")
    const parts = place.label
        .split(",")
        .map((p) => p.trim())
        .filter((p) => Boolean(p) && !/municipality|district|ward\s+\d+|south africa/i.test(p));

    if (parts.length >= 2) {
        return parts[parts.length - 2];
    }

    return parts[0] || "Unknown";
}
