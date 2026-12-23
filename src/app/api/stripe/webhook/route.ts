import type Stripe from "stripe";
import { confirmDeposit } from "@/server/bookings/service";
import { env } from "@/server/env";
import { stripe } from "@/server/integrations/payments";

/** Confirms bookings when Stripe reports a completed deposit checkout. */
export async function POST(request: Request) {
  const secret = env().STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return new Response("Webhook not configured", { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object;
    const bookingId = session.metadata?.bookingId;
    if (session.payment_status === "paid" && bookingId && typeof session.payment_intent === "string") {
      await confirmDeposit({ bookingId, amountPence: session.amount_total ?? 0, paymentRef: session.payment_intent });
    }
  }
  return Response.json({ received: true });
}
