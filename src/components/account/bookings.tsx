import Link from "next/link";
import type { BookingStatus } from "@/domain/booking";
import { formatPence } from "@/domain/money";
import { formatTime, formatUk } from "@/domain/time";
import type { ClientBooking } from "@/server/bookings/queries";
import { Badge } from "../ui/primitives";

/** Statuses in the client's words. */
export const CLIENT_STATUS: Record<BookingStatus, { label: string; tone: "rose" | "green" | "amber" | "grey" }> = {
  confirmed: { label: "Booked", tone: "green" },
  pending_payment: { label: "Waiting for payment", tone: "amber" },
  awaiting_quote: { label: "Waiting for your price", tone: "amber" },
  completed: { label: "Done", tone: "grey" },
  cancelled: { label: "Cancelled", tone: "grey" },
  no_show: { label: "Missed", tone: "grey" },
  expired: { label: "Not paid in time", tone: "grey" },
};

export const manageHref = (b: Pick<ClientBooking, "accessToken">) => `/booking/${b.accessToken}`;

/** Splits a client's bookings into what needs them, what's coming up and everything else (newest first). */
export function groupBookings(all: ClientBooking[], now: Date) {
  const needsAction = (b: ClientBooking) =>
    b.startAt > now && (b.status === "awaiting_quote" || (b.status === "pending_payment" && (!b.holdExpiresAt || b.holdExpiresAt > now)));
  const attention = all.filter(needsAction);
  const upcoming = all.filter((b) => b.status === "confirmed" && b.startAt > now);
  const past = all.filter((b) => !needsAction(b) && !upcoming.includes(b)).reverse();
  return { attention, upcoming, past };
}

export function BookingSection({ title, bookings, now, empty }: { title: string; bookings: ClientBooking[]; now: Date; empty?: string }) {
  if (!bookings.length && !empty) return null;
  const headingId = `${title.toLowerCase().replace(/[^a-z]+/g, "-")}heading`;
  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <h2 id={headingId} className="font-sans text-eyebrow text-muted">
        {title}
      </h2>
      {bookings.length ? (
        <ul className="space-y-3">
          {bookings.map((b) => (
            <li key={b.id}>
              <BookingCard booking={b} now={now} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-card border border-dashed border-line px-5 py-4 text-sm text-muted">{empty}</p>
      )}
    </section>
  );
}

/** One appointment: the whole card opens its booking page, where it can be paid, moved or cancelled. */
export function BookingCard({ booking: b, now }: { booking: ClientBooking; now: Date }) {
  const status = CLIENT_STATUS[b.status];
  const manage = manageHref(b);
  const action =
    b.status === "pending_payment" ? "Pay to confirm" : b.status === "confirmed" && b.startAt > now ? "Manage" : b.status === "completed" ? "Leave a review" : "View";
  const closed = b.status === "completed" || b.status === "cancelled" || b.status === "expired" || b.status === "no_show";

  return (
    <article className="relative flex gap-4 rounded-card border border-line bg-white p-4 transition hover:border-ink/40 sm:gap-5 sm:p-5">
      <DateTile date={b.startAt} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="font-sans text-base font-semibold">
            <Link
              href={b.status === "completed" ? `${manage}/review` : manage}
              className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none after:focus-visible:ring-2 after:focus-visible:ring-ink"
            >
              {formatUk(b.startAt, "EEEE d MMMM")} at {formatTime(b.startAt)}
            </Link>
          </h3>
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>
        <p className="mt-1 truncate text-sm text-muted">{b.style.summary}</p>
        <p className="mt-0.5 text-sm text-muted">
          {b.locationType === "home" ? "At your home" : "At the studio"} · {b.reference}
          {b.status === "confirmed" && b.payInFull && " · Paid in full"}
          {b.status !== "awaiting_quote" && b.totalPence ? ` · ${formatPence(b.totalPence)}` : ""}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold">
          <span className="text-coral-dark">{action} →</span>
          {b.serviceSlug && closed && (
            <Link href={`/book?service=${b.serviceSlug}`} className="relative z-10 underline decoration-ink/25 underline-offset-[6px] hover:decoration-current">
              Book this again
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

export function DateTile({ date, large = false }: { date: Date; large?: boolean }) {
  return (
    <div
      aria-hidden
      className={`flex shrink-0 flex-col items-center justify-center self-start rounded-[0.625rem] bg-shell text-center ${large ? "h-20 w-[4.5rem]" : "h-16 w-14"}`}
    >
      <span className="text-xs font-semibold tracking-wide text-rose uppercase">{formatUk(date, "MMM")}</span>
      <span className={`font-display leading-none ${large ? "text-4xl" : "text-3xl"}`}>{formatUk(date, "d")}</span>
    </div>
  );
}
