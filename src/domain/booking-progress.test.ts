import { describe, expect, it } from "vitest";
import { bookingProgress, ownerTodo, type ProgressInput } from "./booking-progress";

const at = (iso: string) => new Date(iso);
const base: ProgressInput = {
  status: "confirmed",
  createdAt: at("2026-12-10T10:00:00Z"),
  confirmedAt: at("2026-12-10T10:05:00Z"),
  completedAt: null,
  cancelledAt: null,
  holdExpiresAt: null,
  startAt: at("2026-12-23T10:00:00Z"),
  endAt: at("2026-12-23T18:00:00Z"),
};
const states = (b: ProgressInput, now: Date) => bookingProgress(b, now).map((s) => `${s.label}:${s.state}`);

describe("bookingProgress", () => {
  it("points at the appointment for a confirmed booking", () => {
    expect(states(base, at("2026-12-20T12:00:00Z"))).toEqual(["Booked:done", "Deposit paid:done", "Appointment:current", "Completed:todo"]);
  });

  it("asks for the price first when a quote is needed", () => {
    const b = { ...base, status: "awaiting_quote" as const, confirmedAt: null };
    expect(states(b, at("2026-12-20T12:00:00Z"))).toEqual(["Booked:done", "Price confirmed:current", "Deposit paid:todo", "Appointment:todo", "Completed:todo"]);
  });

  it("moves on to completing once the appointment is over", () => {
    expect(states(base, at("2026-12-23T19:00:00Z"))).toEqual(["Booked:done", "Deposit paid:done", "Appointment:done", "Completed:current"]);
  });

  it("keeps the finished steps and stops on a cancellation", () => {
    const b = { ...base, status: "cancelled" as const, cancelledAt: at("2026-12-15T09:00:00Z") };
    const steps = bookingProgress(b, at("2026-12-20T12:00:00Z"));
    expect(steps.map((s) => `${s.label}:${s.state}`)).toEqual(["Booked:done", "Deposit paid:done", "Cancelled:stopped"]);
    expect(steps.at(-1)?.at).toEqual(b.cancelledAt);
  });
});

describe("ownerTodo", () => {
  it("flags a price to set and a finished booking to close", () => {
    expect(ownerTodo({ status: "awaiting_quote", endAt: base.endAt }, at("2026-12-20T12:00:00Z"))).toBe("Set the price");
    expect(ownerTodo(base, at("2026-12-23T19:00:00Z"))).toBe("Close the booking");
    expect(ownerTodo(base, at("2026-12-20T12:00:00Z"))).toBeNull();
  });
});
