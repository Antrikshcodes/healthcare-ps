"use client";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { CalendarPlus, MapPin, Clock, Video, Trash2 } from "lucide-react";
import { z } from "zod";
import { useDemo } from "@/hooks/use-demo";
import { providers } from "./demo";
import { Badge, EmptyState, Filters, PageHeader } from "@/components/ui/shared";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { dateLabel, timeLabel, visitKey } from "@/lib/dates";
import type { Visit } from "@/types/care";

const formSchema = z.object({
  provider: z.coerce
    .number()
    .int()
    .min(0)
    .max(providers.length - 1),
  date: z.iso.date(),
  time: z.iso.time({ precision: -1 }),
  mode: z.enum(["In person", "Video call"]),
});
export function BookVisit({
  quick = false,
  onBooked,
}: {
  quick?: boolean;
  onBooked?: () => void;
}) {
  const [open, setOpen] = useState(false),
    [error, setError] = useState(""),
    [pending, setPending] = useState(false);
  const { visits, today, book } = useDemo();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = formSchema.safeParse(
      Object.fromEntries(new FormData(e.currentTarget)),
    );
    if (
      !parsed.success ||
      new Date(visitKey(parsed.data)).getTime() <= Date.now()
    ) {
      setError("Choose a future date and time.");
      return;
    }
    const { provider, ...slot } = parsed.data;
    if (visits.some((v) => visitKey(v) === visitKey(slot))) {
      setError("This time is already on your calendar. Choose another slot.");
      return;
    }
    setPending(true);
    setError("");
    try {
      await book({ ...slot, ...providers[provider], id: "pending" });
      onBooked?.();
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Appointment could not be saved. Please retry.");
    } finally {
      setPending(false);
    }
  }
  return (
    <Dialog
      title="Schedule appointment"
      description="Save an appointment to your private account. This does not contact a clinic or provider."
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setError("");
      }}
      trigger={
        <Button>
          <CalendarPlus />
          {quick ? "Book Appointment" : "Schedule appointment"}
        </Button>
      }
    >
      <form className="stack" onSubmit={submit}>
        <label className="label">
          Provider
          <select className="field" name="provider">
            {providers.map((p, i) => (
              <option key={p.doctor} value={i}>
                {p.doctor} · {p.specialty}
              </option>
            ))}
          </select>
        </label>
        <label className="label">
          Visit type
          <select className="field" name="mode">
            <option>In person</option>
            <option>Video call</option>
          </select>
        </label>
        <label className="label">
          Date
          <input
            type="date"
            min={today}
            className="field"
            name="date"
            required
          />
        </label>
        <label className="label">
          Local time
          <input type="time" name="time" className="field" required />
        </label>
        {error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}
        <Button type="submit" disabled={pending}>{pending ? "Saving appointment…" : "Save appointment"}</Button>
      </form>
    </Dialog>
  );
}
export function AppointmentCard({
  visit: v,
  past = false,
}: {
  visit: Visit;
  past?: boolean;
}) {
  const remote = v.mode === "Video call";
  const {removeAppointment}=useDemo();
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  async function remove(){if(busy||!window.confirm("Remove this appointment from your account?"))return;setBusy(true);setError("");try{await removeAppointment(v.id);}catch(e){setError(e instanceof Error?e.message:"Could not remove appointment.");}finally{setBusy(false);}}
  return (
    <article
      id={v.id}
      className="panel flex flex-col gap-5 p-5 target:ring-2 target:ring-brand"
    >
      <div className="between">
        <div className="row">
          <div className="grid size-14 shrink-0 place-content-center rounded-xl bg-mint text-center text-brand">
            <span className="text-xs font-semibold uppercase">
              {dateLabel(v.date, { month: "short" })}
            </span>
            <b className="text-xl leading-6">{v.date.slice(-2)}</b>
          </div>
          <div>
            <h3 className="text-base">{v.doctor}</h3>
            <p className="detail">{v.specialty}</p>
          </div>
        </div>
        <Badge tone={past ? "gray" : "blue"}>{past ? "Past" : v.mode}</Badge>
      </div>
      <div className="grid gap-2 border-t border-line pt-4 text-muted">
        <p className="row">
          <Clock size={17} />
          {dateLabel(v.date)} · {timeLabel(v.time)}
        </p>
        <p className="row">
          {remote ? <Video size={17} /> : <MapPin size={17} />}
          {remote ? "Video call" : v.place}
        </p>
      </div>
      {!past&&<div className="row"><Button variant="ghost" disabled={busy} onClick={()=>void remove()}><Trash2/>Remove appointment</Button></div>}
      {error&&<p role="alert" className="text-red-700 text-sm">{error}</p>}
    </article>
  );
}
const options = ["Upcoming", "Past"] as const;
export function Appointments() {
  const { visits, today } = useDemo();
  const selected = useSearchParams().get("show");
  const [tab, setTab] = useState<(typeof options)[number]>(
    visits.some((v) => v.id === selected && v.date < today)
      ? "Past"
      : "Upcoming",
  );
  const past = tab === "Past",
    shown = visits.filter((v) => v.date < today === past);
  if (past) shown.reverse();
  return (
    <div className="stack">
      <PageHeader
        title="Appointments"
        subtitle="Manage appointments saved to your private account. Scheduling here does not contact a clinic."
      >
        <BookVisit onBooked={() => setTab("Upcoming")} />
      </PageHeader>
      <Filters
        label="Appointment period"
        options={options}
        value={tab}
        onChange={setTab}
      />
      {shown.length ? (
        <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {shown.map((v) => (
            <AppointmentCard key={v.id} visit={v} past={past} />
          ))}
        </div>
      ) : (
        <EmptyState>No visits in this period.</EmptyState>
      )}
    </div>
  );
}
