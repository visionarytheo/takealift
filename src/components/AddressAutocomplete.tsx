// src/components/AddressAutoComplete.tsx
"use client";

import { Loader2, LocateFixed, MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export type PlaceResult = {
    label: string;
    lat: number;
    lng: number;
};

type GeoapifyFeatureProperties = {
    formatted?: string;
    address_line1?: string;
    address_line2?: string;
    housenumber?: string;
    street?: string;
    suburb?: string;
    district?: string;
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    lat?: number;
    lon?: number;
};

type GeoapifyFeature = {
    properties?: GeoapifyFeatureProperties;
    geometry?: {
        coordinates?: [number, number];
    };
};

type GeoapifyResponse = {
    features?: GeoapifyFeature[];
};

const BETHLEHEM_LAT = -28.2308;
const BETHLEHEM_LON = 28.3071;
const GEOAPIFY_API_KEY = process.env.NEXT_PUBLIC_GEOAPIFY_API_KEY ?? "";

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
    const [lookupError, setLookupError] = useState<string | null>(null);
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
            setLookupError(null);
            return;
        }

        if (!GEOAPIFY_API_KEY) {
            setSuggestions([]);
            setIsOpen(false);
            setLookupError("Address lookup unavailable (missing API key).");
            return;
        }

        const controller = new AbortController();
        const timer = setTimeout(async () => {
            setLoading(true);
            setLookupError(null);

            try {
                const params = new URLSearchParams({
                    text: trimmed,
                    limit: "6",
                    lang: "en",
                    filter: "countrycode:za",
                    bias: `proximity:${BETHLEHEM_LON},${BETHLEHEM_LAT}`,
                    apiKey: GEOAPIFY_API_KEY,
                });

                const res = await fetch(
                    `https://api.geoapify.com/v1/geocode/autocomplete?${params.toString()}`,
                    { signal: controller.signal },
                );

                if (!res.ok) {
                    setSuggestions([]);
                    setIsOpen(false);
                    setLookupError("Address lookup unavailable right now. Please try again.");
                    return;
                }

                const data = (await res.json()) as GeoapifyResponse;
                const seenLabels = new Set<string>();
                const results: PlaceResult[] = [];

                for (const feature of data.features ?? []) {
                    const p = feature.properties;
                    const coords = feature.geometry?.coordinates;
                    const lng = coords?.[0] ?? p?.lon;
                    const lat = coords?.[1] ?? p?.lat;

                    if (typeof lat !== "number" || typeof lng !== "number") {
                        continue;
                    }

                    const label =
                        p?.formatted?.trim() ||
                        [p?.address_line1, p?.address_line2]
                            .filter((part): part is string => Boolean(part))
                            .join(", ");

                    if (!label || seenLabels.has(label.toLowerCase())) {
                        continue;
                    }

                    seenLabels.add(label.toLowerCase());
                    results.push({ label, lat, lng });
                }

                setSuggestions(results);
                setIsOpen(results.length > 0);
            } catch (err: unknown) {
                if (!(err instanceof DOMException && err.name === "AbortError")) {
                    setSuggestions([]);
                    setIsOpen(false);
                    setLookupError("Could not reach address lookup service.");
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
        setLookupError(null);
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

                if (GEOAPIFY_API_KEY) {
                    try {
                        const params = new URLSearchParams({
                            lat: String(lat),
                            lon: String(lng),
                            lang: "en",
                            apiKey: GEOAPIFY_API_KEY,
                        });
                        const res = await fetch(
                            `https://api.geoapify.com/v1/geocode/reverse?${params.toString()}`,
                        );
                        if (res.ok) {
                            const data = (await res.json()) as GeoapifyResponse;
                            const p = data.features?.[0]?.properties;
                            const formatted = p?.formatted?.trim();
                            if (formatted) {
                                label = `${formatted} (GPS Pin)`;
                            } else if (p) {
                                const parts = [
                                    p.housenumber && p.street
                                        ? `${p.housenumber} ${p.street}`
                                        : p.street || p.address_line1,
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

            {lookupError && <p className="text-xs text-amber-600 px-1">{lookupError}</p>}
            {geoError && <p className="text-xs text-amber-600 px-1">{geoError}</p>}
        </div>
    );
}
