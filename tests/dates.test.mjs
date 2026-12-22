import test from "node:test";
import assert from "node:assert/strict";
import {
  dateKey,
  dateLabel,
  timeLabel,
  sortVisits,
  visitKey,
} from "../src/lib/dates.ts";
test("local date keys keep calendar boundaries", () => {
  assert.equal(dateKey(new Date(2026, 11, 31, 23, 59)), "2026-12-31");
  assert.equal(dateKey(new Date(2026, 11, 32)), "2027-01-01");
  assert.equal(dateLabel("2028-02-29"), "Feb 29, 2028");
});
test("12-hour display distinguishes midnight and noon", () => {
  assert.equal(timeLabel("00:05"), "12:05 AM");
  assert.equal(timeLabel("12:00"), "12:00 PM");
  assert.equal(timeLabel("19:15"), "7:15 PM");
});
test("new visits sort across dates and times without mutating the original list", () => {
  const a = { date: "2027-01-01", time: "15:30" },
    b = { ...a, time: "09:00" },
    c = { date: "2026-12-31", time: "23:55" };
  const input = [a, b, c];
  assert.deepEqual(sortVisits(input), [c, b, a]);
  assert.deepEqual(input, [a, b, c]);
  assert.equal(visitKey(b), "2027-01-01T09:00");
});
