"use client";
import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { browserClient } from "@/lib/supabase/browser";
import type { PublicSettings } from "@/lib/supabase/config";
import { destination } from "@/lib/auth/routes";
import {
  loginSchema,
  signupSchema,
  requestSchema,
  passwordSchema,
} from "@/lib/auth/validation";
import { updatePassword } from "./password";

const labels = {
  login: "Sign in",
  signup: "Create account",
  forgot: "Send reset link",
  reset: "Update password",
};
type Mode = keyof typeof labels;
function PasswordField({
  label,
  name,
  current = false,
}: {
  label: string;
  name: string;
  current?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="label">
      <label htmlFor={name}>{label}</label>
      <div className="relative">
        <input
          id={name}
          name={name}
          required
          className="field pr-12"
          type={show ? "text" : "password"}
          autoComplete={current ? "current-password" : "new-password"}
          maxLength={current ? 1024 : 128}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute inset-y-0 right-0"
          aria-label={(show ? "Hide " : "Show ") + label.toLowerCase()}
          onClick={() => setShow(!show)}
        >
          {show ? <EyeOff /> : <Eye />}
        </Button>
      </div>
    </div>
  );
}
function Terms() {
  return (
    <div className="flex items-start gap-2 text-sm">
      <input
        className="mt-1 size-4 shrink-0 accent-brand"
        type="checkbox"
        name="terms"
        id="terms"
        required
      />
      <div>
        <label htmlFor="terms">
          I agree to the demo terms and privacy notice.
        </label>{" "}
        <Dialog
          title="Demo terms and privacy"
          description="Use this workspace to explore MediBridge with fictional care data."
          trigger={
            <button
              className="font-semibold text-brand underline"
              type="button"
            >
              Read notice
            </button>
          }
        >
          <p>
            Supabase processes your sign-in details and stores your account
            profile. Your browser uses cookies to keep you signed in. Optional
            profile fields can be cleared in Settings.
          </p>
          <p className="mt-3">
            Supabase stores your uploaded documents and their details until
            deleted. Use only fictional PDFs. Appointments and medications are
            examples. This demo offers no medical advice, emergency support or
            clinical services.
          </p>
        </Dialog>
      </div>
    </div>
  );
}
export function AuthForm({
  mode,
  settings,
  next,
  expired,
}: {
  mode: Mode;
  settings: PublicSettings | null;
  next?: string;
  expired: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(
    expired
      ? "This link is invalid or has expired. Request a new link or sign in."
      : "",
  );
  const [success, setSuccess] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!settings || pending) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setError("");
    setPending(true);
    try {
      if (mode === "reset") {
        const parsed = passwordSchema.safeParse(fields);
        if (!parsed.success) return setError(parsed.error.issues[0].message);
        const result = await updatePassword(parsed.data);
        if (!result.ok) return setError(result.message);
        return setSuccess(
          "Your password has been updated. You can continue to your dashboard.",
        );
      }
      const auth = browserClient(settings).auth;
      const callback = window.location.origin + "/auth/callback";
      if (mode === "signup") {
        const parsed = signupSchema.safeParse(fields);
        if (!parsed.success) return setError(parsed.error.issues[0].message);
        const { email, password, full_name } = parsed.data;
        const { data, error } = await auth.signUp({
          email,
          password,
          options: { data: { full_name }, emailRedirectTo: callback },
        });
        if (error)
          return setError(
            "We couldn’t create an account. Check your details and password, or try again later.",
          );
        if (!data.session)
          return setSuccess(
            "Check your email for a confirmation link. Open it in this browser. If you already have an account, sign in.",
          );
      } else if (mode === "forgot") {
        const parsed = requestSchema.safeParse(fields);
        if (!parsed.success) return setError(parsed.error.issues[0].message);
        const { error } = await auth.resetPasswordForEmail(parsed.data.email, {
          redirectTo: callback + "?flow=recovery",
        });
        if (error)
          return setError(
            "We couldn’t request a reset link. Please try again later.",
          );
        return setSuccess(
          "If this address has an account, look for a reset link in your inbox. Open it in this browser.",
        );
      } else {
        const parsed = loginSchema.safeParse(fields);
        if (!parsed.success) return setError(parsed.error.issues[0].message);
        const { error } = await auth.signInWithPassword(parsed.data);
        if (error)
          return setError(
            "Sign-in failed. Check your email and password, and confirm your email if required.",
          );
      }
      window.location.replace(destination(next));
    } catch {
      setError("We couldn’t reach the account service. Please try again.");
    } finally {
      setPending(false);
    }
  }
  if (success)
    return (
      <div className="stack">
        <div role="status" className="rounded-2xl bg-mint p-4 text-brand">
          <CheckCircle2 className="mb-2" />
          <p>{success}</p>
        </div>
        <Button asChild>
          <Link href={mode === "reset" ? "/dashboard" : "/login"}>
            {mode === "reset" ? "Open dashboard" : "Back to sign in"}
          </Link>
        </Button>
      </div>
    );
  return (
    <>
      <form method="post" onSubmit={submit} className="grid gap-4">
        {!settings && (
          <p
            role="status"
            className="rounded-xl bg-amber-50 p-3 text-amber-950"
          >
            Account access is unavailable. This installation needs its Supabase
            URL and publishable key.
          </p>
        )}
        {mode === "signup" && (
          <label className="label">
            Full name
            <input
              name="full_name"
              autoComplete="name"
              className="field"
              maxLength={100}
              required
            />
          </label>
        )}
        {mode !== "reset" && (
          <label className="label">
            Email
            <input
              type="email"
              name="email"
              autoComplete="email"
              className="field"
              required
              maxLength={254}
            />
          </label>
        )}
        {mode !== "forgot" && (
          <PasswordField
            name="password"
            label={mode === "reset" ? "New password" : "Password"}
            current={mode === "login"}
          />
        )}
        {(mode === "signup" || mode === "reset") && (
          <>
            <p className="-mt-2 text-xs text-muted">
              Use at least 10 characters.
            </p>
            <PasswordField name="confirm" label="Confirm password" />
          </>
        )}
        {mode === "signup" && <Terms />}
        {mode === "login" && (
          <Link
            href="/forgot-password"
            className="justify-self-end font-semibold text-brand hover:underline"
          >
            Forgot password?
          </Link>
        )}
        {error && (
          <p role="alert" className="rounded-xl bg-rose-50 p-3 text-rose-900">
            {error}
          </p>
        )}
        <Button
          disabled={pending || !settings}
          type="submit"
          aria-busy={pending}
        >
          {pending ? (
            <>
              <LoaderCircle className="motion-safe:animate-spin" />
              Please wait…
            </>
          ) : (
            <>
              {labels[mode]}
              <ArrowRight />
            </>
          )}
        </Button>
      </form>
      <p className="mt-5 text-center text-muted">
        {mode === "login"
          ? "New here? "
          : mode === "signup"
            ? "Already registered? "
            : ""}
        <Link
          className="text-link"
          href={
            mode === "login"
              ? "/signup"
              : mode === "reset"
                ? "/forgot-password"
                : "/login"
          }
        >
          {mode === "login"
            ? "Create account"
            : mode === "reset"
              ? "Request another link"
              : "Sign in"}
        </Link>
      </p>
    </>
  );
}
