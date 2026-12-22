import { verifiedAccount } from "@/lib/supabase/server";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const messageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(4000),
});
const requestSchema = z.object({
  messages: z.array(messageSchema).min(1).max(30),
}).strict();

async function readJsonBounded(request: Request, maxBytes = 160_000): Promise<unknown> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let text = "";
  let bytes = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function respond(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    },
  });
}

const systemPrompt = `You are MediBridge AI, a general health-information assistant inside a patient workspace.
Give cautious, clear, nonjudgmental educational information. You are not a clinician and cannot diagnose or prescribe.
Never claim to have reviewed medical records, booked appointments, changed medication, or contacted a provider unless the user supplied that fact in this conversation.
For medication questions, encourage checking with a pharmacist or clinician and do not recommend starting, stopping, or changing prescribed medicines.
For potentially urgent symptoms (such as severe trouble breathing, chest pain, stroke symptoms, uncontrolled bleeding, or loss of consciousness), tell the user to seek emergency care immediately and contact local emergency services.
Ask clarifying questions when context is insufficient. Avoid asserting uncertain medical facts as certainty.
Do not request unnecessary identifying or sensitive details. `;

export async function POST(request: Request) {
  if (
    request.headers.get("content-type")?.split(";")[0].trim() !== "application/json" ||
    (request.headers.has("sec-fetch-site") && request.headers.get("sec-fetch-site") !== "same-origin")
  ) return respond({ error: "Request rejected." }, 403);

  const account = await verifiedAccount();
  if (!account) return respond({ error: "Sign in to use the assistant." }, 401);

  const parsed = requestSchema.safeParse(await readJsonBounded(request));
  if (!parsed.success) return respond({ error: "Please send a valid conversation." }, 400);

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return respond({ error: "The AI assistant is not configured yet. Add OPENAI_API_KEY on the server." }, 503);

  const model = process.env.OPENAI_CHAT_MODEL?.trim() || "gpt-4o-mini";
  try {
    const upstream = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(30000),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: systemPrompt }, ...parsed.data.messages],
        temperature: 0.3,
        max_tokens: 700,
      }),
    });
    if (!upstream.ok) {
      // Keep provider response details and credentials out of the client/logs.
      return respond({ error: upstream.status === 429
        ? "The assistant is busy. Please try again shortly."
        : "The assistant service is temporarily unavailable." }, upstream.status === 429 ? 429 : 502);
    }
    const payload = await upstream.json();
    const reply = payload?.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim())
      return respond({ error: "The assistant returned an empty response. Please retry." }, 502);
    return respond({ reply: reply.trim() });
  } catch {
    return respond({ error: "Unable to reach the assistant service. Please retry." }, 503);
  }
}
