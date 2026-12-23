import "server-only";
import { and, eq, gt, inArray, isNull, lt, ne, or, sql } from "drizzle-orm";
import { cacheLife } from "next/cache";
import { slotsForDay, workingWindows, type AppointmentShape, type DayAvailability } from "@/domain/availability";
import { SLOT_HOLDING_STATUSES } from "@/domain/booking";
import { dateKeyRange, dayName, toDateKey, ukInstant, type DateKey, type Interval } from "@/domain/time";
import { db, schema, type Executor } from "../db";
import { getBusiness } from "../settings";

const { bookings, timeOff } = schema;

/** Bookings that currently occupy the calendar (pending holds only until they expire). */
export const holdsSlot = () =>
  and(
    inArray(bookings.status, [...SLOT_HOLDING_STATUSES]),
    or(ne(bookings.status, "pending_payment"), isNull(bookings.holdExpiresAt), gt(bookings.holdExpiresAt, sql`now()`)),
  );

async function loadCalendar(ex: Executor, range: Interval, excludeBookingId?: string) {
  const [busyRows, offRows] = await Promise.all([
    ex
      .select({ start: bookings.blockedFrom, end: bookings.blockedTo, startAt: bookings.startAt })
      .from(bookings)
      .where(
        and(
          holdsSlot(),
          lt(bookings.blockedFrom, range.end),
          gt(bookings.blockedTo, range.start),
          excludeBookingId ? ne(bookings.id, excludeBookingId) : undefined,
        ),
      ),
    ex
      .select({ start: timeOff.startsAt, end: timeOff.endsAt })
      .from(timeOff)
      .where(and(lt(timeOff.startsAt, range.end), gt(timeOff.endsAt, range.start))),
  ]);

  const startsByDay = new Map<DateKey, number>();
  for (const row of busyRows) {
    const day = toDateKey(row.startAt);
    startsByDay.set(day, (startsByDay.get(day) ?? 0) + 1);
  }
  return { busy: busyRows as Interval[], timeOff: offRows as Interval[], startsByDay };
}

async function computeDays(ex: Executor, days: DateKey[], shape: AppointmentShape, excludeBookingId?: string) {
  const { settings, hours } = await getBusiness();
  // Widen by a day either side so travel and buffers crossing midnight are seen.
  const range = { start: ukInstant(days[0], -24 * 60), end: ukInstant(days[days.length - 1], 48 * 60) };
  const calendar = await loadCalendar(ex, range, excludeBookingId);
  const now = new Date();

  return days.map((day) => ({
    date: day,
    open: workingWindows(day, hours, calendar.timeOff).length > 0,
    slots: slotsForDay({
      day,
      hours,
      timeOff: calendar.timeOff,
      busy: calendar.busy,
      bookingsThatDay: calendar.startsByDay.get(day) ?? 0,
      shape,
      rules: settings,
      now,
    }),
  }));
}

/** Bookable start times from today until the booking horizon. */
export async function getAvailability(shape: AppointmentShape, excludeBookingId?: string): Promise<DayAvailability[]> {
  const { settings } = await getBusiness();
  const days = dateKeyRange(toDateKey(new Date()), settings.bookingHorizonDays);
  const result = await computeDays(db, days, shape, excludeBookingId);
  return result.map((d) => ({ ...d, slots: d.slots.map((s) => s.toISOString()) }));
}

/** Re-checks one start time against live data; call inside the booking transaction. */
export async function isSlotAvailable(ex: Executor, start: Date, shape: AppointmentShape, excludeBookingId?: string) {
  const [day] = await computeDays(ex, [toDateKey(start)], shape, excludeBookingId);
  return day.slots.some((s) => s.getTime() === start.getTime());
}

/** Releases unpaid holds whose time has run out. */
export async function expireStaleHolds(ex: Executor) {
  return ex
    .update(bookings)
    .set({ status: "expired" })
    .where(and(eq(bookings.status, "pending_payment"), lt(bookings.holdExpiresAt, sql`now()`)))
    .returning({ id: bookings.id });
}

/**
 * The first day with a free studio time for an appointment this long, as "Today", "Tomorrow"
 * or "Tue 22 Dec". Cached for a few minutes: it's a nudge on the homepage, not a booking check.
 */
export async function nextFreeDay(durationMin: number): Promise<string | null> {
  "use cache";
  cacheLife("minutes");
  const day = (await getAvailability({ durationMin, travelMin: 0 })).find((d) => d.slots.length > 0);
  return day ? dayName(day.date, new Date()) : null;
}
