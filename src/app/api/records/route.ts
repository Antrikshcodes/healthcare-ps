import { verifiedAccount } from "@/lib/supabase/server";
import { command, pageSize } from "@/lib/records/contracts";
import { lifecycleClient } from "@/lib/records/control";
import { validPdf } from "@/lib/records/pdf";
import { handleRecord, RecordProblem } from "@/lib/records/service";

export const runtime = "nodejs";
function respond(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
async function readBody(request: Request) {
  const stream = request.body?.getReader();
  if (!stream) return null;
  const decoder = new TextDecoder();
  let buffer = "",
    size = 0;
  for (;;) {
    const { done, value } = await stream.read();
    if (done) break;
    size += value.length;
    if (size > 32768) {
      await stream.cancel();
      return null;
    }
    buffer += decoder.decode(value, { stream: true });
  }
  return JSON.parse(buffer + decoder.decode());
}
export async function POST(request: Request) {
  const h = request.headers;
  if (
    h.get("x-medibridge") !== "records" ||
    h.get("content-type") !== "application/json" ||
    (h.has("sec-fetch-site") && h.get("sec-fetch-site") !== "same-origin")
  )
    return respond({ error: "Request rejected." }, 403);
  const account = await verifiedAccount(true);
  if (!account)
    return respond({ error: "Session expired. Sign in again." }, 401);
  const result = command.safeParse(await readBody(request).catch(() => null));
  if (!result.success)
    return respond({ error: "Check the record fields and PDF details." }, 400);
  try {
    return respond(
      await handleRecord(
        account.client,
        account.user.id,
        result.data,
        lifecycleClient,
        validPdf,
        pageSize,
      ),
    );
  } catch (error) {
    if (error instanceof RecordProblem)
      return respond({ error: error.message }, error.status);
    return respond(
      {
        error:
          "Operation interrupted. Refresh your library to check the latest status.",
      },
      503,
    );
  }
}
