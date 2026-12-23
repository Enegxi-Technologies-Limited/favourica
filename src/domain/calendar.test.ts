import { describe, expect, it } from "vitest";
import { googleCalendarUrl, icsFile, outlookCalendarUrl, type CalendarEvent } from "./calendar";

const event: CalendarEvent = {
  uid: "abc@favourica",
  title: "Knotless braids at Favourica",
  start: new Date("2026-12-23T10:00:00Z"),
  end: new Date("2026-12-23T18:00:00Z"),
  location: "12 Station Street, Derby",
  details: "Ref FAV-TE2GQ3; bring 9 packs of hair, please.",
};

describe("calendar links", () => {
  it("fills in Google Calendar's new-event page", () => {
    const url = new URL(googleCalendarUrl(event));
    expect(url.origin).toBe("https://calendar.google.com");
    expect(url.searchParams.get("action")).toBe("TEMPLATE");
    expect(url.searchParams.get("text")).toBe(event.title);
    expect(url.searchParams.get("dates")).toBe("20261223T100000Z/20261223T180000Z");
    expect(url.searchParams.get("location")).toBe(event.location);
  });

  it("fills in Outlook for personal and work accounts", () => {
    const live = new URL(outlookCalendarUrl(event, "live"));
    const office = new URL(outlookCalendarUrl(event, "office"));
    expect(live.host).toBe("outlook.live.com");
    expect(office.host).toBe("outlook.office.com");
    expect(live.searchParams.get("startdt")).toBe("2026-12-23T10:00:00.000Z");
    expect(live.searchParams.get("subject")).toBe(event.title);
  });

  it("writes a valid .ics with escaped text, folded lines and a day-before reminder", () => {
    const ics = icsFile({ ...event, details: "£110 · ".repeat(40) }, new Date("2026-12-22T00:00:00Z"));
    const lines = ics.split("\r\n");
    expect(lines[0]).toBe("BEGIN:VCALENDAR");
    expect(ics).toContain("DTSTART:20261223T100000Z");
    expect(ics).toContain("TRIGGER:-P1D");
    expect(icsFile(event)).toContain("DESCRIPTION:Ref FAV-TE2GQ3\\; bring 9 packs of hair\\, please.");
    expect(lines.every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
    // Unfolding gives back the original text, multi-byte characters intact.
    expect(ics.replace(/\r\n /g, "")).toContain(`DESCRIPTION:${"£110 · ".repeat(40)}`);
  });
});
