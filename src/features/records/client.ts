"use client";
import type { Command, RecordFile, Reservation } from "@/lib/records/contracts";
import { browserClient } from "@/lib/supabase/browser";
import type { PublicSettings } from "@/lib/supabase/config";

export async function request<T>(
  command: Command,
  signal?: AbortSignal,
): Promise<T> {
  const res = await fetch("/api/records", {
    method: "POST",
    headers: { "content-type": "application/json", "x-medibridge": "records" },
    cache: "no-store",
    body: JSON.stringify(command),
    signal,
  });
  const body = await res.json();
  if (res.status === 401) window.location.replace("/login?next=/records");
  if (!res.ok) throw new Feedback(body.error);
  return body;
}
export class Feedback extends Error {}
export function feedback(e: unknown) {
  return e instanceof Feedback
    ? e.message
    : "Something went wrong. Check your connection and retry.";
}

export async function putFile(
  config: PublicSettings,
  reservation: Reservation,
  file: File,
  signal: AbortSignal,
  progress: (percent: number) => void,
) {
  // getSession supplies only the transport token. Storage RLS authorizes the write.
  const {
    data: { session },
  } = await browserClient(config).auth.getSession();
  if (!session) throw new Feedback("Session expired. Please sign in again.");
  signal.throwIfAborted();
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(
      "POST",
      new URL(
        "/storage/v1/object/health-records/" + reservation.path,
        config.url,
      ),
    );
    xhr.setRequestHeader("Authorization", "Bearer " + session.access_token);
    xhr.setRequestHeader("apikey", config.key);
    xhr.setRequestHeader("Content-Type", "application/pdf");
    xhr.setRequestHeader("Cache-Control", "max-age=0");
    xhr.setRequestHeader("x-upsert", "false");
    xhr.timeout = 180000;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) progress(Math.round((e.loaded / e.total) * 100));
    };
    const abort = () => xhr.abort();
    signal.addEventListener("abort", abort, { once: true });
    xhr.onloadend = () => signal.removeEventListener("abort", abort);
    xhr.onabort = () => reject(new Feedback("Upload cancelled."));
    xhr.onerror = xhr.ontimeout = () =>
      reject(
        new Feedback(
          "Transfer interrupted. Check your connection and try again.",
        ),
      );
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(
            new Feedback(
              "Storage rejected the upload. Check file size and bucket configuration.",
            ),
          );
    xhr.send(file);
  });
}
export async function readPdf(record: RecordFile, signal?: AbortSignal) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const { url } = await request<{ url: string }>(
      { action: "access", id: record.id },
      signal,
    );
    const response = await fetch(url, {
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
      blob.size !== record.file_size ||
      blob.type.split(";")[0] !== "application/pdf"
    )
      break;
    return blob;
  }
  throw new Feedback(
    "Couldn’t load the PDF. Refresh the library and try again.",
  );
}
export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
