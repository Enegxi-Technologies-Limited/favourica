// One appointment, written for every calendar: links that open Google or Outlook's "new event" page
// already filled in, and an .ics file that Apple Calendar (and most others) opens directly.

export interface CalendarEvent {
  uid: string;
  title: string;
  start: Date;
  end: Date;
  location: string;
  details: string;
}

/** 20261223T100000Z: UTC, as Google and .ics files expect. */
const utcStamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export function googleCalendarUrl(e: CalendarEvent): string {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${utcStamp(e.start)}/${utcStamp(e.end)}`,
    details: e.details,
    location: e.location,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** Outlook on the web: "live" for Outlook.com / Hotmail, "office" for work and school (Microsoft 365). */
export function outlookCalendarUrl(e: CalendarEvent, account: "live" | "office"): string {
  const params = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: e.title,
    startdt: e.start.toISOString(),
    enddt: e.end.toISOString(),
    body: e.details,
    location: e.location,
  });
  return `https://outlook.${account === "live" ? "live" : "office"}.com/calendar/0/action/compose?${params}`;
}

const icsText = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");

/** Lines over 75 octets are folded, as the iCalendar format requires (some calendars reject long lines). */
const encoder = new TextEncoder();
const fold = (line: string) => {
  const parts: string[] = [];
  let part = "";
  for (const char of line) {
    // 75 octets a line, counted in UTF-8 bytes; continuation lines lose one to their leading space.
    if (encoder.encode(part + char).length > (parts.length ? 74 : 75)) {
      parts.push(part);
      part = "";
    }
    part += char;
  }
  return [...parts, part].join("\r\n ");
};

/** An .ics file with a reminder the day before. */
export function icsFile(e: CalendarEvent, now = new Date()): string {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Favourica Hair & Beauty//Bookings//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${e.uid}`,
    `DTSTAMP:${utcStamp(now)}`,
    `DTSTART:${utcStamp(e.start)}`,
    `DTEND:${utcStamp(e.end)}`,
    `SUMMARY:${icsText(e.title)}`,
    `LOCATION:${icsText(e.location)}`,
    `DESCRIPTION:${icsText(e.details)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${icsText(`Tomorrow: ${e.title}`)}`,
    "TRIGGER:-P1D",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .map(fold)
    .join("\r\n");
}
