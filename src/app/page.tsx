// src/app/page.tsx
import Link from "next/link";
import { redirect } from "next/navigation";
import { ApprovalStatusCard } from "@/components/ApprovalStatusCard";
import { AvatarServer } from "@/components/avatar-server";
import RideDashboard from "@/components/ride-dashboard/RideDashboard";
import TakeALiftLogo from "@/components/TakeALiftLogo";
import { getRidesForUser } from "@/queries/ride.queries";
import { getUserApprovalById } from "@/queries/user.queries";
import { auth } from "@/utils/auth";

export default async function HomePage() {
    const session = await auth();

    if (!session?.user?.id) {
        redirect("/auth/signin");
    }

    const dbUser = await getUserApprovalById(session.user.id);

    if (!dbUser?.phone) {
        redirect("/dashboard/settings");
    }

    const role = session.user.role === "DRIVER" ? "DRIVER" : "RIDER";
    const initialRides =
        dbUser.approval_status === "APPROVED" ? await getRidesForUser(session.user.id, role) : [];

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

            <main className="max-w-md mx-auto px-4 py-2">
                {dbUser.approval_status === "APPROVED" ? (
                    <RideDashboard initialRides={initialRides} role={role} phone={dbUser.phone}/>
                ) : (
                    <ApprovalStatusCard
                        status={dbUser.approval_status}
                        userCode={dbUser.user_code}
                        phone={dbUser.phone}
                    />
                )}
            </main>
        </div>
    );
}
