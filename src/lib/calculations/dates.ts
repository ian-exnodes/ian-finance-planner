// Date keys are "YYYY-MM-DD" strings; they compare correctly with < and >.
// All math here is done on the parts (via UTC), never via local-time Dates,
// so results do not depend on the server's timezone.

/** The timezone "today" is read in — the app is built for use in Vietnam. */
export const APP_TIME_ZONE = "Asia/Ho_Chi_Minh";

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** Today's date key in the app timezone */
export function todayDateKey(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** "2026-12-28" → "2026-12" */
export function monthOfDate(date: string): string {
  return date.slice(0, 7);
}

/** "2026-12-28" → 28 */
export function dayOfDate(date: string): number {
  return Number(date.slice(8, 10));
}

/** daysInMonth("2027-02") → 28, daysInMonth("2028-02") → 29 */
export function daysInMonth(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/**
 * Date key for a day of a month, clamped to the month's last day:
 * dateInMonth("2027-02", 31) → "2027-02-28"
 */
export function dateInMonth(month: string, day: number): string {
  const clamped = Math.min(Math.max(day, 1), daysInMonth(month));
  return `${month}-${pad(clamped)}`;
}

/** addDays("2026-12-28", 7) → "2027-01-04" (delta may be negative) */
export function addDays(date: string, delta: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const shifted = new Date(Date.UTC(y, m - 1, d + delta));
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`;
}

/** Whole days from `from` to `to`: daysBetween("2026-12-28", "2027-01-04") → 7 */
export function daysBetween(from: string, to: string): number {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  return Math.round(
    (Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000
  );
}
