// src/app/dashboard/settings/page.tsx
import { redirect } from "next/navigation";
import { PhoneForm } from "@/components/settings/PhoneForm";
import { getInviteByToken } from "@/queries/invite.queries";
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

    const inviteRecord = invite ? await getInviteByToken(invite) : undefined;
    const prefilledPhone = dbUser?.phone ?? inviteRecord?.phone_number ?? "";

    return (
        <main className="mx-auto max-w-md px-4 py-8 space-y-6">
            <div className="space-y-1">
                <h1 className="text-xl font-semibold tracking-tight">
                    {inviteRecord ? "Confirm Your Cell Number" : "Account Settings"}
                </h1>
                <p className="text-sm text-muted-foreground">
                    {inviteRecord
                        ? `Confirm your number to claim ${inviteRecord.inviter_name ?? inviteRecord.inviter_user_code}'s invite.`
                        : "Add your cell number so you can book or accept lifts."}
                </p>
            </div>

            <PhoneForm initialPhone={prefilledPhone} inviteToken={invite} />
        </main>
    );
}
