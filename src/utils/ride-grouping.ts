//src/utils/ride-grouping.ts
import type { Ride } from "@/types/ride.types";

export type TripDirection = "Outbound" | "Inbound";

export type RequestGroup = {
    id: string;
    direction: TripDirection;
    town: string;
    dayKey: string;
    dayLabel: string;
    rides: Ride[];
};

export function toWhatsAppNumber(phone: string) {
    const digits = phone.replace(/\D/g, "");
    if (digits.startsWith("0") && digits.length === 10) {
        return `27${digits.slice(1)}`;
    }
    return digits;
}

export function isBethlehemAddress(address: string): boolean {
    const lower = address.toLowerCase();
    return lower.includes("bethlehem") || lower.includes("dihlabeng");
}

export function getTripDirection(pickupAddress: string): TripDirection {
    return isBethlehemAddress(pickupAddress) ? "Outbound" : "Inbound";
}

export function getDestinationTown(address: string): string {
    const lower = address.toLowerCase();
    if (
        lower.includes("joburg") ||
        lower.includes("jo'burg") ||
        lower.includes("johannesburg") ||
        lower.includes("soweto") ||
        lower.includes("sandton") ||
        lower.includes("midrand") ||
        lower.includes("randburg") ||
        lower.includes("roodepoort")
    ) {
        return "Johannesburg";
    }
    if (lower.includes("pretoria") || lower.includes("tshwane") || lower.includes("centurion")) {
        return "Pretoria";
    }
    if (
        lower.includes("vereeniging") ||
        lower.includes("emfuleni") ||
        lower.includes("vanderbijlpark") ||
        lower.includes("sasolburg")
    ) {
        return "Vereeniging";
    }
    if (lower.includes("bethlehem") || lower.includes("dihlabeng")) {
        return "Bethlehem";
    }

    const parts = address
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);
    return parts.length >= 2 ? parts[parts.length - 2] : parts[0] || "Other";
}

export function getDepartureDayInfo(departureTime: string): {
    key: string;
    label: string;
    time: string;
} {
    const date = new Date(departureTime);
    if (Number.isNaN(date.getTime())) {
        return { key: "unscheduled", label: "Today", time: "" };
    }

    const timeZone = "Africa/Johannesburg";
    const dayKey = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(date);

    const now = new Date();
    const todayKey = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(now);

    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const tomorrowKey = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(tomorrow);

    const shortDate = new Intl.DateTimeFormat("en-ZA", {
        timeZone,
        weekday: "short",
        day: "numeric",
        month: "short",
    }).format(date);

    const time = new Intl.DateTimeFormat("en-ZA", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    }).format(date);

    if (dayKey === todayKey) {
        return { key: dayKey, label: `Today (${shortDate})`, time };
    }
    if (dayKey === tomorrowKey) {
        return { key: dayKey, label: `Tomorrow (${shortDate})`, time };
    }
    return { key: dayKey, label: shortDate, time };
}

export function groupByDestinationAndDay(rides: Ride[], direction: TripDirection): RequestGroup[] {
    return Object.values(
        rides.reduce<Record<string, RequestGroup>>((acc, ride) => {
            const town = getDestinationTown(ride.dropoff_address);
            const day = getDepartureDayInfo(ride.departure_time);
            const groupId = `${direction}|${town}|${day.key}`;

            if (!acc[groupId]) {
                acc[groupId] = {
                    id: groupId,
                    direction,
                    town,
                    dayKey: day.key,
                    dayLabel: day.label,
                    rides: [],
                };
            }
            acc[groupId].rides.push(ride);
            return acc;
        }, {}),
    ).sort((a, b) => a.dayKey.localeCompare(b.dayKey) || a.town.localeCompare(b.town));
}
