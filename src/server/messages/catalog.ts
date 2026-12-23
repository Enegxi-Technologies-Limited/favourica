import "server-only";
import { formatPence } from "@/domain/money";
import { canPayInFull, dueNowPence, refundableAboveDepositPence } from "@/domain/pricing";
import { formatDateShort, formatTime } from "@/domain/time";
import { env } from "../env";
import { balanceDue, bookingFacts, bookingLinks, hairNeeded, prepChecklist } from "../bookings/present";
import type { BookingDetails } from "../bookings/queries";
import type { Settings } from "../settings";
import { renderEmail, type Block } from "./email-layout";

export type Channel = "email" | "sms";
type Audience = "client" | "owner";

export interface RenderContext {
  booking: BookingDetails;
  settings: Settings;
  ownerEmail: string;
}

interface MessageDefinition {
  audience: Audience;
  channels: Channel[];
  /** When to send; defaults to immediately. */
  sendAt?: (b: { startAt: Date }) => Date;
  /** Re-checked at send time so a cancelled or moved booking never gets a stale message. */
  isRelevant: (b: BookingDetails, now: Date) => boolean;
  subject: (b: BookingDetails) => string;
  heading: (b: BookingDetails) => string;
  body: (ctx: RenderContext) => Block[];
  sms?: (b: BookingDetails) => string;
}

const DAY_MS = 24 * 3_600_000;
const firstName = (b: BookingDetails) => b.client.name.split(" ")[0];

const when = (b: BookingDetails) => `${formatDateShort(b.startAt)} at ${formatTime(b.startAt)}`;
const isUpcoming = (b: BookingDetails, now: Date) => b.startAt > now;

const bankBlock = (s: Settings): Block[] =>
  s.bankDetails ? [{ p: `Pay the balance by cash or bank transfer (preferred). Bank details: ${s.bankDetails}` }] : [];

const hairBlock = (b: BookingDetails): Block[] => {
  const needed = hairNeeded(b);
  if (!needed) return [];
  return [{ list: [needed, ...(b.style.hairAdvice ? [b.style.hairAdvice] : [])], title: "What hair do I need?" }];
};

const confirmedBody = ({ booking: b, settings }: RenderContext): Block[] => [
  { facts: bookingFacts(b, settings) },
  ...hairBlock(b),
  { list: prepChecklist(b), title: "Before your appointment" },
  ...bankBlock(settings),
  { button: "Manage your booking", href: bookingLinks(b).manage },
  { p: `Add it to your calendar: ${bookingLinks(b).calendar}` },
];

const ownerSummary = ({ booking: b, settings }: RenderContext): Block[] => [
  { facts: [["Client", `${b.client.name} · ${b.client.phone} · ${b.client.email}`], ...bookingFacts(b, settings)] },
  ...(b.clientNotes ? [{ p: `Client notes: ${b.clientNotes}` }] : []),
];

export const MESSAGES = {
  booking_confirmed: {
    audience: "client",
    channels: ["email", "sms"],
    isRelevant: (b) => b.status === "confirmed",
    subject: (b) => `You're booked in for ${when(b)}`,
    heading: (b) => `See you soon, ${b.client.name.split(" ")[0]}!`,
    body: (ctx) => [{ p: "Your deposit is paid and your appointment is confirmed." }, ...confirmedBody(ctx)],
    sms: (b) => `Favourica: you're booked for ${b.style.summary} on ${when(b)}. Ref ${b.reference}. Manage: ${bookingLinks(b).manage}`,
  },
  owner_new_booking: {
    audience: "owner",
    channels: ["email"],
    isRelevant: () => true,
    subject: (b) => `New booking: ${b.style.summary}, ${when(b)}`,
    heading: () => "New booking",
    body: ownerSummary,
  },
  quote_requested: {
    audience: "client",
    channels: ["email"],
    isRelevant: (b) => b.status === "awaiting_quote",
    subject: () => "We've received your request",
    heading: () => "Thanks, we'll confirm your price soon",
    body: ({ booking: b, settings }) => [
      { p: "We'll confirm your final price within 24 hours and hold your slot until then. Once it's confirmed you'll get a link to pay the deposit." },
      { facts: bookingFacts(b, settings) },
      { button: "View your request", href: bookingLinks(b).manage },
    ],
  },
  owner_quote_request: {
    audience: "owner",
    channels: ["email"],
    isRelevant: (b) => b.status === "awaiting_quote",
    subject: (b) => `Quote needed: ${b.style.summary}, ${when(b)}`,
    heading: () => "A client is waiting for a price",
    body: ownerSummary,
  },
  quote_ready: {
    audience: "client",
    channels: ["email", "sms"],
    isRelevant: (b) => b.status === "pending_payment",
    subject: () => "Your price is ready. Pay the deposit to confirm",
    heading: () => "Your price is confirmed",
    body: ({ booking: b, settings }) => [
      { facts: bookingFacts(b, settings) },
      {
        p: canPayInFull(b)
          ? `Pay your ${formatPence(b.depositPence)} deposit, or the full ${formatPence(b.totalPence)} if you'd rather, to lock in your appointment.`
          : `Pay your ${formatPence(b.depositPence)} deposit to lock in your appointment.`,
      },
      { button: "Pay now", href: bookingLinks(b).manage },
    ],
    sms: (b) => `Favourica: your price is ${formatPence(b.totalPence)}. Pay your deposit to confirm ${when(b)}: ${bookingLinks(b).manage}`,
  },
  reminder_24h: {
    audience: "client",
    channels: ["email", "sms"],
    sendAt: (b) => new Date(b.startAt.getTime() - 24 * 3_600_000),
    isRelevant: (b, now) => b.status === "confirmed" && isUpcoming(b, now),
    subject: (b) => `Reminder: your appointment ${when(b)}`,
    heading: () => "See you tomorrow",
    body: (ctx) => [
      { p: ctx.booking.payInFull ? "You've paid in full, so there's nothing to pay on the day." : `Balance due on the day: ${formatPence(balanceDue(ctx.booking))}.` },
      ...confirmedBody(ctx),
    ],
    sms: (b) =>
      `Favourica reminder: ${b.style.summary} tomorrow at ${formatTime(b.startAt)}. ${hairNeeded(b) ? `Bring ${hairNeeded(b)}. ` : ""}Hair washed & blow-dried please. ${bookingLinks(b).manage}`,
  },
  booking_rescheduled: {
    audience: "client",
    channels: ["email", "sms"],
    isRelevant: (b) => b.status === "confirmed",
    subject: (b) => `Your appointment has moved to ${when(b)}`,
    heading: () => "Your booking has been updated",
    body: (ctx) => [{ p: `Your ${ctx.booking.payInFull ? "payment" : "deposit"} has carried over to the new time.` }, ...confirmedBody(ctx)],
    sms: (b) => `Favourica: your appointment is now ${when(b)}. ${bookingLinks(b).manage}`,
  },
  owner_booking_changed: {
    audience: "owner",
    channels: ["email"],
    isRelevant: () => true,
    subject: (b) => `Booking ${b.reference} ${b.status === "cancelled" ? "cancelled" : "moved"} by client`,
    heading: (b) => (b.status === "cancelled" ? "A client cancelled" : "A client rescheduled"),
    body: ownerSummary,
  },
  booking_cancelled: {
    audience: "client",
    channels: ["email", "sms"],
    isRelevant: (b) => b.status === "cancelled",
    subject: () => "Your booking has been cancelled",
    heading: () => "Booking cancelled",
    body: ({ booking: b }) => [
      {
        p: b.payInFull
          ? `Your booking ${b.reference} for ${when(b)} has been cancelled. We're refunding ${formatPence(refundableAboveDepositPence(b, true))} to your card; it usually arrives within 5 to 10 working days. The ${formatPence(b.depositPence)} deposit isn't refundable.`
          : `Your booking ${b.reference} for ${when(b)} has been cancelled. The deposit isn't refundable.`,
      },
      { p: "We'd love to see you another time." },
    ],
    sms: (b) => `Favourica: booking ${b.reference} for ${when(b)} has been cancelled.`,
  },
  deposit_refunded: {
    audience: "client",
    channels: ["email"],
    isRelevant: () => true,
    subject: () => "Sorry, someone else just took that slot",
    heading: () => "Your payment has been refunded",
    body: ({ booking: b }) => [
      { p: `Your payment for ${when(b)} arrived after the slot was released and someone else booked it. We've refunded your ${formatPence(dueNowPence(b, b.payInFull))} in full.` },
      { button: "Choose another time", href: `${env().APP_URL}/book` },
    ],
  },
  review_request: {
    audience: "client",
    channels: ["email", "sms"],
    // The day after the appointment, or straight away if it was closed later than that.
    sendAt: (b) => new Date(Math.max(b.startAt.getTime() + DAY_MS, Date.now())),
    isRelevant: (b) => b.status === "completed",
    subject: () => "How did we do?",
    heading: (b) => `Thanks for coming in, ${firstName(b)}`,
    body: ({ booking: b }) => [
      { p: `We hope you're loving your ${b.style.summary.split(" · ")[0].toLowerCase()}. If you have a minute, we'd love to hear how it went. It really helps other people find us.` },
      { button: "Leave a review", href: bookingLinks(b).review },
    ],
    sms: (b) => `Favourica: thanks for coming in, ${firstName(b)}! How did we do? Leave a quick review: ${bookingLinks(b).review}`,
  },
  owner_new_review: {
    audience: "owner",
    channels: ["email"],
    isRelevant: () => true,
    subject: (b) => `New review from ${b.client.name}`,
    heading: () => "You have a new review",
    body: ({ booking: b }) => [
      { p: `${b.client.name} left a review for their ${b.style.summary}. It stays off the website until you choose to show it.` },
      { button: "Read it", href: `${env().APP_URL}/admin/reviews` },
    ],
  },
} satisfies Record<string, MessageDefinition>;

export type MessageType = keyof typeof MESSAGES;

export const getMessage = (type: MessageType): MessageDefinition => MESSAGES[type];

export function renderMessage(type: MessageType, channel: Channel, ctx: RenderContext) {
  const def = getMessage(type);
  const to = def.audience === "owner" ? ctx.ownerEmail : ctx.booking.client.email;
  if (channel === "email") return { channel, email: renderEmail(to, def.subject(ctx.booking), def.heading(ctx.booking), def.body(ctx)) } as const;
  if (!def.sms) throw new Error(`Message ${type} has no SMS template`);
  return { channel, to: ctx.booking.client.phone, text: def.sms(ctx.booking) } as const;
}
