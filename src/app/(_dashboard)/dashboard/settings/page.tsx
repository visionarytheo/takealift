// src/app/dashboard/settings/page.tsx
import { redirect } from "next/navigation";
import { auth } from "@/utils/auth";
import { PhoneForm } from "@/components/settings/PhoneForm";

export default async function SettingsPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/auth/signin");
  }

  return (
    <main className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Account Settings</h1>
        <p className="text-sm text-muted-foreground">
          Add your cell number so you can book or accept lifts.
        </p>
      </div>

      <PhoneForm initialPhone={session.user.phone ?? ""} />
    </main>
  );
}