import { describe, expect, it } from "vitest";
import { dayName, formatDurationRange, monthGrid, relativeDay } from "./time";

describe("monthGrid", () => {
  it("starts the week on Monday", () => {
    // 1 December 2026 is a Tuesday, so one blank comes first.
    const grid = monthGrid(2026, 12);
    expect(grid.slice(0, 2)).toEqual([null, "2026-12-01"]);
    expect(grid.at(-1)).toBe("2026-12-31");
  });

  it("handles leap years and months starting on Monday", () => {
    // 1 February 2027 is a Monday; 2028 is a leap year.
    expect(monthGrid(2027, 2)[0]).toBe("2027-02-01");
    expect(monthGrid(2028, 2).at(-1)).toBe("2028-02-29");
  });
});

describe("relativeDay", () => {
  const now = new Date("2026-12-20T23:30:00Z"); // still Sunday 20th in the UK
  it("counts UK calendar days, not 24-hour blocks", () => {
    expect(relativeDay(new Date("2026-12-21T00:30:00Z"), now)).toBe("Tomorrow");
    expect(relativeDay(new Date("2026-12-20T08:00:00Z"), now)).toBe("Today");
    expect(relativeDay(new Date("2026-12-23T10:00:00Z"), now)).toBe("In 3 days");
    expect(relativeDay(new Date("2026-12-18T10:00:00Z"), now)).toBe("2 days ago");
  });

  it("copes with the clocks changing", () => {
    // 29 March 2026 is 23 hours long in the UK.
    expect(relativeDay(new Date("2026-03-30T09:00:00Z"), new Date("2026-03-28T12:00:00Z"))).toBe("In 2 days");
  });
});

describe("dayName", () => {
  it("names today and tomorrow, then the date", () => {
    const now = new Date("2026-12-20T09:00:00Z");
    expect(dayName("2026-12-20", now)).toBe("Today");
    expect(dayName("2026-12-21", now)).toBe("Tomorrow");
    expect(dayName("2026-12-22", now)).toBe("Tue 22 Dec");
  });
});

describe("formatDurationRange", () => {
  it("reads naturally for single lengths and ranges", () => {
    expect(formatDurationRange([120, 120])).toBe("About 2 hrs");
    expect(formatDurationRange([150, 420])).toBe("2.5–7 hrs");
    expect(formatDurationRange([30, 90])).toBe("30 min – 1 hr 30 min");
    expect(formatDurationRange([0, 0])).toBeNull();
  });
});
