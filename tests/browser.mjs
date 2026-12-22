import { chromium } from "playwright";
import { strict as assert } from "node:assert";
import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
const port = 3197;
const origin = "http://127.0.0.1:" + port;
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
  { stdio: "inherit" },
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
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  const byRole = (role, name) => page.getByRole(role, { name, exact: true });
  const button = (name) => byRole("button", name);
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
  await button("Add sample record").click();
  await page.getByText("Vision screening", { exact: true }).waitFor();
  await button("Book Appointment").click();
  await page.locator("input[type=date]").fill("2099-12-15");
  await page.locator("input[type=time]").fill("11:35");
  await button("Add demo appointment").click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await byRole("link", "Appointments").click();
  await page.getByText(/Dec 15, 2099/).waitFor();
  await button("Past").click();
  await page.getByText("Dr. James Park").waitFor();
  await button("Search workspace").click();
  await page.getByLabel("Search demo data").fill("Amoxicillin");
  await page.getByRole("link", { name: /Amoxicillin/ }).click();
  await page.getByRole("heading", { name: "Amoxicillin" }).waitFor();
  await button("Active").click();
  const reminder = button("Reminder for Vitamin D3");
  await reminder.click();
  assert.equal(await reminder.getAttribute("aria-pressed"), "false");
  await page.setViewportSize({ width: 360, height: 800 });
  await button("Open navigation").click();
  await byRole("link", "Health Records").click();
  await button("Lab report").click();
  await page.getByLabel("Search health records").fill("blood");
  await button("View Complete blood panel").click();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await button("Profile menu").click();
  await byRole("link", "Profile & settings").click();
  await byRole("switch", "Larger workspace text").click();
  await button("Notifications").click();
  await page.getByText("Demo notifications").waitFor();
  await page.keyboard.press("Escape");
  await button("Open navigation").click();
  await byRole("link", "AI Health Assistant").click();
  await button("Where are my reminders?").click();
  await page.getByText(/Open Medications and use/).waitFor();
  await button("New chat").click();
  await page.getByLabel("Demo message").fill("Demo");
  await button("Send message").click();
  await page.getByText(/This preview only plays/).waitFor();
  assert.deepEqual(errors, []);
  console.log("Workspace interactions passed. No browser errors.");
} finally {
  server.kill();
  await browser?.close();
}
