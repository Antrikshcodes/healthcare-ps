import {
  useRecords,
  defaults,
  useRecordPage,
} from "@/features/records/context";
import { Viewer } from "@/features/records/viewer";
import type { PublicSettings } from "@/lib/supabase/config";
import { Logout } from "@/features/auth/logout";
import { useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Bell,
  Menu,
  Search,
  ChevronDown,
  ChevronRight,
  Settings,
  Home,
} from "lucide-react";
import { Popover } from "radix-ui";
import { navigation } from "@/config/navigation";
import { useDemo } from "@/hooks/use-demo";
import { Navigation } from "./sidebar";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/shared";
import { dateLabel, timeLabel } from "@/lib/dates";

function Dropdown({
  title,
  trigger,
  children,
}: {
  title: string;
  trigger: React.ReactElement;
  children: React.ReactNode;
}) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          aria-label={title}
          align="end"
          sideOffset={10}
          collisionPadding={12}
          className="panel z-30 grid max-h-[70dvh] w-[min(310px,90vw)] gap-1 overflow-auto p-3 shadow-lg"
        >
          <h2 className="p-2 text-base wrap-anywhere">{title}</h2>
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
function SearchBox() {
  const { visits, medicines } = useDemo();
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState("");
  const { version } = useRecords();
  const matches = useRecordPage(
    { ...defaults, term: query.trim() },
    version,
    open && !!query.trim(),
  );
  const entries = [
    ...navigation.map((n) => ({
      title: n.title,
      href: n.href,
      detail: "Page",
    })),
    ...visits.map((v) => ({
      title: v.doctor,
      detail: v.specialty + " · " + dateLabel(v.date),
      href: "/appointments?show=" + v.id + "#" + v.id,
    })),
    ...medicines.map((m) => ({
      title: m.name,
      detail: m.dose,
      href: "/medications?show=" + m.status + "#" + m.name.replaceAll(" ", "-"),
    })),
  ];
  const results = query.trim()
    ? entries.filter((e) =>
        (e.title + " " + e.detail)
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      )
    : entries.slice(0, 6);
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        setQuery("");
      }}
      title="Search workspace"
      description="Find your records, sample visits, medications and pages."
      trigger={
        <Button
          variant="ghost"
          className="w-11 px-0 md:w-52 md:justify-start md:border md:border-line md:bg-cloud md:px-3 md:font-normal"
          aria-label="Search workspace"
        >
          <Search />
          <span className="hidden md:inline">Search workspace</span>
        </Button>
      }
    >
      <input
        aria-label="Search workspace data"
        type="search"
        className="field"
        maxLength={120}
        placeholder="Search workspace"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="mt-2 grid max-h-[46dvh] overflow-y-auto">
        {results.map((e) => (
          <Link
            key={e.href}
            className="rounded-xl p-3 hover:bg-cloud"
            href={e.href}
            onClick={() => {
              setOpen(false);
              setQuery("");
            }}
          >
            <b>{e.title}</b>
            <p className="detail">{e.detail}</p>
          </Link>
        ))}
        {query.trim() &&
          matches?.data?.items.map((record) => (
            <Viewer
              key={record.id}
              record={record}
              trigger={
                <button className="min-w-0 rounded-xl p-3 text-left wrap-anywhere hover:bg-cloud">
                  <b>{record.title}</b>
                  <p className="detail">
                    {record.record_type} · {dateLabel(record.record_date)}
                  </p>
                </button>
              }
            />
          ))}
        {query.trim() && matches?.error && (
          <p className="p-2 text-muted">Record search unavailable.</p>
        )}
        {!results.length && matches?.data?.total === 0 && (
          <p className="p-3 text-muted" role="status">
            No matches found.
          </p>
        )}
      </div>
    </Dialog>
  );
}
export function AppHeader({ settings }: { settings: PublicSettings }) {
  const path = usePathname(),
    [menu, setMenu] = useState(false);
  const { name, preferences: p, visits, medicines, today } = useDemo();
  const recent = useRecords().recent?.data?.items[0];
  const next = visits.find((v) => v.date >= today);
  const alerts = [
    ...(p.visits && next
      ? [
          {
            title: "Upcoming appointment",
            detail: next.doctor + " · " + dateLabel(next.date),
            href: "/appointments",
          },
        ]
      : []),
    ...(p.records && recent
      ? [{ title: "Recent record", detail: recent.title, href: "/records" }]
      : []),
    ...medicines
      .filter((m) => m.reminder)
      .map((m) => ({
        title: "Medication reminder",
        detail: m.name + " · " + timeLabel(m.schedule),
        href: "/medications",
      })),
  ];
  const title = navigation.find((item) => item.href === path)?.title;
  return (
    <header className="flex min-h-[76px] items-center justify-between gap-1 border-b border-line bg-white px-2 sm:px-6 xl:px-9">
      <div className="flex min-w-0 items-center gap-1 sm:gap-3">
        <Dialog
          drawer
          title="MediBridge AI"
          description="Your profile and PDFs are saved. Visits and medicines are samples."
          open={menu}
          onOpenChange={setMenu}
          trigger={
            <Button
              aria-label="Open navigation"
              variant="ghost"
              size="icon"
              className="lg:hidden"
            >
              <Menu />
            </Button>
          }
        >
          <Navigation close={() => setMenu(false)} />
          <Link href="/" className="text-link mt-5">
            <Home size={18} /> Home
          </Link>
        </Dialog>
        <div className="hidden items-center gap-2 text-sm text-muted sm:flex">
          <Link className="hover:text-brand" href="/dashboard">
            Workspace
          </Link>
          <ChevronRight size={15} />
          <b className="text-ink">{title}</b>
        </div>
        <Badge tone="blue">
          Private<span className="hidden xl:inline">workspace</span>
        </Badge>
      </div>
      <div className="flex items-center gap-0.5 sm:gap-3">
        <SearchBox />
        <Dropdown
          title="Notifications"
          trigger={
            <Button
              className="relative"
              variant="ghost"
              size="icon"
              aria-label="Notifications"
            >
              <Bell />
              {alerts.length > 0 && (
                <span className="absolute top-2.5 right-2.5 size-2 rounded-full bg-brand ring-2 ring-white" />
              )}
            </Button>
          }
        >
          {alerts.map((a) => (
            <Popover.Close asChild key={a.detail}>
              <Link className="rounded-lg p-2.5 hover:bg-cloud" href={a.href}>
                <b>{a.title}</b>
                {!p.private && (
                  <p className="detail wrap-anywhere">{a.detail}</p>
                )}
              </Link>
            </Popover.Close>
          ))}
          {!alerts.length && (
            <p className="p-2 text-muted">No notifications.</p>
          )}
        </Dropdown>
        <Dropdown
          title={name}
          trigger={
            <button
              className="row min-h-11 rounded-full px-1"
              aria-label="Profile menu"
            >
              <span className="grid size-9 place-items-center rounded-full bg-[#f4dfce] text-[13px] font-semibold text-[#784429]">
                {name
                  .split(" ")
                  .map((s) => s[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </span>
              <ChevronDown className="hidden sm:block" size={16} />
            </button>
          }
        >
          <Popover.Close asChild>
            <Link
              className="row rounded-lg p-3 hover:bg-cloud"
              href="/settings"
            >
              <Settings size={18} />
              Profile & settings
            </Link>
          </Popover.Close>
          <Popover.Close asChild>
            <Link className="row rounded-lg p-3 hover:bg-cloud" href="/">
              <Home size={18} />
              Home
            </Link>
          </Popover.Close>
          <Logout settings={settings} />
        </Dropdown>
      </div>
    </header>
  );
}
