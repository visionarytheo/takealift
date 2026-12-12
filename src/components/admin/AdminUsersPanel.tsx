// src/components/admin/AdminUsersPanel.tsx
"use client";

import { Check, ExternalLink, Loader2, ShieldCheck, X } from "lucide-react";
import * as React from "react";
import { updateUserApprovalAction, updateUserRoleAction } from "@/actions/admin.actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import type { AdminUserRow } from "@/queries/user.queries";

export function AdminUsersPanel({ users }: { users: AdminUserRow[] }) {
    const [pendingId, setPendingId] = React.useState<string | null>(null);

    const pendingUsers = users.filter((u) => u.approval_status === "PENDING");
    const reviewedUsers = users.filter((u) => u.approval_status !== "PENDING");

    async function handleApproval(user: AdminUserRow, status: "APPROVED" | "REJECTED") {
        setPendingId(user.id);
        try {
            const res = await updateUserApprovalAction(user.id, status);

            if (res.error) {
                toast.add({ title: "Action failed", description: res.error, type: "error" });
                return;
            }

            toast.add({
                title: status === "APPROVED" ? "User approved" : "User rejected",
                description: res.success,
                type: "success",
            });

            if (res.whatsappUrl) {
                window.open(res.whatsappUrl, "_blank", "noopener,noreferrer");
            }
        } finally {
            setPendingId(null);
        }
    }

    async function handleRoleToggle(user: AdminUserRow) {
        const nextRole = user.role === "DRIVER" ? "RIDER" : "DRIVER";
        setPendingId(user.id);
        try {
            const res = await updateUserRoleAction(user.id, nextRole);
            if (res.error) {
                toast.add({ title: "Role update failed", description: res.error, type: "error" });
                return;
            }
            toast.add({ title: "Role updated", description: res.success, type: "success" });
        } finally {
            setPendingId(null);
        }
    }

    return (
        <div className="space-y-6">
            <section className="space-y-3">
                <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold tracking-tight">
                        Pending Approval ({pendingUsers.length})
                    </h2>
                </div>

                {pendingUsers.length === 0 ? (
                    <div className="rounded-2xl border bg-card p-6 text-center text-sm text-muted-foreground">
                        No pending applications right now.
                    </div>
                ) : (
                    <div className="space-y-3">
                        {pendingUsers.map((user) => {
                            const busy = pendingId === user.id;
                            return (
                                <div
                                    key={user.id}
                                    className="rounded-2xl border bg-card p-4 shadow-sm space-y-3"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <p className="font-medium text-sm truncate">
                                                    {user.name || "Unnamed User"}
                                                </p>
                                                <span className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                                                    {user.user_code}
                                                </span>
                                            </div>
                                            <p className="text-xs text-muted-foreground truncate">
                                                {user.phone ?? "No phone saved"} · {user.email}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="text-xs text-muted-foreground">
                                        Invited by:{" "}
                                        <span className="font-medium text-foreground">
                                            {user.inviter_user_code
                                                ? `${user.inviter_name ?? "Member"} (${user.inviter_user_code})`
                                                : "Direct / Unlinked"}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2 pt-1">
                                        <Button
                                            size="sm"
                                            className="flex-1"
                                            disabled={busy}
                                            onClick={() => handleApproval(user, "APPROVED")}
                                        >
                                            {busy ? (
                                                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                            ) : (
                                                <Check className="mr-1.5 h-3.5 w-3.5" />
                                            )}
                                            Approve &amp; WhatsApp
                                            <ExternalLink className="ml-1.5 h-3 w-3 opacity-70" />
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            disabled={busy}
                                            onClick={() => handleApproval(user, "REJECTED")}
                                        >
                                            <X className="mr-1 h-3.5 w-3.5" />
                                            Reject
                                        </Button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            <section className="space-y-3">
                <h2 className="text-sm font-semibold tracking-tight">
                    Members ({reviewedUsers.length})
                </h2>

                <div className="space-y-2">
                    {reviewedUsers.map((user) => {
                        const busy = pendingId === user.id;
                        const isSystemAdmin =
                            user.role === "ADMIN" || user.role === "SUPERADMIN";

                        return (
                            <div
                                key={user.id}
                                className="flex items-center justify-between gap-3 rounded-xl border bg-card px-3.5 py-3"
                            >
                                <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                        <p className="text-sm font-medium truncate">
                                            {user.name || user.email}
                                        </p>
                                        <Badge
                                            variant={
                                                user.approval_status === "APPROVED"
                                                    ? "secondary"
                                                    : "destructive"
                                            }
                                            className="text-[10px] px-1.5 py-0"
                                        >
                                            {user.approval_status.toLowerCase()}
                                        </Badge>
                                    </div>
                                    <p className="text-xs text-muted-foreground truncate">
                                        {user.user_code} · {user.phone ?? "No phone"}
                                    </p>
                                </div>

                                {isSystemAdmin ? (
                                    <Badge variant="outline" className="text-[10px] shrink-0">
                                        <ShieldCheck className="mr-1 h-3 w-3" />
                                        {user.role.toLowerCase()}
                                    </Badge>
                                ) : (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-7 text-xs shrink-0"
                                        disabled={busy}
                                        onClick={() => handleRoleToggle(user)}
                                    >
                                        {user.role}
                                    </Button>
                                )}
                            </div>
                        );
                    })}
                </div>
            </section>
        </div>
    );
}