import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  FileHeart,
  FolderHeart,
  Pill,
  ShieldCheck,
  Sparkles,
  ArrowDown,
  CheckCheck,
  Clock3,
} from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Tile, Badge } from "@/components/ui/shared";

const links = [
  ["Features", "#features"],
  ["How it works", "#how"],
  ["Privacy", "#privacy"],
];
const features = [
  {
    icon: FolderHeart,
    title: "Health records",
    text: "Find reports and visit notes by date, provider or category.",
    href: "/records",
    tone: "green",
  },
  {
    icon: CalendarDays,
    title: "Appointments",
    text: "Plan your next visit and look back at past consultations.",
    href: "/appointments",
    tone: "blue",
  },
  {
    icon: Pill,
    title: "Medications",
    text: "See daily schedules and preview reminder settings.",
    href: "/medications",
    tone: "orange",
  },
  {
    icon: Sparkles,
    title: "AI health assistant",
    text: "Try a guided conversation with scripted sample replies.",
    href: "/assistant",
    tone: "purple",
  },
] as const;
const wrap = "mx-auto w-[88%] max-w-[1200px]";
const floatCard =
  "absolute flex items-center gap-3 rounded-[18px] border border-white bg-white p-3.5 pr-5 shadow-[0_12px_40px_#122e3026] max-[970px]:scale-[.8] max-[420px]:scale-[.7]";
function HeroPhoto() {
  return (
    <div className="relative mx-auto w-[95%] max-w-[550px] lg:mr-2">
      <div
        aria-hidden
        className="absolute -top-7 -right-7 h-32 w-36 bg-[radial-gradient(#8ebeb7_1.5px,transparent_1.5px)] [background-size:13px_13px]"
      />
      <Image
        priority
        unoptimized
        width={1180}
        height={1180}
        className="relative aspect-square w-full rounded-[32px] object-cover lg:rounded-[44px]"
        src="/hero.webp"
        alt="A woman smiling as she checks her phone by a sunny window"
      />
      <div
        className={floatCard + " top-[8%] -left-[6%] origin-left lg:-left-[9%]"}
      >
        <Tile icon={FileHeart} />
        <div>
          <p className="text-xs text-muted">Health records</p>
          <b className="text-[15px]">Lab report added</b>
        </div>
        <span className="ml-1 rounded-full bg-brand p-1 text-white">
          <Check size={13} />
        </span>
      </div>
      <div className={floatCard + " -right-[5%] bottom-[9%] origin-right"}>
        <Tile icon={CalendarDays} tone="blue" />
        <div>
          <b className="text-[15px]">Next appointment</b>
          <p className="mt-0.5 text-[13px] text-muted">Tomorrow · 10:30 AM</p>
        </div>
      </div>
    </div>
  );
}
export default function Home() {
  return (
    <div className="overflow-clip bg-white">
      <header className={wrap + " between min-h-20 py-3"}>
        <Brand />
        <nav
          aria-label="Home"
          className="hidden items-center gap-7 font-medium text-[#3d5452] lg:gap-10 md:flex"
        >
          {links.map(([name, url]) => (
            <a className="hover:text-brand" key={url} href={url}>
              {name}
            </a>
          ))}
        </nav>
        <Button asChild className="rounded-full px-5 max-sm:hidden">
          <Link href="/dashboard">
            Open dashboard <ArrowUpRight />
          </Link>
        </Button>
        <details className="relative sm:hidden">
          <summary className="row min-h-11 list-none rounded-full border border-line px-4 font-semibold">
            Menu <ChevronDown size={16} />
          </summary>
          <nav className="panel absolute right-0 z-20 grid w-48 p-3 shadow-lg">
            {[...links, ["Open dashboard", "/dashboard"]].map(([name, url]) => (
              <a key={url} href={url} className="p-3">
                {name}
              </a>
            ))}
          </nav>
        </details>
      </header>
      <main>
        <section className="border-y border-[#e3efeb] bg-[#f1f9f6]">
          <div
            className={
              wrap +
              " grid items-center gap-12 py-12 md:grid-cols-[1fr_1fr] md:gap-9 md:py-16 lg:gap-16 lg:py-[clamp(64px,5.3vw,90px)]"
            }
          >
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#cae7de] bg-[#e2f4ed] px-3.5 py-1.5 text-[13px] font-medium text-brand">
                <Sparkles size={16} /> Personal health workspace
              </span>
              <h1 className="mt-6 text-[clamp(52px,6.05vw,88px)] leading-[1.01] font-[550] tracking-[-.065em]">
                Your Health.
                <br />
                Connected.
                <br />
                <em className="font-display text-[1.16em] font-normal tracking-[-.035em] text-brand">
                  Simplified.
                </em>
              </h1>
              <p className="mt-5 max-w-[470px] text-base leading-[1.62] text-[#475f5d] lg:text-[18px]">
                One intelligent platform to organize your health records, manage
                appointments, and stay on top of your healthcare journey.
              </p>
              <div className="mt-8 flex flex-wrap gap-3 max-[420px]:grid">
                <Button asChild size="large">
                  <Link href="/dashboard">
                    Get Started <ArrowRight />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="large">
                  <a href="#features">
                    Explore Platform <ArrowDown />
                  </a>
                </Button>
              </div>
            </div>
            <HeroPhoto />
          </div>
        </section>
        <section
          id="features"
          aria-label="Platform features"
          className={
            wrap +
            " grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-line lg:py-14"
          }
        >
          {features.map((f) => (
            <Link
              href={f.href}
              key={f.href}
              className="group lg:px-8 lg:first:pl-0 lg:last:pr-0"
            >
              <Tile
                icon={f.icon}
                tone={f.tone}
                className="size-12 rounded-2xl"
              />
              <h2 className="mt-4 flex items-center gap-2 text-lg tracking-[-.03em]">
                {f.title}
                <ArrowUpRight
                  className="text-muted transition-transform group-hover:translate-x-1"
                  size={17}
                />
              </h2>
              <p className="mt-2 text-muted">{f.text}</p>
            </Link>
          ))}
        </section>
        <section id="how" className="bg-cloud">
          <div
            className={
              wrap + " grid items-center gap-12 py-20 md:grid-cols-2 lg:gap-24"
            }
          >
            <div>
              <p className="font-semibold text-brand">How it works</p>
              <h2 className="mt-3 text-4xl font-medium lg:text-5xl">
                From one visit to the next
              </h2>
              <ol className="mt-8 grid gap-6">
                {[
                  [
                    "Start with your overview",
                    "Check what’s coming up across your care team.",
                  ],
                  [
                    "Bring the details together",
                    "Find the report and notes you want to discuss.",
                  ],
                  [
                    "Plan the follow-up",
                    "Add a sample visit and see your schedule update.",
                  ],
                ].map(([title, text], i) => (
                  <li key={title} className="flex gap-4">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-mint font-semibold text-brand">
                      {i + 1}
                    </span>
                    <div>
                      <h3 className="text-base">{title}</h3>
                      <p className="mt-1 text-muted">{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="rounded-[32px] bg-[#d8eee7] p-4 lg:p-10">
              <div className="panel p-5 lg:p-7">
                <div className="between">
                  <h2>Alex’s overview</h2>
                  <Badge>Demo data</Badge>
                </div>
                {(
                  [
                    [CalendarDays, "General medicine", "Tomorrow, 10:30 AM"],
                    [Clock3, "Eye exam", "Next week, 2:00 PM"],
                    [CheckCheck, "Blood panel", "Added yesterday"],
                  ] as const
                ).map(([Icon, title, info]) => (
                  <div
                    className="row mt-4 border-t border-line pt-4"
                    key={String(title)}
                  >
                    <Icon className="text-brand" />
                    <div>
                      <b>{String(title)}</b>
                      <p className="detail">{String(info)}</p>
                    </div>
                  </div>
                ))}
                <Link href="/dashboard" className="text-link mt-5">
                  Explore the demo <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        </section>
        <section
          id="privacy"
          className={
            wrap +
            " flex max-w-[760px] flex-col items-center gap-5 py-20 text-center"
          }
        >
          <Tile icon={ShieldCheck} />
          <h2 className="text-4xl">Explore with fictional data</h2>
          <p className="max-w-xl text-base text-muted">
            This demo uses sample profiles. Changes reset on refresh. Please
            leave out personal health details. File storage and live AI are
            unavailable.
          </p>
        </section>
      </main>
      <footer className="bg-cloud">
        <div className={wrap + " between py-8"}>
          <Brand />
          <p className="text-muted">
            For care coordination only. Always consult a qualified healthcare
            professional for medical advice.
          </p>
        </div>
      </footer>
    </div>
  );
}
