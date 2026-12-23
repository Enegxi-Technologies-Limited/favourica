import "server-only";
import { and, asc, eq, inArray, lte, or, sql } from "drizzle-orm";
import { pruneLoginCodes } from "../auth/client";
import { expireStaleHolds } from "../availability";
import { getBookingById } from "../bookings/queries";
import { db, schema } from "../db";
import { env } from "../env";
import { sendEmail, sendSms } from "../integrations/notify";
import { getMessage, renderMessage } from "../messages/catalog";
import { getBusiness } from "../settings";
import { parseJobType } from "./queue";

const { scheduledJobs } = schema;
const MAX_ATTEMPTS = 3;
const BATCH_SIZE = 25;
/** A job stuck in "processing" this long is assumed to belong to a crashed run. */
const STALE_LOCK_MINUTES = 10;

type Job = typeof scheduledJobs.$inferSelect;

/** Claims due jobs atomically; concurrent workers skip rows another worker holds. */
async function claimDueJobs(): Promise<Job[]> {
  return db.transaction(async (tx) => {
    const due = await tx
      .select({ id: scheduledJobs.id })
      .from(scheduledJobs)
      .where(
        and(
          lte(scheduledJobs.runAt, sql`now()`),
          or(
            eq(scheduledJobs.status, "pending"),
            and(eq(scheduledJobs.status, "processing"), lte(scheduledJobs.lockedAt, sql`now() - make_interval(mins => ${STALE_LOCK_MINUTES})`)),
          ),
        ),
      )
      .orderBy(asc(scheduledJobs.runAt))
      .limit(BATCH_SIZE)
      .for("update", { skipLocked: true });
    if (!due.length) return [];

    return tx
      .update(scheduledJobs)
      .set({ status: "processing", lockedAt: sql`now()`, attempts: sql`${scheduledJobs.attempts} + 1` })
      .where(inArray(scheduledJobs.id, due.map((d) => d.id)))
      .returning();
  });
}

async function deliver(job: Job): Promise<"done" | "cancelled"> {
  const { message, channel } = parseJobType(job.type);
  const booking = job.bookingId ? await getBookingById(job.bookingId) : undefined;
  if (!booking || !getMessage(message).isRelevant(booking, new Date())) return "cancelled";
  if (channel === "sms" && !booking.client.smsOptIn) return "cancelled";

  const { settings } = await getBusiness();
  const rendered = renderMessage(message, channel, { booking, settings, ownerEmail: env().OWNER_EMAIL });
  if (rendered.channel === "email") await sendEmail(rendered.email);
  else await sendSms(rendered.to, rendered.text);
  return "done";
}

async function settle(job: Job, outcome: { status: "done" | "cancelled" } | { error: unknown }) {
  if ("status" in outcome) {
    await db.update(scheduledJobs).set({ status: outcome.status, lockedAt: null }).where(eq(scheduledJobs.id, job.id));
    return;
  }
  const failedForGood = job.attempts >= MAX_ATTEMPTS;
  const backoffMinutes = 5 * 2 ** (job.attempts - 1);
  await db
    .update(scheduledJobs)
    .set({
      status: failedForGood ? "failed" : "pending",
      lastError: String(outcome.error instanceof Error ? outcome.error.message : outcome.error).slice(0, 1000),
      lockedAt: null,
      runAt: failedForGood ? job.runAt : sql`now() + make_interval(mins => ${backoffMinutes})`,
    })
    .where(eq(scheduledJobs.id, job.id));
}

export interface WorkerReport {
  expiredHolds: number;
  prunedLoginCodes: number;
  sent: number;
  skipped: number;
  failed: number;
}

/** One worker run: release expired holds, tidy away old sign-in codes, then deliver due messages with retries. */
export async function runDueJobs(): Promise<WorkerReport> {
  const report: WorkerReport = { expiredHolds: (await expireStaleHolds(db)).length, prunedLoginCodes: await pruneLoginCodes(), sent: 0, skipped: 0, failed: 0 };

  for (const job of await claimDueJobs()) {
    try {
      const status = await deliver(job);
      await settle(job, { status });
      report[status === "done" ? "sent" : "skipped"]++;
    } catch (error) {
      console.error(`[jobs] ${job.type} for booking ${job.bookingId} failed (attempt ${job.attempts})`, error);
      await settle(job, { error });
      report.failed++;
    }
  }
  return report;
}
