import { randomUUID } from "node:crypto";

// One fictional account for the browser suite. RLS is tested separately in PostgreSQL.
export function recordProvider(owner, origin) {
  const secret = "sb_secret_" + randomUUID();
  const rows = new Map(),
    files = new Map(),
    links = new Map();
  const state = { failRemove: false, signatures: 0 };
  async function storage(req, res, send, url, authorized) {
    const key = url.pathname.replace(
      /^\/storage\/v1\/object\/(?:authenticated\/|sign\/)?health-records\//,
      "",
    );
    const signature = links.get(url.searchParams.get("token"));
    if (
      !authorized &&
      !(
        req.method === "GET" &&
        signature &&
        signature.path === key &&
        signature.expires > Date.now()
      )
    )
      return send(403);
    if (req.method === "DELETE") {
      if (state.failRemove) return send(409);
      let data = "";
      for await (const chunk of req) data += chunk;
      for (const path of JSON.parse(data).prefixes) files.delete(path);
      return send(200, []);
    }
    const row = rows.get(key.split("/")[1]);
    if (!row || row.storage_path !== key) return send(404);
    if (req.method === "GET") {
      if (!files.has(key)) return send(404);
      res.writeHead(200, {
        "Content-Type": "application/pdf",
        "Access-Control-Allow-Origin": origin,
      });
      return res.end(files.get(key));
    }
    if (url.pathname.includes("/sign/")) {
      let data = "";
      for await (const chunk of req) data += chunk;
      const { expiresIn } = JSON.parse(data);
      if (expiresIn !== 60 || row.file_state !== "ready") return send(403);
      const token = randomUUID();
      links.set(token, { path: key, expires: Date.now() + expiresIn * 1000 });
      state.signatures++;
      return send(200, {
        signedURL: "/object/sign/health-records/" + key + "?token=" + token,
      });
    }
    if (row.file_state !== "pending" || files.has(key)) return send(403);
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    files.set(key, Buffer.concat(chunks));
    return send(200, { Key: "health-records/" + key });
  }
  function rest(req, res, send, url, body) {
    const privileged = req.headers.apikey === secret;
    const filters = url.searchParams;
    const route = url.pathname.split("/").at(-1);
    if (route === "search_health_records") {
      const hits = [...rows.values()].filter(
        (r) =>
          r.file_state === "ready" &&
          (body.category === "All" || r.record_type === body.category) &&
          [r.title, r.provider_name, r.record_type]
            .join(" ")
            .toLowerCase()
            .includes(body.term.toLowerCase()),
      );
      res.setHeader(
        "Content-Range",
        hits.length ? "0-" + (hits.length - 1) + "/" + hits.length : "*/0",
      );
      return send(200, hits);
    }
    if (route === "finish_record_deletion") {
      const r = rows.get(body.record);
      if (
        !privileged ||
        body.patient !== owner ||
        r?.file_state !== "deleting" ||
        files.has(r.storage_path)
      )
        return send(403);
      return send(200, rows.delete(r.id));
    }
    if (req.method === "POST") {
      if (
        !privileged ||
        body.user_id !== owner ||
        body.file_state !== "pending"
      )
        return send(403);
      rows.set(body.id, { ...body, created_at: new Date().toISOString() });
      return send(201, []);
    }
    if (filters.get("user_id") !== "eq." + owner) return send(403);
    if (!filters.has("id"))
      return send(
        200,
        [...rows.values()].filter((r) => r.file_state !== "ready"),
      );
    const row = rows.get(filters.get("id").slice(3));
    if (!row) return send(200, []);
    if (req.method === "PATCH") {
      if (
        filters.get("file_state") !== "eq." + row.file_state ||
        ("file_state" in body && !privileged)
      )
        return send(409);
      Object.assign(row, body);
    }
    return send(
      200,
      req.headers.accept?.includes("vnd.pgrst.object") ? row : [row],
    );
  }
  return { secret, state, storage, rest };
}
