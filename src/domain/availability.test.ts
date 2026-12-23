import { describe, expect, it } from "vitest";
import { blockedInterval, slotsForDay, workingWindows, type WeeklyHours } from "./availability";
import { canReschedule } from "./booking";
import { formatTime, ukInstant } from "./time";

// 2027-03-27 is a Saturday, the day before UK clocks go forward.
const SAT = "2027-03-27";
const SUN_AFTER_CLOCK_CHANGE = "2027-03-28";
const hours: WeeklyHours[] = [
  { weekday: 6, openMinute: 9 * 60, closeMinute: 18 * 60 },
  { weekday: 0, openMinute: 10 * 60, closeMinute: 16 * 60 },
];
const rules = { slotStepMin: 60, bufferMin: 30, minNoticeHours: 0, maxBookingsPerDay: 3 };
const now = new Date("2027-01-01T00:00:00Z");
const times = (slots: Date[]) => slots.map(formatTime);

describe("workingWindows", () => {
  it("uses UK wall-clock time across the clock change", () => {
    expect(workingWindows(SAT, hours, [])[0].start.toISOString()).toBe("2027-03-27T09:00:00.000Z");
    expect(workingWindows(SUN_AFTER_CLOCK_CHANGE, hours, [])[0].start.toISOString()).toBe("2027-03-28T09:00:00.000Z");
  });

  it("removes time off", () => {
    const off = { start: ukInstant(SAT, 12 * 60), end: ukInstant(SAT, 13 * 60) };
    expect(workingWindows(SAT, hours, [off])).toHaveLength(2);
  });

  it("is closed on days without hours", () => expect(workingWindows("2027-03-29", hours, [])).toEqual([]));
});

describe("slotsForDay", () => {
  const base = { day: SAT, hours, timeOff: [], busy: [], bookingsThatDay: 0, rules, now };

  it("only offers starts where the full duration fits", () => {
    const slots = slotsForDay({ ...base, shape: { durationMin: 420, travelMin: 0 } });
    expect(times(slots)).toEqual(["9:00am", "10:00am", "11:00am"]);
  });

  it("reserves travel time either side and keeps starts on the slot grid", () => {
    const slots = slotsForDay({ ...base, shape: { durationMin: 420, travelMin: 30 } });
    expect(times(slots)).toEqual(["10:00am"]);
  });

  it("keeps clear of existing bookings including their buffer", () => {
    const existing = blockedInterval(ukInstant(SAT, 9 * 60), { durationMin: 180, travelMin: 0 }, 30);
    const slots = slotsForDay({ ...base, busy: [existing], shape: { durationMin: 240, travelMin: 0 } });
    expect(times(slots)).toEqual(["1:00pm", "2:00pm"]);
  });

  it("closes the day once the booking limit is reached", () => {
    expect(slotsForDay({ ...base, bookingsThatDay: 3, shape: { durationMin: 60, travelMin: 0 } })).toEqual([]);
  });

  it("respects minimum notice", () => {
    const slots = slotsForDay({
      ...base,
      now: ukInstant(SAT, 8 * 60),
      rules: { ...rules, minNoticeHours: 4 },
      shape: { durationMin: 60, travelMin: 0 },
    });
    expect(times(slots)[0]).toBe("12:00pm");
  });
});

describe("canReschedule", () => {
  const policy = { cancellationWindowHours: 48, maxReschedules: 1 };
  const startAt = new Date("2027-01-10T10:00:00Z");

  it("allows a move more than 48 hours ahead", () => {
    expect(canReschedule({ status: "confirmed", startAt, rescheduleCount: 0 }, policy, new Date("2027-01-07T10:00:00Z")).ok).toBe(true);
  });

  it("refuses inside the window", () => {
    expect(canReschedule({ status: "confirmed", startAt, rescheduleCount: 0 }, policy, new Date("2027-01-09T10:00:00Z"))).toMatchObject({ error: "too_late" });
  });

  it("allows only one reschedule", () => {
    expect(canReschedule({ status: "confirmed", startAt, rescheduleCount: 1 }, policy, new Date("2027-01-01T10:00:00Z"))).toMatchObject({ error: "limit_reached" });
  });
});
