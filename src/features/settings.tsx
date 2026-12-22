"use client";
import { Switch } from "radix-ui";
import { UserRound, Bell, Type, ShieldCheck } from "lucide-react";
import { PageHeader, Tile } from "@/components/ui/shared";
import { useDemo } from "@/hooks/use-demo";
function Preference({
  label,
  field,
}: {
  label: string;
  field: "visits" | "records" | "large" | "private";
}) {
  const { preferences, setPreferences } = useDemo();
  return (
    <div className="between min-h-12 border-t border-line py-2">
      <label className="flex-1 cursor-pointer" htmlFor={field}>
        {label}
      </label>
      <Switch.Root
        id={field}
        className="group flex min-h-11 w-12 items-center"
        checked={preferences[field]}
        onCheckedChange={(next) =>
          setPreferences((p) => ({ ...p, [field]: next }))
        }
      >
        <span className="flex h-6 w-11 items-center rounded-full bg-[#647777] p-1 group-data-[state=checked]:bg-brand">
          <Switch.Thumb className="size-4 rounded-full bg-white motion-safe:transition-transform data-[state=checked]:translate-x-5" />
        </span>
      </Switch.Root>
    </div>
  );
}
export function Settings() {
  const { preferences, setPreferences } = useDemo();
  return (
    <div className="stack max-w-3xl">
      <PageHeader
        title="Settings"
        subtitle="Changes apply to this demo until you refresh the page."
      />
      <section className="panel grid gap-4 p-5">
        <h2 className="row">
          <Tile icon={UserRound} />
          Profile
        </h2>
        <label className="label">
          Demo profile
          <select
            className="field"
            value={preferences.name}
            onChange={(e) =>
              setPreferences({ ...preferences, name: e.target.value })
            }
          >
            {["Alex Morgan", "Sam Rivera", "Avery Chen"].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <p className="detail">
          This changes the displayed name and avatar only.
        </p>
      </section>
      <section className="panel p-5">
        <h2 className="row mb-3">
          <Tile icon={Bell} tone="blue" />
          Notifications
        </h2>
        <Preference field="visits" label="Upcoming appointments" />
        <Preference field="records" label="Recent health records" />
        <p className="detail">
          Preview alerts under the bell. Manage medication reminders on
          Medications.
        </p>
      </section>
      <section className="panel p-5">
        <h2 className="row mb-3">
          <Tile icon={Type} tone="purple" />
          Appearance
        </h2>
        <Preference field="large" label="Larger workspace text" />
      </section>
      <section className="panel p-5">
        <h2 className="row mb-3">
          <Tile icon={ShieldCheck} />
          Privacy
        </h2>
        <Preference
          field="private"
          label="Hide details in notification previews"
        />
      </section>
    </div>
  );
}
