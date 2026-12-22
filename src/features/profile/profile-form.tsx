"use client";
import { useState } from "react";
import { UserRound, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tile } from "@/components/ui/shared";
import { profileSchema, type Profile } from "@/lib/auth/validation";
import { saveProfile } from "./save";
export function ProfileForm({ profile }: { profile: Profile }) {
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; message: string }>();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    const result = profileSchema.safeParse(fields);
    if (!result.success) {
      const field = result.error.issues[0].path[0];
      const message =
        field === "date_of_birth"
          ? "Enter a valid birth date between 1900 and today."
          : field === "phone"
            ? "Enter 7–15 digits with an optional leading +."
            : result.error.issues[0].message;
      setNotice({ ok: false, message });
      return;
    }
    setPending(true);
    setNotice(undefined);
    try {
      const response = await saveProfile(fields);
      if (response.expired) window.location.replace("/login?next=/settings");
      else setNotice(response);
    } catch {
      setNotice({
        ok: false,
        message: "Couldn’t save your profile. Please try again.",
      });
    } finally {
      setPending(false);
    }
  }
  return (
    <form
      method="post"
      className="panel stack p-5"
      onSubmit={submit}
      onChange={() => setNotice(undefined)}
    >
      <h2 className="row">
        <Tile icon={UserRound} />
        Profile
      </h2>
      <p className="detail">
        Your account details are saved. Leave optional fields blank unless you
        need them. Use fictional details for testing.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="label">
          Full name
          <input
            className="field"
            name="full_name"
            autoComplete="name"
            required
            maxLength={100}
            defaultValue={profile.full_name}
          />
        </label>
        <label className="label">
          Account email
          <input
            className="field bg-cloud text-muted"
            type="email"
            readOnly
            value={profile.email}
          />
        </label>
        <label className="label">
          Phone (optional)
          <input
            className="field"
            name="phone"
            type="tel"
            autoComplete="off"
            maxLength={16}
            defaultValue={profile.phone ?? ""}
          />
        </label>
        <label className="label">
          Date of birth (optional)
          <input
            className="field"
            name="date_of_birth"
            type="date"
            autoComplete="off"
            min="1900-01-01"
            defaultValue={profile.date_of_birth ?? ""}
          />
        </label>
        <label className="label">
          Gender (optional)
          <input
            className="field"
            name="gender"
            maxLength={50}
            autoComplete="off"
            defaultValue={profile.gender ?? ""}
          />
        </label>
      </div>
      <div className="between">
        <Button disabled={pending} type="submit">
          {pending ? (
            <>
              <LoaderCircle className="motion-safe:animate-spin" />
              Saving…
            </>
          ) : (
            "Save profile"
          )}
        </Button>
        {notice && (
          <p
            role={notice.ok ? "status" : "alert"}
            className={notice.ok ? "text-brand" : "text-rose-900"}
          >
            {notice.message}
          </p>
        )}
      </div>
    </form>
  );
}
