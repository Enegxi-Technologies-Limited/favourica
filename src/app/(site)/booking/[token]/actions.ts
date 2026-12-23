"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { DayAvailability } from "@/domain/availability";
import { fail, ok, type Result } from "@/domain/result";
import { getAvailability } from "@/server/availability";
import { getBookingByToken } from "@/server/bookings/queries";
import { cancelByClient, payDeposit, rescheduleByClient } from "@/server/bookings/service";
import { submitClientReview } from "@/server/reviews/client";

// The booking's secret token is the client's only credential; every action re-reads the booking from it.

const token = z.string().min(20).max(64);
const pagePath = (t: string) => `/booking/${t}`;

export async function payDepositAction(bookingToken: string, payInFull: boolean): Promise<Result<{ redirectUrl: string }>> {
  const parsed = z.object({ token, payInFull: z.boolean() }).safeParse({ token: bookingToken, payInFull });
  if (!parsed.success) return fail("invalid", "Invalid link.");
  return payDeposit(parsed.data.token, parsed.data.payInFull);
}

export async function rescheduleSlotsAction(bookingToken: string): Promise<Result<DayAvailability[]>> {
  const parsed = token.safeParse(bookingToken);
  const booking = parsed.success ? await getBookingByToken(parsed.data) : undefined;
  if (!booking) return fail("not_found", "Booking not found.");
  return ok(await getAvailability({ durationMin: booking.durationMin, travelMin: booking.travelMinutes }, booking.id));
}

export async function rescheduleAction(bookingToken: string, startAt: string): Promise<Result<true>> {
  const parsed = z.object({ token, startAt: z.iso.datetime() }).safeParse({ token: bookingToken, startAt });
  if (!parsed.success) return fail("invalid", "Please choose a new time.");
  const result = await rescheduleByClient(parsed.data.token, new Date(parsed.data.startAt));
  if (result.ok) revalidatePath(pagePath(parsed.data.token));
  return result;
}

export async function cancelAction(bookingToken: string): Promise<Result<true>> {
  const parsed = token.safeParse(bookingToken);
  if (!parsed.success) return fail("invalid", "Invalid link.");
  const result = await cancelByClient(parsed.data);
  if (result.ok) revalidatePath(pagePath(parsed.data));
  return result;
}

const review = z.object({
  rating: z.coerce.number().int().min(1, "Choose a star rating").max(5),
  body: z.string().trim().min(2, "Tell us a little about your visit").max(2000),
});

export async function reviewAction(bookingToken: string, _previous: Result<true> | null, form: FormData): Promise<Result<true>> {
  const parsed = z.object({ token, review }).safeParse({ token: bookingToken, review: { rating: form.get("rating") ?? 0, body: form.get("body") ?? "" } });
  if (!parsed.success) return fail("invalid", parsed.error.issues[0]?.message ?? "Please check your review.");
  const booking = await getBookingByToken(parsed.data.token);
  if (!booking) return fail("not_found", "Booking not found.");
  const result = await submitClientReview(booking, parsed.data.review);
  if (result.ok) revalidatePath(`${pagePath(parsed.data.token)}/review`);
  return result;
}
