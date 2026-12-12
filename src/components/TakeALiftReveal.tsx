"use client";

import { Plus_Jakarta_Sans } from "next/font/google";
import { type CSSProperties, useEffect } from "react";

const brandFont = Plus_Jakarta_Sans({
    subsets: ["latin"],
    weight: ["700"],
});

export interface TakeALiftRevealProps {
    theme?: "dark" | "light";
    onComplete?: () => void;
    className?: string;
}

interface VectorOffsetStyle extends CSSProperties {
    "--dx": string;
    "--dy": string;
}

export default function TakeALiftReveal({
    theme = "dark",
    onComplete,
    className = "",
}: TakeALiftRevealProps) {
    const isDark = theme === "dark";

    useEffect(() => {
        if (!onComplete) return;
        const timer = window.setTimeout(() => {
            onComplete();
        }, 2000);

        return () => window.clearTimeout(timer);
    }, [onComplete]);

    const piece1Style: VectorOffsetStyle = { "--dx": "-28px", "--dy": "-28px" };
    const piece2Style: VectorOffsetStyle = { "--dx": "28px", "--dy": "28px" };
    const piece3Style: VectorOffsetStyle = { "--dx": "24px", "--dy": "-24px" };

    return (
        <div
            className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden transition-colors duration-300 ${
                isDark ? "bg-black text-white" : "bg-white text-black"
            } ${className}`}
        >
            <div className="flex items-center gap-4">
                <svg
                    className={`h-16 w-auto shrink-0 ${isDark ? "fill-white" : "fill-black"}`}
                    viewBox="0 0 200 175"
                    fill="none"
                    xmlns="http://w3.org"
                    aria-label="TakeALift Logo"
                >
                    <g clipPath="url(#clip0_1_1381)">
                        {/* Piece 1: Interlocking T & A Chevron */}
                        <path
                            style={piece1Style}
                            className="opacity-0 animate-tal-snap-1"
                            d="M17.1203 0C19.0555 0.227 22.7285 0.13524 24.7507 0.13649L38.0257 0.137497L81.7905 0.136246L127.902 0.123245L141.045 0.142502C143.59 0.157502 147.178 0.295494 149.625 0.0314941C145.527 6.85574 140.938 15.029 137.12 22.0002L87.1877 21.9685C79.764 34.4875 72.4045 47.8433 65.143 60.5078C55.933 76.5703 46.3307 92.8118 37.3485 108.971L62.1947 109.002L90.6492 59.3087C93.5972 54.0942 96.784 49.0057 99.6048 43.7267L124.656 43.6785C127.697 49.9045 132.207 57.077 135.71 63.2972L162.99 111.053C166.705 117.557 170.855 124.24 174.315 130.802L149.295 130.787C148.885 129.92 148.372 128.99 147.925 128.13C144.432 122.49 140.723 115.576 137.38 109.76L112.007 65.4672C110.74 68.1165 108.204 72.3063 106.689 74.9745L95.4015 94.6545L62.9285 151.325C58.591 158.957 53.9092 166.64 49.7952 174.377C41.489 174.305 33.0862 174.477 24.818 174.302C25.5885 173.05 26.2545 171.642 27.0042 170.355C34.6417 157.24 41.9772 143.915 49.7177 130.865C40.3022 130.772 30.886 130.747 21.47 130.792C14.5515 130.795 6.86925 130.635 0 130.867C1.486 127.545 4.0975 123.365 5.96049 120.117L17.522 100.019C32.2708 74.1285 47.8417 47.9357 62.2592 21.9512L4.7005 21.935C8.378 15.0755 13.8158 6.81 17.1203 0Z"
                        />

                        {/* Piece 2: Lower-Right L Base */}
                        <path
                            style={piece2Style}
                            className="opacity-0 animate-tal-snap-2"
                            d="M117.816 98.6267C118.774 99.1227 129.05 117.682 130.52 120.192L111.979 152.525C121.533 152.342 131.74 152.52 141.342 152.52L199.41 152.522C195.295 159.755 190.79 166.977 186.943 174.347C182.88 174.405 178.733 174.365 174.663 174.365L107.423 174.362L86.358 174.36C82.8453 174.36 78.084 174.222 74.647 174.447C77.4588 169.082 80.885 163.385 83.9092 158.057L106.005 119.495C109.92 112.661 114.119 105.55 117.816 98.6267Z"
                        />

                        {/* Piece 3: Top-Right Accent Diamond */}
                        <path
                            style={piece3Style}
                            className="opacity-0 animate-tal-snap-3"
                            d="M161.725 22.1097C162.583 22.5965 172.625 40.8052 174.36 43.5805C172.61 47.202 169.575 52.1235 167.522 55.7075C163.7 62.4995 159.8 69.2482 155.827 75.9525C154.272 74.3587 144.948 57.2547 143.353 54.3367C144.43 51.977 146.775 48.3275 148.11 45.9295C152.53 37.9917 157.478 30.1287 161.725 22.1097Z"
                        />
                    </g>
                    <defs>
                        <clipPath id="clip0_1_1381">
                            <rect width="199.41" height="174.447" fill="white" />
                        </clipPath>
                    </defs>
                </svg>

                {/* Wordmark Mask & Reveal (Padding prevents clipping on the "T") */}
                <div className="max-w-0 overflow-hidden py-1 pr-2 animate-tal-expand">
                    <span
                        className={`${brandFont.className} inline-block whitespace-nowrap text-4xl font-bold tracking-tight opacity-0 animate-tal-wordmark`}
                    >
                        TakeALift
                    </span>
                </div>
            </div>
        </div>
    );
}
