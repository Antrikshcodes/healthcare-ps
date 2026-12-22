"use client";
import { useState, useRef } from "react";
import {
  FileText,
  FolderPlus,
  Upload,
  CloudUpload,
  PenLine,
  X,
  LoaderCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { dateKey } from "@/lib/dates";
import {
  categories,
  recordFields,
  fileFields,
  fileDetails,
  MAX_BYTES,
  formatBytes,
  type RecordFile,
  type Reservation,
} from "@/lib/records/contracts";
import { useRecords } from "./context";
import { request, putFile, feedback, Feedback } from "./client";

function FilePicker({
  file,
  choose,
}: {
  file: File | null;
  choose: (value: File | null) => void;
}) {
  const [over, setOver] = useState(false);
  return (
    <div>
      <label
        className={
          "relative flex min-h-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed p-4 text-center text-brand focus-within:ring-2 " +
          (over ? "border-brand bg-mint" : "border-[#abcfc7] bg-cloud")
        }
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          choose(e.dataTransfer.files[0] ?? null);
        }}
      >
        <input
          className="sr-only"
          aria-label="Choose PDF"
          type="file"
          accept="application/pdf,.pdf"
          onChange={(e) => {
            choose(e.target.files?.[0] ?? null);
            e.target.value = "";
          }}
        />
        {file ? (
          <>
            <FileText />
            <strong className="w-full wrap-anywhere">{file.name}</strong>
            <span>{formatBytes(file.size)} · Choose another</span>
          </>
        ) : (
          <>
            <CloudUpload size={26} />
            <b>Drop a PDF here or choose a file</b>
            <span className="text-xs text-muted">
              One PDF up to 20 MB · 500 pages
            </span>
          </>
        )}
      </label>
      {file && (
        <Button variant="ghost" type="button" onClick={() => choose(null)}>
          <X />
          Remove file
        </Button>
      )}
    </div>
  );
}
export function RecordForm({
  record,
  quick = false,
  onSaved,
}: {
  record?: RecordFile;
  quick?: boolean;
  onSaved?: () => void;
}) {
  const { config, refresh } = useRecords();
  const [open, setOpen] = useState(false),
    [file, setFile] = useState<File | null>(null),
    [error, setError] = useState("");
  const [phase, setPhase] = useState(""),
    [progress, setProgress] = useState(0);
  const control = useRef<AbortController | null>(null);
  function choose(value: File | null) {
    const valid = !value || fileFields.safeParse(fileDetails(value)).success;
    setError(
      valid
        ? ""
        : value && value.size > MAX_BYTES
          ? "The file exceeds 20 MB."
          : "Choose a nonempty .pdf file with PDF content type and a valid name.",
    );
    setFile(valid ? value : null);
  }
  function change(next: boolean) {
    if (phase) return;
    choose(null);
    setOpen(next);
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (phase) return;
    const values = Object.fromEntries(new FormData(e.currentTarget));
    const parsed = recordFields.safeParse({
      ...values,
      provider_name: String(values.provider_name).trim() || null,
      description: String(values.description).trim() || null,
    });
    if (!parsed.success)
      return setError("Check your title, category, date and optional details.");
    setError("");
    const fields = parsed.data;
    let reserved: Reservation | undefined;
    let publishing = false;
    try {
      if (record) {
        setPhase("Saving changes…");
        await request({ action: "edit", id: record.id, fields });
      } else {
        if (!file) return setError("Choose a PDF to upload.");
        const descriptor = fileFields.parse(fileDetails(file));
        const controller = new AbortController();
        control.current = controller;
        setPhase("Preparing upload…");
        setProgress(0);
        if ((await file.slice(0, 5).text()) !== "%PDF-")
          throw new Feedback("This file does not have a PDF signature.");
        controller.signal.throwIfAborted();
        reserved = await request<Reservation>({
          action: "reserve",
          fields,
          file: descriptor,
        });
        setPhase("Uploading");
        await putFile(config, reserved, file, controller.signal, setProgress);
        controller.signal.throwIfAborted();
        setPhase("Checking PDF…");
        publishing = true;
        await request({ action: "publish", id: reserved.id });
      }
      setOpen(false);
      setFile(null);
      onSaved?.();
      refresh(
        record ? "Record updated." : "PDF uploaded to your private library.",
      );
    } catch (e) {
      let message = control.current?.signal.aborted
        ? "Upload cancelled."
        : feedback(e);
      if (reserved && !publishing) {
        try {
          await request({
            action: "remove",
            id: reserved.id,
            expected: "pending",
          });
        } catch {
          message += " Cleanup was interrupted. Check Unfinished records.";
        }
      }
      setError(message);
      if (reserved) refresh();
    } finally {
      control.current = null;
      setPhase("");
    }
  }
  return (
    <Dialog
      open={open}
      onOpenChange={change}
      title={record ? "Edit record" : "Upload health record"}
      description={
        record
          ? "Update the details without replacing your PDF."
          : "Files are stored privately. Use fictional documents while testing."
      }
      trigger={
        record ? (
          <Button
            variant="ghost"
            size="icon"
            title="Edit details"
            aria-label={"Edit " + record.title}
          >
            <PenLine />
          </Button>
        ) : (
          <Button variant={quick ? "outline" : "primary"}>
            {quick ? (
              <>
                <FolderPlus />
                Add Health Record
              </>
            ) : (
              <>
                <Upload />
                Upload record
              </>
            )}
          </Button>
        )
      }
    >
      <form method="post" onSubmit={submit} className="grid gap-4">
        <fieldset className="grid min-w-0 gap-3" disabled={!!phase}>
          {!record && <FilePicker file={file} choose={choose} />}
          <label className="label">
            Record title
            <input
              name="title"
              className="field"
              required
              maxLength={200}
              defaultValue={record?.title}
              placeholder="e.g. Annual lab report"
            />
          </label>
          <label className="label">
            Category
            <select
              aria-label="Category"
              name="record_type"
              className="field"
              defaultValue={record?.record_type ?? ""}
              required
            >
              <option disabled value="">
                Choose category
              </option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="label">
            Record date
            <input
              type="date"
              className="field"
              name="record_date"
              min="1900-01-01"
              max="9999-12-31"
              defaultValue={record?.record_date ?? dateKey(new Date())}
              required
            />
          </label>
          <label className="label">
            Provider (optional)
            <input
              className="field"
              name="provider_name"
              maxLength={200}
              defaultValue={record?.provider_name ?? ""}
            />
          </label>
          <label className="label">
            Description (optional)
            <textarea
              rows={2}
              className="field"
              name="description"
              maxLength={4000}
              defaultValue={record?.description ?? ""}
            />
          </label>
        </fieldset>
        {error && (
          <p role="alert" className="text-rose-800">
            {error}
          </p>
        )}
        {phase === "Uploading" && (
          <progress
            aria-label="Upload progress"
            value={progress}
            max={100}
            className="w-full accent-brand"
          />
        )}
        <Button type="submit" disabled={!!phase}>
          {phase ? (
            <>
              <LoaderCircle className="motion-safe:animate-spin" />
              {phase}
              {phase === "Uploading" && " " + progress + "%"}
            </>
          ) : record ? (
            "Save changes"
          ) : (
            "Upload PDF"
          )}
        </Button>
        {["Preparing upload…", "Uploading"].includes(phase) && (
          <Button
            type="button"
            variant="outline"
            onClick={() => control.current?.abort()}
          >
            Cancel upload
          </Button>
        )}
      </form>
    </Dialog>
  );
}
