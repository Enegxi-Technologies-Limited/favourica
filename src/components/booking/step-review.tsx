import type { ReactNode } from "react";
import { formatPhone } from "@/domain/contact";
import { formatPence } from "@/domain/money";
import { canPayInFull } from "@/domain/pricing";
import { formatDate, formatDuration, formatTime } from "@/domain/time";
import { Checkbox } from "../ui/form";
import { phoneToE164 } from "../ui/phone-input";
import { Card, Facts, Notice } from "../ui/primitives";
import { StepHeading } from "./choice";
import { PaymentOptions } from "./payment-options";
import type { BookingFlow, StepId } from "./use-booking-flow";

export interface PolicySummary {
  title: string;
  body: string;
}

export function StepReview({ flow, policies }: { flow: BookingFlow; policies: PolicySummary[] }) {
  const { style, totals, state } = flow;
  if (!style || !totals || !state.startAt) return null;
  const start = new Date(state.startAt);
  const isQuote = !style.priceIsFinal;
  const { location, details } = state;
  const change = (step: StepId) => () => flow.dispatch({ type: "go", step });
  // A final price above the deposit gets a choice of how to pay; otherwise the deposit rows say it all.
  const choosePlan = !isQuote && canPayInFull(totals);

  const rows: [string, string][] = [
    ...style.lines.filter((l) => l.pence > 0 || l.label !== style.serviceName).map((l): [string, string] => [l.label, l.pence ? formatPence(l.pence) : "Included"]),
    ...(totals.travelPence ? [["Travel", formatPence(totals.travelPence)] as [string, string]] : []),
    [isQuote ? "Estimated total (from)" : "Total", formatPence(totals.totalPence)],
    ...(choosePlan
      ? []
      : ([
        [isQuote ? "Deposit, once your price is confirmed" : "Deposit to pay now", formatPence(totals.depositPence)],
        ["Left to pay on the day", formatPence(totals.balancePence)],
      ] as [string, string][])),
  ];

  return (
    <section className="space-y-4">
      <StepHeading title="Check and confirm" intro="Nearly done. Make sure everything looks right." />

      <Card className="divide-y divide-line py-1">
        <Summary label="Style" onChange={change("style")}>
          {style.summary}
          <span className="block text-sm text-muted">About {formatDuration(style.durationMin)}</span>
        </Summary>
        <Summary label="When" onChange={change("time")}>
          {formatDate(start)} at {formatTime(start)}
        </Summary>
        <Summary label="Where" onChange={change("location")}>
          {location.type === "home" ? `At your home, ${location.address}, ${location.postcode}` : "At the studio"}
        </Summary>
        <Summary label="You" onChange={change("details")}>
          {details.name}
          <span className="block text-sm text-muted">
            {formatPhone(phoneToE164(details.phone) ?? details.phone.number)} · {details.email}
          </span>
        </Summary>
      </Card>

      <Card>
        <h2 className="mb-1 font-sans text-eyebrow text-muted">Price</h2>
        <Facts rows={rows} />
      </Card>

      {choosePlan && (
        <Card>
          <PaymentOptions
            totalPence={totals.totalPence}
            depositPence={totals.depositPence}
            payInFull={flow.payInFull}
            onChange={(payInFull) => flow.dispatch({ type: "payment", payInFull })}
          />
        </Card>
      )}

      <Card className="space-y-3">
        <h2 className="font-sans text-eyebrow text-muted">Before you book</h2>
        <p className="text-sm leading-relaxed">
          {flow.payInFull
            ? "Only the deposit isn't refundable. If you cancel, the other amount goes back to your card, and your payment moves with you if you reschedule in time."
            : "Your deposit isn't refundable, but it comes off your total and moves with you if you reschedule in time."}
        </p>
        <details className="group text-sm">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 font-semibold underline decoration-ink/25 underline-offset-[6px] hover:decoration-current">
            Read the full booking policy
            <span aria-hidden className="transition-transform group-open:rotate-180">
              ↓
            </span>
          </summary>
          <ul className="mt-2 space-y-2 leading-relaxed">
            {policies.map((p) => (
              <li key={p.title}>
                <span className="font-medium">{p.title}:</span> <span className="text-muted">{p.body}</span>
              </li>
            ))}
          </ul>
        </details>
        <div className="border-t border-line pt-3">
          <Checkbox
            label={
              <>
                I accept the booking policy and the{" "}
                <a href="/terms" target="_blank" className="font-medium underline decoration-ink/25 underline-offset-4 hover:decoration-ink">
                  terms &amp; conditions
                </a>
                . See how we use your details in our{" "}
                <a href="/privacy" target="_blank" className="font-medium underline decoration-ink/25 underline-offset-4 hover:decoration-ink">
                  privacy policy
                </a>
                .
              </>
            }
            checked={state.policyAgreed}
            onChange={(e) => flow.dispatch({ type: "policy", agreed: e.target.checked })}
          />
        </div>
      </Card>
      {isQuote && <Notice>We’ll confirm your final price within 24 hours and send you a link to pay the deposit, or the full price if you prefer.</Notice>}
    </section>
  );
}

function Summary({ label, onChange, children }: { label: string; onChange: () => void; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <p className="text-eyebrow text-muted">{label}</p>
        <div className="mt-1 font-medium">{children}</div>
      </div>
      <button
        type="button"
        onClick={onChange}
        aria-label={`Change ${label.toLowerCase()}`}
        className="min-h-11 shrink-0 text-sm font-semibold underline decoration-ink/25 underline-offset-[6px] hover:decoration-current"
      >
        Change
      </button>
    </div>
  );
}
