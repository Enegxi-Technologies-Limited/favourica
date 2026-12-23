import "server-only";
import { eq } from "drizzle-orm";
import { fail, ok, type Result } from "@/domain/result";
import { toDateKey } from "@/domain/time";
import type { BookingDetails } from "../bookings/queries";
import { db, schema } from "../db";
import { cancelMessages, queueMessages } from "../jobs/queue";

const { reviews } = schema;

export const reviewForBooking = async (bookingId: string) => (await db.select().from(reviews).where(eq(reviews.bookingId, bookingId)))[0];

/**
 * Saves the review a client leaves from their booking link. It stays hidden until the
 * owner chooses to show it, and the owner is emailed so it doesn't sit unseen.
 */
export async function submitClientReview(booking: BookingDetails, input: { rating: number; body: string }): Promise<Result<true>> {
  if (booking.status !== "completed") return fail("not_completed", "Reviews open once your appointment is done.");
  return db.transaction(async (tx) => {
    const [saved] = await tx
      .insert(reviews)
      .values({
        ...input,
        clientName: booking.client.name,
        serviceId: booking.serviceId,
        bookingId: booking.id,
        source: "Website",
        reviewedOn: toDateKey(new Date()),
        published: false,
      })
      .onConflictDoNothing({ target: reviews.bookingId })
      .returning({ id: reviews.id });
    if (!saved) return fail("already_reviewed", "We already have your review. Thank you!");
    await cancelMessages(tx, booking.id, ["review_request"]);
    await queueMessages(tx, booking, ["owner_new_review"], { smsOptIn: false });
    return ok(true);
  });
}
