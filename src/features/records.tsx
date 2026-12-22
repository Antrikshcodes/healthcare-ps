"use client";
import { useState } from "react";
import { Search, ShieldCheck, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, EmptyState, LoadingState } from "@/components/ui/shared";
import { categories, pageSize } from "@/lib/records/contracts";
import {
  defaults,
  useRecords,
  useRecordPage,
  type Filters,
} from "./records/context";
import { RecordForm } from "./records/form";
import { HealthRecordCard, Unfinished } from "./records/manage";

export function Records() {
  const { version, refresh } = useRecords();
  const [filters, setFilters] = useState<Filters>(defaults);
  const result = useRecordPage(filters, version);
  const data = result?.data;
  const lastPage = Math.max(0, Math.ceil((data?.total ?? 0) / pageSize) - 1);
  function change(input: Partial<Filters>) {
    setFilters({ ...filters, page: 0, ...input });
  }
  const empty =
    filters.category === "All" && !filters.term && filters.page === 0;
  return (
    <div className="stack">
      <PageHeader
        title="Health Records"
        subtitle="Organize your private PDFs, reports and visit notes."
      >
        <RecordForm onSaved={() => setFilters(defaults)} />
      </PageHeader>
      <div className="row rounded-xl bg-mint px-4 py-3 text-brand">
        <ShieldCheck size={20} />
        <p>
          Only your account can open these records in the app. Use fictional
          PDFs while testing.
        </p>
      </div>
      <Unfinished />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_220px_190px]">
        <label className="relative sm:col-span-2 xl:col-span-1">
          <Search size={19} className="absolute top-3 left-3 text-muted" />
          <input
            className="field pl-10"
            type="search"
            aria-label="Search health records"
            placeholder="Search title, provider or category"
            maxLength={120}
            value={filters.term}
            onChange={(e) => change({ term: e.target.value })}
          />
        </label>
        <select
          aria-label="Record category"
          className="field"
          value={filters.category}
          onChange={(e) =>
            change({ category: e.target.value as Filters["category"] })
          }
        >
          <option value="All">All records</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select
          className="field"
          aria-label="Sort records"
          value={filters.ordering}
          onChange={(e) =>
            change({ ordering: e.target.value as Filters["ordering"] })
          }
        >
          <option value="recent">Most recent</option>
          <option value="oldest">Oldest</option>
          <option value="alpha">Alphabetical</option>
        </select>
      </div>
      {!result ? (
        <LoadingState />
      ) : result.error ? (
        <EmptyState>
          <p role="alert">{result.error}</p>
          <Button onClick={() => refresh()}>Retry</Button>
        </EmptyState>
      ) : data?.items.length ? (
        <section className="panel divide-y divide-line px-4 sm:px-6">
          <div className="between py-4">
            <h2 aria-live="polite">Documents ({data.total})</h2>
            <span className="text-xs text-muted">
              Sorted by {filters.ordering === "alpha" ? "title" : "record date"}
            </span>
          </div>
          {data.items.map((record) => (
            <HealthRecordCard key={record.id} record={record} />
          ))}
          {lastPage > 0 && (
            <div className="between py-4">
              <Button
                variant="outline"
                disabled={!filters.page}
                onClick={() => change({ page: filters.page - 1 })}
              >
                <ChevronLeft />
                Previous
              </Button>
              <span>
                {filters.page + 1} / {lastPage + 1}
              </span>
              <Button
                variant="outline"
                disabled={filters.page >= lastPage}
                onClick={() => change({ page: filters.page + 1 })}
              >
                Next
                <ChevronRight />
              </Button>
            </div>
          )}
        </section>
      ) : empty ? (
        <EmptyState>
          <h2 className="text-ink">No health records yet</h2>
          <p>
            Upload your first document to begin organizing your healthcare
            history.
          </p>
        </EmptyState>
      ) : (
        <EmptyState>
          No documents on this page.
          <Button variant="outline" onClick={() => setFilters(defaults)}>
            Show all records
          </Button>
        </EmptyState>
      )}
    </div>
  );
}
