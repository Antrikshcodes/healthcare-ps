"use client";
import { useState } from "react";
import { DemoProvider } from "@/hooks/use-demo";
import { AppSidebar } from "@/components/layout/sidebar";
import { AppHeader } from "@/components/layout/header";
export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [compact, setCompact] = useState(false);
  return (
    <DemoProvider>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3"
      >
        Skip to content
      </a>
      <div className="flex min-h-dvh">
        <AppSidebar compact={compact} toggle={() => setCompact(!compact)} />
        <div className="min-w-0 flex-1">
          <AppHeader />
          <main
            id="main"
            className="mx-auto max-w-[1430px] px-4 py-6 sm:p-6 xl:p-9"
          >
            {children}
          </main>
        </div>
      </div>
    </DemoProvider>
  );
}
