import { FolderSearch, LoaderCircle, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
const colors = {
  green: "bg-mint text-brand",
  blue: "bg-[#e7f0ff] text-[#325e9f]",
  purple: "bg-[#f1ebff] text-[#6b4f9e]",
  orange: "bg-[#fff0db] text-[#995311]",
  gray: "bg-cloud text-muted",
};
export type Tone = keyof typeof colors;
export function Tile({
  icon: Icon,
  tone = "green",
  className,
}: {
  icon: LucideIcon;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-grid size-11 shrink-0 place-items-center rounded-[13px]",
        colors[tone],
        className,
      )}
    >
      <Icon size={21} aria-hidden />
    </span>
  );
}
export function Badge({
  children,
  tone = "green",
}: {
  children: React.ReactNode;
  tone?: Tone;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        colors[tone],
      )}
    >
      {children}
    </span>
  );
}
export function PageHeader({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="between mb-1">
      <div>
        <h1 className="text-[1.85rem] leading-tight">{title}</h1>
        <p className="mt-1 text-muted">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}
export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="panel grid justify-items-center gap-3 p-10 text-center text-muted"
      role="status"
    >
      <FolderSearch aria-hidden />
      {children}
    </div>
  );
}
export function LoadingState() {
  return (
    <div role="status" className="row justify-center p-12">
      <LoaderCircle className="motion-safe:animate-spin" aria-hidden /> Loading
      workspace…
    </div>
  );
}
export function Filters<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1">
      {options.map((x) => (
        <button
          type="button"
          key={x}
          aria-pressed={x === value}
          onClick={() => onChange(x)}
          className="min-h-11 rounded-xl px-4 font-medium text-muted hover:bg-white aria-pressed:bg-mint aria-pressed:text-brand"
        >
          {x}
        </button>
      ))}
    </div>
  );
}
