import { PDFDocument } from "pdf-lib";
import { chromium } from "playwright";
import { strict as assert } from "node:assert";
import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import { startProvider } from "./provider.mjs";
const port = 3197;
const origin = "http://127.0.0.1:" + port;
const provider = await startProvider(origin);
const server = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    "-H",
    "127.0.0.1",
    "-p",
    String(port),
  ],
  { stdio: "inherit", env: { ...process.env, ...provider.env } },
);
const routes = [
  "/",
  "/dashboard",
  "/records",
  "/appointments",
  "/medications",
  "/assistant",
  "/settings",
];
const errors = [];
let browser;
try {
  for (let n = 0; n < 80; n++) {
    if (server.exitCode !== null) throw Error("Preview exited before startup");
    if (
      await fetch(origin)
        .then((r) => r.ok)
        .catch(() => false)
    )
      break;
    await wait(250);
  }
  browser = await chromium.launch();
  const page = await browser.newPage({
    baseURL: origin,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(8000);
  await page.route("**/api/assistant", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ reply: "Mocked safe health information response." }) });
  });
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (response) => {
    if (response.status() >= 400) {
      const path = new URL(response.url()).pathname;
      console.log(
        "Request failed",
        path === "/api/records"
          ? "records API"
          : path.startsWith("/storage/")
            ? "Storage"
            : "other",
        response.status(),
      );
    }
  });
  const byRole = (role, name) => page.getByRole(role, { name, exact: true });
  const button = (name) => byRole("button", name);
  const field = (name) => page.getByLabel(name, { exact: true });
  const recordPost = (data, extra = {}) =>
    page.request.post("/api/records", {
      data,
      headers: { "x-medibridge": "records", ...extra },
    });
  const signedOut = await recordPost({ action: "unfinished" });
  assert.equal(signedOut.status(), 401);
  assert.match(signedOut.headers()["cache-control"], /no-store/);
  for (const route of routes.slice(1)) {
    await page.goto(route);
    assert.equal(new URL(page.url()).pathname, "/login");
    assert.equal(new URL(page.url()).searchParams.get("next"), route);
  }
  await page.goto("/auth/callback?next=https://example.test");
  assert.equal(new URL(page.url()).pathname, "/login");
  await page.goto("/reset-password");
  assert.equal(new URL(page.url()).pathname, "/forgot-password");
  await page.setViewportSize({ width: 360, height: 800 });
  for (const path of ["/login", "/forgot-password", "/signup"]) {
    await page.goto(path);
    await page.locator("main h1").waitFor();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await field("Full name").fill("Sample Member");
  await field("Email").fill(provider.email);
  await field("Password").fill(provider.password);
  await button("Show password").click();
  await field("Confirm password").fill(provider.password);
  await page.getByRole("checkbox").check();
  await button("Create account").click();
  await page.getByText(/Check your email for a confirmation/).waitFor();
  assert.ok(provider.state.signup);
  await page.goto("/login?next=https://example.test");
  await field("Email").fill(provider.email);
  await field("Password").fill(provider.password);
  await button("Sign in").click();
  await page.waitForURL(origin + "/dashboard");
  await page.getByText("Welcome back, Sample").waitFor();
  assert.equal(provider.state.refreshed, true);
  const reload = await page.reload();
  assert.match(reload.headers()["cache-control"], /no-store/);
  await page.getByText("Welcome back, Sample").waitFor();
  await page.goto("/signup");
  assert.equal(new URL(page.url()).pathname, "/dashboard");
  console.log("Protected routes, signup and login passed");
  for (const width of [360, 390, 430, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      assert.equal((await page.goto(route)).status(), 200);
      await page.locator("main h1").waitFor();
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      assert.ok(
        overflow <= 0,
        route + " at " + width + "px overflows by " + overflow,
      );
    }
    console.log("All seven routes fit width", width);
  }
  await page.goto("/dashboard");
  await button("Collapse sidebar").click();
  await button("Expand sidebar").click();
  await button("Add Health Record").click();
  const pdf = await PDFDocument.create();
  pdf.addPage().drawText("Fictional page one");
  pdf.addPage().drawText("Fictional page two");
  const bytes = Buffer.from(await pdf.save());
  await page.locator("input[type=file]").setInputFiles({
    name: "sample.pdf",
    mimeType: "application/pdf",
    buffer: bytes,
  });
  await field("Record title").fill("Example document");
  await byRole("combobox", "Category").selectOption("Lab Report");
  await field("Provider (optional)").fill("Example clinic");
  await button("Upload PDF").click();
  await page.getByRole("heading", { name: "Example document" }).waitFor();
  await page.reload();
  await button("View Example document").waitFor();
  const guessed = await recordPost({
    action: "access",
    id: crypto.randomUUID(),
  });
  assert.equal(guessed.status(), 404);
  assert.equal((await guessed.json()).url, undefined);
  assert.equal(provider.records.signatures, 0);
  assert.equal(
    (
      await recordPost(
        { action: "unfinished" },
        { "sec-fetch-site": "cross-site" },
      )
    ).status(),
    403,
  );
  assert.equal(
    (
      await recordPost({ action: "unfinished", payload: "a".repeat(33000) })
    ).status(),
    400,
  );
  console.log("Private upload and dashboard refresh passed");
  await button("Book Appointment").click();
  await page.locator("input[type=date]").fill("2099-12-15");
  await page.locator("input[type=time]").fill("11:35");
  await button("Save appointment").click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await byRole("link", "Appointments").click();
  await page.getByText(/Dec 15, 2099/).waitFor();
  await button("Past").click();
  await page.getByText("Dr. James Park").waitFor();
  await button("Search workspace").click();
  await page.getByLabel("Search workspace data").fill("Amoxicillin");
  await page.getByRole("link", { name: /Amoxicillin/ }).click();
  await page.getByRole("heading", { name: "Amoxicillin" }).waitFor();
  await button("Active").click();
  const reminder = button("Reminder for Vitamin D3");
  await reminder.click();
  await page.waitForFunction(() => document.querySelector('[aria-label="Reminder for Vitamin D3"]')?.getAttribute("aria-pressed") === "false");
  await page.setViewportSize({ width: 360, height: 800 });
  await button("Open navigation").click();
  await byRole("link", "Health Records").click();
  await field("Record category").selectOption("Lab Report");
  await field("Search health records").fill("clinic");
  await button("View Example document").click();
  await page.locator('canvas[aria-label="PDF page 1 of 2"]').waitFor();
  await button("Next page").click();
  await page.locator('canvas[aria-label="PDF page 2 of 2"]').waitFor();
  await button("Zoom in").click();
  await page.getByText("125%").waitFor();
  await button("Fit to width").click();
  const download = page.waitForEvent("download");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Download Example document" })
    .click();
  assert.equal((await download).suggestedFilename(), "sample.pdf");
  assert.ok(provider.records.signatures >= 2);
  console.log("PDF rendering, navigation and download passed");
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await button("Edit Example document").click();
  await field("Record title").fill("Updated title");
  await button("Save changes").click();
  await button("Delete Updated title").click();
  await button("Cancel").click();
  await button("Delete Updated title").click();
  await button("Delete permanently").click();
  await button("Show all records").click();
  await page.getByText("No health records yet", { exact: true }).waitFor();
  console.log("Search, edit, delete confirmation and empty state passed");
  await button("Profile menu").click();
  await byRole("link", "Profile & settings").click();
  await field("Full name").fill("Taylor Example");
  await button("Save profile").click();
  await page.getByText("Profile saved.").waitFor();
  await page.reload();
  assert.equal(await field("Full name").inputValue(), "Taylor Example");
  await byRole("switch", "Larger workspace text").click();
  await page.reload();
  assert.equal(await byRole("switch", "Larger workspace text").getAttribute("aria-checked"), "true");
  await button("Notifications").click();
  await page.getByRole("dialog", { name: "Notifications" }).waitFor();
  await page.keyboard.press("Escape");
  await button("Open navigation").click();
  await byRole("link", "Medications").click();
  await button("Add medication").click();
  await field("Medication name").fill("Fictional Test Medicine");
  await field("Dosage").fill("As prescribed");
  await field("Frequency").fill("Once daily");
  const now = new Date();
  const todayInput = [now.getFullYear(), String(now.getMonth()+1).padStart(2,"0"), String(now.getDate()).padStart(2,"0")].join("-");
  await field("Start date").fill(todayInput);
  await field("Schedule time").fill("08:15");
  await button("Save schedule").click();
  await page.getByRole("heading", { name: "Fictional Test Medicine" }).waitFor();
  await page.reload();
  await page.getByRole("heading", { name: "Fictional Test Medicine" }).waitFor();
  await button("Reminder for Fictional Test Medicine").click();
  await page.waitForFunction(() => document.querySelector('[aria-label="Reminder for Fictional Test Medicine"]')?.getAttribute("aria-pressed") === "true");
  await page.reload();
  await page.waitForFunction(() => document.querySelector('[aria-label="Reminder for Fictional Test Medicine"]')?.getAttribute("aria-pressed") === "true");
  await button("Open navigation").click();
  await byRole("link", "AI Health Assistant").click();
  await field("Message the health assistant").fill("What should I ask my doctor?");
  await button("Send message").click();
  await page.getByText("Mocked safe health information response.").waitFor();
  await page.goto("/dashboard");
  await page.getByText("Welcome back, Taylor").waitFor();
  await button("Profile menu").click();
  await button("Sign out").click();
  await page.waitForURL(origin + "/login");
  assert.equal(provider.state.active, false);
  await page.goto("/forgot-password");
  await field("Email").fill(provider.email);
  await button("Send reset link").click();
  await page.getByText(/look for a reset link/).waitFor();
  assert.ok(provider.state.recovery);
  await page.goto("/auth/callback?flow=recovery&code=demo-code");
  await page.waitForURL(origin + "/reset-password");
  await field("New password").fill(provider.password + "-new");
  await field("Confirm password").fill(provider.password + "-new");
  await button("Update password").click();
  await page.getByText(/Your password has been updated/).waitFor();
  assert.ok(provider.state.updated);
  provider.state.active = false;
  await page.goto("/settings");
  assert.equal(new URL(page.url()).pathname, "/login");
  assert.deepEqual(errors, []);
  console.log("Workspace interactions passed. No browser errors.");
} finally {
  server.kill();
  provider.close();
  await browser?.close();
}
