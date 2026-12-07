// src/components/RideDashboard.tsx
"use client";

import {
    Car,
    CheckCircle2,
    ChevronDown,
    ChevronRight,
    MessageCircle,
    Navigation,
    Phone,
    Users,
} from "lucide-react";
import { useActionState, useEffect, useOptimistic, useState, useTransition } from "react";
import { calculateDatabaseFare } from "@/actions/fare.actions";
import { requestRide, updateRideStatus } from "@/actions/ride.actions";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import type { Ride, RideStatus } from "@/types/ride.types";
import AddressAutocomplete, { type PlaceResult } from "./AddressAutocomplete";
import { DriverNavLinks } from "./NavLinks";

type TransitionStatus = Exclude<RideStatus, "REQUESTED">;

type TripDirection = "Outbound" | "Inbound";

type RequestGroup = {
    id: string;
    direction: TripDirection;
    town: string;
    dayKey: string;
    dayLabel: string;
    rides: Ride[];
};

function toWhatsAppNumber(phone: string) {
    const digits = phone.replace(/\D/g, "");
    if (digits.startsWith("0") && digits.length === 10) {
        return `27${digits.slice(1)}`;
    }
    return digits;
}

function isBethlehemAddress(address: string): boolean {
    const lower = address.toLowerCase();
    return lower.includes("bethlehem") || lower.includes("dihlabeng");
}

function getTripDirection(pickupAddress: string): TripDirection {
    return isBethlehemAddress(pickupAddress) ? "Outbound" : "Inbound";
}

function getDestinationTown(address: string): string {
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

function getDepartureDayInfo(departureTime: string): {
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

function groupByDestinationAndDay(rides: Ride[], direction: TripDirection): RequestGroup[] {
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

export default function RideDashboard({
    initialRides,
    role,
}: {
    initialRides: Ride[];
    role: "RIDER" | "DRIVER";
}) {
    const [rides, setRides] = useState<Ride[]>(initialRides);
    const [state, formAction, isPending] = useActionState(requestRide, null);
    const [, startTransition] = useTransition();

    const [pickup, setPickup] = useState<PlaceResult | null>(null);
    const [dropoff, setDropoff] = useState<PlaceResult | null>(null);
    const [seats, setSeats] = useState(1);
    const [fare, setFare] = useState("");
    const [routeLabel, setRouteLabel] = useState<string | null>(null);
    const [calculatingFare, setCalculatingFare] = useState(false);
    const [selectedDestination, setSelectedDestination] = useState<string>("All");
    const [openSections, setOpenSections] = useState<Record<TripDirection, boolean>>({
        Outbound: true,
        Inbound: true,
    });

    const [optimisticRides, setOptimisticRides] = useOptimistic(
        rides,
        (currentRides, { rideId, status }: { rideId: string; status: TransitionStatus }) =>
            currentRides.map((r) => (r.ride_id === rideId ? { ...r, status } : r)),
    );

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

    const toggleSection = (direction: TripDirection) => {
        setOpenSections((prev) => ({ ...prev, [direction]: !prev[direction] }));
    };

    const activeRiderTrip = optimisticRides.find(
        (r) => r.status === "REQUESTED" || r.status === "ACCEPTED" || r.status === "IN_PROGRESS",
    );

    const activeDriverRides = optimisticRides.filter(
        (r) => r.status === "ACCEPTED" || r.status === "IN_PROGRESS",
    );
    const requestedRides = optimisticRides.filter((r) => r.status === "REQUESTED");

    const bookedSeats = activeDriverRides.reduce((sum, r) => sum + (r.seats || 1), 0);

    const activeManifestDirection =
        activeDriverRides.length > 0 ? getTripDirection(activeDriverRides[0].pickup_address) : null;
    const activeManifestTown =
        activeDriverRides.length > 0
            ? getDestinationTown(activeDriverRides[0].dropoff_address)
            : null;
    const activeManifestDayKey =
        activeDriverRides.length > 0
            ? getDepartureDayInfo(activeDriverRides[0].departure_time).key
            : null;

    const destinationCounts = requestedRides.reduce<Record<string, number>>((acc, ride) => {
        const town = getDestinationTown(ride.dropoff_address);
        acc[town] = (acc[town] || 0) + 1;
        return acc;
    }, {});

    const destinationTabs = ["All", ...Object.keys(destinationCounts)];
    const activeFilter =
        selectedDestination !== "All" && !destinationCounts[selectedDestination]
            ? "All"
            : selectedDestination;

    const filteredRequests =
        activeFilter === "All"
            ? requestedRides
            : requestedRides.filter((r) => getDestinationTown(r.dropoff_address) === activeFilter);

    const outboundRequests = filteredRequests.filter(
        (r) => getTripDirection(r.pickup_address) === "Outbound",
    );
    const inboundRequests = filteredRequests.filter(
        (r) => getTripDirection(r.pickup_address) === "Inbound",
    );

    const directionSections: {
        direction: TripDirection;
        subtitle: string;
        rides: Ride[];
        groups: RequestGroup[];
    }[] = [
        {
            direction: "Outbound",
            subtitle: "From Bethlehem",
            rides: outboundRequests,
            groups: groupByDestinationAndDay(outboundRequests, "Outbound"),
        },
        {
            direction: "Inbound",
            subtitle: "Return to Bethlehem",
            rides: inboundRequests,
            groups: groupByDestinationAndDay(inboundRequests, "Inbound"),
        },
    ];

    const renderRideCard = (ride: Ride, mismatchWarning?: string | null) => {
        const dep = getDepartureDayInfo(ride.departure_time);
        const direction = getTripDirection(ride.pickup_address);

        return (
            <Card key={ride.ride_id} className="rounded-2xl">
                <CardContent className="p-4 space-y-3">
                    <div className="flex justify-between items-start gap-2">
                        <div>
                            <p className="text-xs uppercase opacity-60">
                                {ride.status.replace("_", " ")} • {direction} • {ride.seats || 1}{" "}
                                {(ride.seats || 1) === 1 ? "Seat" : "Seats"}
                                {dep.time ? ` • ${dep.label} at ${dep.time}` : ` • ${dep.label}`}
                            </p>
                            <p className="font-medium text-sm mt-1">{ride.pickup_address}</p>
                            <p className="text-sm opacity-80">→ {ride.dropoff_address}</p>
                            {mismatchWarning && (
                                <p className="text-xs opacity-70 mt-1">Note: {mismatchWarning}</p>
                            )}
                        </div>
                        <span className="font-bold text-base shrink-0">R {ride.fare}</span>
                    </div>

                    {ride.rider_phone && ride.status !== "REQUESTED" && (
                        <div className="flex items-center justify-between px-3 py-2 rounded-xl border text-xs">
                            <span className="font-medium">{ride.rider_phone}</span>
                            <div className="flex gap-2">
                                <a
                                    href={`tel:${ride.rider_phone}`}
                                    className={buttonVariants({
                                        size: "sm",
                                        className: "h-7 px-2.5 text-xs rounded-lg",
                                    })}
                                >
                                    <Phone className="w-3 h-3 mr-1" /> Call
                                </a>
                                <a
                                    href={`https://wa.me/${toWhatsAppNumber(ride.rider_phone)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={buttonVariants({
                                        size: "sm",
                                        variant: "secondary",
                                        className: "h-7 px-2.5 text-xs rounded-lg",
                                    })}
                                >
                                    <MessageCircle className="w-3 h-3 mr-1" /> WhatsApp
                                </a>
                            </div>
                        </div>
                    )}

                    {ride.status === "ACCEPTED" && (
                        <DriverNavLinks
                            lat={ride.pickup_lat}
                            lng={ride.pickup_lng}
                            address={ride.pickup_address}
                            label="Navigate to Pickup"
                        />
                    )}

                    {ride.status === "IN_PROGRESS" && (
                        <DriverNavLinks
                            lat={ride.dropoff_lat}
                            lng={ride.dropoff_lng}
                            address={ride.dropoff_address}
                            label="Navigate to Dropoff"
                        />
                    )}

                    <div className="flex gap-2 pt-1">
                        {ride.status === "REQUESTED" && (
                            <Button
                                onClick={() => handleStatusChange(ride.ride_id, "ACCEPTED")}
                                disabled={bookedSeats + (ride.seats || 1) > 4}
                                className="flex-1 rounded-xl"
                            >
                                {bookedSeats + (ride.seats || 1) > 4
                                    ? "Not Enough Seats"
                                    : `Accept (${ride.seats || 1} ${(ride.seats || 1) === 1 ? "Seat" : "Seats"})`}
                            </Button>
                        )}

                        {ride.status === "ACCEPTED" && (
                            <Button
                                variant="secondary"
                                onClick={() => handleStatusChange(ride.ride_id, "IN_PROGRESS")}
                                className="flex-1 rounded-xl"
                            >
                                Start Trip
                            </Button>
                        )}

                        {ride.status === "IN_PROGRESS" && (
                            <Button
                                onClick={() => handleStatusChange(ride.ride_id, "COMPLETED")}
                                className="flex-1 rounded-xl flex items-center justify-center gap-1"
                            >
                                <CheckCircle2 className="w-4 h-4" /> Complete & Collect R{ride.fare}
                            </Button>
                        )}
                    </div>
                </CardContent>
            </Card>
        );
    };

    return (
        <div className="max-w-md mx-auto p-4 space-y-6">
            {/* RIDER VIEW */}
            {role === "RIDER" && !activeRiderTrip && (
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
                                <input
                                    type="hidden"
                                    name="dropoff_lat"
                                    value={dropoff?.lat ?? ""}
                                />
                                <input
                                    type="hidden"
                                    name="dropoff_lng"
                                    value={dropoff?.lng ?? ""}
                                />

                                {/* Contact Cell Number */}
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

                                {/* Full-Width Stacked Rows */}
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
                                        <Label
                                            htmlFor="departure_time"
                                            className="text-[11px] opacity-70"
                                        >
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

                                {/* Fare Summary */}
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

                            {state?.error && <p className="text-xs font-medium">{state.error}</p>}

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
            )}

            {/* ACTIVE RIDER TRIP CARD */}
            {role === "RIDER" && activeRiderTrip && (
                <Card className="rounded-2xl">
                    <CardContent className="p-5 space-y-4">
                        <div className="flex justify-between items-center">
                            <Badge variant="secondary" className="uppercase tracking-wider">
                                {activeRiderTrip.status.replace("_", " ")} •{" "}
                                {activeRiderTrip.seats || 1}{" "}
                                {(activeRiderTrip.seats || 1) === 1 ? "Seat" : "Seats"}
                            </Badge>
                            <span className="font-bold text-lg">R {activeRiderTrip.fare}</span>
                        </div>

                        <div className="text-sm space-y-1">
                            <p>
                                <span className="opacity-70">From: </span>
                                <span className="font-medium">
                                    {activeRiderTrip.pickup_address}
                                </span>
                            </p>
                            <p>
                                <span className="opacity-70">To: </span>
                                <span className="font-medium">
                                    {activeRiderTrip.dropoff_address}
                                </span>
                            </p>
                            {activeRiderTrip.rider_phone && (
                                <p>
                                    <span className="opacity-70">Contact: </span>
                                    <span className="font-medium">
                                        {activeRiderTrip.rider_phone}
                                    </span>
                                </p>
                            )}
                        </div>

                        {activeRiderTrip.status === "REQUESTED" && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() =>
                                    handleStatusChange(activeRiderTrip.ride_id, "CANCELLED")
                                }
                                className="w-full rounded-xl"
                            >
                                Cancel Request
                            </Button>
                        )}
                    </CardContent>
                </Card>
            )}

            {/* DRIVER VIEW */}
            {role === "DRIVER" && (
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-semibold flex items-center gap-2">
                            <Car className="w-5 h-5" /> Available & Active Trips
                        </h2>
                        <Badge variant="secondary" className="flex items-center gap-1">
                            <Users className="w-3.5 h-3.5" /> {bookedSeats} / 4 Seats
                        </Badge>
                    </div>

                    {optimisticRides.length === 0 && (
                        <Card className="rounded-2xl">
                            <CardContent className="p-6 text-center text-sm opacity-70">
                                No ride requests right now. Waiting for passengers...
                            </CardContent>
                        </Card>
                    )}

                    {/* Active Manifest Pinned at Top */}
                    {activeDriverRides.length > 0 && (
                        <div className="space-y-2">
                            <p className="text-xs font-semibold uppercase tracking-wider opacity-70">
                                Active Manifest
                                {activeManifestDirection ? ` • ${activeManifestDirection}` : ""}
                                {activeManifestTown ? ` to ${activeManifestTown}` : ""}
                            </p>
                            {activeDriverRides.map((ride) => renderRideCard(ride))}
                        </div>
                    )}

                    {/* Destination Filter Pills */}
                    {requestedRides.length > 0 && (
                        <div className="flex gap-1.5 overflow-x-auto pb-1">
                            {destinationTabs.map((town) => {
                                const count =
                                    town === "All"
                                        ? requestedRides.length
                                        : destinationCounts[town] || 0;
                                return (
                                    <Button
                                        key={town}
                                        type="button"
                                        size="sm"
                                        variant={activeFilter === town ? "default" : "outline"}
                                        onClick={() => setSelectedDestination(town)}
                                        className="rounded-full text-xs shrink-0"
                                    >
                                        {town} ({count})
                                    </Button>
                                );
                            })}
                        </div>
                    )}

                    {/* Collapsible Outbound & Inbound Sections */}
                    {requestedRides.length > 0 && (
                        <div className="space-y-3">
                            {directionSections.map(
                                ({ direction, subtitle, rides: dirRides, groups }) => {
                                    const isOpen = openSections[direction];
                                    const totalDirectionSeats = dirRides.reduce(
                                        (sum, r) => sum + (r.seats || 1),
                                        0,
                                    );

                                    return (
                                        <div
                                            key={direction}
                                            className="rounded-2xl border overflow-hidden"
                                        >
                                            <button
                                                type="button"
                                                onClick={() => toggleSection(direction)}
                                                aria-expanded={isOpen}
                                                className="w-full flex items-center justify-between px-4 py-3 text-left"
                                            >
                                                <div className="flex items-center gap-2">
                                                    {isOpen ? (
                                                        <ChevronDown className="w-4 h-4 shrink-0" />
                                                    ) : (
                                                        <ChevronRight className="w-4 h-4 shrink-0" />
                                                    )}
                                                    <div>
                                                        <p className="text-sm font-semibold">
                                                            {direction}
                                                        </p>
                                                        <p className="text-xs opacity-70">
                                                            {subtitle}
                                                        </p>
                                                    </div>
                                                </div>

                                                <Badge variant="secondary" className="text-xs">
                                                    {dirRides.length}{" "}
                                                    {dirRides.length === 1 ? "request" : "requests"}{" "}
                                                    • {totalDirectionSeats}{" "}
                                                    {totalDirectionSeats === 1 ? "seat" : "seats"}
                                                </Badge>
                                            </button>

                                            {isOpen && (
                                                <div className="px-3 pb-3 space-y-3">
                                                    {groups.length === 0 ? (
                                                        <p className="text-xs opacity-70 px-1 py-2">
                                                            No {direction.toLowerCase()} requests
                                                            matching this filter.
                                                        </p>
                                                    ) : (
                                                        groups.map((group) => {
                                                            const hasActiveManifest =
                                                                activeDriverRides.length > 0;
                                                            const matchesManifest =
                                                                hasActiveManifest &&
                                                                activeManifestDirection ===
                                                                    group.direction &&
                                                                activeManifestTown === group.town &&
                                                                activeManifestDayKey ===
                                                                    group.dayKey;

                                                            const mismatchWarning =
                                                                hasActiveManifest &&
                                                                !matchesManifest
                                                                    ? `Active manifest is ${activeManifestDirection} to ${activeManifestTown}`
                                                                    : null;

                                                            return (
                                                                <div
                                                                    key={group.id}
                                                                    className="space-y-2 rounded-xl border p-2.5"
                                                                >
                                                                    <div className="flex items-center justify-between gap-2 px-1">
                                                                        <span className="text-xs font-semibold">
                                                                            {group.town} •{" "}
                                                                            {group.dayLabel}
                                                                        </span>
                                                                        <span className="text-xs opacity-70">
                                                                            {group.rides.length}{" "}
                                                                            {group.rides.length ===
                                                                            1
                                                                                ? "ride"
                                                                                : "rides"}
                                                                        </span>
                                                                    </div>

                                                                    <div className="space-y-2">
                                                                        {group.rides.map((ride) =>
                                                                            renderRideCard(
                                                                                ride,
                                                                                mismatchWarning,
                                                                            ),
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            );
                                                        })
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                },
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
