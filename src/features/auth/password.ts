"use server";
import { verifiedAccount } from "@/lib/supabase/server";
import { passwordSchema } from "@/lib/auth/validation";

export async function updatePassword(input: unknown) {
  const parsed = passwordSchema.safeParse(input);
  if (!parsed.success)
    return {
      ok: false,
      message: "Check the new password and confirmation.",
    } as const;
  const account = await verifiedAccount(true);
  if (!account)
    return {
      ok: false,
      message: "Your session expired. Request another reset link.",
    } as const;
  try {
    const { error } = await account.client.auth.updateUser({
      password: parsed.data.password,
    });
    if (!error) return { ok: true } as const;
  } catch {
    /* Treat network errors the same as rejected updates. */
  }
  return {
    ok: false,
    message:
      "Couldn’t update your password. Try a different password or request a new link.",
  } as const;
}
