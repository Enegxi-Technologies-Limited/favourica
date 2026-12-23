import "server-only";
import { and, eq, gte, inArray } from "drizzle-orm";
import { analyticsStart, COUNTED_STATUSES, summarise, type Analytics } from "@/domain/analytics";
import { toDateKey, ukInstant } from "@/domain/time";
import { db, schema } from "../db";

const { bookings, services } = schema;

/** Dashboard numbers for the weeks and months around today. */
export async function getAnalytics(now = new Date()): Promise<Analytics> {
  const today = toDateKey(now);
  const rows = await db
    .select({
      startAt: bookings.startAt,
      status: bookings.status,
      totalPence: bookings.totalPence,
      locationType: bookings.locationType,
      serviceName: services.name,
    })
    .from(bookings)
    .innerJoin(services, eq(services.id, bookings.serviceId))
    .where(and(inArray(bookings.status, COUNTED_STATUSES), gte(bookings.startAt, ukInstant(analyticsStart(today), 0))));
  return summarise(rows, today);
}
