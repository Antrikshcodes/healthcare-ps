// Calendar dates in the demo are local wall times. Never parse a date-only string as UTC.
export function dateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function dateLabel(
  value: string,
  options: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    year: "numeric",
  },
) {
  return new Date(value + "T12:00:00").toLocaleDateString("en-US", options);
}
export function timeLabel(value: string) {
  const [hours, minutes] = value.split(":");
  return (
    (Number(hours) % 12 || 12) +
    ":" +
    minutes +
    (Number(hours) < 12 ? " AM" : " PM")
  );
}
export function visitKey(visit: { date: string; time: string }) {
  return visit.date + "T" + visit.time;
}
export function sortVisits<T extends { date: string; time: string }>(
  visits: T[],
) {
  return [...visits].sort((a, b) => visitKey(a).localeCompare(visitKey(b)));
}
