//src/app/auth/signin/page.tsx
import { LeftPanel } from "@/components/_auth/sign-in/left-panel";
import { RightPanel } from "@/components/_auth/sign-in/right-panel";
import SplashOverlay from "@/components/SplashOverlay";

interface SignInPageProps {
    searchParams: Promise<{ callbackUrl?: string }>;
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
    const { callbackUrl } = await searchParams;

    return (
        <main className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-background">
            <SplashOverlay />
            <LeftPanel />
            <RightPanel redirectTo={callbackUrl} />
        </main>
    );
}
