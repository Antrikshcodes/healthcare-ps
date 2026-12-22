// A stale signed link gets one fresh ownership check. Never reuse it for retries.
export async function fetchPrivatePdf(
  authorize: () => Promise<{ url: string }>,
  expectedBytes: number,
  signal?: AbortSignal,
  load: typeof fetch = fetch,
) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const { url } = await authorize();
    const response = await load(url, {
      signal,
      credentials: "omit",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      redirect: "error",
    });
    if ([400, 401, 403, 410].includes(response.status) && !attempt) continue;
    if (!response.ok) break;
    const blob = await response.blob();
    if (
      blob.size !== expectedBytes ||
      blob.type.split(";")[0] !== "application/pdf"
    )
      break;
    return blob;
  }
  return null;
}
