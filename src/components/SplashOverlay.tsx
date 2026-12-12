"use client";

import { useEffect, useState } from "react";
import TakeALiftReveal from "@/components/TakeALiftReveal";

export default function SplashOverlay() {
    const [isFadingOut, setIsFadingOut] = useState(false);
    const [isUnmounted, setIsUnmounted] = useState(false);

    useEffect(() => {
        // 1. Start fading out right after the wordmark finishes revealing (1.75s)
        const fadeTimer = window.setTimeout(() => {
            setIsFadingOut(true);
        }, 1750);

        // 2. Unmount completely after the 500ms CSS fade finishes (2.25s)
        const unmountTimer = window.setTimeout(() => {
            setIsUnmounted(true);
        }, 2250);

        return () => {
            window.clearTimeout(fadeTimer);
            window.clearTimeout(unmountTimer);
        };
    }, []);

    if (isUnmounted) return null;

    return (
        <div
            className={`fixed inset-0 z-50 transition-all duration-500 ease-out ${
                isFadingOut ? "pointer-events-none opacity-0 scale-[1.02]" : "opacity-100 scale-100"
            }`}
        >
            <TakeALiftReveal theme="dark" />
        </div>
    );
}
