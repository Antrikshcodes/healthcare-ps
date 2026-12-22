import "server-only";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cookieOptions, readSettings } from "./config";

export async function serverClient({ writable = false } = {}) {
  const settings = readSettings();
  if (!settings) return null;
  const jar = await cookies();
  return createServerClient(settings.url, settings.key, {
    cookieOptions,
    cookies: {
      getAll: () => jar.getAll(),
      setAll(
        updates: { name: string; value: string; options: CookieOptions }[],
      ) {
        // Proxy refreshes cookies for read-only Server Components.
        if (writable)
          for (const { name, value, options } of updates)
            jar.set(name, value, options);
      },
    },
    global: {
      fetch: (input: RequestInfo | URL, init?: RequestInit) =>
        fetch(input, { ...init, cache: "no-store" }),
    },
  });
}
export async function verifiedAccount(writable = false) {
  try {
    const client = await serverClient({ writable });
    if (!client) return null;
    const { data, error } = await client.auth.getUser();
    if (error || !data.user?.email || data.user.is_anonymous) return null;
    return { client, user: data.user };
  } catch {
    return null;
  }
}
