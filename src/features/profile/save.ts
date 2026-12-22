"use server";
import { verifiedAccount } from "@/lib/supabase/server";
import { profileSchema } from "@/lib/auth/validation";
import { revalidatePath } from "next/cache";

export async function saveProfile(input: unknown) {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false, message: "Check your name and optional details." };
  const account = await verifiedAccount(true);
  if (!account)
    return {
      ok: false,
      expired: true,
      message: "Your session has expired. Sign in again.",
    };
  try {
    const { data, error } = await account.client
      .from("profiles")
      .update(parsed.data)
      .eq("user_id", account.user.id)
      .select("user_id")
      .maybeSingle<{ user_id: string }>();
    if (!error && data?.user_id === account.user.id) {
      revalidatePath("/", "layout");
      return { ok: true, message: "Profile saved." };
    }
  } catch {
    /* Keep provider details out of the response. */
  }
  return {
    ok: false,
    message: "Your changes couldn’t be saved. Please try again.",
  };
}
