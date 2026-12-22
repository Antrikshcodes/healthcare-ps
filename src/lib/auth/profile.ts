import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { verifiedAccount } from "@/lib/supabase/server";
import type { Profile } from "./validation";

// Request-scoped only. Never cache a patient across requests.
export const readProfile = cache(async (): Promise<Profile | null> => {
  const account = await verifiedAccount();
  if (!account) redirect("/login");
  try {
    const { data, error } = await account.client
      .from("profiles")
      .select("user_id,full_name,email,avatar_url,phone,date_of_birth,gender")
      .eq("user_id", account.user.id)
      .maybeSingle<Profile>();
    return !error && data?.user_id === account.user.id ? data : null;
  } catch {
    return null;
  }
});
