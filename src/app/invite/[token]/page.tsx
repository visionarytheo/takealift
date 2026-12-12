// src/app/invite/[token]/page.tsx
import { notFound, redirect } from "next/navigation";
import { RedeemInviteCard } from "@/components/RedeemInviteCard";
import { getInviteByToken } from "@/queries/invite.queries";
import { getUserApprovalById } from "@/queries/user.queries";
import { auth } from "@/utils/auth";

interface InvitePageProps {
    params: Promise<{ token: string }>;
}

export async function generateMetadata({ params }: InvitePageProps) {
    const { token } = await params;
    const invite = await getInviteByToken(token);

    if (!invite) {
        return { title: "Invite Not Found | TakeALift" };
    }

    return {
        title: "You're invited to TakeALift",
        description: `${invite.inviter_name ?? invite.inviter_user_code} invited you to join TakeALift.`,
    };
}

export default async function InvitePage({ params }: InvitePageProps) {
    const { token } = await params;
    const invite = await getInviteByToken(token);

    if (!invite) {
        notFound();
    }

    const session = await auth();
    const currentUser = session?.user?.id ? await getUserApprovalById(session.user.id) : undefined;

    const isExpired = new Date(invite.expires_at).getTime() <= Date.now();
    const isUsed = Boolean(invite.used_at);

    // Immediately route signed-in users without a saved phone straight to confirmation
    if (session?.user?.id && !currentUser?.phone && !isExpired && !isUsed) {
        redirect(`/dashboard/settings?invite=${encodeURIComponent(invite.token)}`);
    }

    return (
        <main className="container mx-auto flex min-h-[70vh] items-center justify-center px-4 py-10">
            <RedeemInviteCard
                token={invite.token}
                inviterName={invite.inviter_name}
                inviterUserCode={invite.inviter_user_code}
                isSignedIn={Boolean(session?.user?.id)}
                hasPhone={Boolean(currentUser?.phone)}
                isExpired={isExpired}
                isUsed={isUsed}
                alreadyApproved={currentUser?.approval_status === "APPROVED"}
            />
        </main>
    );
}
