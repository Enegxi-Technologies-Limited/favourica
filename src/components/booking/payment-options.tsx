import { formatPence } from "@/domain/money";
import { dueNowPence, dueOnTheDayPence } from "@/domain/pricing";
import { Choice } from "./choice";

/**
 * Deposit now and the rest on the day, or everything now. Used at the end of the Style Builder and on
 * the booking page (after a quote, or when coming back to pay). Only the deposit is ever non-refundable.
 */
export function PaymentOptions({
  totalPence,
  depositPence,
  payInFull,
  onChange,
}: {
  totalPence: number;
  depositPence: number;
  payInFull: boolean;
  onChange: (payInFull: boolean) => void;
}) {
  const amounts = { totalPence, depositPence };
  return (
    <div role="group" aria-labelledby="payment-options-heading" className="space-y-2.5">
      <h2 id="payment-options-heading" className="font-sans text-eyebrow text-muted">
        How would you like to pay?
      </h2>
      <Choice
        selected={!payInFull}
        onSelect={() => onChange(false)}
        title="Pay the deposit"
        aside={`${formatPence(dueNowPence(amounts, false))} now`}
        detail={`${formatPence(dueOnTheDayPence(amounts, false))} left to pay on the day.`}
      />
      <Choice
        selected={payInFull}
        onSelect={() => onChange(true)}
        title="Pay in full"
        aside={`${formatPence(dueNowPence(amounts, true))} now`}
        detail="Nothing to pay on the day."
      />
    </div>
  );
}

/** The refund promise, worded for the plan the client picked. */
export function refundNote(totalPence: number, depositPence: number, payInFull: boolean): string {
  const deposit = formatPence(depositPence);
  return payInFull
    ? `Only the ${deposit} deposit isn't refundable. If you cancel, the other ${formatPence(totalPence - depositPence)} goes back to your card, and your payment moves with you if you reschedule in time.`
    : `Your ${deposit} deposit isn't refundable, but it comes off your total and moves with you if you reschedule in time.`;
}
