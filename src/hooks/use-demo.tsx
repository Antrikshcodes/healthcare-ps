"use client";
import {
  useContext,
  createContext,
  useState,
  useSyncExternalStore,
  useEffect,
} from "react";
import { createDemo, initialActivity, initialMedicines } from "@/features/demo";
import { dateKey, sortVisits } from "@/lib/dates";
import type { Visit, Activity, Medicine } from "@/types/care";
import { LoadingState } from "@/components/ui/shared";
import { browserClient } from "@/lib/supabase/browser";
import type { PublicSettings } from "@/lib/supabase/config";

const defaults = { visits: true, records: true, large: false, private: false };
type AppointmentRow = {
  id: string;
  title: string;
  provider_name: string | null;
  appointment_type: string;
  appointment_at: string;
  location: string | null;
  notes: string | null;
  status: string;
};
type MedicationRow = {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  schedule_details: { time?: string; reminder?: boolean };
  start_date: string;
  status: string;
};
function toVisit(row: AppointmentRow): Visit {
  const date = new Date(row.appointment_at);
  const pad = (n: number) => String(n).padStart(2, "0");
  const notes = row.notes ?? "";
  return {
    id: row.id,
    doctor: row.provider_name || row.title,
    specialty: row.appointment_type,
    date: dateKey(date),
    time: pad(date.getHours()) + ":" + pad(date.getMinutes()),
    mode: notes.includes("Visit mode: Video call") ? "Video call" : "In person",
    place: row.location || "Location to be confirmed",
  };
}
function toMedicine(row: MedicationRow): Medicine {
  return {
    id: row.id,
    name: row.name,
    dose: row.dosage,
    schedule: row.schedule_details?.time || "08:00",
    status: row.status === "completed" ? "Completed" : "Active",
    reminder: row.schedule_details?.reminder === true,
  };
}
function useWorkspace(today: string, name: string, userId: string, settings: PublicSettings) {
  const [data] = useState(() => createDemo(today));
  const [visits, setVisits] = useState(data.visits);
  const [medicines, setMedicines] = useState(initialMedicines);
  const [activity, setActivity] = useState(initialActivity);
  const [preferences, setPreferences] = useState(defaults);
  const [careError, setCareError] = useState("");
  const supabase = browserClient(settings);

  useEffect(() => {
    let active = true;
    const key = "medibridge-preferences:" + userId;
    try {
      const stored = window.localStorage.getItem(key);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && typeof parsed === "object" && active)
          setPreferences({ ...defaults, ...parsed });
      }
    } catch {
      // Storage may be unavailable in a privacy-restricted browser.
    }
    const load = async () => {
      const [visitResult, medicineResult] = await Promise.all([
        supabase.from("appointments").select("id,title,provider_name,appointment_type,appointment_at,location,notes,status").eq("user_id", userId).order("appointment_at", { ascending: true }),
        supabase.from("medications").select("id,name,dosage,frequency,schedule_details,start_date,status").eq("user_id", userId).order("start_date", { ascending: false }),
      ]);
      if (!active) return;
      if (visitResult.error || medicineResult.error) {
        setCareError("Could not load saved care plans. Check your connection and retry.");
        return;
      }
      const persistedVisits = (visitResult.data ?? [])
        .filter((row) => row.status !== "cancelled")
        .map((row) => toVisit(row as AppointmentRow));
      if (persistedVisits.length) setVisits((current) => sortVisits([...current, ...persistedVisits]));
      const persistedMedicines = (medicineResult.data ?? []).map((row) => toMedicine(row as MedicationRow));
      if (persistedMedicines.length) {
        setMedicines((current) => {
          const byName = new Map(persistedMedicines.map((medicine) => [medicine.name.toLowerCase(), medicine]));
          const merged = current.map((medicine) => byName.get(medicine.name.toLowerCase()) ?? medicine);
          const known = new Set(merged.map((medicine) => medicine.name.toLowerCase()));
          for (const medicine of persistedMedicines)
            if (!known.has(medicine.name.toLowerCase())) merged.push(medicine);
          return merged;
        });
      }
    };
    void load().catch(() => active && setCareError("Could not load saved care plans. Check your connection and retry."));
    return () => { active = false; };
  }, [userId, settings, supabase]);

  useEffect(() => {
    try {
      window.localStorage.setItem("medibridge-preferences:" + userId, JSON.stringify(preferences));
    } catch {
      // Preference persistence is best-effort; core care data remains in Supabase.
    }
  }, [preferences, userId]);

  function log(entry: Omit<Activity, "when">) {
    setActivity((items) => [{ ...entry, when: "Just now" }, ...items]);
  }
  async function book(visit: Visit) {
    setCareError("");
    const appointmentAt = new Date(visit.date + "T" + visit.time + ":00");
    if (!Number.isFinite(appointmentAt.getTime()) || appointmentAt.getTime() <= Date.now()) {
      setCareError("Choose a valid future appointment date and time.");
      return false;
    }
    const { data: saved, error } = await supabase.from("appointments").insert({
      title: visit.doctor,
      provider_name: visit.doctor,
      appointment_type: visit.specialty,
      appointment_at: appointmentAt.toISOString(),
      location: visit.place,
      notes: "Visit mode: " + visit.mode,
      status: "scheduled",
    }).select("id,title,provider_name,appointment_type,appointment_at,location,notes,status").single();
    if (error || !saved) {
      setCareError("Appointment could not be saved. Please retry.");
      return false;
    }
    const persisted = toVisit(saved as AppointmentRow);
    setVisits((items) => sortVisits([...items, persisted]));
    log({ title: "Visit scheduled with " + visit.doctor, href: "/appointments" });
    return true;
  }
  async function toggleReminder(name: string) {
    setCareError("");
    const medicine = medicines.find((item) => item.name === name);
    if (!medicine) return false;
    const nextReminder = !medicine.reminder;
    const next = { ...medicine, reminder: nextReminder };
    setMedicines((items) => items.map((m) => m.name === name ? next : m));
    const scheduleDetails = { time: medicine.schedule, reminder: nextReminder };
    const values = {
      name: medicine.name,
      dosage: medicine.dose,
      frequency: "Daily",
      schedule_details: scheduleDetails,
      start_date: dateKey(new Date()),
      status: medicine.status === "Completed" ? "completed" : "active",
    };
    const result = medicine.id
      ? await supabase.from("medications").update(values).eq("user_id", userId).eq("id", medicine.id).select("id").maybeSingle()
      : await supabase.from("medications").insert(values).select("id").single();
    if (result.error || !result.data?.id) {
      setMedicines((items) => items.map((m) => m.name === name ? medicine : m));
      setCareError("Reminder preference could not be saved. Please retry.");
      return false;
    }
    setMedicines((items) => items.map((m) => m.name === name ? { ...next, id: result.data.id } : m));
    log({ title: "Reminder updated for " + name, href: "/medications" });
    return true;
  }
  return { name, today, visits, medicines, activity, preferences, setPreferences, book, toggleReminder, careError };
}
const Context = createContext<ReturnType<typeof useWorkspace> | null>(null);
export function useDemo() {
  const value = useContext(Context);
  if (!value) throw Error("Workspace required");
  return value;
}
const subscribe = () => () => {};
export function DemoProvider({
  children, name, userId, settings,
}: {
  children: React.ReactNode; name: string; userId: string; settings: PublicSettings;
}) {
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  return ready ? <Workspace name={name} userId={userId} settings={settings}>{children}</Workspace> : <LoadingState />;
}
function Workspace({
  children, name, userId, settings,
}: {
  children: React.ReactNode; name: string; userId: string; settings: PublicSettings;
}) {
  const [today] = useState(() => dateKey(new Date()));
  const state = useWorkspace(today, name, userId, settings);
  return (
    <Context.Provider value={state}>
      <div className={state.preferences.large ? "large-type" : undefined}>
        {state.careError && <p className="mx-auto max-w-[1430px] px-4 pt-3 text-sm text-rose-800" role="alert">{state.careError}</p>}
        {children}
      </div>
    </Context.Provider>
  );
}
