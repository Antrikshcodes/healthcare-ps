import { recordProvider } from "./record-provider.mjs";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { once } from "node:events";

// Loopback-only HTTP fixture for Playwright. Never imported by the application.
export async function startProvider(origin) {
  const user = {
    id: randomUUID(),
    email: "sample@example.test",
    role: "authenticated",
    aud: "authenticated",
    app_metadata: { provider: "email" },
    user_metadata: { full_name: "Sample Member" },
    created_at: new Date().toISOString(),
  };
  const profile = {
    user_id: user.id,
    full_name: "Sample Member",
    email: user.email,
    gender: null,
    avatar_url: null,
    phone: null,
    date_of_birth: null,
  };
  const password = randomUUID();
  const key = "sb_publishable_" + randomUUID();
  const state = {
    active: false,
    refreshed: false,
    signup: false,
    recovery: false,
    updated: false,
  };
  const token = randomUUID();
  const session = {
    user,
    access_token: token,
    refresh_token: randomUUID(),
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    token_type: "bearer",
  };
  const records = recordProvider(user.id, origin);
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, origin);
    function send(status, body = {}) {
      res.writeHead(status, {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,OPTIONS",
        "Access-Control-Allow-Headers":
          req.headers["access-control-request-headers"] || "*",
        "Content-Type": "application/json",
      });
      res.end(JSON.stringify(body));
    }
    if (req.method === "OPTIONS") return send(204);
    const authorized =
      state.active && req.headers.authorization === "Bearer " + token;
    if (url.pathname.startsWith("/storage/v1/"))
      return records.storage(req, res, send, url, authorized);
    if (req.headers.apikey !== key && req.headers.apikey !== records.secret)
      return send(403);
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const payload = raw ? JSON.parse(raw) : {};
    const route = url.pathname;
    if (route === "/auth/v1/signup") {
      state.signup =
        payload.data?.full_name === profile.full_name &&
        url.searchParams.get("redirect_to") === origin + "/auth/callback";
      return send(200, user);
    }
    if (route === "/auth/v1/recover") {
      state.recovery =
        payload.email === user.email &&
        url.searchParams.get("redirect_to") ===
          origin + "/auth/callback?flow=recovery";
      return send(200);
    }
    if (route === "/auth/v1/token") {
      if (state.active && payload.refresh_token === session.refresh_token) {
        state.refreshed = true;
        session.refresh_token = randomUUID();
        return send(200, session);
      }
      const login =
        payload.email === user.email && payload.password === password;
      const reset =
        state.recovery &&
        payload.auth_code === "demo-code" &&
        !!payload.code_verifier;
      if (!login && !reset)
        return send(400, { message: "Test provider rejection" });
      state.active = true;
      // A short initial lifetime forces renewal before the protected page renders.
      if (login)
        return send(200, {
          ...session,
          expires_in: 1,
          expires_at: Math.floor(Date.now() / 1000) + 1,
        });
      return send(200, session);
    }
    if (
      route.startsWith("/rest/v1/") &&
      !route.endsWith("/profiles") &&
      (authorized || req.headers.apikey === records.secret)
    )
      return records.rest(req, res, send, url, payload, authorized);
    if (!state.active || req.headers.authorization !== "Bearer " + token)
      return send(401, {
        message: "Session expired",
        code: "session_not_found",
      });
    if (route === "/auth/v1/user") {
      if (req.method === "PUT") state.updated = !!payload.password;
      return send(200, user);
    }
    if (route === "/auth/v1/logout") {
      state.active = false;
      return send(204);
    }
    if (
      route === "/rest/v1/profiles" &&
      url.searchParams.get("user_id") === "eq." + user.id
    ) {
      if (req.method === "PATCH") {
        if (
          Object.keys(payload).some(
            (k) =>
              !["full_name", "phone", "date_of_birth", "gender"].includes(k),
          )
        )
          return send(403);
        Object.assign(profile, payload);
      }
      return send(
        200,
        req.headers.accept?.includes("vnd.pgrst.object") ? profile : [profile],
      );
    }
    return send(404);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const env = {
    NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:" + server.address().port,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key,
    SUPABASE_SECRET_KEY: records.secret,
  };
  return {
    env,
    records: records.state,
    email: user.email,
    password,
    state,
    close: () => server.close(),
  };
}
