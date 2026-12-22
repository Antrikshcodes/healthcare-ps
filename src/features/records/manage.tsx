"use client";
import { useState, useEffect } from "react";
import { FileText, Trash2, TriangleAlert } from "lucide-react";
import { Badge, Tile } from "@/components/ui/shared";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { dateLabel } from "@/lib/dates";
import {
  formatBytes,
  type RecordFile,
  type Incomplete,
} from "@/lib/records/contracts";
import { useRecords } from "./context";
import { RecordForm } from "./form";
import { DownloadRecord, Viewer } from "./viewer";
import { request, feedback } from "./client";

function DeleteRecord({ record }: { record: RecordFile | Incomplete }) {
  const { refresh } = useRecords();
  const [busy, setBusy] = useState(false),
    [open, setOpen] = useState(false);
  const state = "file_state" in record ? record.file_state : "ready";
  async function remove() {
    setBusy(true);
    try {
      await request({ action: "remove", id: record.id, expected: state });
      refresh("File and record removed.");
    } catch (e) {
      refresh(feedback(e));
    } finally {
      setBusy(false);
      setOpen(false);
    }
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!busy) setOpen(v);
      }}
      title="Delete this record?"
      description="This permanently removes the PDF and its record details. This action cannot be undone."
      trigger={
        state === "ready" ? (
          <Button
            variant="ghost"
            size="icon"
            title="Delete record"
            className="text-rose-800"
            aria-label={"Delete " + record.title}
          >
            <Trash2 />
          </Button>
        ) : (
          <Button variant="outline">
            {state === "deleting" ? "Retry deletion" : "Discard upload"}
          </Button>
        )
      }
    >
      <p className="rounded-xl bg-cloud p-4 font-medium wrap-anywhere">
        {record.title}
      </p>
      <div className="between mt-5">
        <Button
          disabled={busy}
          variant="outline"
          onClick={() => setOpen(false)}
        >
          Cancel
        </Button>
        <Button
          className="bg-rose-800 hover:bg-rose-900"
          disabled={busy}
          onClick={remove}
        >
          {busy ? "Removing…" : "Delete permanently"}
        </Button>
      </div>
    </Dialog>
  );
}
export function Unfinished() {
  const { version, refresh } = useRecords();
  const [items, setItems] = useState<Incomplete[]>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    request<Incomplete[]>({ action: "unfinished" }, controller.signal)
      .then((rows) => {
        if (!controller.signal.aborted) {
          setItems(rows);
          setFailed(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [version]);
  if (failed)
    return (
      <button className="text-link" onClick={() => refresh()}>
        Retry checking for unfinished records
      </button>
    );
  if (!items?.length) return null;
  return (
    <section className="rounded-xl border border-amber-200 bg-amber-50 p-4">
      <h2 className="row">
        <TriangleAlert size={18} />
        Unfinished records
      </h2>
      <p className="my-2 text-sm text-muted">
        These files are outside your library. Discard an interrupted upload only
        if it is no longer transferring in another tab.
      </p>
      {items.map((item) => (
        <div key={item.id} className="between border-t border-amber-200 py-2">
          <span className="wrap-anywhere">{item.title}</span>
          <DeleteRecord record={item} />
        </div>
      ))}
    </section>
  );
}
export function HealthRecordCard({
  record: r,
  compact = false,
}: {
  record: RecordFile;
  compact?: boolean;
}) {
  return (
    <article className="between py-5">
      <div className="flex min-w-0 flex-1 basis-56 gap-3">
        <Tile
          icon={FileText}
          tone={
            r.record_type === "Lab Report"
              ? "blue"
              : r.record_type === "Imaging"
                ? "purple"
                : "green"
          }
        />
        <div className="grid min-w-0 gap-1.5">
          <h3 className="wrap-anywhere">{r.title}</h3>
          <p className="detail wrap-anywhere">
            {r.provider_name || "No provider listed"} ·{" "}
            {dateLabel(r.record_date)}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{r.record_type}</Badge>
            <span className="text-xs text-muted">
              PDF · {formatBytes(r.file_size)}
            </span>
          </div>
          {!compact && (
            <p className="text-xs text-muted">
              Uploaded{" "}
              {new Date(r.created_at).toLocaleDateString("en-US", {
                dateStyle: "medium",
              })}
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-1">
        <Viewer record={r} />
        {!compact && (
          <>
            <DownloadRecord record={r} />
            <RecordForm record={r} />
            <DeleteRecord record={r} />
          </>
        )}
      </div>
    </article>
  );
}
