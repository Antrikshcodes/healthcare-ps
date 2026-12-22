import { redirect } from "next/navigation";
import { WorkspaceShell } from "@/components/layout/workspace";
import { Logout } from "@/features/auth/logout";
import { readProfile } from "@/lib/auth/profile";
import { readSettings } from "@/lib/supabase/config";
export const dynamic = "force-dynamic";
export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = readSettings();
  if (!settings) redirect("/login");
  const profile = await readProfile();
  if (!profile)
    return (
      <main className="panel stack mx-auto mt-20 max-w-md p-6">
        <h1 className="text-2xl">Profile unavailable</h1>
        <p>
          We couldn’t load your profile. Try again later. For a new
          installation, check that all database migrations have run.
        </p>
        <Logout settings={settings} />
      </main>
    );
  return (
    <WorkspaceShell
      key={profile.user_id}
      name={profile.full_name}
      userId={profile.user_id}
      settings={settings}
    >
      {children}
    </WorkspaceShell>
  );
}
