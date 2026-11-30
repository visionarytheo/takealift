import { redirect } from "next/navigation";
import RideDashboard from "@/components/RideDashboard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { sql } from "@/lib/db";
import { auth, signIn, signOut } from "@/utils/auth";
import { Ride } from "@/types/ride.types";

export default async function HomePage() {
  const session = await auth();

  if (!session?.user?.id) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-sm rounded-2xl">
          <CardHeader>
            <CardTitle className="text-xl font-bold">TakeALift</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              action={async () => {
                "use server";
                await signIn("google");
              }}
              className="space-y-4"
            >
              <Button type="submit" className="w-full rounded-xl">
                Continue with Google
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    );
  }

  const userPhone = session.user.phone ?? null;
  if (!userPhone) {
    redirect("/dashboard/settings");
  }

  const role = session.user.role === "DRIVER" ? "DRIVER" : "RIDER";

  const initialRides =
    role === "DRIVER"
      ? await sql<Ride[]>`
          SELECT
            ride_id,
            rider_phone,
            pickup_address,
            dropoff_address,
            pickup_lat,
            pickup_lng,
            dropoff_lat,
            dropoff_lng,
            seats,
            departure_time,
            fare,
            status,
            driver_id
          FROM rides
          WHERE status = 'REQUESTED'
             OR (driver_id = ${session.user.id}::uuid AND status IN ('ACCEPTED', 'IN_PROGRESS'))
          ORDER BY created_at DESC
        `
      : await sql<Ride[]>`
          SELECT
            ride_id,
            rider_phone,
            pickup_address,
            dropoff_address,
            pickup_lat,
            pickup_lng,
            dropoff_lat,
            dropoff_lng,
            seats,
            departure_time,
            fare,
            status,
            driver_id
          FROM rides
          WHERE rider_id = ${session.user.id}::uuid
            AND status IN ('REQUESTED', 'ACCEPTED', 'IN_PROGRESS')
          ORDER BY created_at DESC
          LIMIT 1
        `;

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
          <form
            action={async () => {
              "use server";
              await signOut();
            }}
          >
            <Button type="submit" variant="ghost" size="sm">
              Sign out
            </Button>
          </form>
        </div>
      </header>

      <main className="max-w-md mx-auto py-2">
        <RideDashboard
          initialRides={initialRides}
          role={role}
          userPhone={userPhone}
        />
      </main>
    </div>
  );
}