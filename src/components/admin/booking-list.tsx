import Link from "next/link";
import { STATUS_LABELS, type BookingStatus } from "@/domain/booking";
import { ownerTodo } from "@/domain/booking-progress";
import { formatPence } from "@/domain/money";
import { formatTime, formatUk, relativeDay, toDateKey } from "@/domain/time";
import { balanceDue } from "@/server/bookings/present";
import type { BookingDetails } from "@/server/bookings/queries";
import { Badge } from "../ui/primitives";
import { Avatar, EmptyState } from "./ui";

const TONES: Record<BookingStatus, "rose" | "green" | "amber" | "grey"> = {
  confirmed: "green",
  completed: "grey",
  awaiting_quote: "amber",
  pending_payment: "amber",
  cancelled: "grey",
  no_show: "rose",
  expired: "grey",
};

export const StatusBadge = ({ status }: { status: BookingStatus }) => <Badge tone={TONES[status]}>{STATUS_LABELS[status]}</Badge>;

/** Bookings that still bring in money, for day totals. */
const counts = (b: BookingDetails) => b.status !== "cancelled" && b.status !== "expired";

function groupByDay(bookings: BookingDetails[]) {
  const days = new Map<string, BookingDetails[]>();
  for (const b of bookings) {
    const key = toDateKey(b.startAt);
    days.set(key, [...(days.get(key) ?? []), b]);
  }
  return [...days];
}

function Row({ booking: b, showDate, now }: { booking: BookingDetails; showDate: boolean; now?: Date }) {
  const todo = now && ownerTodo(b, now);
  const due = balanceDue(b);
  return (
    <Link href={`/admin/bookings/${b.id}`} className="group flex items-center gap-3 px-5 py-4 transition hover:bg-paper sm:gap-4">
      <div className="w-[4.5rem] shrink-0 tabular-nums sm:w-24">
        {showDate && <p className="text-xs font-semibold tracking-wide text-muted uppercase">{formatUk(b.startAt, "EEE d MMM")}</p>}
        <p className="text-sm font-semibold">{formatTime(b.startAt)}</p>
        {!showDate && <p className="text-xs text-muted">to {formatTime(b.endAt)}</p>}
      </div>
      <span className="hidden sm:inline-flex">
        <Avatar name={b.client.name} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2">
          <span className="truncate font-semibold">{b.client.name}</span>
          <span className="sm:hidden">
            <StatusBadge status={b.status} />
          </span>
        </p>
        <p className="truncate text-sm text-muted">{b.style.summary}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted">
          <span>{b.locationType === "home" ? `Home · ${b.postcode}` : "Studio"}</span>
          {todo && <span className="font-semibold text-coral-dark">● {todo}</span>}
        </p>
      </div>
      <div className="hidden shrink-0 flex-col items-end gap-1.5 text-right sm:flex">
        <StatusBadge status={b.status} />
        {b.status === "awaiting_quote" ? (
          <span className="text-xs text-muted">Price to set</span>
        ) : (
          <span className="text-xs text-muted tabular-nums">
            {formatPence(b.totalPence)}
            {b.status === "confirmed" && due > 0 && <> · {formatPence(due)} due</>}
          </span>
        )}
      </div>
      <span aria-hidden className="text-muted transition-transform group-hover:translate-x-0.5">
        ›
      </span>
    </Link>
  );
}

/**
 * Bookings as rows: when on the left, who and what in the middle, status and money on the right.
 * With `now`, rows flag what the owner has to do; with `grouped`, rows sit under day headings.
 */
export function BookingList({
  bookings,
  empty,
  showDate = true,
  grouped = false,
  now,
}: {
  bookings: BookingDetails[];
  empty: string;
  showDate?: boolean;
  grouped?: boolean;
  now?: Date;
}) {
  if (!bookings.length) return <EmptyState>{empty}</EmptyState>;

  if (!grouped) {
    return (
      <ul className="divide-y divide-line">
        {bookings.map((b) => (
          <li key={b.id}>
            <Row booking={b} showDate={showDate} now={now} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div>
      {groupByDay(bookings).map(([key, day]) => {
        const relative = now && relativeDay(day[0].startAt, now);
        const value = day.filter(counts).reduce((sum, b) => sum + b.totalPence, 0);
        return (
          <section key={key} aria-labelledby={`day-${key}`} className="border-t border-line first:border-t-0">
            <h3
              id={`day-${key}`}
              className="flex items-baseline justify-between gap-3 border-b border-line bg-paper/70 px-5 py-2 font-sans text-xs font-semibold tracking-wide text-muted uppercase"
            >
              <span>
                {relative && <span className="text-ink">{relative} · </span>}
                <span className="sm:hidden">{formatUk(day[0].startAt, "EEE d MMM")}</span>
                <span className="hidden sm:inline">{formatUk(day[0].startAt, "EEEE d MMMM")}</span>
              </span>
              <span className="shrink-0 tabular-nums normal-case">
                <span className="hidden sm:inline">
                  {day.length} {day.length === 1 ? "booking" : "bookings"}
                  {value > 0 && " · "}
                </span>
                {value > 0 && formatPence(value)}
              </span>
            </h3>
            <ul className="divide-y divide-line">
              {day.map((b) => (
                <li key={b.id}>
                  <Row booking={b} showDate={false} now={now} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
