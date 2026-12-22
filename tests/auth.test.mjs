import { test } from "node:test";
import assert from "node:assert/strict";
import { readSettings } from "../src/lib/supabase/config.ts";
import {
  loginSchema,
  signupSchema,
  profileSchema,
  passwordSchema,
  requestSchema,
} from "../src/lib/auth/validation.ts";
import {
  routeRedirect,
  destination,
  callbackDestination,
} from "../src/lib/auth/routes.ts";
import { randomUUID } from "node:crypto";
const email = "member@example.test",
  password = randomUUID();
const account = {
  email,
  password,
  confirm: password,
  terms: "on",
  full_name: "  Sample   Member ",
};
const details = { full_name: "Test", phone: "", date_of_birth: "", gender: "" };

test("public settings fail closed on missing, privileged or insecure values", () => {
  const env = {
    NEXT_PUBLIC_SUPABASE_URL: "https://example.test",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_" + randomUUID(),
  };
  assert.ok(readSettings(env));
  assert.equal(readSettings({}), null);
  for (const value of ["", "invalid", "https://"])
    assert.equal(
      readSettings({ ...env, NEXT_PUBLIC_SUPABASE_URL: value }),
      null,
    );
  assert.equal(
    readSettings({
      ...env,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_secret_" + randomUUID(),
    }),
    null,
  );
  assert.equal(
    readSettings({ ...env, NEXT_PUBLIC_SUPABASE_URL: "http://example.test" }),
    null,
  );
  assert.equal(
    readSettings({
      ...env,
      NEXT_PUBLIC_SUPABASE_URL: "https://u:p@example.test",
    }),
    null,
  );
});
test("signup normalizes the name and rejects bad email, absent consent and mismatched passwords", () => {
  assert.equal(signupSchema.parse(account).full_name, "Sample Member");
  for (const invalid of [
    { email: "bad" },
    { terms: undefined },
    { confirm: "no" },
    { full_name: " " },
    { password: "123", confirm: "123" },
    { full_name: "a".repeat(101) },
  ])
    assert.equal(
      signupSchema.safeParse({ ...account, ...invalid }).success,
      false,
    );
});
test("login requires both credentials and keeps password whitespace intact", () => {
  assert.equal(loginSchema.safeParse({ email, password: "" }).success, false);
  assert.equal(loginSchema.safeParse({ email: "", password }).success, false);
  assert.equal(
    loginSchema.parse({ email, password: " " + password }).password,
    " " + password,
  );
});
test("recovery validates email and the two new password fields", () => {
  assert.ok(requestSchema.safeParse({ email }).success);
  assert.equal(requestSchema.safeParse({ email: "invalid" }).success, false);
  assert.equal(
    passwordSchema.safeParse({ password, confirm: "different" }).success,
    false,
  );
  assert.ok(passwordSchema.safeParse({ password, confirm: password }).success);
});
test("profile fields can be cleared and cannot include ownership or account fields", () => {
  assert.deepEqual(profileSchema.parse(details), {
    ...details,
    phone: null,
    gender: null,
    date_of_birth: null,
  });
  assert.ok(
    profileSchema.safeParse({
      ...details,
      phone: "+12025550123",
      date_of_birth: "2000-02-29",
    }).success,
  );
  for (const invalid of [
    { user_id: randomUUID() },
    { email },
    { created_at: "yesterday" },
    { avatar_url: "https://example.test" },
    { phone: "invalid" },
    { date_of_birth: "2100-01-01" },
    { date_of_birth: "2001-02-29" },
    { full_name: "" },
  ])
    assert.equal(
      profileSchema.safeParse({ ...details, ...invalid }).success,
      false,
    );
});
test("each workspace route requires a session and logged-in users leave entry pages", () => {
  for (const path of [
    "/dashboard",
    "/records",
    "/appointments",
    "/medications",
    "/assistant",
    "/settings",
  ]) {
    assert.equal(
      routeRedirect(path, false),
      "/login?next=" + encodeURIComponent(path),
    );
    assert.equal(routeRedirect(path, true), null);
  }
  for (const path of ["/login", "/signup"]) {
    assert.equal(routeRedirect(path, true), "/dashboard");
    assert.equal(routeRedirect(path, false), null);
  }
  assert.equal(
    routeRedirect("/reset-password", false),
    "/forgot-password?error=expired",
  );
  assert.equal(routeRedirect("/forgot-password", false), null);
  assert.equal(routeRedirect("/auth/callback", false), null);
});
test("only known local destinations survive and callback failure goes to a public form", () => {
  for (const url of [
    "//example.test",
    "https://example.test",
    "/login",
    "/settings?next=bad",
    "/\\example.test",
    "%2f%2fexample.test",
    undefined,
    ["/records"],
  ])
    assert.equal(destination(url), "/dashboard");
  assert.equal(destination("/records"), "/records");
  assert.equal(callbackDestination(true, true), "/reset-password");
  assert.equal(
    callbackDestination(true, false),
    "/forgot-password?error=expired",
  );
  assert.equal(callbackDestination(false, false), "/login?error=expired");
});
