"use client";
import {
  useContext,
  createContext,
  useState,
  useSyncExternalStore,
} from "react";
import { createDemo, initialActivity, initialMedicines } from "@/features/demo";
import { dateKey, sortVisits } from "@/lib/dates";
import type { Visit, Activity } from "@/types/care";
import { LoadingState } from "@/components/ui/shared";
const defaults = {
  visits: true,
  records: true,
  large: false,
  private: false,
};
function useWorkspace(today: string, name: string) {
  const [data] = useState(() => createDemo(today));
  const [visits, setVisits] = useState(data.visits);
  const [medicines, setMedicines] = useState(initialMedicines);
  const [activity, setActivity] = useState(initialActivity);
  const [preferences, setPreferences] = useState(defaults);
  function log(entry: Omit<Activity, "when">) {
    setActivity((items) => [{ ...entry, when: "This session" }, ...items]);
  }
  function book(visit: Visit) {
    setVisits((items) => sortVisits([...items, visit]));
    log({
      title: "Visit scheduled with " + visit.doctor,
      href: "/appointments",
    });
  }
  function toggleReminder(name: string) {
    setMedicines((items) =>
      items.map((m) => (m.name === name ? { ...m, reminder: !m.reminder } : m)),
    );
    log({ title: "Reminder updated for " + name, href: "/medications" });
  }
  return {
    name,
    today,
    visits,
    medicines,
    activity,
    preferences,
    setPreferences,
    book,
    toggleReminder,
  };
}
const Context = createContext<ReturnType<typeof useWorkspace> | null>(null);
export function useDemo() {
  const value = useContext(Context);
  if (!value) throw Error("Workspace required");
  return value;
}
const subscribe = () => () => {};
export function DemoProvider({
  children,
  name,
}: {
  children: React.ReactNode;
  name: string;
}) {
  // Resolve the visitor's local day once after hydration to keep the static shell timezone independent.
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return ready ? (
    <Workspace name={name}>{children}</Workspace>
  ) : (
    <LoadingState />
  );
}
function Workspace({
  children,
  name,
}: {
  children: React.ReactNode;
  name: string;
}) {
  const [today] = useState(() => dateKey(new Date()));
  const state = useWorkspace(today, name);
  return (
    <Context.Provider value={state}>
      <div className={state.preferences.large ? "large-type" : undefined}>
        {children}
      </div>
    </Context.Provider>
  );
}
