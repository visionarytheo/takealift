// src/app/dashboard/settings/page.tsx
import { redirect } from "next/navigation";
import { PhoneForm } from "@/components/settings/PhoneForm";
import { getUserApprovalById } from "@/queries/user.queries";
import { auth } from "@/utils/auth";

interface SettingsPageProps {
    searchParams: Promise<{ invite?: string }>;
}

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
    const session = await auth();

    if (!session?.user?.id) {
        redirect("/auth/signin");
    }

    const [{ invite }, dbUser] = await Promise.all([
        searchParams,
        getUserApprovalById(session.user.id),
    ]);

    return (
        <main className="p-6 space-y-6">
            <div>
                <h1 className="text-xl font-semibold">Account Settings</h1>
                <p className="text-sm text-muted-foreground">
                    Add your cell number so you can book or accept lifts.
                </p>
            </div>

            <PhoneForm initialPhone={dbUser?.phone ?? ""} inviteToken={invite} />
        </main>
    );
}
