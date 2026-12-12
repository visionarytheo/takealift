import SplashOverlay from "@/components/SplashOverlay";
import TakeALiftLogo from "@/components/TakeALiftLogo";
import { signIn } from "@/utils/auth";

function GoogleIcon() {
    return (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0">
            <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.54-1.14 2.85-2.4 3.72v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.21z"
            />
            <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
            />
            <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
            />
            <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
            />
        </svg>
    );
}

export default function SignIn() {
    return (
        <main className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-background">
            <SplashOverlay />

            {/* Left Panel: Brand & Route Showcase (Visible on Desktop) */}
            <section className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-zinc-950 p-12 text-white">
                {/* Subtle diagonal geometric grid matching the TAL logo angles */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#ffffff0a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0a_1px,transparent_1px)] bg-[size:32px_32px]"
                />

                {/* Top Brand Mark (Forced white on dark panel) */}
                <div className="relative z-10 [&_svg]:fill-white [&_span]:text-white">
                    <TakeALiftLogo />
                </div>

                {/* Center Visual: Stylized Route & Lift Graphic */}
                <div className="relative z-10 my-auto max-w-md space-y-6">
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium tracking-wide text-zinc-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                        Smart Ride-Sharing &amp; Package delivery
                    </div>

                    <h2 className="text-4xl font-bold tracking-tight leading-tight">
                        Every trip, moving in the right direction.
                    </h2>

                    <p className="text-base leading-relaxed text-zinc-400">
                        Connect with verified drivers and approved riders heading your way. Fast
                        pickups, transparent routes, and seamless rides.
                    </p>

                    {/* Minimalist Route Card Preview */}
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
                                    <p className="font-medium text-zinc-200">Calton Center</p>
                                </div>
                                <div>
                                    <p className="text-xs text-zinc-500">Destination</p>
                                    <p className="font-medium text-zinc-200">
                                        Dihlabeng Mall
                                    </p>
                                </div>
                            </div>
                            <span className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-white">
                                4 min away
                            </span>
                        </div>
                    </div>
                </div>

                {/* Bottom Footer */}
                <p className="relative z-10 text-xs text-zinc-500">
                    &copy; {new Date().getFullYear()} TakeALift. All rights reserved.
                </p>
            </section>

            {/* Right Panel: Sign-In Form */}
            <section className="flex flex-col items-center justify-center px-6 py-12 sm:px-12">
                <div className="w-full max-w-sm space-y-8">
                    {/* Mobile-only Brand Header (shown when left panel is hidden) */}
                    <div className="flex justify-center lg:hidden">
                        <TakeALiftLogo />
                    </div>

                    <div className="space-y-2 text-center lg:text-left">
                        <h1 className="text-2xl font-bold tracking-tight text-foreground">
                            Sign in to TakeALift
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Continue with your Google account to book or offer a lift.
                        </p>
                    </div>

                    <form
                        action={async () => {
                            "use server";
                            await signIn("google");
                        }}
                    >
                        <button
                            type="submit"
                            className="inline-flex w-full items-center justify-center gap-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-background px-4 py-3 text-sm font-medium text-foreground shadow-xs transition-all hover:bg-zinc-100 dark:hover:bg-zinc-900 active:scale-[0.99] cursor-pointer"
                        >
                            <GoogleIcon />
                            <span>Continue with Google</span>
                        </button>
                    </form>

                    <p className="text-center lg:text-left text-xs leading-relaxed text-muted-foreground">
                        By signing in, you agree to TakeALift&apos;s{" "}
                        <a
                            href="/terms"
                            className="underline underline-offset-4 hover:text-foreground"
                        >
                            Terms of Service
                        </a>{" "}
                        and{" "}
                        <a
                            href="/privacy"
                            className="underline underline-offset-4 hover:text-foreground"
                        >
                            Privacy Policy
                        </a>
                        .
                    </p>
                </div>
            </section>
        </main>
    );
}
