"use client";

import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useRef, useState, useTransition } from "react";
import { submitBooking } from "@/app/(site)/actions";
import type { Category } from "@/domain/catalogue";
import { formatPence } from "@/domain/money";
import type { DepositPolicy } from "@/domain/pricing";
import { formatDuration } from "@/domain/time";
import { attempt } from "../attempt";
import { EASE } from "../motion";
import { fromPrice } from "../site/style-card";
import { LoadingOverlay } from "../ui/braid-loader";
import { Button } from "../ui/button";
import { phoneToE164 } from "../ui/phone-input";
import { Amount, Container } from "../ui/primitives";
import { toastError } from "../ui/toast";
import { clearDraft } from "./booking-draft";
import { StepCategory } from "./step-category";
import { StepDetails } from "./step-details";
import { StepHair } from "./step-hair";
import { StepLocation } from "./step-location";
import { StepReview, type PolicySummary } from "./step-review";
import { StepStyle } from "./step-style";
import { StepTime } from "./step-time";
import { STEP_LABELS, useBookingFlow, type BookingFlow as Flow, type KnownClient, type StepId } from "./use-booking-flow";

interface Props {
  catalogue: Category[];
  depositPolicy: DepositPolicy;
  policies: PolicySummary[];
  serviceArea: string;
  initialService?: string;
  /** A postcode already checked on the home service page. */
  initialPostcode?: string;
  /** Filled in for a signed-in client. */
  client?: KnownClient;
  source?: string;
}

function Progress({ flow }: { flow: Flow }) {
  const current = flow.steps.indexOf(flow.state.step);
  return (
    <nav aria-label="Booking progress" className="mb-10">
      <p className="mb-3 text-eyebrow text-muted sm:hidden">
        Step {current + 1} of {flow.steps.length} · <span className="text-ink">{STEP_LABELS[flow.state.step]}</span>
      </p>
      <ol className="flex gap-1.5">
        {flow.steps.map((step, i) => (
          <li key={step} className="flex-1">
            <button
              type="button"
              disabled={!flow.reachable(step)}
              onClick={() => flow.dispatch({ type: "go", step })}
              aria-current={i === current ? "step" : undefined}
              aria-label={`Step ${i + 1}: ${STEP_LABELS[step]}`}
              className="group w-full pb-1 text-left disabled:cursor-default"
            >
              <span className="relative block h-1 overflow-hidden rounded-full bg-line transition-colors group-enabled:group-hover:bg-clay">
                <span
                  className={`absolute inset-0 origin-left rounded-full bg-coral-dark transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${i <= current ? "scale-x-100" : "scale-x-0"}`}
                />
              </span>
              <span className={`mt-2 hidden text-xs sm:block ${i === current ? "font-semibold text-ink" : "text-muted"}`}>{STEP_LABELS[step]}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function PriceBar({ flow, onContinue, pending }: { flow: Flow; onContinue: () => void; pending: boolean }) {
  const { style, totals, state, next, previous, blockers } = flow;
  const isReview = state.step === "review";
  // Continue stays pressable: pressing it before the step is done says what's missing instead of doing nothing.
  const [nudgedOn, setNudgedOn] = useState<StepId | null>(null);
  const blocker = blockers[state.step];
  const nudge = nudgedOn === state.step ? blocker : null;
  // Until the options give an exact quote, the chosen style's starting price stands in.
  const amount = style ? formatPence(totals?.totalPence ?? style.pricePence) : flow.service && fromPrice(flow.service);
  const label = isReview ? (style?.priceIsFinal ? `Pay ${formatPence(flow.dueNow)} ${flow.payInFull ? "now" : "deposit"}` : "Send request") : "Continue";

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)]">
      <p role="status" className="empty:hidden bg-coral-dark py-2 text-center text-sm font-medium text-white">
        {nudge}
      </p>
      <Container width="narrow" className="flex items-center justify-between gap-3 py-3">
        <div className="min-w-0" aria-live="polite">
          {amount ? (
            <>
              <p className="text-2xl leading-tight whitespace-nowrap">
                {!style?.priceIsFinal && <span className="text-sm text-muted">From </span>}
                {/* A new total rises into place, so the change catches the eye without a jump. */}
                <m.span key={amount} className="inline-block" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }}>
                  <Amount>{amount}</Amount>
                </m.span>
              </p>
              <p className="truncate text-xs text-muted">
                {style
                  ? [flow.travelPence > 0 && `incl. ${formatPence(flow.travelPence)} travel`, `≈ ${formatDuration(style.durationMin)}`, style.summary].filter(Boolean).join(" · ")
                  : "Pick your options and the price appears here"}
              </p>
            </>
          ) : (
            <p className="text-sm text-muted">Choose a style to see your price</p>
          )}
        </div>
        <div className="flex shrink-0 gap-2">
          {previous && (
            <Button variant="ghost" onClick={() => flow.dispatch({ type: "go", step: previous })} aria-label="Back">
              Back
            </Button>
          )}
          {(next || isReview) && state.step !== "category" && (
            <Button onClick={() => (blocker ? setNudgedOn(state.step) : onContinue())} disabled={pending}>
              {pending ? "One moment…" : label}
            </Button>
          )}
        </div>
      </Container>
    </div>
  );
}

const stepMotion = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 28 }),
  shown: { opacity: 1, x: 0, transition: { duration: 0.38, ease: EASE } },
  leave: (direction: number) => ({ opacity: 0, x: direction * -20, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] as const } }),
};

/** The Style Builder: one page, step by step, with a live price; going back never loses choices. */
export function BookingFlow({ catalogue, depositPolicy, policies, serviceArea, initialService, initialPostcode, client, source }: Props) {
  const flow = useBookingFlow(catalogue, depositPolicy, {
    serviceSlug: initialService,
    postcode: initialPostcode,
    client,
  });
  const [pending, startTransition] = useTransition();
  // Between a successful submit and the browser actually leaving for payment, keep the overlay up.
  const [leaving, setLeaving] = useState(false);
  const { state } = flow;

  // Coming back from Stripe restores this page from the browser's cache: take the overlay down again.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setLeaving(false);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const submit = () =>
    startTransition(async () => {
      const { location, details } = state;
      const result = await attempt(() => submitBooking({
        selection: { serviceId: state.serviceId!, optionIds: state.optionIds },
        location:
          location.type === "home"
            ? {
                type: "home",
                postcode: location.postcode,
                address: location.address,
              }
            : { type: "studio" },
        startAt: state.startAt!,
        client: {
          ...details,
          phone: phoneToE164(details.phone) ?? details.phone.number,
          instagram: details.instagram || undefined,
        },
        notes: details.notes || undefined,
        hairAgreed: state.hairChecks.shorter && state.hairChecks.noHairIncluded,
        policyAgreed: state.policyAgreed,
        payInFull: flow.payInFull,
        source,
      }));
      if (!result) return;
      if (result.ok) {
        clearDraft(); // the booking exists now; its own page takes over from here
        setLeaving(true);
        window.location.assign(result.value.redirectUrl);
      } else toastError(result.message);
    });

  const onContinue = () => {
    if (state.step === "review") return submit();
    if (flow.next) flow.dispatch({ type: "go", step: flow.next });
  };

  // Every step starts at the top, whichever way the visitor arrived (Continue, Back or the progress bar).
  const shownStep = useRef(state.step);
  useEffect(() => {
    if (shownStep.current === state.step) return;
    shownStep.current = state.step;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [state.step]);

  // Which way the visitor is moving through the steps, so each one slides in from the right side.
  const index = flow.steps.indexOf(state.step);
  const [travel, setTravel] = useState({ index, direction: 1 });
  if (travel.index !== index) setTravel({ index, direction: index > travel.index ? 1 : -1 });

  const steps = {
    category: <StepCategory flow={flow} />,
    style: <StepStyle flow={flow} />,
    hair: <StepHair flow={flow} />,
    location: <StepLocation flow={flow} serviceArea={serviceArea} />,
    time: <StepTime flow={flow} />,
    details: <StepDetails flow={flow} />,
    review: <StepReview flow={flow} policies={policies} />,
  };

  return (
    <Container width="narrow" className="pt-10 pb-40">
      <Progress flow={flow} />
      <AnimatePresence mode="wait" initial={false} custom={travel.direction}>
        <m.div key={state.step} custom={travel.direction} variants={stepMotion} initial="enter" animate="shown" exit="leave">
          {steps[state.step]}
        </m.div>
      </AnimatePresence>
      {!flow.isCustom && <PriceBar flow={flow} onContinue={onContinue} pending={pending || leaving} />}
      {(pending || leaving) && state.step === "review" && (
        <LoadingOverlay
          title={flow.style?.priceIsFinal === false ? "Sending your request" : "Securing your time"}
          detail={flow.style?.priceIsFinal === false ? "Passing your details on so we can price your style." : "Taking you to secure payment with Stripe."}
        />
      )}
    </Container>
  );
}
