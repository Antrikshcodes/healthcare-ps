"use client";
import { createContext, useContext, useEffect, useState } from "react";
import type { PublicSettings } from "@/lib/supabase/config";
import type { Command, RecordPage } from "@/lib/records/contracts";
import { request, feedback } from "./client";
type Query = Extract<Command, { action: "list" }>;
export type Filters = Omit<Query, "action">;
export const defaults: Filters = {
  term: "",
  category: "All",
  ordering: "recent",
  page: 0,
};

export function useRecordPage(
  filters: Filters,
  version: number,
  active = true,
) {
  const { term, category, ordering, page } = filters;
  const key = JSON.stringify([term, category, ordering, page, version]);
  const [result, setResult] = useState<{
    key: string;
    data?: RecordPage;
    error?: string;
  }>();
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    const timer = setTimeout(
      () => {
        request<RecordPage>(
          { action: "list", term, category, ordering, page },
          controller.signal,
        )
          .then((data) => {
            if (!controller.signal.aborted) setResult({ key, data });
          })
          .catch((e) => {
            if (!controller.signal.aborted)
              setResult({ key, error: feedback(e) });
          });
      },
      term ? 230 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, term, category, ordering, page, active]);
  return result?.key === key ? result : undefined;
}
function useStateForRecords(config: PublicSettings) {
  const [version, setVersion] = useState(0);
  const [message, notify] = useState("");
  const recent = useRecordPage({ ...defaults, ordering: "latest" }, version);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => notify(""), 5000);
    return () => clearTimeout(timer);
  }, [message]);
  function refresh(message = "") {
    setVersion((v) => v + 1);
    notify(message);
  }
  return { version, recent, refresh, notify, message, config };
}
const Context = createContext<ReturnType<typeof useStateForRecords> | null>(
  null,
);
export function useRecords() {
  const value = useContext(Context);
  if (!value) throw Error("Record provider required");
  return value;
}
export function RecordsProvider({
  settings,
  children,
}: {
  settings: PublicSettings;
  children: React.ReactNode;
}) {
  const state = useStateForRecords(settings);
  return (
    <Context.Provider value={state}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-6 z-[70] mx-auto w-fit max-w-[90vw] rounded-xl bg-ink px-5 py-3 text-sm text-white shadow-lg empty:hidden"
      >
        {state.message}
      </div>
    </Context.Provider>
  );
}
