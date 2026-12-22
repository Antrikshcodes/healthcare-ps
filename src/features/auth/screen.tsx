import { Brand } from "@/components/brand";
import { AuthForm } from "./form";
import { readSettings } from "@/lib/supabase/config";
import { verifiedAccount } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { destination } from "@/lib/auth/routes";
import { KeyRound, Mail, LogIn, UserRoundPlus } from "lucide-react";
import { Tile } from "@/components/ui/shared";
const copy = {
  login: ["Welcome back", "Sign in to open your MediBridge workspace.", LogIn],
  signup: [
    "Create your account",
    "Set up a profile to explore the sample workspace.",
    UserRoundPlus,
  ],
  forgot: [
    "Forgot your password?",
    "Enter your account email to request a reset link.",
    Mail,
  ],
  reset: [
    "Choose a new password",
    "Enter your new password twice to confirm.",
    KeyRound,
  ],
} as const;
export type AuthPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
export async function AuthScreen({
  mode,
  searchParams,
}: AuthPageProps & { mode: keyof typeof copy }) {
  const params = await searchParams;
  const [title, subtitle, Icon] = copy[mode];
  if (mode === "reset" && !(await verifiedAccount()))
    redirect("/forgot-password?error=expired");
  return (
    <main className="grid min-h-dvh place-items-center bg-[#eff8f4] px-4 py-8">
      <div className="w-full max-w-[456px]">
        <div className="mb-6 flex justify-center">
          <Brand />
        </div>
        <section className="panel rounded-3xl p-6 shadow-[0_14px_55px_#174c4110] sm:p-9">
          <Tile icon={Icon} />
          <h1 className="mt-5 text-[30px]">{title}</h1>
          <p className="mt-2 mb-6 text-muted">{subtitle}</p>
          <AuthForm
            mode={mode}
            settings={readSettings()}
            next={destination(params.next)}
            expired={params.error === "expired"}
          />
        </section>
        <p className="mt-5 text-center text-[13px] text-muted">
          Use fictional care details in this demo.
        </p>
      </div>
    </main>
  );
}
