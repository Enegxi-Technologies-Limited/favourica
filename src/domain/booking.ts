import { fail, ok, type Result } from "./result";

export const BOOKING_STATUSES = [
  "awaiting_quote",
  "pending_payment",
  "confirmed",
  "completed",
  "cancelled",
  "no_show",
  "expired",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

/** Statuses that hold a slot in the calendar. Mirrored by the database exclusion constraint. */
export const SLOT_HOLDING_STATUSES = ["awaiting_quote", "pending_payment", "confirmed"] as const satisfies readonly BookingStatus[];

export const STATUS_LABELS: Record<BookingStatus, string> = {
  awaiting_quote: "Awaiting quote",
  pending_payment: "Awaiting deposit",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No-show",
  expired: "Expired",
};

export const PAYMENT_METHODS = ["cash", "bank_transfer", "card"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = { cash: "Cash", bank_transfer: "Bank transfer", card: "Card" };

const TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  awaiting_quote: ["pending_payment", "cancelled"],
  pending_payment: ["confirmed", "cancelled", "expired"],
  confirmed: ["completed", "cancelled", "no_show"],
  // An expired hold can still be confirmed if the payment lands late and the slot is free.
  expired: ["confirmed"],
  completed: [],
  cancelled: [],
  no_show: [],
};

export const canTransition = (from: BookingStatus, to: BookingStatus) => TRANSITIONS[from].includes(to);

export interface ChangePolicy {
  cancellationWindowHours: number;
  maxReschedules: number;
}

export type ChangeError = "not_active" | "too_late" | "limit_reached";

const hoursUntil = (start: Date, now: Date) => (start.getTime() - now.getTime()) / 3_600_000;

/** Free reschedule up to the window before the appointment, a limited number of times. */
export function canReschedule(
  booking: { status: BookingStatus; startAt: Date; rescheduleCount: number },
  policy: ChangePolicy,
  now: Date,
): Result<true, ChangeError> {
  if (booking.status !== "confirmed") return fail("not_active", "Only confirmed bookings can be moved.");
  if (booking.rescheduleCount >= policy.maxReschedules) {
    return fail("limit_reached", "This booking has already been rescheduled. Please message us.");
  }
  if (hoursUntil(booking.startAt, now) < policy.cancellationWindowHours) {
    return fail("too_late", `Bookings can only be moved more than ${policy.cancellationWindowHours} hours before.`);
  }
  return ok(true);
}

/** Clients may always cancel an upcoming booking; the deposit is non-refundable. */
export function canClientCancel(booking: { status: BookingStatus; startAt: Date }, now: Date): Result<true, ChangeError> {
  const active = booking.status === "confirmed" || booking.status === "awaiting_quote" || booking.status === "pending_payment";
  if (!active || booking.startAt <= now) return fail("not_active", "This booking can no longer be cancelled online.");
  return ok(true);
}
