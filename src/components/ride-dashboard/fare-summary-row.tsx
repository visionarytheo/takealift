// src/components/ride-dashboard/fare-summary-row.tsx
"use client";

interface FareSummaryRowProps {
    calculatingFare: boolean;
    routeLabel: string | null;
    fare: string;
    onFareChange: (value: string) => void;
}

export function FareSummaryRow({
    calculatingFare,
    routeLabel,
    fare,
    onFareChange,
}: FareSummaryRowProps) {
    return (
        <div className="flex items-center justify-between px-3 py-2.5 rounded-xl border text-sm">
            <span className="text-xs font-medium opacity-75">
                {calculatingFare ? "Checking route fare..." : routeLabel || "Total Fare (ZAR)"}
            </span>
            <div className="flex items-center gap-1 font-bold">
                <span>R</span>
                <input
                    type="number"
                    step="0.01"
                    min="1"
                    value={fare}
                    onChange={(e) => onFareChange(e.target.value)}
                    placeholder="0.00"
                    required
                    className="w-20 text-right bg-transparent focus:outline-none"
                />
            </div>
        </div>
    );
}
