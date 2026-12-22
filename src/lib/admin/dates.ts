// Date helpers for admin forms. Form inputs are always Indian Standard Time.
import { IST, istDateKey, istDateTime } from "@/lib/format";

const DAY = 24 * 3600_000;

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: IST,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Value for an `<input type="datetime-local">`, shown in IST. */
export function istInput(value: Date | null | undefined): string {
  if (!value) return "";
  return `${istDateKey(value)}T${timeFormat.format(value)}`;
}

/** Parses a `datetime-local` value (IST) into a Date, or null when blank / malformed. */
export function parseIstInput(value: string): Date | null {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(value.trim());
  if (!match) return null;
  const date = istDateTime(match[1], match[2]);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Value for an `<input type="date">` bound to a date-only (`@db.Date`) column. */
export function dateInput(value: Date | null | undefined): string {
  return value ? value.toISOString().slice(0, 10) : "";
}

/** Start (inclusive) and end (exclusive) instants of an IST calendar day. */
export function istDayRange(key: string): { start: Date; end: Date } {
  const start = istDateTime(key, "00:00");
  return { start, end: new Date(start.getTime() + DAY) };
}

/** Start of the IST month containing `now`, and the start of the next month. */
export function istMonthRange(now: Date): { start: Date; end: Date; label: string } {
  const [year, month] = istDateKey(now).split("-").map(Number);
  const pad = (n: number) => String(n).padStart(2, "0");
  const start = istDateTime(`${year}-${pad(month)}-01`, "00:00");
  const next = month === 12 ? `${year + 1}-01-01` : `${year}-${pad(month + 1)}-01`;
  const label = new Intl.DateTimeFormat("en-IN", { timeZone: IST, month: "long", year: "numeric" }).format(now);
  return { start, end: istDateTime(next, "00:00"), label };
}

/** Short date for date-only columns (stored as UTC midnight). */
export function formatDateOnly(value: Date | null | undefined): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" }).format(
    value,
  );
}

export const DAY_MS = DAY;
