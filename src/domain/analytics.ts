import type { BookingStatus } from "./booking";
import { addDays, toDateKey, ukInstant, weekdayOf, type DateKey } from "./time";

/** The few fields of a booking the dashboard numbers are made from. */
export interface AnalyticsBooking {
  startAt: Date;
  status: BookingStatus;
  totalPence: number;
  serviceName: string;
  locationType: "studio" | "home";
}

export interface Analytics {
  /** Booked value per week, oldest first: past weeks, this week, then weeks already booked ahead. */
  weeks: { start: DateKey; valuePence: number; count: number; ahead: boolean }[];
  thisMonth: MonthSummary;
  lastMonth: MonthSummary;
  /** Most booked styles over the whole window, busiest first. */
  topStyles: { name: string; count: number }[];
  /** Appointments per weekday, Monday first. */
  weekdays: { day: string; count: number }[];
  locations: { studio: number; home: number };
  /** Share of finished appointments the client didn't turn up to; null with nothing finished yet. */
  noShowRate: number | null;
}

export interface MonthSummary {
  month: string; // yyyy-MM
  valuePence: number;
  count: number;
}

/** Weeks shown before and after the current one. */
export const WEEKS_BACK = 8;
export const WEEKS_AHEAD = 3;
const TOP_STYLES = 5;
const WEEKDAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Bookings that count as real appointments: paid for, done, or missed. */
export const COUNTED_STATUSES = ["confirmed", "completed", "no_show"] as const satisfies BookingStatus[];
const isKept = (b: AnalyticsBooking) => b.status === "confirmed" || b.status === "completed";

const shiftWeeks = (key: DateKey, weeks: number) => toDateKey(addDays(ukInstant(key, 12 * 60), 7 * weeks));
const mondayIndex = (key: DateKey) => (weekdayOf(key) + 6) % 7;
export const weekStartOf = (key: DateKey): DateKey => toDateKey(addDays(ukInstant(key, 12 * 60), -mondayIndex(key)));

function previousMonth(month: string) {
  const [year, m] = month.split("-").map(Number);
  return m === 1 ? `${year - 1}-12` : `${year}-${String(m - 1).padStart(2, "0")}`;
}

/** The first day the dashboard needs bookings from, for a given today. */
export function analyticsStart(today: DateKey): DateKey {
  const weeksStart = shiftWeeks(weekStartOf(today), -WEEKS_BACK);
  const lastMonthStart = `${previousMonth(today.slice(0, 7))}-01`;
  return weeksStart < lastMonthStart ? weeksStart : lastMonthStart;
}

const countBy = <T>(items: T[], key: (item: T) => string) =>
  items.reduce((map, item) => map.set(key(item), (map.get(key(item)) ?? 0) + 1), new Map<string, number>());

export function summarise(bookings: AnalyticsBooking[], today: DateKey): Analytics {
  const thisWeek = weekStartOf(today);
  const firstWeek = shiftWeeks(thisWeek, -WEEKS_BACK);
  const afterLastWeek = shiftWeeks(thisWeek, WEEKS_AHEAD + 1);
  const weekKeys = Array.from({ length: WEEKS_BACK + 1 + WEEKS_AHEAD }, (_, i) => shiftWeeks(firstWeek, i));
  const inWindow = bookings.filter((b) => {
    const key = toDateKey(b.startAt);
    return key >= firstWeek && key < afterLastWeek;
  });
  const kept = inWindow.filter(isKept);

  const weeks = weekKeys.map((start) => {
    const ofWeek = kept.filter((b) => weekStartOf(toDateKey(b.startAt)) === start);
    return { start, valuePence: ofWeek.reduce((sum, b) => sum + b.totalPence, 0), count: ofWeek.length, ahead: start > thisWeek };
  });

  const month = (key: string): MonthSummary => {
    const ofMonth = bookings.filter((b) => isKept(b) && toDateKey(b.startAt).startsWith(key));
    return { month: key, valuePence: ofMonth.reduce((sum, b) => sum + b.totalPence, 0), count: ofMonth.length };
  };
  const thisMonthKey = today.slice(0, 7);

  const byWeekday = countBy(kept, (b) => String(mondayIndex(toDateKey(b.startAt))));
  const byLocation = countBy(kept, (b) => b.locationType);
  const finished = inWindow.filter((b) => b.status === "completed" || b.status === "no_show");

  return {
    weeks,
    thisMonth: month(thisMonthKey),
    lastMonth: month(previousMonth(thisMonthKey)),
    topStyles: [...countBy(kept, (b) => b.serviceName)]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, TOP_STYLES),
    weekdays: WEEKDAY_NAMES.map((day, i) => ({ day, count: byWeekday.get(String(i)) ?? 0 })),
    locations: { studio: byLocation.get("studio") ?? 0, home: byLocation.get("home") ?? 0 },
    noShowRate: finished.length ? finished.filter((b) => b.status === "no_show").length / finished.length : null,
  };
}

/** Percentage change, or null when there is nothing to compare against. */
export const percentChange = (current: number, previous: number) => (previous ? Math.round(((current - previous) / previous) * 100) : null);
