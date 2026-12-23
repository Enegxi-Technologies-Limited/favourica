import { TZDate } from "@date-fns/tz";
import { addDays, addMinutes, format } from "date-fns";

/** Everything is stored in UTC and shown in UK time, so reminders survive clock changes. */
export const BUSINESS_TZ = "Europe/London";

/** A calendar day in UK time, formatted "YYYY-MM-DD". */
export type DateKey = string;

export interface Interval {
  start: Date;
  end: Date;
}

export const overlaps = (a: Interval, b: Interval) => a.start < b.end && b.start < a.end;

export function parseDateKey(key: DateKey): { year: number; month: number; day: number } {
  const [year, month, day] = key.split("-").map(Number);
  return { year, month, day };
}

/** The UTC instant of a wall-clock time on a UK calendar day. */
export function ukInstant(key: DateKey, minuteOfDay: number): Date {
  const { year, month, day } = parseDateKey(key);
  return new Date(
    new TZDate(year, month - 1, day, Math.floor(minuteOfDay / 60), minuteOfDay % 60, 0, BUSINESS_TZ).getTime(),
  );
}

export const toDateKey = (date: Date): DateKey => format(new TZDate(date, BUSINESS_TZ), "yyyy-MM-dd");

/** 0 = Sunday … 6 = Saturday, for a UK calendar day. */
export const weekdayOf = (key: DateKey) => ukInstant(key, 12 * 60).getUTCDay();

export function dateKeyRange(from: DateKey, days: number): DateKey[] {
  const start = ukInstant(from, 12 * 60);
  return Array.from({ length: days }, (_, i) => toDateKey(addDays(start, i)));
}

/** A month's days laid out Monday first, with nulls filling the start of the first week. */
export function monthGrid(year: number, month: number): (DateKey | null)[] {
  const lead = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const pad = (n: number) => String(n).padStart(2, "0");
  return [...Array<null>(lead).fill(null), ...Array.from({ length }, (_, i) => `${year}-${pad(month)}-${pad(i + 1)}`)];
}

export const formatUk = (date: Date, pattern: string) => format(new TZDate(date, BUSINESS_TZ), pattern);

/** Formats a calendar day (no time of day, so no time zone involved), e.g. "December 2026". */
export function formatDateKey(key: DateKey, pattern: string): string {
  const { year, month, day } = parseDateKey(key);
  return format(new Date(year, month - 1, day), pattern);
}

export const formatTime = (date: Date) => formatUk(date, "h:mmaaa");
export const formatDate = (date: Date) => formatUk(date, "EEEE d MMMM yyyy");
export const formatDateShort = (date: Date) => formatUk(date, "EEE d MMM");

/** Whole UK calendar days from one date to another: 1 means "tomorrow". */
export function daysBetween(from: Date, to: Date): number {
  const day = (d: Date) => {
    const { year, month, day } = parseDateKey(toDateKey(d));
    return Date.UTC(year, month - 1, day) / 86_400_000;
  };
  return day(to) - day(from);
}

/** "Today", "Tomorrow", "In 3 days", "2 days ago"… counted in UK calendar days. */
export function relativeDay(date: Date, now: Date): string {
  const days = daysBetween(now, date);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  return days > 0 ? `In ${days} days` : `${-days} days ago`;
}

/** A calendar day as visitors would say it: "Today", "Tomorrow", else "Tue 22 Dec". */
export function dayName(key: DateKey, now: Date): string {
  const days = daysBetween(now, ukInstant(key, 12 * 60));
  return days === 0 ? "Today" : days === 1 ? "Tomorrow" : formatDateKey(key, "EEE d MMM");
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} min`;
  return m ? `${h} hr ${m} min` : `${h} hr${h > 1 ? "s" : ""}`;
}

export { addMinutes, addDays };

/** "About 2 hrs", or "2–5 hrs" for a range; null when no length is set. */
export function formatDurationRange([min, max]: [number, number]): string | null {
  if (max <= 0) return null;
  if (min === max) return `About ${formatDuration(min)}`;
  const hours = (m: number) => Math.round((m / 60) * 2) / 2; // to the nearest half hour
  if (min >= 60) return `${hours(min)}–${hours(max)} hrs`;
  return `${formatDuration(min)} – ${formatDuration(max)}`;
}
