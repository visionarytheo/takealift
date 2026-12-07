// src/components/RedeemInviteCard.tsx
"use client";

import { CheckCircle2, Clock, ShieldAlert, UserCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { redeemInviteAction } from "@/actions/invite.actions";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

interface RedeemInviteCardProps {
    token: string;
    inviterName: string | null;
    inviterUserCode: string;
    isSignedIn: boolean;
    hasPhone: boolean;
    isExpired: boolean;
    isUsed: boolean;
    alreadyApproved?: boolean;
}

export function RedeemInviteCard({
    token,
    inviterName,
    inviterUserCode,
    isSignedIn,
    hasPhone,
    isExpired,
    isUsed,
    alreadyApproved = false,
}: RedeemInviteCardProps) {
    const router = useRouter();
    const [isPending, startTransition] = React.useTransition();

    const inviterLabel = inviterName ? `${inviterName} (${inviterUserCode})` : inviterUserCode;

    function handleRedeem() {
        startTransition(async () => {
            const result = await redeemInviteAction(token);

            if (result.error) {
                toast.add({
                    title: "Could not accept invite",
                    description: result.error,
                    type: "error",
                });
                return;
            }

            toast.add({
                title: "Invite accepted",
                description:
                    result.success ??
                    "Invite accepted and linked to your inviter. Your account is pending admin approval.",
                type: "success",
            });

            router.push("/");
            router.refresh();
        });
    }

    return (
        <div className="w-full max-w-md rounded-2xl border bg-card p-6 text-card-foreground shadow-sm space-y-5">
            <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    <UserCheck className="h-4 w-4 text-primary" />
                    <span>TakeALift Invite</span>
                </div>
                <h1 className="text-xl font-semibold tracking-tight">Invited by {inviterLabel}</h1>
                <p className="text-sm text-muted-foreground">
                    Accept this invite to link your account to your inviter for admin review. Your
                    account phone number must match the invite.
                </p>
            </div>

            {alreadyApproved ? (
                <div className="flex items-start gap-3 rounded-xl border bg-muted/40 p-3.5 text-sm">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="space-y-2">
                        <p className="font-medium">Your account is already approved.</p>
                        <Button size="sm" nativeButton={false} render={<Link href="/" />}>
                            Go to Dashboard
                        </Button>
                    </div>
                </div>
            ) : isUsed ? (
                <div className="flex items-start gap-3 rounded-xl border bg-muted/40 p-3.5 text-sm">
                    <ShieldAlert className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                    <p className="text-muted-foreground">This invite link has already been used.</p>
                </div>
            ) : isExpired ? (
                <div className="flex items-start gap-3 rounded-xl border bg-muted/40 p-3.5 text-sm">
                    <Clock className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                    <p className="text-muted-foreground">
                        This invite link has expired (invites last 48 hours).
                    </p>
                </div>
            ) : !isSignedIn ? (
                <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">
                        Sign in first so we can verify your account and phone number.
                    </p>
                    <Button
                        className="w-full"
                        nativeButton={false}
                        render={
                            <Link
                                href={`/auth/signin?callbackUrl=${encodeURIComponent(`/invite/${token}`)}`}
                            />
                        }
                    >
                        Sign in to Accept Invite
                    </Button>
                </div>
            ) : !hasPhone ? (
                <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">
                        Add your phone number in Settings first—we&apos;ll automatically accept your
                        invite as soon as it&apos;s saved.
                    </p>
                    <Button
                        className="w-full"
                        nativeButton={false}
                        render={
                            <Link
                                href={`/dashboard/settings?invite=${encodeURIComponent(token)}`}
                            />
                        }
                    >
                        Add Phone in Settings
                    </Button>
                </div>
            ) : (
                <Button
                    type="button"
                    className="w-full"
                    disabled={isPending}
                    onClick={handleRedeem}
                >
                    {isPending ? "Accepting Invite..." : "Accept Invite"}
                </Button>
            )}
        </div>
    );
}
