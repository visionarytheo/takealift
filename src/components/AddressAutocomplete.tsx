// src/components/AddressAutoComplete.tsx
"use client";

import { Loader2, LocateFixed, MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export type PlaceResult = {
    label: string;
    lat: number;
    lng: number;
};

type PhotonProperties = {
    housenumber?: string;
    street?: string;
    name?: string;
    suburb?: string;
    district?: string;
    city?: string;
    town?: string;
    village?: string;
    state?: string;
};

type PhotonFeature = {
    properties?: PhotonProperties;
    geometry?: {
        coordinates?: [number, number];
    };
};

type PhotonResponse = {
    features?: PhotonFeature[];
};

const SA_BBOX = "16.45,-34.84,32.89,-22.12";
const BETHLEHEM_LAT = -28.2308;
const BETHLEHEM_LON = 28.3071;

export default function AddressAutocomplete({
    name,
    placeholder,
    iconColor = "text-zinc-400",
    value,
    allowCurrentLocation = false,
    onSelect,
}: {
    name: string;
    placeholder: string;
    iconColor?: string;
    value?: string;
    allowCurrentLocation?: boolean;
    onSelect: (place: PlaceResult) => void;
}) {
    const [query, setQuery] = useState(value ?? "");
    const [suggestions, setSuggestions] = useState<PlaceResult[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [locating, setLocating] = useState(false);
    const [geoError, setGeoError] = useState<string | null>(null);
    const skipNextFetch = useRef(false);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (value !== undefined) {
            setQuery((prev) => {
                if (value !== prev) {
                    skipNextFetch.current = true;
                    return value;
                }
                return prev;
            });
        }
    }, [value]);

    useEffect(() => {
        const handleOutsideClick = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);
        return () => document.removeEventListener("mousedown", handleOutsideClick);
    }, []);

    useEffect(() => {
        if (skipNextFetch.current) {
            skipNextFetch.current = false;
            return;
        }

        const trimmed = query.trim();
        if (trimmed.length < 3) {
            setSuggestions([]);
            setIsOpen(false);
            return;
        }

        const controller = new AbortController();
        const timer = setTimeout(async () => {
            setLoading(true);
            try {
                const params = new URLSearchParams({
                    q: trimmed,
                    limit: "6",
                    lang: "en",
                    lat: String(BETHLEHEM_LAT),
                    lon: String(BETHLEHEM_LON),
                    bbox: SA_BBOX,
                });

                const res = await fetch(`https://photon.komoot.io/api/?${params.toString()}`, {
                    signal: controller.signal,
                });

                if (!res.ok) {
                    setSuggestions([]);
                    setIsOpen(false);
                    return;
                }

                const data = (await res.json()) as PhotonResponse;

                const typedNumberMatch = trimmed.match(/^(\d+[A-Za-z/-]*)\s+/);
                const typedNumber = typedNumberMatch ? typedNumberMatch[1] : null;

                const commaParts = trimmed
                    .split(",")
                    .slice(1)
                    .map((s) => s.trim())
                    .filter(Boolean);

                const seenLabels = new Set<string>();
                const results: PlaceResult[] = [];

                for (const feature of data.features ?? []) {
                    const coords = feature.geometry?.coordinates;
                    if (!coords || coords.length < 2) {
                        continue;
                    }

                    const p = feature.properties ?? {};
                    const houseNo = p.housenumber || typedNumber;

                    const primaryLine = p.street || p.name || "";
                    const firstSegment =
                        houseNo && primaryLine && !primaryLine.startsWith(houseNo)
                            ? `${houseNo} ${primaryLine}`
                            : primaryLine;

                    const baseParts = [
                        firstSegment,
                        p.street && p.name && p.name !== p.street ? p.name : null,
                        p.suburb || p.district,
                        p.city || p.town || p.village,
                        p.state,
                    ]
                        .filter((part): part is string => Boolean(part))
                        .filter((v, i, arr) => arr.indexOf(v) === i);

                    const joinedLower = baseParts.join(" ").toLowerCase();
                    for (const extra of commaParts) {
                        if (!joinedLower.includes(extra.toLowerCase())) {
                            const capitalized = extra.replace(/\b\w/g, (c) => c.toUpperCase());
                            baseParts.splice(1, 0, capitalized);
                        }
                    }

                    const label = baseParts.join(", ");
                    if (!label || seenLabels.has(label.toLowerCase())) {
                        continue;
                    }

                    seenLabels.add(label.toLowerCase());
                    results.push({
                        label,
                        lng: coords[0],
                        lat: coords[1],
                    });
                }

                setSuggestions(results);
                setIsOpen(results.length > 0);
            } catch (err: unknown) {
                if (!(err instanceof DOMException && err.name === "AbortError")) {
                    setSuggestions([]);
                }
            } finally {
                setLoading(false);
            }
        }, 350);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [query]);

    const handleChoose = (place: PlaceResult) => {
        skipNextFetch.current = true;
        setQuery(place.label);
        setIsOpen(false);
        setGeoError(null);
        onSelect(place);
    };

    const handleShareCurrentLocation = () => {
        if (!navigator.geolocation) {
            setGeoError("GPS location is not supported by this browser.");
            return;
        }

        setLocating(true);
        setGeoError(null);

        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                const lat = Number(pos.coords.latitude.toFixed(6));
                const lng = Number(pos.coords.longitude.toFixed(6));

                let label = `Pinned Location (${lat}, ${lng})`;
                try {
                    const res = await fetch(
                        `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&lang=en`,
                    );
                    if (res.ok) {
                        const data = (await res.json()) as PhotonResponse;
                        const p = data.features?.[0]?.properties;
                        if (p) {
                            const parts = [
                                p.housenumber && p.street
                                    ? `${p.housenumber} ${p.street}`
                                    : p.street || p.name,
                                p.suburb || p.district,
                                p.city || p.town || p.village,
                            ].filter(Boolean);
                            if (parts.length > 0) {
                                label = `${parts.join(", ")} (GPS Pin)`;
                            }
                        }
                    }
                } catch {
                    // Keep raw GPS coordinates label if reverse geocoding fails
                }

                setLocating(false);
                handleChoose({ label, lat, lng });
            },
            (err) => {
                setLocating(false);
                if (err.code === err.PERMISSION_DENIED) {
                    setGeoError(
                        "Location permission blocked. Please type your pickup address instead.",
                    );
                } else {
                    setGeoError("Could not get GPS signal. Please type your pickup address.");
                }
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
        );
    };

    return (
        <div ref={containerRef} className="space-y-1">
            <div className="relative">
                <MapPin className={`w-4 h-4 absolute left-3 top-3.5 ${iconColor}`} />
                <input
                    name={name}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => suggestions.length > 0 && setIsOpen(true)}
                    onKeyDown={(e) => {
                        if (e.key === "Escape") {
                            setIsOpen(false);
                        }
                    }}
                    placeholder={placeholder}
                    autoComplete="off"
                    required
                    className={`w-full pl-9 ${
                        allowCurrentLocation ? "pr-10" : "pr-8"
                    } py-2.5 border border-zinc-300 rounded-xl text-sm text-zinc-900 placeholder:text-zinc-400 bg-white focus:outline-none focus:ring-2 focus:ring-black`}
                />

                {loading || locating ? (
                    <Loader2 className="w-4 h-4 animate-spin absolute right-3 top-3.5 text-zinc-400" />
                ) : (
                    allowCurrentLocation && (
                        <button
                            type="button"
                            onClick={handleShareCurrentLocation}
                            title="Share my current location"
                            className="absolute right-2.5 top-2 p-1 rounded-lg text-emerald-600 hover:bg-emerald-50"
                        >
                            <LocateFixed className="w-4 h-4" />
                        </button>
                    )
                )}

                {isOpen && suggestions.length > 0 && (
                    <ul className="absolute z-50 mt-1 w-full bg-white border border-zinc-200 rounded-xl shadow-lg max-h-56 overflow-y-auto divide-y">
                        {suggestions.map((place, idx) => (
                            <li key={`${place.lat}-${place.lng}-${idx}`}>
                                <button
                                    type="button"
                                    onClick={() => handleChoose(place)}
                                    className="w-full text-left px-3 py-2.5 text-xs hover:bg-zinc-50 flex items-start gap-2"
                                >
                                    <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-zinc-400" />
                                    <span className="line-clamp-2 text-zinc-900">
                                        {place.label}
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {allowCurrentLocation && (
                <button
                    type="button"
                    onClick={handleShareCurrentLocation}
                    disabled={locating}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:text-emerald-800 px-1"
                >
                    <LocateFixed className="w-3.5 h-3.5" />
                    {locating ? "Getting your GPS location..." : "Share my current location"}
                </button>
            )}

            {geoError && <p className="text-xs text-amber-600 px-1">{geoError}</p>}
        </div>
    );
}
