import { addMinutes, overlaps, ukInstant, weekdayOf, type DateKey, type Interval } from "./time";

export interface WeeklyHours {
  /** 0 = Sunday … 6 = Saturday */
  weekday: number;
  openMinute: number;
  closeMinute: number;
}

export interface SchedulingRules {
  slotStepMin: number;
  bufferMin: number;
  minNoticeHours: number;
  maxBookingsPerDay: number;
}

/** Bookable start times on one UK day, as sent to the browser. */
export interface DayAvailability {
  date: DateKey;
  /** False on days off, so the calendar can say "Closed" rather than "Full". */
  open: boolean;
  /** ISO start times */
  slots: string[];
}

export interface AppointmentShape {
  durationMin: number;
  /** One-way travel time for home service; 0 in the studio. */
  travelMin: number;
}

/**
 * The calendar time an appointment occupies: travel there, the appointment,
 * travel back, then a buffer. This is what the database guards against overlap.
 */
export function blockedInterval(start: Date, shape: AppointmentShape, bufferMin: number): Interval {
  return {
    start: addMinutes(start, -shape.travelMin),
    end: addMinutes(start, shape.durationMin + shape.travelMin + bufferMin),
  };
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const clock = (minute: number) => {
  const h = Math.floor(minute / 60);
  const m = minute % 60;
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h < 12 ? "am" : "pm"}`;
};

/** "Tue–Sat 9am–7pm" style lines, grouping consecutive days with identical hours (Monday first). */
/** The week as rows of days with the same hours, Monday first: { days: "Tue–Sat", text: "9am–7pm" }. */
export function weeklyHoursRows(hours: WeeklyHours[]): { days: string; text: string; closed: boolean }[] {
  const byDay = [1, 2, 3, 4, 5, 6, 0].map((weekday) => ({
    weekday,
    text: hours.filter((h) => h.weekday === weekday).map((h) => `${clock(h.openMinute)}–${clock(h.closeMinute)}`).join(", ") || "Closed",
  }));
  const groups: { from: number; to: number; text: string }[] = [];
  for (const day of byDay) {
    const last = groups.at(-1);
    if (last?.text === day.text) last.to = day.weekday;
    else groups.push({ from: day.weekday, to: day.weekday, text: day.text });
  }
  return groups.map((g) => ({ days: `${DAY_NAMES[g.from]}${g.from === g.to ? "" : `–${DAY_NAMES[g.to]}`}`, text: g.text, closed: g.text === "Closed" }));
}

/** The week as short lines: ["Mon Closed", "Tue–Sat 9am–7pm", "Sun Closed"]. */
export const describeWeeklyHours = (hours: WeeklyHours[]): string[] => weeklyHoursRows(hours).map((r) => `${r.days} ${r.text}`);

export const appointmentEnd =(start: Date, durationMin: number) => addMinutes(start, durationMin);

/** Working hours for a UK day, minus any time off. */
export function workingWindows(day: DateKey, hours: WeeklyHours[], timeOff: Interval[]): Interval[] {
  const weekday = weekdayOf(day);
  const open = hours
    .filter((h) => h.weekday === weekday && h.closeMinute > h.openMinute)
    .map((h) => ({ start: ukInstant(day, h.openMinute), end: ukInstant(day, h.closeMinute) }));
  return timeOff.reduce(subtractInterval, open);
}

function subtractInterval(windows: Interval[], cut: Interval): Interval[] {
  return windows.flatMap((w) => {
    if (!overlaps(w, cut)) return [w];
    const parts: Interval[] = [];
    if (cut.start > w.start) parts.push({ start: w.start, end: cut.start });
    if (cut.end < w.end) parts.push({ start: cut.end, end: w.end });
    return parts;
  });
}

/**
 * Start times on one day where the whole appointment, including travel, fits inside
 * working hours and its blocked interval clears every existing booking.
 */
export function slotsForDay(input: {
  day: DateKey;
  hours: WeeklyHours[];
  timeOff: Interval[];
  busy: Interval[];
  bookingsThatDay: number;
  shape: AppointmentShape;
  rules: SchedulingRules;
  now: Date;
}): Date[] {
  const { shape, rules } = input;
  if (input.bookingsThatDay >= rules.maxBookingsPerDay) return [];

  const earliest = addMinutes(input.now, rules.minNoticeHours * 60);
  const stepMs = rules.slotStepMin * 60_000;
  const slots: Date[] = [];

  for (const window of workingWindows(input.day, input.hours, input.timeOff)) {
    const first = addMinutes(window.start, shape.travelMin);
    const offset = (stepMs - ((first.getTime() - window.start.getTime()) % stepMs)) % stepMs;

    for (let t = first.getTime() + offset; ; t += stepMs) {
      const start = new Date(t);
      if (addMinutes(start, shape.durationMin + shape.travelMin) > window.end) break;
      if (start < earliest) continue;
      const block = blockedInterval(start, shape, rules.bufferMin);
      if (!input.busy.some((b) => overlaps(block, b))) slots.push(start);
    }
  }
  return slots;
}
