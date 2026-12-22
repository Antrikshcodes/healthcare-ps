"use client";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  FolderHeart,
  Pill,
  Activity,
  Sparkles,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";
import { useDemo } from "@/hooks/use-demo";
import { dateLabel } from "@/lib/dates";
import { PageHeader, Tile, type Tone } from "@/components/ui/shared";
import { Button } from "@/components/ui/button";
import { BookVisit, AppointmentCard } from "./appointments";
import { RecordForm } from "./records/form";
import { HealthRecordCard } from "./records/manage";
import { useRecords } from "./records/context";
import { MedicationCard } from "./medications";

function StatCard({
  name,
  count,
  icon,
  tone,
  href,
}: {
  name: string;
  count: number | string;
  icon: LucideIcon;
  tone: Tone;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="panel group grid gap-3 p-4 hover:border-brand/40 sm:p-5"
    >
      <div className="between">
        <Tile icon={icon} tone={tone} />
        <ArrowUpRight className="text-muted group-hover:text-brand" size={18} />
      </div>
      <div>
        <strong className="text-3xl tracking-tight">{count}</strong>
        <p className="mt-1 text-[13px] font-medium text-muted sm:text-sm">
          {name}
        </p>
      </div>
    </Link>
  );
}
function SectionHeading({ title, href }: { title: string; href: string }) {
  return (
    <div className="between">
      <h2>{title}</h2>
      <Link
        href={href}
        aria-label={"View all " + title.toLowerCase()}
        className="text-link"
      >
        View all <ChevronRight size={16} />
      </Link>
    </div>
  );
}
export function Dashboard() {
  const { name, visits, medicines, activity, today, loaded } = useDemo();
  const { recent, refresh } = useRecords();
  const upcoming = visits.filter((v) => v.date >= today);
  const active = medicines.filter((m) => m.status === "Active");
  return (
    <div className="stack">
      <PageHeader
        title={"Welcome back, " + name.split(" ")[0]}
        subtitle="Here’s your health overview."
      >
        <div className="row text-muted">
          <CalendarDays size={18} />
          {dateLabel(today, { weekday: "long", month: "long", day: "numeric" })}
        </div>
      </PageHeader>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        <StatCard
          name="Upcoming Appointments"
          count={upcoming.length}
          tone="blue"
          icon={CalendarDays}
          href="/appointments"
        />
        <StatCard
          name="Active Medications"
          count={active.length}
          tone="orange"
          icon={Pill}
          href="/medications"
        />
        <StatCard
          name="Health Records"
          count={recent?.data?.total ?? "—"}
          tone="green"
          icon={FolderHeart}
          href="/records"
        />
        <StatCard
          name="Health Activity"
          count={activity.length}
          tone="purple"
          icon={Activity}
          href="#activity"
        />
      </div>
      <section
        aria-label="Quick actions"
        className="grid gap-2 sm:grid-cols-2 xl:flex xl:flex-wrap xl:gap-3"
      >
        <BookVisit quick />
        <RecordForm quick />
        <Button variant="outline" asChild>
          <Link href="/medications">
            <Pill />
            Medication Schedule
          </Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/assistant">
            <Sparkles />
            Ask AI Assistant
          </Link>
        </Button>
      </section>
      <div className="grid items-start gap-5 xl:grid-cols-[1.35fr_1fr]">
        <div className="stack">
          <section className="grid gap-2">
            <SectionHeading title="Next appointment" href="/appointments" />
            {!loaded ? (
              <p className="panel p-5 text-muted" role="status">Loading appointments…</p>
            ) : upcoming[0] ? (
              <AppointmentCard visit={upcoming[0]} />
            ) : (
              <div className="panel p-5"><p className="text-muted">No upcoming appointments.</p><div className="mt-3"><BookVisit /></div></div>
            )}
          </section>
          <section className="panel px-5 pt-3">
            <SectionHeading title="Recent records" href="/records" />
            <div className="divide-y divide-line">
              {!recent && (
                <p className="py-5 text-muted" role="status">
                  Loading records…
                </p>
              )}
              {recent?.error && (
                <div className="py-4">
                  <p role="alert">{recent.error}</p>
                  <button className="text-link" onClick={() => refresh()}>
                    Retry
                  </button>
                </div>
              )}
              {recent?.data?.total === 0 && (
                <p className="py-5 text-muted">
                  No health records yet. Use Add Health Record to upload your
                  first PDF.
                </p>
              )}
              {recent?.data?.items.slice(0, 3).map((r) => (
                <HealthRecordCard compact record={r} key={r.id} />
              ))}
            </div>
          </section>
        </div>
        <div className="stack">
          <section className="panel px-5 pt-3 pb-1">
            <SectionHeading title="Today’s medications" href="/medications" />
            <div className="divide-y divide-line">
              {!loaded ? <p className="py-4 text-muted" role="status">Loading medication schedules…</p> : active.length ? active.map((m) => (
                <MedicationCard medicine={m} key={m.id || m.name} compact />
              )) : <p className="py-4 text-muted">No active medication schedules.</p>}
            </div>
          </section>
          <section className="panel p-5" id="activity">
            <h2>Health activity</h2>
            <ol className="mt-5 ml-2 border-l border-line">
              {activity.map((a, i) => (
                <li
                  className="relative mb-4 pl-5 last:mb-0"
                  key={activity.length - i}
                >
                  <span className="absolute top-1 -left-1.5 size-3 rounded-full bg-brand ring-4 ring-mint" />
                  <Link className="font-medium hover:underline" href={a.href}>
                    {a.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-muted">{a.when}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
