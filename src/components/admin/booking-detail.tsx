import type { ReactNode } from "react";
import type { ProgressStep, StepState } from "@/domain/booking-progress";
import { formatUk } from "@/domain/time";

const STATE_TEXT: Record<StepState, string> = { done: "done", current: "next", todo: "to come", stopped: "ended here" };

function Marker({ state }: { state: StepState }) {
  const base = "relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full";
  if (state === "done")
    return (
      <span className={`${base} bg-coral-dark text-white`}>
        <svg viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current stroke-[2.25]" aria-hidden>
          <path d="m4 8.5 2.5 2.5L12 5.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  if (state === "stopped")
    return (
      <span className={`${base} bg-ink/75 text-white`}>
        <svg viewBox="0 0 16 16" className="size-3 fill-none stroke-current stroke-[2.25]" aria-hidden>
          <path d="m5 5 6 6m0-6-6 6" strokeLinecap="round" />
        </svg>
      </span>
    );
  if (state === "current")
    return (
      <span className={`${base} border-2 border-coral-dark bg-white`}>
        <span className="size-2 rounded-full bg-coral-dark" />
      </span>
    );
  return <span className={`${base} border border-line bg-white`} />;
}

/** The booking's journey as a row of steps (a column on phones). */
export function ProgressTracker({ steps }: { steps: ProgressStep[] }) {
  return (
    <ol className="grid gap-4 sm:auto-cols-fr sm:grid-flow-col sm:gap-0">
      {steps.map((step, i) => {
        const next = steps[i + 1];
        const reached = next && next.state !== "todo";
        return (
          <li key={step.label} aria-current={step.state === "current" ? "step" : undefined} className="relative flex items-start gap-3 sm:flex-col sm:gap-2.5 sm:pr-3">
            {next && (
              <span
                aria-hidden
                className={`absolute top-6 bottom-[-1rem] left-3 w-px sm:top-3 sm:right-0 sm:bottom-auto sm:left-6 sm:h-px sm:w-auto ${reached ? "bg-coral-dark" : "bg-line"}`}
              />
            )}
            <Marker state={step.state} />
            <div className="min-w-0">
              <p className={`text-sm font-semibold ${step.state === "todo" ? "text-muted" : ""}`}>
                {step.label}
                <span className="sr-only"> ({STATE_TEXT[step.state]})</span>
              </p>
              {step.at && <p className="text-xs text-muted">{formatUk(step.at, "EEE d MMM")}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** One fact in the strip of key facts at the top of a booking. */
export function SummaryTile({ label, value, children }: { label: string; value: ReactNode; children?: ReactNode }) {
  return (
    <div className="min-w-0 rounded-card border border-line bg-white p-4 sm:p-5">
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</p>
      <p className="mt-1.5 truncate text-lg font-semibold">{value}</p>
      {children && <div className="mt-0.5 space-y-0.5 text-sm text-muted">{children}</div>}
    </div>
  );
}

const ICONS = {
  call: "M5.5 3h2.2l1.1 3.3-1.6 1.1a9 9 0 0 0 5.4 5.4l1.1-1.6 3.3 1.1v2.2A1.5 1.5 0 0 1 15.5 16 12.5 12.5 0 0 1 4 4.5 1.5 1.5 0 0 1 5.5 3Z",
  text: "M4 4.5h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H8l-3.5 3v-3H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1Z",
  email: "M3.5 5h13a.5.5 0 0 1 .5.5v9a.5.5 0 0 1-.5.5h-13a.5.5 0 0 1-.5-.5v-9a.5.5 0 0 1 .5-.5Zm0 .5L10 11l6.5-5.5",
} as const;

/** Call, text and email buttons for the client. */
export function ContactActions({ phone, email }: { phone: string; email: string }) {
  const actions = [
    { key: "call", label: "Call", href: `tel:${phone}` },
    { key: "text", label: "Text", href: `sms:${phone}` },
    { key: "email", label: "Email", href: `mailto:${email}` },
  ] as const;
  return (
    <div className="flex gap-2">
      {actions.map((a) => (
        <a
          key={a.key}
          href={a.href}
          className="inline-flex h-10 items-center gap-2 rounded-control border border-ink/20 bg-white px-4 text-sm font-semibold transition hover:border-ink"
        >
          <svg viewBox="0 0 20 20" aria-hidden className="size-4 fill-none stroke-current stroke-[1.5]">
            <path d={ICONS[a.key]} strokeLinejoin="round" />
          </svg>
          {a.label}
        </a>
      ))}
    </div>
  );
}

/** A label and value on one line, for the small lists inside panels. */
export function Line({ label, value, strong = false }: { label: ReactNode; value: ReactNode; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 py-2.5 text-sm ${strong ? "font-semibold" : ""}`}>
      <dt className={strong ? "" : "text-muted"}>{label}</dt>
      <dd className="text-right tabular-nums">{value}</dd>
    </div>
  );
}
