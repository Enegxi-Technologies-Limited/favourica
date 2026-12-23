import { redirect } from "next/navigation";
import { z } from "zod";
import { dueNowPence } from "@/domain/pricing";
import { confirmDeposit } from "@/server/bookings/service";
import { getBookingById } from "@/server/bookings/queries";
import { bookingLinks } from "@/server/bookings/present";
import { paymentGateway } from "@/server/integrations/payments";

/**
 * Development stand-in for Stripe Checkout: confirms the payment through the same path as the webhook.
 * Disabled whenever Stripe is configured.
 */
export async function GET(request: Request) {
  if (process.env.NODE_ENV === "production" || paymentGateway().kind !== "dev") return new Response("Not found", { status: 404 });

  const session = new URL(request.url).searchParams.get("session") ?? "";
  const bookingId = z.uuid().safeParse(session.replace(/^dev_/, ""));
  const booking = bookingId.success ? await getBookingById(bookingId.data) : undefined;
  if (!booking) return new Response("Unknown booking", { status: 404 });

  await confirmDeposit({ bookingId: booking.id, amountPence: dueNowPence(booking, booking.payInFull), paymentRef: session });
  redirect(`${bookingLinks(booking).manage}?paid=1`);
}
