import "server-only";
import Stripe from "stripe";
import { env } from "../env";

export interface CheckoutRequest {
  bookingId: string;
  reference: string;
  amountPence: number;
  email: string;
  description: string;
  successUrl: string;
  cancelUrl: string;
}

export interface PaymentGateway {
  /** "dev" confirms payments through a local route instead of Stripe. */
  kind: "stripe" | "dev";
  createCheckout(request: CheckoutRequest): Promise<{ sessionId: string; url: string }>;
  refund(paymentRef: string, amountPence: number): Promise<string>;
}

let stripeClient: Stripe | undefined;
export function stripe(): Stripe {
  const key = env().STRIPE_SECRET_KEY;
  if (!key) throw new Error("Stripe is not configured.");
  return (stripeClient ??= new Stripe(key));
}

const stripeGateway: PaymentGateway = {
  kind: "stripe",
  async createCheckout(r) {
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      customer_email: r.email,
      client_reference_id: r.bookingId,
      metadata: { bookingId: r.bookingId, reference: r.reference },
      payment_intent_data: { metadata: { bookingId: r.bookingId, reference: r.reference } },
      line_items: [
        {
          quantity: 1,
          price_data: { currency: "gbp", unit_amount: r.amountPence, product_data: { name: r.description } },
        },
      ],
      // Stripe's minimum session lifetime; a late payment is reconciled in confirmDeposit.
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
      success_url: r.successUrl,
      cancel_url: r.cancelUrl,
    });
    return { sessionId: session.id, url: session.url! };
  },
  async refund(paymentRef, amountPence) {
    const refund = await stripe().refunds.create({ payment_intent: paymentRef, amount: amountPence });
    return refund.id;
  },
};

const devGateway: PaymentGateway = {
  kind: "dev",
  async createCheckout(r) {
    const sessionId = `dev_${r.bookingId}`;
    return { sessionId, url: `${env().APP_URL}/api/payments/dev?session=${sessionId}` };
  },
  async refund(paymentRef) {
    return `dev_refund_${paymentRef}`;
  },
};

/** Stripe when configured; the dev stand-in only outside production, so real deposits can never be skipped. */
export function paymentGateway(): PaymentGateway {
  const { STRIPE_SECRET_KEY, NODE_ENV } = env();
  if (STRIPE_SECRET_KEY) return stripeGateway;
  if (NODE_ENV === "production") throw new Error("STRIPE_SECRET_KEY is required in production.");
  return devGateway;
}
