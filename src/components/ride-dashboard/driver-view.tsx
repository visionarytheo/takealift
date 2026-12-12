//src/components/ride-dashboard/driver-view.tsx
"use client";

import {
    Car,
    CheckCircle2,
    ChevronDown,
    ChevronRight,
    MessageCircle,
    Phone,
    Users,
} from "lucide-react";
import { useState } from "react";
import { DriverNavLinks } from "@/components/NavLinks";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Ride, RideStatus } from "@/types/ride.types";
import {
    getDepartureDayInfo,
    getDestinationTown,
    getTripDirection,
    groupByDestinationAndDay,
    type RequestGroup,
    type TripDirection,
    toWhatsAppNumber,
} from "@/utils/ride-grouping";

type TransitionStatus = Exclude<RideStatus, "REQUESTED">;

interface DriverViewProps {
    rides: Ride[];
    onStatusChange: (rideId: string, status: TransitionStatus) => void;
}

export function DriverView({ rides, onStatusChange }: DriverViewProps) {
    const [selectedDestination, setSelectedDestination] = useState<string>("All");
    const [openSections, setOpenSections] = useState<Record<TripDirection, boolean>>({
        Outbound: true,
        Inbound: true,
    });

    const toggleSection = (direction: TripDirection) => {
        setOpenSections((prev) => ({ ...prev, [direction]: !prev[direction] }));
    };

    const activeDriverRides = rides.filter(
        (r) => r.status === "ACCEPTED" || r.status === "IN_PROGRESS",
    );
    const requestedRides = rides.filter((r) => r.status === "REQUESTED");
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
                                onClick={() => onStatusChange(ride.ride_id, "ACCEPTED")}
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
                                onClick={() => onStatusChange(ride.ride_id, "IN_PROGRESS")}
                                className="flex-1 rounded-xl"
                            >
                                Start Trip
                            </Button>
                        )}

                        {ride.status === "IN_PROGRESS" && (
                            <Button
                                onClick={() => onStatusChange(ride.ride_id, "COMPLETED")}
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
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                    <Car className="w-5 h-5" /> Available & Active Trips
                </h2>
                <Badge variant="secondary" className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> {bookedSeats} / 4 Seats
                </Badge>
            </div>

            {rides.length === 0 && (
                <Card className="rounded-2xl">
                    <CardContent className="p-6 text-center text-sm opacity-70">
                        No ride requests right now. Waiting for passengers...
                    </CardContent>
                </Card>
            )}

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

            {requestedRides.length > 0 && (
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {destinationTabs.map((town) => {
                        const count =
                            town === "All" ? requestedRides.length : destinationCounts[town] || 0;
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

            {requestedRides.length > 0 && (
                <div className="space-y-3">
                    {directionSections.map(({ direction, subtitle, rides: dirRides, groups }) => {
                        const isOpen = openSections[direction];
                        const totalDirectionSeats = dirRides.reduce(
                            (sum, r) => sum + (r.seats || 1),
                            0,
                        );

                        return (
                            <div key={direction} className="rounded-2xl border overflow-hidden">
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
                                            <p className="text-sm font-semibold">{direction}</p>
                                            <p className="text-xs opacity-70">{subtitle}</p>
                                        </div>
                                    </div>

                                    <Badge variant="secondary" className="text-xs">
                                        {dirRides.length}{" "}
                                        {dirRides.length === 1 ? "request" : "requests"} -{" "}
                                        {totalDirectionSeats}{" "}
                                        {totalDirectionSeats === 1 ? "seat" : "seats"}
                                    </Badge>
                                </button>

                                {isOpen && (
                                    <div className="px-3 pb-3 space-y-3">
                                        {groups.length === 0 ? (
                                            <p className="text-xs opacity-70 px-1 py-2">
                                                No {direction.toLowerCase()} requests matching this
                                                filter.
                                            </p>
                                        ) : (
                                            groups.map((group) => {
                                                const hasActiveManifest =
                                                    activeDriverRides.length > 0;
                                                const matchesManifest =
                                                    hasActiveManifest &&
                                                    activeManifestDirection === group.direction &&
                                                    activeManifestTown === group.town &&
                                                    activeManifestDayKey === group.dayKey;

                                                const mismatchWarning =
                                                    hasActiveManifest && !matchesManifest
                                                        ? `Active manifest is ${activeManifestDirection} to ${activeManifestTown}`
                                                        : null;

                                                return (
                                                    <div
                                                        key={group.id}
                                                        className="space-y-2 rounded-xl border p-2.5"
                                                    >
                                                        <div className="flex items-center justify-between gap-2 px-1">
                                                            <span className="text-xs font-semibold">
                                                                {group.town} • {group.dayLabel}
                                                            </span>
                                                            <span className="text-xs opacity-70">
                                                                {group.rides.length}{" "}
                                                                {group.rides.length === 1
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
                    })}
                </div>
            )}
        </div>
    );
}
