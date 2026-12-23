"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { DayAvailability } from "@/domain/availability";
import { PAYMENT_METHODS } from "@/domain/booking";
import { adminAction, fields } from "@/server/auth/admin-action";
import { requireAdmin } from "@/server/auth/admin";
import { getAvailability } from "@/server/availability";
import { getBookingById } from "@/server/bookings/queries";
import { cancelByOwner, completeBooking, markNoShow, ownerNotes, rescheduleByOwner, setQuote } from "@/server/bookings/service";

const withId = <T extends z.ZodRawShape>(shape: T) => z.object({ id: fields.id, ...shape });
const refresh = (id: string) => revalidatePath(`/admin/bookings/${id}`);

export const quoteAction = adminAction(withId({ price: fields.pounds }), async ({ id, price }) => {
  await setQuote(id, price);
  refresh(id);
  return "Price confirmed. We've sent the client a deposit link";
});

export const completeAction = adminAction(withId({ method: z.enum(PAYMENT_METHODS) }), async ({ id, method }) => {
  await completeBooking(id, method);
  refresh(id);
  return "Marked complete";
});

export const noShowAction = adminAction(withId({}), async ({ id }) => {
  await markNoShow(id);
  refresh(id);
  return "Marked as no-show";
});

export const cancelAction = adminAction(withId({ refund: fields.checkbox }), async ({ id, refund }) => {
  await cancelByOwner(id, { refundDeposit: refund });
  refresh(id);
  return refund ? "Cancelled and deposit refunded" : "Cancelled";
});

export const notesAction = adminAction(withId({ notes: fields.text }), async ({ id, notes }) => {
  await ownerNotes(id, notes);
  refresh(id);
});

export const rescheduleAction = adminAction(withId({ startAt: z.iso.datetime() }), async ({ id, startAt }) => {
  const result = await rescheduleByOwner(id, new Date(startAt));
  if (!result.ok) throw new Error(result.message);
  refresh(id);
  return "Moved. The client has been told";
});

export async function ownerRescheduleSlots(id: string): Promise<DayAvailability[]> {
  await requireAdmin();
  const booking = await getBookingById(z.uuid().parse(id));
  if (!booking) return [];
  return getAvailability({ durationMin: booking.durationMin, travelMin: booking.travelMinutes }, booking.id);
}
