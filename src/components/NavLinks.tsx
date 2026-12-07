import { Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DriverNavLinks({
    lat,
    lng,
    address,
    label,
}: {
    lat: number | null;
    lng: number | null;
    address: string;
    label: string;
}) {
    const destination = lat && lng ? `${lat},${lng}` : encodeURIComponent(address);

    const wazeUrl =
        lat && lng
            ? `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`
            : `https://waze.com/ul?q=${encodeURIComponent(address)}&navigate=yes`;

    const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${destination}`;

    return (
        <div className="p-3 rounded-xl border space-y-2">
            <p className="text-xs font-medium opacity-70 flex items-center gap-1">
                <Navigation className="w-3.5 h-3.5" /> {label}
            </p>
            <div className="flex gap-2">
                <Button size="sm" className="flex-1 rounded-lg text-xs">
                    <a href={wazeUrl} target="_blank" rel="noopener noreferrer">
                        Open in Waze
                    </a>
                </Button>
                <Button size="sm" variant="outline" className="flex-1 rounded-lg text-xs">
                    <a href={googleMapsUrl} target="_blank" rel="noopener noreferrer">
                        Google Maps
                    </a>
                </Button>
            </div>
        </div>
    );
}
