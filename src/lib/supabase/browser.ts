"use client";
import { createBrowserClient } from "@supabase/ssr";
import { cookieOptions, type PublicSettings } from "./config";

export function browserClient(settings: PublicSettings) {
  return createBrowserClient(settings.url, settings.key, {
    cookieOptions,
    auth: { detectSessionInUrl: false },
  });
}
