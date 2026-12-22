"use client";
import { useEffect, useRef, useState } from "react";
import type {
  PDFDocumentProxy,
  PDFDocumentLoadingTask,
  RenderTask,
} from "pdfjs-dist";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  LoaderCircle,
  Maximize,
  Minus,
  Plus,
  Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { RecordFile } from "@/lib/records/contracts";
import { dateLabel } from "@/lib/dates";
import { readPdf, saveBlob, feedback } from "./client";
import { useRecords } from "./context";

export function DownloadRecord({ record }: { record: RecordFile }) {
  const { notify } = useRecords();
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    try {
      saveBlob(await readPdf(record), record.original_file_name);
    } catch (e) {
      notify(feedback(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={"Download " + record.title}
      title="Download PDF"
      disabled={busy}
      onClick={save}
    >
      {busy ? (
        <LoaderCircle className="motion-safe:animate-spin" />
      ) : (
        <Download />
      )}
    </Button>
  );
}
function Pages({ pdf }: { pdf: PDFDocumentProxy }) {
  const [page, setPage] = useState(1),
    [zoom, setZoom] = useState(100),
    [width, setWidth] = useState(0);
  const [status, setStatus] = useState("Rendering page…");
  const frame = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.floor(entry.contentRect.width)),
    );
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const target = stage.current;
    if (!target || !width) return;
    let closed = false,
      task: RenderTask | undefined;
    async function draw() {
      const sheet = await pdf.getPage(page);
      if (closed) return;
      const base = sheet.getViewport({ scale: 1 });
      const scale = (width * zoom) / 100 / base.width;
      const css = sheet.getViewport({ scale });
      const ratio = Math.min(
        window.devicePixelRatio || 1,
        2,
        Math.sqrt(12000000 / (css.width * css.height)),
        8000 / Math.max(css.width, css.height),
      );
      const viewport = sheet.getViewport({ scale: scale * ratio });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      canvas.style.cssText =
        "display:block;margin:auto;max-width:none;width:" +
        css.width +
        "px;height:" +
        css.height +
        "px";
      canvas.setAttribute(
        "aria-label",
        "PDF page " + page + " of " + pdf.numPages,
      );
      task = sheet.render({ canvas, viewport });
      await task.promise;
      if (!closed) {
        target?.replaceChildren(canvas);
        frame.current?.scrollTo(0, 0);
        setStatus("");
      }
    }
    draw().catch(() => {
      if (!closed)
        setStatus(
          "This page could not be rendered. Download the PDF to open it locally.",
        );
    });
    return () => {
      closed = true;
      task?.cancel();
      target.replaceChildren();
    };
  }, [width, page, pdf, zoom]);
  function move(delta: number) {
    setStatus("Rendering page…");
    setPage(page + delta);
  }
  return (
    <>
      <div className="between gap-1 border-y border-line py-1">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Previous page"
            onClick={() => move(-1)}
            disabled={page === 1}
          >
            <ChevronLeft />
          </Button>
          <span className="tabular-nums" aria-live="polite">
            Page {page} of {pdf.numPages}
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Next page"
            onClick={() => move(1)}
            disabled={page === pdf.numPages}
          >
            <ChevronRight />
          </Button>
        </div>
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Zoom out"
            disabled={zoom <= 50}
            onClick={() => setZoom(zoom - 25)}
          >
            <Minus />
          </Button>
          <span className="w-12 text-center tabular-nums">{zoom}%</span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Zoom in"
            disabled={zoom >= 300}
            onClick={() => setZoom(zoom + 25)}
          >
            <Plus />
          </Button>
          <Button variant="soft" onClick={() => setZoom(100)}>
            <Maximize />
            Fit to width
          </Button>
        </div>
      </div>
      <div
        ref={frame}
        tabIndex={0}
        role="region"
        aria-label="PDF preview"
        className="h-[52dvh] overflow-auto overscroll-contain bg-slate-100 sm:h-[60dvh]"
      >
        {status && (
          <p role="status" className="p-4 text-center">
            {status}
          </p>
        )}
        <div ref={stage} />
      </div>
    </>
  );
}
function Preview({ record }: { record: RecordFile }) {
  const [document, setDocument] = useState<PDFDocumentProxy>();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let task: PDFDocumentLoadingTask | undefined;
    async function load() {
      const [sdk, bytes] = await Promise.all([
        import("pdfjs-dist"),
        readPdf(record, controller.signal).then((blob) => blob.arrayBuffer()),
      ]);
      if (controller.signal.aborted) return;
      sdk.GlobalWorkerOptions.workerSrc = "/pdfjs/build/pdf.worker.min.mjs";
      task = sdk.getDocument({
        data: new Uint8Array(bytes),
        isEvalSupported: false,
        stopAtErrors: true,
        enableXfa: false,
        maxImageSize: 25000000,
        verbosity: 0,
        cMapUrl: "/pdfjs/cmaps/",
        cMapPacked: true,
        standardFontDataUrl: "/pdfjs/standard_fonts/",
        wasmUrl: "/pdfjs/wasm/",
        iccUrl: "/pdfjs/iccs/",
      });
      task.onPassword = () => {
        setError("Password-protected PDFs cannot be previewed.");
        void task?.destroy();
      };
      const loaded = await task.promise;
      if (!controller.signal.aborted) setDocument(loaded);
    }
    load().catch(() => {
      if (!controller.signal.aborted)
        setError("Couldn’t display this PDF. Retry or download a copy.");
    });
    return () => {
      controller.abort();
      void task?.destroy();
    };
  }, [record, retry]);
  return (
    <div className="grid min-w-0 gap-2">
      {record.description && (
        <p className="max-h-20 overflow-auto wrap-anywhere text-muted">
          {record.description}
        </p>
      )}
      {error ? (
        <div className="between bg-cloud p-5">
          <p role="alert">{error}</p>
          <Button
            onClick={() => {
              setError("");
              setRetry(retry + 1);
            }}
          >
            Retry
          </Button>
        </div>
      ) : document ? (
        <Pages pdf={document} />
      ) : (
        <p role="status" className="row justify-center py-16">
          <LoaderCircle className="motion-safe:animate-spin" />
          Opening private PDF…
        </p>
      )}
      <div className="between">
        <span className="min-w-0 flex-1 wrap-anywhere text-xs text-muted">
          {record.original_file_name}
        </span>
        <DownloadRecord record={record} />
      </div>
    </div>
  );
}
export function Viewer({
  record,
  trigger,
}: {
  record: RecordFile;
  trigger?: React.ReactElement;
}) {
  return (
    <Dialog
      wide
      title={record.title}
      description={[
        record.record_type,
        record.provider_name,
        dateLabel(record.record_date),
      ]
        .filter(Boolean)
        .join(" · ")}
      trigger={
        trigger ?? (
          <Button variant="soft" aria-label={"View " + record.title}>
            <Eye />
            View
          </Button>
        )
      }
    >
      <Preview record={record} />
    </Dialog>
  );
}
