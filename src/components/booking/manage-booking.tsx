"use client";

import { useEffect, useState, useTransition } from "react";
import { cancelAction, payDepositAction, rescheduleAction, rescheduleSlotsAction } from "@/app/(site)/booking/[token]/actions";
import type { DayAvailability } from "@/domain/availability";
import { formatPence } from "@/domain/money";
import { canPayInFull, dueNowPence } from "@/domain/pricing";
import { attempt } from "../attempt";
import { BraidLoader, LoadingOverlay } from "../ui/braid-loader";
import { Button } from "../ui/button";
import { Card, Notice } from "../ui/primitives";
import { PaymentOptions } from "./payment-options";
import { SlotPicker } from "./slot-picker";

/** Pay to confirm: the deposit, or the full price when that's more. */
export function PayNow({ token, totalPence, depositPence, initialPayInFull }: { token: string; totalPence: number; depositPence: number; initialPayInFull: boolean }) {
  const choosePlan = canPayInFull({ totalPence, depositPence });
  const [payInFull, setPayInFull] = useState(choosePlan && initialPayInFull);
  const dueNow = dueNowPence({ totalPence, depositPence }, payInFull);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const busy = pending || leaving;

  // Coming back from Stripe restores this page from the browser's cache: take the overlay down again.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setLeaving(false);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  return (
    <div className="space-y-4">
      {choosePlan && (
        <Card>
          <PaymentOptions totalPence={totalPence} depositPence={depositPence} payInFull={payInFull} onChange={setPayInFull} />
          <p className="mt-3 text-sm leading-relaxed text-muted">
            {payInFull
              ? "Only the deposit isn't refundable. If you cancel, the other amount goes back to your card, and your payment moves with you if you reschedule in time."
              : "Your deposit isn't refundable, but it comes off your total and moves with you if you reschedule in time."}
          </p>
        </Card>
      )}
      <Button
        size="lg"
        className="w-full"
        disabled={busy}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const result = await attempt(() => payDepositAction(token, payInFull));
            if (!result) return;
            if (result.ok) {
              setLeaving(true);
              window.location.assign(result.value.redirectUrl);
            } else setError(result.message);
          })
        }
      >
        {busy ? "Opening checkout…" : `Pay ${formatPence(dueNow)} ${payInFull ? "now" : "deposit"}`}
      </Button>
      {busy && <LoadingOverlay title="Opening secure checkout" detail={`Taking you to Stripe to pay ${payInFull ? "in full" : "your deposit"}.`} />}
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}

/** Reschedule (within policy) and cancel, for the client holding the booking link. */
export function ManageBooking({
  token,
  reschedule,
  canCancel,
  cancelNote,
}: {
  token: string;
  reschedule: { allowed: boolean; reason?: string };
  canCancel: boolean;
  /** What cancelling costs them, for their payment. */
  cancelNote: string;
}) {
  const [mode, setMode] = useState<"idle" | "move" | "cancel">("idle");
  const [days, setDays] = useState<DayAvailability[] | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [message, setMessage] = useState<{
    tone: "error" | "success";
    text: string;
  } | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (action: () => Promise<{ ok: boolean; message?: string }>, success: string) =>
    startTransition(async () => {
      const result = await attempt(action);
      if (!result) return;
      setMessage(result.ok ? { tone: "success", text: success } : { tone: "error", text: result.message ?? "Something went wrong." });
      if (result.ok) setMode("idle");
    });

  const openMove = () => {
    setMode("move");
    startTransition(async () => {
      const result = await attempt(() => rescheduleSlotsAction(token));
      if (!result) return setMode("idle");
      if (result.ok) setDays(result.value);
      else setMessage({ tone: "error", text: result.message });
    });
  };

  return (
    <Card className="space-y-4">
      <h2 className="text-2xl">Need to make a change?</h2>
      {message && <Notice tone={message.tone}>{message.text}</Notice>}

      {mode === "idle" && (
        <div className="flex flex-wrap gap-2">
          {reschedule.allowed && (
            <Button variant="secondary" onClick={openMove}>
              Reschedule
            </Button>
          )}
          {canCancel && (
            <Button variant="danger" onClick={() => setMode("cancel")}>
              Cancel booking
            </Button>
          )}
        </div>
      )}
      {!reschedule.allowed && reschedule.reason && <p className="text-sm text-muted">{reschedule.reason}</p>}

      {mode === "move" && (
        <div className="space-y-4">
          {days ? (
            <SlotPicker days={days} value={slot} onChange={setSlot} />
          ) : (
            <p role="status" className="flex items-center gap-3 text-sm text-muted">
              <BraidLoader size="sm" />
              Finding free times…
            </p>
          )}
          <div className="flex gap-2">
            <Button disabled={!slot || pending} onClick={() => run(() => rescheduleAction(token, slot!), "Your booking has been moved. We've sent you the new details.")}>
              Confirm new time
            </Button>
            <Button variant="ghost" onClick={() => setMode("idle")}>
              Keep current time
            </Button>
          </div>
        </div>
      )}

      {mode === "cancel" && (
        <div className="space-y-3">
          <Notice>
            {cancelNote} {reschedule.allowed && "You can reschedule for free instead."}
          </Notice>
          <div className="flex gap-2">
            <Button variant="danger" disabled={pending} onClick={() => run(() => cancelAction(token), "Your booking has been cancelled.")}>
              Yes, cancel
            </Button>
            <Button variant="ghost" onClick={() => setMode("idle")}>
              Go back
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
