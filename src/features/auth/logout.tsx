"use client";
import { useState } from "react";
import { LogOut } from "lucide-react";
import { browserClient } from "@/lib/supabase/browser";
import type { PublicSettings } from "@/lib/supabase/config";
import { Button } from "@/components/ui/button";
export function Logout({ settings }: { settings: PublicSettings }) {
  const [pending, setPending] = useState(false),
    [failed, setFailed] = useState(false);
  async function logout() {
    setPending(true);
    setFailed(false);
    try {
      const { error } = await browserClient(settings).auth.signOut({
        scope: "local",
      });
      if (!error) {
        window.location.replace("/login");
        return;
      }
    } catch {
      /* Display a safe retry below. */
    }
    setFailed(true);
    setPending(false);
  }
  return (
    <>
      <Button
        onClick={logout}
        disabled={pending}
        variant="ghost"
        className="justify-start px-3 text-rose-800"
      >
        <LogOut />
        {pending ? "Signing out…" : "Sign out"}
      </Button>
      {failed && (
        <p className="p-2 text-rose-900" role="alert">
          Couldn’t sign out. Check your connection and retry.
        </p>
      )}
    </>
  );
}
