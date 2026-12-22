"use client";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Bell, BellOff, Pill, Clock3 } from "lucide-react";
import { useDemo } from "@/hooks/use-demo";
import { Badge, Filters, PageHeader, Tile } from "@/components/ui/shared";
import { Button } from "@/components/ui/button";
import type { Medicine } from "@/types/care";
import { timeLabel } from "@/lib/dates";
export function MedicationCard({
  medicine: m,
  compact = false,
}: {
  medicine: Medicine;
  compact?: boolean;
}) {
  const { toggleReminder } = useDemo();
  const complete = m.status === "Completed";
  return (
    <article
      id={m.name.replaceAll(" ", "-")}
      className={
        compact
          ? "between py-3"
          : "panel grid gap-5 p-5 target:ring-2 target:ring-brand"
      }
    >
      <div className="between">
        <div className="row">
          <Tile icon={Pill} tone={complete ? "gray" : "orange"} />
          <div>
            <h3>{m.name}</h3>
            <p className="detail">
              {m.dose}
              {compact && " · " + timeLabel(m.schedule)}
            </p>
          </div>
        </div>
        {!compact && (
          <Badge tone={complete ? "gray" : "green"}>{m.status}</Badge>
        )}
      </div>
      {!compact && (
        <p className="row text-muted">
          <Clock3 size={17} />
          {complete ? "Previous schedule" : "Daily"} · {timeLabel(m.schedule)}
        </p>
      )}
      {!complete && (
        <Button
          variant={m.reminder ? "soft" : "outline"}
          size={compact ? "icon" : "normal"}
          onClick={() => toggleReminder(m.name)}
          aria-pressed={m.reminder}
          aria-label={"Reminder for " + m.name}
          title={m.reminder ? "Disable demo reminder" : "Enable demo reminder"}
        >
          {m.reminder ? <Bell /> : <BellOff />}
          {!compact && (m.reminder ? "Reminder on" : "Reminder off")}
        </Button>
      )}
    </article>
  );
}
const options = ["Active", "Completed"] as const;
export function Medications() {
  const { medicines } = useDemo();
  const [tab, setTab] = useState<Medicine["status"]>(
    useSearchParams().get("show") === "Completed" ? "Completed" : "Active",
  );
  return (
    <div className="stack">
      <PageHeader
        title="Medications"
        subtitle="Fictional schedules for demonstration only. These are not medication recommendations."
      />
      <Filters
        label="Medication status"
        options={options}
        value={tab}
        onChange={setTab}
      />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {medicines
          .filter((m) => m.status === tab)
          .map((m) => (
            <MedicationCard key={m.name} medicine={m} />
          ))}
      </div>
      <p className="detail">
        Reminders appear in the demo notification menu only. No alerts are sent
        to your device.
      </p>
    </div>
  );
}
