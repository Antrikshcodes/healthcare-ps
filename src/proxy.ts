import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { readSettings, cookieOptions } from "@/lib/supabase/config";
import { routeRedirect } from "@/lib/auth/routes";

export async function proxy(request: NextRequest) {
  const settings = readSettings();
  let response = NextResponse.next({ request });
  let verified = false;
  if (settings) {
    try {
      const client = createServerClient(settings.url, settings.key, {
        cookieOptions,
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll(
            updates: { name: string; value: string; options: CookieOptions }[],
          ) {
            for (const { name, value } of updates)
              request.cookies.set(name, value);
            const next = NextResponse.next({ request });
            for (const prior of response.cookies.getAll())
              next.cookies.set(prior);
            for (const { name, value, options } of updates)
              next.cookies.set(name, value, options);
            response = next;
          },
        },
        global: {
          fetch: (input: RequestInfo | URL, init?: RequestInit) =>
            fetch(input, { ...init, cache: "no-store" }),
        },
      });
      // Confirm the account with Auth, including sessions revoked before JWT expiry.
      const { data, error } = await client.auth.getUser();
      verified = !error && !!data.user?.email && !data.user.is_anonymous;
    } catch {
      verified = false;
    }
  }
  // Server actions authorize their own mutations, including expired sessions.
  const target = routeRedirect(request.nextUrl.pathname, verified);
  if (target && ["GET", "HEAD"].includes(request.method)) {
    const redirect = NextResponse.redirect(new URL(target, request.url));
    for (const cookie of response.cookies.getAll())
      redirect.cookies.set(cookie);
    response = redirect;
  }
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  return response;
}
export const config = {
  matcher: [
    "/dashboard/:path*",
    "/records/:path*",
    "/appointments/:path*",
    "/medications/:path*",
    "/assistant/:path*",
    "/settings/:path*",
    "/reset-password",
    "/login",
    "/signup",
    "/forgot-password",
  ],
};
