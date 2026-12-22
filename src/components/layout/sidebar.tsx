import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  FlaskConical,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { navigation } from "@/config/navigation";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
export function Navigation({
  compact = false,
  close,
}: {
  compact?: boolean;
  close?: () => void;
}) {
  const path = usePathname();
  return (
    <nav className="grid gap-1.5" aria-label="Workspace">
      {navigation.map(({ title, href, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={close}
          title={compact ? title : undefined}
          aria-label={title}
          aria-current={path === href ? "page" : undefined}
          className={cn(
            "row min-h-12 rounded-xl px-3.5 font-medium text-muted hover:bg-cloud aria-current:bg-mint aria-current:font-semibold aria-current:text-brand",
            compact && "justify-center",
            href === "/settings" && "mt-6",
          )}
        >
          <Icon size={20} />
          {!compact && title}
        </Link>
      ))}
    </nav>
  );
}
export function AppSidebar({
  compact,
  toggle,
}: {
  compact: boolean;
  toggle: () => void;
}) {
  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-dvh shrink-0 flex-col overflow-y-auto border-r border-line bg-white px-4 pb-5 lg:flex",
        compact ? "w-[84px]" : "w-[248px]",
      )}
    >
      <div className="row h-20 shrink-0 justify-center">
        <Brand compact={compact} />
      </div>
      <div className="my-4">
        <Navigation compact={compact} />
      </div>
      <div className="mt-auto grid gap-3">
        {!compact && (
          <div className="rounded-2xl bg-cloud p-4">
            <div className="row font-semibold text-brand">
              <FlaskConical size={17} />
              Sample care data
            </div>
            <p className="mt-2 text-[13px] text-muted">
              Profile edits are saved. Sample care activity resets on refresh.
            </p>
            <Link className="text-link mt-1 text-xs" href="/">
              <ArrowLeft size={15} /> Back to home
            </Link>
          </div>
        )}
        <Button
          variant="ghost"
          onClick={toggle}
          aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
        >
          {compact ? (
            <PanelLeftOpen />
          ) : (
            <>
              <PanelLeftClose />
              Collapse sidebar
            </>
          )}
        </Button>
      </div>
    </aside>
  );
}
