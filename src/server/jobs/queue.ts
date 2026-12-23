import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { schema, type Executor } from "../db";
import type { BookingRecord } from "../bookings/queries";
import { getMessage, type Channel, type MessageType } from "../messages/catalog";

const { scheduledJobs } = schema;

/** A job is one message on one channel, so a failed SMS retry never re-sends the email. */
export const jobType = (message: MessageType, channel: Channel) => `${message}:${channel}`;

export function parseJobType(type: string): { message: MessageType; channel: Channel } {
  const [message, channel] = type.split(":") as [MessageType, Channel];
  return { message, channel };
}

/**
 * Queues messages for a booking. Re-queuing the same message (e.g. after a reschedule)
 * re-arms the existing job instead of creating a duplicate.
 */
export async function queueMessages(
  ex: Executor,
  booking: Pick<BookingRecord, "id" | "startAt">,
  messages: MessageType[],
  options: { smsOptIn: boolean },
) {
  const now = new Date();
  const rows = messages.flatMap((message) => {
    const def = getMessage(message);
    const runAt = def.sendAt?.(booking) ?? now;
    if (runAt < now && def.sendAt) return []; // e.g. a 24h reminder for a booking made 3 hours ahead
    return def.channels
      .filter((channel) => channel === "email" || (def.audience === "client" && options.smsOptIn))
      .map((channel) => ({ type: jobType(message, channel), bookingId: booking.id, runAt }));
  });
  if (!rows.length) return;

  await ex
    .insert(scheduledJobs)
    .values(rows)
    .onConflictDoUpdate({
      target: [scheduledJobs.bookingId, scheduledJobs.type],
      set: { runAt: sql`excluded.run_at`, status: "pending", attempts: 0, lastError: null, lockedAt: null },
    });
}

/** Cancels a booking's pending messages, e.g. its reminders after a cancellation. */
export async function cancelMessages(ex: Executor, bookingId: string, messages: MessageType[]) {
  const types = messages.flatMap((m) => getMessage(m).channels.map((c) => jobType(m, c)));
  await ex
    .update(scheduledJobs)
    .set({ status: "cancelled" })
    .where(and(eq(scheduledJobs.bookingId, bookingId), eq(scheduledJobs.status, "pending"), inArray(scheduledJobs.type, types)));
}
