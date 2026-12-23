import "server-only";
import { formatPence } from "@/domain/money";
import { dueNowPence, dueOnTheDayPence } from "@/domain/pricing";
import { formatDate, formatDuration, formatTime } from "@/domain/time";
import { env } from "../env";
import type { Settings } from "../settings";
import { googleCalendarUrl, icsFile, outlookCalendarUrl, type CalendarEvent } from "@/domain/calendar";
import type { BookingDetails, BookingRecord } from "./queries";

export type Fact = [label: string, value: string];

export const bookingLinks = (b: Pick<BookingDetails, "accessToken">) => {
  const manage = `${env().APP_URL}/booking/${b.accessToken}`;
  return { manage, calendar: `${manage}/calendar.ics`, review: `${manage}/review` };
};

export const balanceDue = (b: Pick<BookingDetails, "totalPence" | "depositPence" | "payInFull">) => dueOnTheDayPence(b, b.payInFull);

/** How the client pays, in a few words: for emails, pages and admin. */
export function paymentLine(b: Pick<BookingDetails, "totalPence" | "depositPence" | "payInFull" | "confirmedAt">): Fact {
  const paid = b.confirmedAt !== null;
  return b.payInFull
    ? [paid ? "Paid in full" : "To pay in full now", formatPence(b.totalPence)]
    : [paid ? "Deposit paid" : "Deposit to pay now", formatPence(dueNowPence(b, false))];
}

/**
 * Where the appointment happens. The studio address is private: only shown once
 * a booking is confirmed (PRD: never public, for the owner's safety).
 */
export function locationText(b: Pick<BookingDetails, "locationType" | "address" | "postcode" | "status">, settings: Settings): string {
  if (b.locationType === "home") return `Home service · ${b.address ?? b.postcode}`;
  return b.status === "confirmed" || b.status === "completed" ? `Studio · ${settings.studioAddress}` : `Studio · ${settings.serviceArea}`;
}

/** The key facts of a booking, shared by emails, the confirmation page and admin. */
export function appointmentFacts(b: BookingDetails, settings: Settings): Fact[] {
  return [
    ["Style", b.style.summary],
    ["Date", formatDate(b.startAt)],
    ["Time", `${formatTime(b.startAt)} – ${formatTime(b.endAt)} (about ${formatDuration(b.durationMin)})`],
    ["Location", locationText(b, settings)],
  ];
}

export function priceFacts(b: BookingDetails): Fact[] {
  if (b.status === "awaiting_quote") return [["Price", `From ${formatPence(b.servicePence)}, final price to follow`]];
  return [
    ["Style price", formatPence(b.servicePence)],
    ...(b.travelPence ? ([["Travel fee", formatPence(b.travelPence)]] as Fact[]) : []),
    ["Total", formatPence(b.totalPence)],
    paymentLine(b),
    ["Balance on the day", b.payInFull ? "Nothing, paid in full" : formatPence(balanceDue(b))],
  ];
}

export function bookingFacts(b: BookingDetails, settings: Settings): Fact[] {
  return [...appointmentFacts(b, settings), ["Reference", b.reference], ...priceFacts(b)];
}

export function hairNeeded(b: BookingDetails): string | null {
  return b.hairPacks > 0 ? `${b.hairPacks} pack${b.hairPacks > 1 ? "s" : ""} of braiding hair` : null;
}

export function prepChecklist(b: BookingDetails): string[] {
  return [
    "Arrive with hair washed, detangled and blow-dried.",
    ...(hairNeeded(b) ? [`Bring ${hairNeeded(b)} (prices don't include hair).`] : []),
    ...(b.locationType === "home" ? ["Have a chair, a power socket and good light ready."] : []),
    "Running late? You have 15 minutes' grace, but please message us.",
  ];
}

type CalendarBooking = Pick<BookingRecord, "id" | "reference" | "accessToken" | "startAt" | "endAt" | "style" | "hairPacks" | "locationType" | "address" | "postcode" | "status" | "totalPence" | "depositPence" | "payInFull">;

/** The appointment as a calendar event: what to bring and pay, and a link back to manage it. */
export function calendarEvent(b: CalendarBooking, settings: Settings): CalendarEvent {
  const balance = balanceDue(b);
  return {
    uid: `${b.id}@favourica`,
    title: `${b.style.summary.split(" · ")[0]} at Favourica`,
    start: b.startAt,
    end: b.endAt,
    location: locationText(b, settings).replace(/^(Studio|Home service) · /, ""),
    details: [
      b.style.summary,
      `Reference: ${b.reference}`,
      ...(b.hairPacks > 0 ? [`Bring ${b.hairPacks} pack${b.hairPacks > 1 ? "s" : ""} of braiding hair.`] : []),
      balance > 0 ? `To pay on the day: ${formatPence(balance)}` : "Paid in full.",
      `Manage your booking: ${bookingLinks(b).manage}`,
    ].join("\n"),
  };
}

/** Every way to add a booking to a calendar, for the "Add to calendar" menu. */
export function calendarLinks(b: CalendarBooking, settings: Settings) {
  const event = calendarEvent(b, settings);
  return {
    google: googleCalendarUrl(event),
    outlook: outlookCalendarUrl(event, "live"),
    office: outlookCalendarUrl(event, "office"),
    ics: bookingLinks(b).calendar,
  };
}

export const calendarIcs = (b: CalendarBooking, settings: Settings) => icsFile(calendarEvent(b, settings));
