"use client";
import { useState } from "react";
import {
  Upload,
  Search,
  FileText,
  ChevronRight,
  FolderPlus,
} from "lucide-react";
import { useDemo } from "@/hooks/use-demo";
import {
  Badge,
  EmptyState,
  Filters,
  PageHeader,
  Tile,
  type Tone,
} from "@/components/ui/shared";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { dateLabel } from "@/lib/dates";
import type { HealthRecord } from "@/types/care";

const categories = [
  "All",
  "Lab report",
  "Prescription",
  "Imaging",
  "Visit note",
] as const;
const tones: Record<HealthRecord["category"], Tone> = {
  "Lab report": "blue",
  Prescription: "orange",
  Imaging: "purple",
  "Visit note": "green",
};
const samples = [
  {
    title: "Vision screening",
    provider: "Willow Eye Clinic",
    category: "Visit note",
  },
  {
    title: "Annual lab summary",
    provider: "Northstar Labs",
    category: "Lab report",
  },
] as const;
export function AddRecord({
  quick = false,
  onAdded,
}: {
  quick?: boolean;
  onAdded?: () => void;
}) {
  const { addRecord, today, records } = useDemo();
  const [open, setOpen] = useState(false);
  return (
    <Dialog
      title="Upload preview"
      description="Choose a fictional document to add to this demo. File uploads and storage are disabled."
      open={open}
      onOpenChange={setOpen}
      trigger={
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
      }
    >
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          const sample =
            samples[Number(new FormData(e.currentTarget).get("sample"))];
          addRecord({
            ...sample,
            id: "r" + (records.length + 1),
            date: today,
            summary:
              "Sample document added in this session. No file was transferred or saved.",
          });
          onAdded?.();
          setOpen(false);
        }}
      >
        <label className="label">
          Sample document
          <select className="field" name="sample">
            {samples.map((s, i) => (
              <option key={s.title} value={i}>
                {s.title}.pdf
              </option>
            ))}
          </select>
        </label>
        <Button type="submit">Add sample record</Button>
      </form>
    </Dialog>
  );
}
export function HealthRecordCard({ record: r }: { record: HealthRecord }) {
  return (
    <article id={r.id} className="between gap-y-1 py-4 target:bg-mint">
      <div className="row">
        <Tile icon={FileText} tone={tones[r.category]} />
        <div>
          <h3>{r.title}</h3>
          <p className="mt-0.5 text-[13px] text-muted">
            {r.provider} · {dateLabel(r.date)}
          </p>
        </div>
      </div>
      <div className="between grow sm:grow-0">
        <Badge tone={tones[r.category]}>{r.category}</Badge>
        <Dialog
          title={r.title}
          description="Fictional record · Preview only"
          trigger={
            <Button
              variant="ghost"
              className="px-2 text-brand"
              aria-label={"View " + r.title}
            >
              View <ChevronRight />
            </Button>
          }
        >
          <dl className="grid grid-cols-[auto_1fr] gap-3 rounded-xl bg-cloud p-4">
            <dt>Type</dt>
            <dd>{r.category}</dd>
            <dt>Provider</dt>
            <dd>{r.provider}</dd>
            <dt>Date</dt>
            <dd>{dateLabel(r.date)}</dd>
          </dl>
          <p className="mt-4">{r.summary}</p>
        </Dialog>
      </div>
    </article>
  );
}
export function Records() {
  const { records } = useDemo();
  const [category, setCategory] = useState<(typeof categories)[number]>("All"),
    [q, setQ] = useState("");
  const results = records.filter(
    (r) =>
      (category === "All" || r.category === category) &&
      [r.title, r.provider, r.category, dateLabel(r.date)]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase().trim()),
  );
  function reset() {
    setCategory("All");
    setQ("");
  }
  return (
    <div className="stack">
      <PageHeader
        title="Health Records"
        subtitle="Browse fictional reports, prescriptions and visit notes."
      >
        <AddRecord onAdded={reset} />
      </PageHeader>
      <div className="between">
        <label className="relative w-full sm:w-72">
          <Search className="absolute top-3 left-3 text-muted" size={19} />
          <input
            className="field pl-10"
            type="search"
            aria-label="Search health records"
            placeholder="Search records or providers"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <Filters
          label="Record category"
          options={categories}
          value={category}
          onChange={setCategory}
        />
      </div>
      {results.length ? (
        <section className="panel divide-y divide-line px-4 sm:px-6">
          <h2 className="py-5" aria-live="polite">
            Documents ({results.length})
          </h2>
          {results.map((r) => (
            <HealthRecordCard key={r.id} record={r} />
          ))}
        </section>
      ) : (
        <EmptyState>
          No records match your search.
          <Button variant="outline" onClick={reset}>
            Clear filters
          </Button>
        </EmptyState>
      )}
    </div>
  );
}
