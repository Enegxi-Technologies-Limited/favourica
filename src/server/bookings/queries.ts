import "server-only";
import { and, asc, count, desc, eq, gte, ilike, inArray, lt, ne, or, type SQL } from "drizzle-orm";
import type { BookingStatus } from "@/domain/booking";
import { db, schema, type Executor } from "../db";

const { bookings, clients, payments } = schema;

const bookingWithClient = {
  booking: bookings,
  client: {
    id: clients.id,
    name: clients.name,
    email: clients.email,
    phone: clients.phone,
    instagram: clients.instagram,
    smsOptIn: clients.smsOptIn,
  },
};

export type BookingRecord = typeof bookings.$inferSelect;
export type BookingDetails = BookingRecord & { client: { id: string; name: string; email: string; phone: string; instagram: string | null; smsOptIn: boolean } };

async function findOne(ex: Executor, where: SQL): Promise<BookingDetails | undefined> {
  const [row] = await ex.select(bookingWithClient).from(bookings).innerJoin(clients, eq(clients.id, bookings.clientId)).where(where).limit(1);
  return row && { ...row.booking, client: row.client };
}

export const getBookingById = (id: string, ex: Executor = db) => findOne(ex, eq(bookings.id, id));
export const getBookingByToken = (token: string, ex: Executor = db) => findOne(ex, eq(bookings.accessToken, token));

export interface BookingFilter {
  statuses?: BookingStatus[];
  from?: Date;
  to?: Date;
  /** Matches the client's name, email or phone, or the booking reference. */
  search?: string;
}

const escapeLike = (text: string) => text.replace(/[\\%_]/g, (c) => `\\${c}`);

function where(filter: BookingFilter, withStatus = true): SQL | undefined {
  const term = filter.search?.trim();
  const like = term && `%${escapeLike(term)}%`;
  return and(
    withStatus && filter.statuses?.length ? inArray(bookings.status, filter.statuses) : undefined,
    filter.from ? gte(bookings.startAt, filter.from) : undefined,
    filter.to ? lt(bookings.startAt, filter.to) : undefined,
    like ? or(ilike(clients.name, like), ilike(clients.email, like), ilike(clients.phone, like), ilike(bookings.reference, like)) : undefined,
  );
}

export async function listBookings(filter: BookingFilter): Promise<BookingDetails[]> {
  const rows = await db
    .select(bookingWithClient)
    .from(bookings)
    .innerJoin(clients, eq(clients.id, bookings.clientId))
    .where(where(filter))
    .orderBy(filter.from ? asc(bookings.startAt) : desc(bookings.startAt))
    .limit(200);
  return rows.map((r) => ({ ...r.booking, client: r.client }));
}

/** How many bookings match the filter in each status, ignoring its own status filter. */
export async function countByStatus(filter: BookingFilter): Promise<Partial<Record<BookingStatus, number>>> {
  const rows = await db
    .select({ status: bookings.status, n: count() })
    .from(bookings)
    .innerJoin(clients, eq(clients.id, bookings.clientId))
    .where(where(filter, false))
    .groupBy(bookings.status);
  return Object.fromEntries(rows.map((r) => [r.status, r.n]));
}

/** The client's other bookings, newest first. */
export const otherBookingsFor = (clientId: string, exceptId: string) =>
  db
    .select({ id: bookings.id, startAt: bookings.startAt, status: bookings.status, style: bookings.style, totalPence: bookings.totalPence })
    .from(bookings)
    .where(and(eq(bookings.clientId, clientId), ne(bookings.id, exceptId)))
    .orderBy(desc(bookings.startAt))
    .limit(10);

export type PaymentRecord = typeof payments.$inferSelect;

export const paymentsFor = (bookingId: string): Promise<PaymentRecord[]> =>
  db.select().from(payments).where(eq(payments.bookingId, bookingId)).orderBy(asc(payments.paidAt));

export type ClientBooking = BookingRecord & { serviceSlug: string | null };

/** Every booking made with this email address, soonest first, with the style's slug for "book again". */
export async function bookingsForEmail(email: string): Promise<ClientBooking[]> {
  const rows = await db
    .select({ booking: bookings, serviceSlug: schema.services.slug })
    .from(bookings)
    .innerJoin(clients, eq(clients.id, bookings.clientId))
    .leftJoin(schema.services, eq(schema.services.id, bookings.serviceId))
    .where(eq(clients.email, email))
    .orderBy(asc(bookings.startAt));
  return rows.map((r) => ({ ...r.booking, serviceSlug: r.serviceSlug }));
}

/** The details a signed-in client booked with last time, to fill in their next booking. */
export async function clientByEmail(email: string) {
  const [client] = await db
    .select({ name: clients.name, email: clients.email, phone: clients.phone, instagram: clients.instagram, smsOptIn: clients.smsOptIn })
    .from(clients)
    .where(eq(clients.email, email))
    .limit(1);
  return client ?? null;
}
