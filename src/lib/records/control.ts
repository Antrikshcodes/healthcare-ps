import "server-only";
import { createClient } from "@supabase/supabase-js";
import { readSettings } from "@/lib/supabase/config";
import { RecordProblem } from "./service";

// Only used for server-approved insert, state transitions and final deletion.
export function lifecycleClient() {
  const config = readSettings();
  const secret = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!config || !secret || !/^sb_secret_[\w-]{16,}$/.test(secret))
    throw new RecordProblem(
      "Record uploads and deletion require server configuration.",
    );
  return createClient(config.url, secret, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
