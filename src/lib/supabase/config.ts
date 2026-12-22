import { z } from "zod";
const publicSettings = z.object({
  url: z.url().refine((value) => {
    const u = URL.parse(value);
    if (!u) return false;
    return (
      !u.username &&
      !u.password &&
      !u.search &&
      !u.hash &&
      u.pathname === "/" &&
      (u.protocol === "https:" ||
        (u.protocol === "http:" &&
          ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname)))
    );
  }),
  key: z.string().regex(/^sb_publishable_[A-Za-z0-9_-]{16,}$/),
});
export type PublicSettings = z.infer<typeof publicSettings>;
// Read on the server at request time. Explicitly select only public, validated fields.
export function readSettings(
  env: Record<string, string | undefined> = process.env,
): PublicSettings | null {
  const result = publicSettings.safeParse({
    url: env.NEXT_PUBLIC_SUPABASE_URL?.trim(),
    key: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim(),
  });
  return result.success ? result.data : null;
}
export const cookieOptions = {
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production",
};
