import { auth, signIn, signOut } from '@/auth';
import { sql } from '@/lib/db';
import RideDashboard from '@/components/RideDashboard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';

export default async function HomePage() {
  const session = await auth();

  if (!session?.user) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-sm rounded-2xl">
          <CardHeader>
            <CardTitle className="text-xl font-bold">TakeALift</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              action={async (formData) => {
                'use server';
                await signIn('credentials', formData);
              }}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  required
                  className="rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="role">Account Role</Label>
                <select
                  id="role"
                  name="role"
                  defaultValue="rider"
                  className="flex h-10 w-full rounded-xl border px-3 py-2 text-sm"
                >
                  <option value="rider">Sign in as Passenger</option>
                  <option value="driver">Sign in as Driver</option>
                </select>
              </div>

              <Button type="submit" className="w-full rounded-xl">
                Continue
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    );
  }

  const role = (session.user as any).role as 'rider' | 'driver';

  const initialRides =
    role === 'driver'
      ? await sql`
          SELECT * FROM rides
          WHERE status = 'requested' OR (driver_id = ${session.user.id!} AND status IN ('accepted', 'in_progress'))
          ORDER BY created_at DESC
        `
      : await sql`
          SELECT * FROM rides
          WHERE rider_id = ${session.user.id!} AND status IN ('requested', 'accepted', 'in_progress')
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
              {role}
            </Badge>
          </div>
          <form
            action={async () => {
              'use server';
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
        <RideDashboard initialRides={initialRides as any} role={role} />
      </main>
    </div>
  );
}