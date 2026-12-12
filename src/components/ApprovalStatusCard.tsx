// src/components/ApprovalStatusCard.tsx
import { Clock, ShieldX } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { ApprovalStatus } from "@/types/user.types";

interface ApprovalStatusCardProps {
    status: Exclude<ApprovalStatus, "APPROVED">;
    userCode?: string;
    phone?: string | null;
}

export function ApprovalStatusCard({ status, userCode, phone }: ApprovalStatusCardProps) {
    const isRejected = status === "REJECTED";

    return (
        <div className="mt-6 rounded-2xl border bg-card p-6 text-card-foreground shadow-sm space-y-5">
            <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border bg-muted">
                    {isRejected ? (
                        <ShieldX className="h-5 w-5 text-destructive" />
                    ) : (
                        <Clock className="h-5 w-5 text-foreground" />
                    )}
                </div>
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <h1 className="text-base font-semibold tracking-tight">
                            {isRejected ? "Application Not Approved" : "Approval Pending"}
                        </h1>
                        {userCode && (
                            <span className="rounded-md border bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                                {userCode}
                            </span>
                        )}
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                        {isRejected
                            ? "Your TakeALift membership request was not approved. Reach out to your inviter or an admin if you believe this is a mistake."
                            : "Your number is verified and linked to your inviter. An admin will review your account shortly and message you on WhatsApp once approved."}
                    </p>
                </div>
            </div>

            {phone && (
                <div className="flex items-center justify-between rounded-xl border bg-muted/40 px-3.5 py-2.5 text-xs">
                    <span className="text-muted-foreground">Registered WhatsApp</span>
                    <span className="font-mono font-medium text-foreground">{phone}</span>
                </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
                <Button
                    variant="outline"
                    size="sm"
                    nativeButton={false}
                    render={<Link href="/dashboard/settings" />}
                >
                    Update Number
                </Button>
                {!isRejected && (
                    <Button
                        variant="ghost"
                        size="sm"
                        nativeButton={false}
                        render={<Link href="/" />}
                    >
                        Refresh Status
                    </Button>
                )}
            </div>
        </div>
    );
}
