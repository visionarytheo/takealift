import TakeALiftLogo from "@/components/TakeALiftLogo";

interface LeftPanelProps {
    badge?: string;
    headline?: string;
    description?: string;
    pickup?: string;
    destination?: string;
    eta?: string;
}

export function LeftPanel({
    badge = "Smart Ride-Sharing & Package Delivery",
    headline = "Every trip, moving in the right direction.",
    description = "Connect with verified drivers and approved riders heading your way. Fast pickups, transparent routes, and seamless rides.",
    pickup = "Carlton Center",
    destination = "Diepkloof Mall",
    eta = "4 min away",
}: LeftPanelProps) {
    return (
        <section className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-zinc-950 p-12 text-white">
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#ffffff0a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0a_1px,transparent_1px)] bg-[size:32px_32px]"
            />

            <div className="relative z-10 [&_svg]:fill-white [&_span]:text-white">
                <TakeALiftLogo />
            </div>

            <div className="relative z-10 my-auto max-w-md space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium tracking-wide text-zinc-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                    {badge}
                </div>

                <h2 className="text-4xl font-bold tracking-tight leading-tight">{headline}</h2>

                <p className="text-base leading-relaxed text-zinc-400">{description}</p>

                <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur-xs">
                    <div className="flex items-start gap-4">
                        <div className="flex flex-col items-center pt-1">
                            <span className="h-2.5 w-2.5 rounded-full bg-white" />
                            <span className="h-9 w-px bg-zinc-700" />
                            <span className="h-2.5 w-2.5 rotate-45 border border-white bg-zinc-950" />
                        </div>
                        <div className="flex-1 space-y-4 text-sm">
                            <div>
                                <p className="text-xs text-zinc-500">Pickup Point</p>
                                <p className="font-medium text-zinc-200">{pickup}</p>
                            </div>
                            <div>
                                <p className="text-xs text-zinc-500">Destination</p>
                                <p className="font-medium text-zinc-200">{destination}</p>
                            </div>
                        </div>
                        <span className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-white">
                            {eta}
                        </span>
                    </div>
                </div>
            </div>

            <p className="relative z-10 text-xs text-zinc-500">
                &copy; {new Date().getFullYear()} TakeALift. All rights reserved.
            </p>
        </section>
    );
}
