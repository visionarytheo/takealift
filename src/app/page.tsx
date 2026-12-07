import { redirect } from "next/navigation";
import { AvatarServer } from "@/components/avatar-server";
import RideDashboard from "@/components/RideDashboard";
import { Badge } from "@/components/ui/badge";
import { getRidesForUser } from "@/queries/ride.queries";
import { auth } from "@/utils/auth";

export default async function HomePage() {
    const session = await auth();

    if (!session?.user?.id) {
        redirect("/auth/signin");
    }

    const role = session.user.role === "DRIVER" ? "DRIVER" : "RIDER";
    const initialRides = await getRidesForUser(session.user.id, role);

    return (
        <div className="min-h-screen overflow-x-hidden">
            <header className="border-b px-4 py-3">
                <div className="max-w-md mx-auto flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <span className="font-bold">TakeALift</span>
                        <Badge variant="secondary" className="capitalize">
                            {role.toLowerCase()}
                        </Badge>
                    </div>
                    <AvatarServer />
                </div>
            </header>

            <main className="max-w-md mx-auto py-2">
                <RideDashboard initialRides={initialRides} role={role} />
            </main>
        </div>
    );
}
