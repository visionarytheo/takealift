// src/app/dashboard/admin/page.tsx
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminUsersPanel } from "@/components/admin/AdminUsersPanel";
import { AvatarServer } from "@/components/avatar-server";
import TakeALiftLogo from "@/components/TakeALiftLogo";
import { sql } from "@/lib/db";
import { listUsersForAdmin } from "@/queries/user.queries";
import { auth } from "@/utils/auth";

export default async function AdminPage() {
    const session = await auth();

    if (!session?.user?.id) {
        redirect("/auth/signin");
    }

    const roleRows = await sql<{ role: string }[]>`
        SELECT role FROM users WHERE id = ${session.user.id}::uuid LIMIT 1
    `;
    const role = roleRows[0]?.role;

    if (role !== "ADMIN" && role !== "SUPERADMIN") {
        redirect("/");
    }

    const users = await listUsersForAdmin();

    return (
        <div className="min-h-screen overflow-x-hidden">
            <header className="border-b px-4 py-3">
                <div className="max-w-md mx-auto flex justify-between items-center">
                    <Link href="/" className="transition-opacity hover:opacity-80">
                        <TakeALiftLogo size="sm" />
                    </Link>
                    <AvatarServer />
                </div>
            </header>

            <main className="max-w-md mx-auto px-4 py-6 space-y-5">
                <div>
                    <h1 className="text-xl font-semibold tracking-tight">Admin Approvals</h1>
                    <p className="text-sm text-muted-foreground">
                        Review invited members and send one-click WhatsApp updates.
                    </p>
                </div>

                <AdminUsersPanel users={users} />
            </main>
        </div>
    );
}
