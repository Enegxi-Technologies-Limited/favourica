import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import {
  appointmentEnd,
  blockedInterval,
  type AppointmentShape,
} from "@/domain/availability";
import {
  canClientCancel,
  canReschedule,
  canTransition,
  type BookingStatus,
  type PaymentMethod,
} from "@/domain/booking";
import { normaliseEmail } from "@/domain/contact";
import {
  bookingTotals,
  canPayInFull,
  dueNowPence,
  dueOnTheDayPence,
  refundableAboveDepositPence,
  type StyleSelection,
} from "@/domain/pricing";
import { fail, ok, type Result } from "@/domain/result";
import { expireStaleHolds, isSlotAvailable } from "../availability";
import {
  db,
  pgErrorCode,
  retryOnConflict,
  schema,
  type Executor,
  type Transaction,
} from "../db";
import { paymentGateway } from "../integrations/payments";
import { cancelMessages, queueMessages } from "../jobs/queue";
import type { MessageType } from "../messages/catalog";
import { getBusiness } from "../settings";
import { planAppointment, type LocationChoice } from "./plan";
import { bookingLinks } from "./present";
import {
  getBookingById,
  getBookingByToken,
  type BookingDetails,
  type BookingRecord,
} from "./queries";

const { bookings, clients, payments } = schema;

const SLOT_TAKEN = fail(
  "slot_taken",
  "Sorry, that time has just been taken. Please choose another.",
);

/** Postgres exclusion_violation: the no-overlap constraint rejected the write. */
const isOverlapError = (error: unknown) => pgErrorCode(error) === "23P01";

const newReference = () => {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return `FAV-${Array.from(randomBytes(6), (b) => alphabet[b % alphabet.length]).join("")}`;
};

const timesFor = (start: Date, shape: AppointmentShape, bufferMin: number) => {
  const blocked = blockedInterval(start, shape, bufferMin);
  return {
    startAt: start,
    endAt: appointmentEnd(start, shape.durationMin),
    blockedFrom: blocked.start,
    blockedTo: blocked.end,
  };
};

/** Moves a booking between statuses only if it is still in the expected one (no lost updates). */
async function transition(
  ex: Executor,
  booking: BookingRecord,
  to: BookingStatus,
  patch: Partial<BookingRecord> = {},
) {
  if (!canTransition(booking.status, to))
    throw new Error(
      `Booking ${booking.reference}: ${booking.status} → ${to} is not allowed`,
    );
  const [updated] = await ex
    .update(bookings)
    .set({ ...patch, status: to })
    .where(
      and(eq(bookings.id, booking.id), eq(bookings.status, booking.status)),
    )
    .returning();
  if (!updated)
    throw new Error(`Booking ${booking.reference} changed concurrently`);
  return updated;
}

const notify = (
  ex: Executor,
  booking: BookingRecord,
  smsOptIn: boolean,
  messages: MessageType[],
) => queueMessages(ex, booking, messages, { smsOptIn });

// ─── Client: create ─────────────────────────────────────────────────────────

export interface NewBooking {
  selection: StyleSelection;
  location: LocationChoice & { address?: string };
  startAt: Date;
  client: {
    name: string;
    email: string;
    phone: string;
    instagram?: string;
    smsOptIn: boolean;
  };
  notes?: string;
  hairAgreed: boolean;
  policyAgreed: boolean;
  /** Pay the whole price now rather than only the deposit (ignored for priced-on-request styles). */
  payInFull?: boolean;
  source?: string;
}

/** Creates a held booking and returns where to send the client next (checkout or their booking page). */
export async function createBooking(
  input: NewBooking,
): Promise<Result<{ redirectUrl: string }>> {
  const planned = await planAppointment(input.selection, input.location);
  if (!planned.ok) return planned;
  const { quote, home, shape, service } = planned.value;

  if (!input.policyAgreed)
    return fail("policy", "Please accept the booking policy.");
  if (quote.hairPacks > 0 && !input.hairAgreed)
    return fail("hair", "Please confirm the hair requirements.");
  if (home && !input.location.address?.trim())
    return fail("address", "Please enter your address for home service.");

  const { settings } = await getBusiness();
  const totals = bookingTotals(quote.pricePence, home?.feePence ?? 0, settings);
  const status: BookingStatus = quote.priceIsFinal
    ? "pending_payment"
    : "awaiting_quote";
  const email = normaliseEmail(input.client.email);

  const created = await retryOnConflict(() =>
    db.transaction(
      async (
        tx,
      ): Promise<Result<{ booking: BookingRecord; smsOptIn: boolean }>> => {
        await expireStaleHolds(tx);
        if (!(await isSlotAvailable(tx, input.startAt, shape)))
          return SLOT_TAKEN;

        const [client] = await tx
          .insert(clients)
          .values({ ...input.client, email })
          .onConflictDoUpdate({
            target: clients.email,
            set: {
              name: input.client.name,
              phone: input.client.phone,
              instagram: input.client.instagram,
              smsOptIn: input.client.smsOptIn,
            },
          })
          .returning();
        if (client.blocked)
          return fail(
            "blocked",
            "We can't take this booking online. Please message us on WhatsApp.",
          );

        const [booking] = await tx
          .insert(bookings)
          .values({
            reference: newReference(),
            accessToken: randomBytes(24).toString("base64url"),
            clientId: client.id,
            serviceId: service.id,
            style: {
              optionIds: input.selection.optionIds,
              summary: quote.summary,
              lines: quote.lines,
              hairAdvice: service.hairAdvice,
            },
            status,
            ...timesFor(input.startAt, shape, settings.bufferMin),
            durationMin: shape.durationMin,
            holdExpiresAt:
              status === "pending_payment"
                ? new Date(Date.now() + settings.slotHoldMinutes * 60_000)
                : null,
            locationType: input.location.type,
            address: home ? input.location.address!.trim() : null,
            postcode: home?.postcode ?? null,
            travelZone: home?.zone.name ?? null,
            travelModel: home?.zone.model ?? null,
            distanceMiles: home?.oneWayMiles ?? null,
            travelMinutes: shape.travelMin,
            ...totals,
            payInFull:
              status === "pending_payment" &&
              !!input.payInFull &&
              canPayInFull(totals),
            hairPacks: quote.hairPacks,
            clientNotes: input.notes?.trim() || null,
            source: input.source ?? null,
          })
          .returning();

        if (status === "awaiting_quote")
          await notify(tx, booking, client.smsOptIn, [
            "quote_requested",
            "owner_quote_request",
          ]);
        return ok({ booking, smsOptIn: client.smsOptIn });
      },
    ),
  ).catch((error) => {
    if (isOverlapError(error)) return SLOT_TAKEN;
    throw error;
  });

  if (!created.ok) return created;
  const { booking } = created.value;
  if (booking.status === "awaiting_quote")
    return ok({ redirectUrl: bookingLinks(booking).manage });
  try {
    return ok({ redirectUrl: await startCheckout(booking, email) });
  } catch (error) {
    // The time is already held, so trying again here would find it taken. Their booking page can restart payment.
    console.error("[checkout]", error);
    return ok({ redirectUrl: bookingLinks(booking).manage });
  }
}

async function startCheckout(
  booking: BookingRecord,
  email: string,
): Promise<string> {
  const links = bookingLinks(booking);
  const checkout = await paymentGateway().createCheckout({
    bookingId: booking.id,
    reference: booking.reference,
    amountPence: dueNowPence(booking, booking.payInFull),
    email,
    description: `${booking.payInFull ? "Paid in full" : "Deposit"} · ${booking.style.summary}`,
    successUrl: `${links.manage}?paid=1`,
    cancelUrl: links.manage,
  });
  await db
    .update(bookings)
    .set({ checkoutSessionId: checkout.sessionId })
    .where(eq(bookings.id, booking.id));
  return checkout.url;
}

/**
 * Restarts checkout for a booking awaiting payment (abandoned checkout, or after a quote), with
 * the client's choice of paying the deposit or the whole price.
 */
export async function payDeposit(
  token: string,
  payInFull: boolean,
): Promise<Result<{ redirectUrl: string }>> {
  const found = await getBookingByToken(token);
  if (
    !found ||
    found.status !== "pending_payment" ||
    (found.holdExpiresAt && found.holdExpiresAt < new Date())
  ) {
    return fail(
      "not_payable",
      "This booking can no longer be paid. Please book a new time.",
    );
  }
  const plan = payInFull && canPayInFull(found);
  if (plan !== found.payInFull)
    await db
      .update(bookings)
      .set({ payInFull: plan })
      .where(eq(bookings.id, found.id));
  const booking = { ...found, payInFull: plan };
  return ok({
    redirectUrl: await startCheckout(booking, booking.client.email),
  });
}

// ─── Payment confirmation (webhook) ─────────────────────────────────────────

/**
 * Records a payment (the deposit, or the whole price) and confirms the booking. Idempotent per payment
 * reference. What was actually paid decides the plan, whatever the client last picked: an older
 * checkout can still complete. A payment landing after the hold expired still confirms if the slot
 * is free; otherwise it is refunded.
 */
export async function confirmDeposit(input: {
  bookingId: string;
  amountPence: number;
  paymentRef: string;
}) {
  const outcome = await retryOnConflict(() =>
    db.transaction(async (tx) => {
      const [booking] = await tx
        .select()
        .from(bookings)
        .where(eq(bookings.id, input.bookingId))
        .for("update");
      if (!booking)
        throw new Error(
          `Payment ${input.paymentRef} references unknown booking ${input.bookingId}`,
        );

      const paidInFull =
        canPayInFull(booking) && input.amountPence >= booking.totalPence;
      const [recorded] = await tx
        .insert(payments)
        .values({
          bookingId: input.bookingId,
          type: paidInFull ? "full" : "deposit",
          method: "card",
          amountPence: input.amountPence,
          externalRef: input.paymentRef,
        })
        .onConflictDoNothing({ target: payments.externalRef })
        .returning();
      if (!recorded) return "duplicate" as const;
      // A second, different payment for a booking that is already paid or no longer open is returned.
      if (booking.status !== "pending_payment" && booking.status !== "expired")
        return "refund" as const;

      const confirmed = await tx
        .transaction((sp) =>
          transition(sp, booking, "confirmed", {
            confirmedAt: new Date(),
            holdExpiresAt: null,
            payInFull: paidInFull,
          }),
        )
        .catch((error) => {
          if (isOverlapError(error)) return null;
          throw error;
        });
      if (!confirmed) return "refund" as const;

      const [client] = await tx
        .select({ smsOptIn: clients.smsOptIn })
        .from(clients)
        .where(eq(clients.id, booking.clientId));
      await notify(tx, confirmed, client.smsOptIn, [
        "booking_confirmed",
        "owner_new_booking",
        "reminder_24h",
      ]);
      return "confirmed" as const;
    }),
  );

  if (outcome === "refund")
    await refundDeposit(input.bookingId, input.paymentRef, input.amountPence);
  return outcome;
}

async function refundDeposit(
  bookingId: string,
  paymentRef: string,
  amountPence: number,
) {
  const refundRef = await paymentGateway().refund(paymentRef, amountPence);
  await db.transaction(async (tx) => {
    await tx
      .insert(payments)
      .values({
        bookingId,
        type: "refund",
        method: "card",
        amountPence: -amountPence,
        externalRef: refundRef,
      })
      .onConflictDoNothing({ target: payments.externalRef });
    const [booking] = await tx
      .select()
      .from(bookings)
      .where(eq(bookings.id, bookingId));
    const [client] = await tx
      .select({ smsOptIn: clients.smsOptIn })
      .from(clients)
      .where(eq(clients.id, booking.clientId));
    await notify(tx, booking, client.smsOptIn, ["deposit_refunded"]);
  });
}

// ─── Client & owner: changes ────────────────────────────────────────────────

const REMINDERS: MessageType[] = ["reminder_24h"];

async function moveBooking(
  booking: BookingDetails,
  startAt: Date,
  byClient: boolean,
): Promise<Result<true>> {
  const { settings } = await getBusiness();
  const shape = {
    durationMin: booking.durationMin,
    travelMin: booking.travelMinutes,
  };

  return retryOnConflict(() =>
    db.transaction(async (tx: Transaction): Promise<Result<true>> => {
      if (!(await isSlotAvailable(tx, startAt, shape, booking.id)))
        return SLOT_TAKEN;
      const [moved] = await tx
        .update(bookings)
        .set({
          ...timesFor(startAt, shape, settings.bufferMin),
          rescheduleCount: booking.rescheduleCount + (byClient ? 1 : 0),
        })
        .where(
          and(eq(bookings.id, booking.id), eq(bookings.status, "confirmed")),
        )
        .returning();
      if (!moved)
        return fail("not_active", "This booking can no longer be moved.");
      await notify(tx, moved, booking.client.smsOptIn, [
        "booking_rescheduled",
        "reminder_24h",
        ...(byClient ? (["owner_booking_changed"] as const) : []),
      ]);
      return ok(true);
    }),
  ).catch((error) => {
    if (isOverlapError(error)) return SLOT_TAKEN;
    throw error;
  });
}

export async function rescheduleByClient(
  token: string,
  startAt: Date,
): Promise<Result<true>> {
  const booking = await getBookingByToken(token);
  if (!booking) return fail("not_found", "Booking not found.");
  const { settings } = await getBusiness();
  const allowed = canReschedule(booking, settings, new Date());
  if (!allowed.ok) return allowed;
  return moveBooking(booking, startAt, true);
}

export async function cancelByClient(token: string): Promise<Result<true>> {
  const booking = await getBookingByToken(token);
  if (!booking) return fail("not_found", "Booking not found.");
  const allowed = canClientCancel(booking, new Date());
  if (!allowed.ok) return allowed;

  await db.transaction(async (tx) => {
    const cancelled = await transition(tx, booking, "cancelled", {
      cancelledAt: new Date(),
    });
    await cancelMessages(tx, booking.id, REMINDERS);
    await notify(tx, cancelled, booking.client.smsOptIn, [
      "booking_cancelled",
      "owner_booking_changed",
    ]);
  });
  await refundToCard(
    booking.id,
    refundableAboveDepositPence(booking, booking.payInFull),
  );
  return ok(true);
}

// ─── Owner actions ──────────────────────────────────────────────────────────

async function requireBooking(bookingId: string) {
  const booking = await getBookingById(bookingId);
  if (!booking) throw new Error("Booking not found");
  return booking;
}

/** Sets the final price for a "from" service and sends the client a deposit link. */
export async function setQuote(bookingId: string, pricePence: number) {
  const booking = await requireBooking(bookingId);
  const { settings } = await getBusiness();
  const totals = bookingTotals(pricePence, booking.travelPence, settings);
  await db.transaction(async (tx) => {
    const quoted = await transition(tx, booking, "pending_payment", {
      ...totals,
      style: {
        ...booking.style,
        lines: [
          {
            label: `${booking.style.summary} (confirmed price)`,
            pence: pricePence,
          },
        ],
      },
      holdExpiresAt: new Date(
        Date.now() + settings.quotePaymentHours * 3_600_000,
      ),
    });
    await notify(tx, quoted, booking.client.smsOptIn, ["quote_ready"]);
  });
}

export async function rescheduleByOwner(bookingId: string, startAt: Date) {
  return moveBooking(await requireBooking(bookingId), startAt, false);
}

export async function cancelByOwner(
  bookingId: string,
  options: { refundDeposit: boolean },
) {
  const booking = await requireBooking(bookingId);
  await db.transaction(async (tx) => {
    const cancelled = await transition(tx, booking, "cancelled", {
      cancelledAt: new Date(),
    });
    await cancelMessages(tx, booking.id, REMINDERS);
    await notify(tx, cancelled, booking.client.smsOptIn, ["booking_cancelled"]);
  });

  // Anything above the deposit always goes back; the deposit too if the owner chooses.
  await refundToCard(
    bookingId,
    refundableAboveDepositPence(booking, booking.payInFull) +
      (options.refundDeposit && booking.confirmedAt ? booking.depositPence : 0),
  );
}

/** Refunds part or all of the client's online payment to their card, and records it. */
async function refundToCard(bookingId: string, amountPence: number) {
  if (amountPence <= 0) return;
  const [paid] = await db
    .select()
    .from(payments)
    .where(
      and(
        eq(payments.bookingId, bookingId),
        inArray(payments.type, ["deposit", "full"]),
        eq(payments.method, "card"),
      ),
    );
  if (!paid?.externalRef) return;
  const amount = Math.min(amountPence, paid.amountPence);
  const refundRef = await paymentGateway().refund(paid.externalRef, amount);
  await db.insert(payments).values({
    bookingId,
    type: "refund",
    method: "card",
    amountPence: -amount,
    externalRef: refundRef,
  });
}

/** Marks the appointment done and records how the balance was paid. */
export async function completeBooking(
  bookingId: string,
  method: PaymentMethod,
) {
  const booking = await requireBooking(bookingId);
  const balance = dueOnTheDayPence(booking, booking.payInFull);
  await db.transaction(async (tx) => {
    const completed = await transition(tx, booking, "completed", {
      completedAt: new Date(),
    });
    if (balance > 0)
      await tx
        .insert(payments)
        .values({ bookingId, type: "balance", method, amountPence: balance });
    await notify(tx, completed, booking.client.smsOptIn, ["review_request"]);
  });
}

export async function markNoShow(bookingId: string) {
  const booking = await requireBooking(bookingId);
  await db.transaction(async (tx) => {
    await transition(tx, booking, "no_show");
    await cancelMessages(tx, booking.id, REMINDERS);
  });
  // Only the deposit is kept for a missed appointment, however much was paid up front.
  await refundToCard(
    bookingId,
    refundableAboveDepositPence(booking, booking.payInFull),
  );
}

export const ownerNotes = (bookingId: string, notes: string) =>
  db
    .update(bookings)
    .set({ ownerNotes: notes.trim() || null })
    .where(eq(bookings.id, bookingId));
