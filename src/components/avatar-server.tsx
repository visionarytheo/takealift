// src/components/avatar-server.tsx

import Link from "next/link";
import { InviteButton } from "@/components/InviteButton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { auth, signOut } from "@/utils/auth";

function getInitials(name?: string | null): string {
    if (!name) return "TL";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
}

export async function AvatarServer() {
    const session = await auth();
    const user = session?.user;

    const userName = user?.name || "TakeALift User";
    const userEmail = user?.email || "No email provided";
    const userImage = user?.image || undefined;
    const rawRole = user?.role ?? "RIDER";
    const isAdmin = rawRole === "ADMIN" || rawRole === "SUPERADMIN";
    const userRoleLabel = rawRole.toLowerCase();
    const initials = getInitials(userName);

    return (
        <div className="flex items-center gap-2">
            <InviteButton />

            <DropdownMenu>
                <DropdownMenuTrigger
                    render={
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Open account menu"
                            className="rounded-full h-9 w-9 ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        />
                    }
                >
                    <Avatar className="h-9 w-9">
                        <AvatarImage src={userImage} alt={userName} />
                        <AvatarFallback className="bg-primary/10 text-primary font-medium text-xs">
                            {initials}
                        </AvatarFallback>
                    </Avatar>
                </DropdownMenuTrigger>

                <DropdownMenuContent className="w-60" align="end">
                    <div className="flex items-center gap-2.5 p-2">
                        <Avatar className="h-8 w-8 shrink-0">
                            <AvatarImage src={userImage} alt={userName} />
                            <AvatarFallback className="bg-primary/10 text-primary font-medium text-xs">
                                {initials}
                            </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col space-y-1 leading-none min-w-0">
                            <div className="flex items-center gap-1.5">
                                <p className="text-sm font-medium text-foreground truncate">
                                    {userName}
                                </p>
                                <Badge
                                    variant="secondary"
                                    className="text-[10px] px-1.5 py-0 capitalize shrink-0"
                                >
                                    {userRoleLabel}
                                </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground truncate">{userEmail}</p>
                        </div>
                    </div>

                    <DropdownMenuSeparator />

                    <DropdownMenuGroup>
                        <DropdownMenuItem className="cursor-pointer" render={<Link href="/" />}>
                            Dashboard
                        </DropdownMenuItem>
                        {isAdmin && (
                            <DropdownMenuItem
                                className="cursor-pointer font-medium"
                                render={<Link href="/dashboard/admin" />}
                            >
                                Admin Approvals
                            </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                            className="cursor-pointer"
                            render={<Link href="/dashboard/settings" />}
                        >
                            Settings
                        </DropdownMenuItem>
                    </DropdownMenuGroup>

                    <DropdownMenuSeparator />

                    <DropdownMenuGroup>
                        <form
                            action={async () => {
                                "use server";
                                await signOut({ redirectTo: "/auth/signin" });
                            }}
                        >
                            <DropdownMenuItem
                                nativeButton
                                className="w-full cursor-pointer text-destructive focus:text-destructive"
                                render={<button type="submit" />}
                            >
                                Sign Out
                            </DropdownMenuItem>
                        </form>
                    </DropdownMenuGroup>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
}
