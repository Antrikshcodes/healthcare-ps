"use client";
import { RecordsProvider } from "@/features/records/context";

import { useEffect, useState } from "react";
import { DemoProvider } from "@/hooks/use-demo";
import { AppSidebar } from "@/components/layout/sidebar";
import { AppHeader } from "@/components/layout/header";
import { browserClient } from "@/lib/supabase/browser";
import type { PublicSettings } from "@/lib/supabase/config";
export function WorkspaceShell({
  name,
  userId,
  settings,
  children,
}: {
  children: React.ReactNode;
  name: string;
  userId: string;
  settings: PublicSettings;
}) {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const auth = browserClient(settings).auth;
    const leave = () => window.location.replace("/login");
    const {
      data: { subscription },
    } = auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || (session && session.user.id !== userId))
        leave();
    });
    function restore(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload();
    }
    window.addEventListener("pageshow", restore);
    return () => {
      subscription.unsubscribe();
      window.removeEventListener("pageshow", restore);
    };
  }, [settings, userId]);
  return (
    <RecordsProvider settings={settings}>
      <DemoProvider name={name}>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3"
        >
          Skip to content
        </a>
        <div className="flex min-h-dvh">
          <AppSidebar compact={compact} toggle={() => setCompact(!compact)} />
          <div className="min-w-0 flex-1">
            <AppHeader settings={settings} />
            <main
              id="main"
              className="mx-auto max-w-[1430px] px-4 py-6 sm:p-6 xl:p-9"
            >
              {children}
            </main>
          </div>
        </div>
      </DemoProvider>
    </RecordsProvider>
  );
}
