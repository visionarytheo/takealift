import Link from "next/link";
import { Icons } from "@/components/icons";
import TakeALiftLogo from "@/components/TakeALiftLogo";
import { signIn } from "@/utils/auth";

interface RightPanelProps {
    redirectTo?: string;
}

export function RightPanel({ redirectTo = "/" }: RightPanelProps) {
    const safeRedirect = redirectTo.startsWith("/") ? redirectTo : "/";

    return (
        <section className="flex flex-col items-center justify-center px-6 py-12 sm:px-12">
            <div className="w-full max-w-sm space-y-8">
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
                        await signIn("google", { redirectTo: safeRedirect });
                    }}
                >
                    <button
                        type="submit"
                        className="inline-flex w-full items-center justify-center gap-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-background px-4 py-3 text-sm font-medium text-foreground shadow-xs transition-all hover:bg-zinc-100 dark:hover:bg-zinc-900 active:scale-[0.99] cursor-pointer"
                    >
                        <Icons.google2 className="h-4 w-4 shrink-0" />
                        <span>Continue with Google</span>
                    </button>
                </form>

                <p className="text-center lg:text-left text-xs leading-relaxed text-muted-foreground">
                    By signing in, you agree to TakeALift&apos;s{" "}
                    <Link
                        href="/terms"
                        className="underline underline-offset-4 hover:text-foreground"
                    >
                        Terms of Service
                    </Link>{" "}
                    and{" "}
                    <Link
                        href="/privacy"
                        className="underline underline-offset-4 hover:text-foreground"
                    >
                        Privacy Policy
                    </Link>
                    .
                </p>
            </div>
        </section>
    );
}
