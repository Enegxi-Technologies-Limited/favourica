import { describe, expect, it } from "vitest";
import { analyticsStart, percentChange, summarise, weekStartOf, type AnalyticsBooking } from "./analytics";
import { ukInstant } from "./time";

// Sunday 20 December 2026.
const TODAY = "2026-12-20";

const booking = (date: string, overrides: Partial<AnalyticsBooking> = {}): AnalyticsBooking => ({
  startAt: ukInstant(date, 10 * 60),
  status: "completed",
  totalPence: 10_000,
  serviceName: "Knotless braids",
  locationType: "studio",
  ...overrides,
});

describe("summarise", () => {
  it("buckets booked value into Monday-start weeks, past and booked ahead", () => {
    const { weeks } = summarise(
      [booking("2026-12-14"), booking("2026-12-20"), booking("2026-12-13"), booking("2026-12-23", { status: "confirmed" }), booking("2027-02-01")],
      TODAY,
    );
    expect(weeks).toHaveLength(12);
    expect(weeks[8]).toEqual({ start: "2026-12-14", valuePence: 20_000, count: 2, ahead: false });
    expect(weeks[7]).toMatchObject({ start: "2026-12-07", count: 1 });
    expect(weeks[9]).toMatchObject({ start: "2026-12-21", count: 1, ahead: true });
    expect(weeks.at(-1)?.start).toBe("2027-01-04");
  });

  it("leaves cancelled and missed appointments out of value, but counts no-shows in the rate", () => {
    const result = summarise(
      [booking("2026-12-01"), booking("2026-12-02", { status: "no_show" }), booking("2026-12-03", { status: "cancelled" })],
      TODAY,
    );
    expect(result.thisMonth).toEqual({ month: "2026-12", valuePence: 10_000, count: 1 });
    expect(result.noShowRate).toBe(0.5);
  });

  it("ranks styles and splits studio from home", () => {
    const result = summarise(
      [booking("2026-12-01"), booking("2026-12-02", { serviceName: "Cornrows", locationType: "home" }), booking("2026-12-03")],
      TODAY,
    );
    expect(result.topStyles).toEqual([
      { name: "Knotless braids", count: 2 },
      { name: "Cornrows", count: 1 },
    ]);
    expect(result.locations).toEqual({ studio: 2, home: 1 });
    expect(result.weekdays.find((d) => d.day === "Tue")?.count).toBe(1);
  });

  it("leaves bookings beyond the window out of the breakdowns", () => {
    expect(summarise([booking("2027-02-01")], TODAY).topStyles).toEqual([]);
  });

  it("compares with the month before, across a year boundary", () => {
    const result = summarise([booking("2026-12-31", { status: "confirmed" })], "2027-01-05");
    expect(result.lastMonth).toEqual({ month: "2026-12", valuePence: 10_000, count: 1 });
    expect(result.thisMonth.count).toBe(0);
  });
});

describe("helpers", () => {
  it("finds the Monday of a week", () => expect(weekStartOf("2026-12-20")).toBe("2026-12-14"));
  it("fetches far enough back for both the weeks and last month", () => expect(analyticsStart(TODAY)).toBe("2026-10-19"));
  it("has no change against nothing", () => {
    expect(percentChange(5, 0)).toBeNull();
    expect(percentChange(150, 100)).toBe(50);
  });
});
