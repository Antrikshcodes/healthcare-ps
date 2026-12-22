import { Settings } from "@/features/settings";
import { readProfile } from "@/lib/auth/profile";
export const metadata = { title: "Settings" };
export default async function Page() {
  const profile = await readProfile();
  return profile ? <Settings profile={profile} /> : null;
}
