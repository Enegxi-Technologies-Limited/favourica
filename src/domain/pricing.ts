import { findVariant, isPriceFinal, type Service, type ServiceOption } from "./catalogue";
import type { Pence } from "./money";
import { fail, ok, type Result } from "./result";

export interface StyleSelection {
  serviceId: string;
  optionIds: string[];
}

export interface PriceLine {
  label: string;
  pence: Pence;
}

export interface StyleQuote {
  serviceId: string;
  serviceName: string;
  /** Human summary, e.g. "Knotless braids · Small · Waist · Extra full boho". */
  summary: string;
  lines: PriceLine[];
  pricePence: Pence;
  durationMin: number;
  hairPacks: number;
  /** False for "from" services: the owner confirms the final price. */
  priceIsFinal: boolean;
}

export type QuoteError = "invalid_option" | "incomplete" | "invalid_combination" | "not_bookable";

/**
 * Validates a selection against the service's rules and prices it.
 * Runs identically in the browser (live price bar) and on the server (source of truth).
 */
export function quoteStyle(service: Service, selection: StyleSelection): Result<StyleQuote, QuoteError> {
  if (service.pricingType === "custom") {
    return fail("not_bookable", "Custom styles are quoted by enquiry.");
  }

  const byId = new Map(service.options.map((o) => [o.id, o]));
  const chosen: ServiceOption[] = [];
  for (const id of new Set(selection.optionIds)) {
    const option = byId.get(id);
    if (!option) return fail("invalid_option", "One of the chosen options is no longer available.");
    chosen.push(option);
  }

  const pick = (kind: ServiceOption["kind"]) => chosen.filter((o) => o.kind === kind);
  const [sizes, lengths, counts, extras] = [pick("size"), pick("length"), pick("count"), pick("extra")];

  const groups = extras.map((e) => e.groupKey).filter(Boolean);
  if (new Set(groups).size !== groups.length) {
    return fail("invalid_combination", "Only one finish can be chosen from each group.");
  }

  let variant: { durationMin: number; hairPacks: number } = { durationMin: 0, hairPacks: 0 };

  switch (service.pricingType) {
    case "sized": {
      if (sizes.length !== 1 || lengths.length !== 1 || counts.length) {
        return fail("incomplete", "Choose a size and a length.");
      }
      const match = findVariant(service, sizes[0].id, lengths[0].id);
      if (!match) return fail("invalid_combination", "That size and length combination isn't offered.");
      variant = match;
      break;
    }
    case "count":
      if (counts.length !== 1 || sizes.length || lengths.length) {
        return fail("incomplete", "Choose how many braids.");
      }
      break;
    case "from":
      if (sizes.length || lengths.length || counts.length) {
        return fail("invalid_option", "This service has no size or length options.");
      }
      break;
  }

  const ordered = [...sizes, ...lengths, ...counts, ...extras];
  const lines: PriceLine[] = [
    { label: service.name, pence: service.basePricePence },
    ...ordered.map((o) => ({ label: o.label, pence: o.pricePence })),
  ];

  return ok({
    serviceId: service.id,
    serviceName: service.name,
    summary: [service.name, ...ordered.map((o) => o.label)].join(" · "),
    lines,
    pricePence: lines.reduce((sum, l) => sum + l.pence, 0),
    durationMin:
      service.baseDurationMin + variant.durationMin + ordered.reduce((s, o) => s + o.durationMin, 0),
    hairPacks: variant.hairPacks + ordered.reduce((s, o) => s + o.hairPacks, 0),
    priceIsFinal: isPriceFinal(service.pricingType),
  });
}

export interface DepositPolicy {
  depositPence: Pence;
  travelFeeInDeposit: boolean;
}

export interface BookingTotals {
  servicePence: Pence;
  travelPence: Pence;
  totalPence: Pence;
  depositPence: Pence;
  balancePence: Pence;
}

/** Deposit is deducted from the total; the travel fee joins the deposit only if the owner enables it. */
export function bookingTotals(servicePence: Pence, travelPence: Pence, policy: DepositPolicy): BookingTotals {
  const totalPence = servicePence + travelPence;
  const depositPence = Math.min(
    totalPence,
    policy.depositPence + (policy.travelFeeInDeposit ? travelPence : 0),
  );
  return { servicePence, travelPence, totalPence, depositPence, balancePence: totalPence - depositPence };
}

// ─── Paying up front ────────────────────────────────────────────────────────
// A client pays either the deposit or the whole price online. Either way only the deposit is
// non-refundable: if the appointment doesn't go ahead, anything paid above it goes back to their card.

export type PaymentPlan = "deposit" | "full";

type Amounts = { totalPence: Pence; depositPence: Pence };

/** Paying in full is only a real choice when the price is more than the deposit. */
export const canPayInFull = (t: Amounts) => t.totalPence > t.depositPence;

/** What the client pays online, under their plan. */
export const dueNowPence = (t: Amounts, payInFull: boolean): Pence => (payInFull ? t.totalPence : t.depositPence);

/** What's left to pay at the appointment. */
export const dueOnTheDayPence = (t: Amounts, payInFull: boolean): Pence => (payInFull ? 0 : t.totalPence - t.depositPence);

/** What goes back to the client when the appointment doesn't happen (the deposit itself is kept). */
export const refundableAboveDepositPence = (t: Amounts, payInFull: boolean): Pence => (payInFull ? t.totalPence - t.depositPence : 0);
