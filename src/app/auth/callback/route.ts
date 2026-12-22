import { serverClient } from "@/lib/supabase/server";
import { callbackDestination } from "@/lib/auth/routes";
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const code = params.get("code");
  const recovery = params.get("flow") === "recovery";
  let verified = false;
  if (code && !params.has("error") && code.length <= 2048) {
    try {
      const client = await serverClient({ writable: true });
      if (client) {
        const { data, error } = await client.auth.exchangeCodeForSession(code);
        verified = !error && !!data.session;
      }
    } catch {
      verified = false;
    }
  }
  // A fixed relative path keeps callback redirects independent of the Host header.
  return new Response(null, {
    status: 303,
    headers: {
      Location: callbackDestination(recovery, verified),
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
