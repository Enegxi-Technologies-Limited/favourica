import type { BookingStatus } from "./booking";

export interface ProgressInput {
  status: BookingStatus;
  createdAt: Date;
  confirmedAt: Date | null;
  completedAt: Date | null;
  cancelledAt: Date | null;
  holdExpiresAt: Date | null;
  startAt: Date;
  endAt: Date;
}

export type StepState = "done" | "current" | "todo" | "stopped";

export interface ProgressStep {
  label: string;
  at: Date | null;
  state: StepState;
}

/** Where a booking ended early, if it did. */
const STOPS: Partial<Record<BookingStatus, { label: string; at: (b: ProgressInput) => Date | null }>> = {
  cancelled: { label: "Cancelled", at: (b) => b.cancelledAt },
  no_show: { label: "No-show", at: (b) => b.startAt },
  expired: { label: "Deposit not paid", at: (b) => b.holdExpiresAt },
};

/** True once the appointment has finished but nobody has closed the booking. */
export const needsClosing = (b: Pick<ProgressInput, "status" | "endAt">, now: Date) => b.status === "confirmed" && b.endAt <= now;

/**
 * The booking's journey from request to done, for the admin tracker.
 * The first unfinished step is "current"; a booking that ended early keeps its
 * finished steps and ends on a "stopped" step.
 */
export function bookingProgress(b: ProgressInput, now: Date): ProgressStep[] {
  const steps: { label: string; at: Date | null; done: boolean }[] = [
    { label: "Booked", at: b.createdAt, done: true },
    ...(b.status === "awaiting_quote" ? [{ label: "Price confirmed", at: null, done: false }] : []),
    { label: "Deposit paid", at: b.confirmedAt, done: b.confirmedAt != null },
    { label: "Appointment", at: b.startAt, done: b.status === "completed" || needsClosing(b, now) },
    { label: "Completed", at: b.completedAt, done: b.status === "completed" },
  ];

  const stop = STOPS[b.status];
  if (stop) {
    return [...steps.filter((s) => s.done).map((s) => ({ label: s.label, at: s.at, state: "done" as const })), { label: stop.label, at: stop.at(b), state: "stopped" }];
  }

  const current = steps.findIndex((s) => !s.done);
  return steps.map((s, i) => ({ label: s.label, at: s.at, state: s.done ? "done" : i === current ? "current" : "todo" }));
}

/** The one thing the owner should do next, for list rows and the booking page. */
export function ownerTodo(b: Pick<ProgressInput, "status" | "endAt">, now: Date): string | null {
  if (b.status === "awaiting_quote") return "Set the price";
  if (needsClosing(b, now)) return "Close the booking";
  return null;
}
