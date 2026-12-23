import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { z } from "zod";
import { AdminForm } from "@/components/admin/admin-form";
import { ContactActions, Line, ProgressTracker, SummaryTile } from "@/components/admin/booking-detail";
import { StatusBadge } from "@/components/admin/booking-list";
import { AdminReschedule } from "@/components/admin/reschedule";
import { Avatar, PageHeader, Panel } from "@/components/admin/ui";
import { Stars } from "@/components/ui/stars";
import { Checkbox, ChoicePills, Field, Input, Textarea } from "@/components/ui/form";
import { PAYMENT_METHOD_LABELS, PAYMENT_METHODS, STATUS_LABELS } from "@/domain/booking";
import { bookingProgress } from "@/domain/booking-progress";
import { formatPhone } from "@/domain/contact";
import { formatPence, penceToPounds } from "@/domain/money";
import { formatDateShort, formatDuration, formatTime, formatUk, relativeDay } from "@/domain/time";
import { balanceDue, hairNeeded } from "@/server/bookings/present";
import { getBookingById, otherBookingsFor, paymentsFor, type BookingDetails, type PaymentRecord } from "@/server/bookings/queries";
import { reviewForBooking } from "@/server/reviews/client";
import { getBusiness } from "@/server/settings";
import { cancelAction, completeAction, noShowAction, notesAction, quoteAction } from "./actions";

export const metadata = { title: "Booking" };

const PAYMENT_TYPES = { deposit: "Deposit", full: "Paid in full", balance: "Balance", refund: "Refund" } as const;

/** Total refunded to the client's card so far. */
const refundedPence = (payments: PaymentRecord[]) => -payments.filter((p) => p.type === "refund").reduce((sum, p) => sum + p.amountPence, 0);
const dayAndTime = (date: Date) => `${formatDateShort(date)} at ${formatTime(date)}`;
const mapsUrl = (place: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;

/** External links (e.g. Maps) open in a new tab so the booking stays open; admin and tel: links stay in place. */
const TextLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} {...(/^https?:/.test(href) && { target: "_blank", rel: "noopener noreferrer" })} className="font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
    {children}
  </a>
);

/** What's left to collect, or what happened to the money once the booking is over. */
function moneyTile(b: BookingDetails): { label: string; value: string; detail: string } {
  const total = formatPence(b.totalPence);
  switch (b.status) {
    case "awaiting_quote":
      return { label: "Price", value: "To set", detail: `From ${formatPence(b.servicePence)}` };
    case "completed":
      return { label: "Paid", value: total, detail: "Paid in full" };
    case "cancelled":
    case "no_show":
    case "expired":
      return { label: "Total", value: total, detail: "Not collected" };
    default:
      return {
        label: "To collect",
        value: formatPence(balanceDue(b)),
        detail: b.payInFull
          ? `${total} ${b.confirmedAt ? "paid in full online" : "to be paid in full online"}`
          : `${formatPence(b.depositPence)} deposit ${b.confirmedAt ? "paid" : "due"} · ${total} in all`,
      };
  }
}

/** The status panel at the top of the side column: what's next, or how the booking ended. */
function NextStep({
  booking: b,
  now,
  idField,
  payments,
  review,
}: {
  booking: BookingDetails;
  now: Date;
  idField: ReactNode;
  payments: PaymentRecord[];
  review?: { id: string; rating: number; published: boolean };
}) {
  const due = balanceDue(b);
  switch (b.status) {
    case "awaiting_quote":
      return (
        <Panel title="Set the price" description="The client gets a link to pay the deposit.">
          <AdminForm action={quoteAction} submitLabel="Send deposit link">
            {idField}
            <Field label="Final style price (£)" hint="Travel is added automatically.">
              <Input name="price" type="number" step="0.01" min="0" defaultValue={penceToPounds(b.servicePence)} required />
            </Field>
          </AdminForm>
        </Panel>
      );
    case "pending_payment":
      return (
        <Panel title="Waiting for payment">
          <p className="text-sm text-muted">
            The client has a link to pay the {formatPence(b.depositPence)} deposit{b.depositPence < b.totalPence && <> or the full {formatPence(b.totalPence)}</>}.
            {b.holdExpiresAt && <> The slot is held until {dayAndTime(b.holdExpiresAt)}.</>}
          </p>
        </Panel>
      );
    case "confirmed":
      if (now < b.startAt) {
        return (
          <Panel title="Coming up" description={`${relativeDay(b.startAt, now)} at ${formatTime(b.startAt)}. Reminders go out on their own.`}>
            <AdminReschedule bookingId={b.id} />
          </Panel>
        );
      }
      return (
        <Panel title="Close the booking" description={due > 0 ? `Record how the ${formatPence(due)} balance was paid.` : "Nothing left to pay."}>
          <AdminForm action={completeAction} submitLabel="Mark complete">
            {idField}
            {due > 0 ? (
              <ChoicePills legend="Balance paid by" name="method" defaultValue="cash" options={PAYMENT_METHODS.map((m) => ({ value: m, label: PAYMENT_METHOD_LABELS[m] }))} />
            ) : (
              <input type="hidden" name="method" value="card" />
            )}
          </AdminForm>
          <div className="mt-4 border-t border-line pt-4">
            <p className="mb-2 text-sm text-muted">
              Client didn&apos;t turn up? The deposit is kept
              {b.payInFull ? <>, and the other {formatPence(b.totalPence - b.depositPence)} they paid goes back to their card.</> : "."}
            </p>
            <AdminForm
              action={noShowAction}
              submitLabel="Mark as no-show"
              variant="secondary"
              confirm={`Mark this booking as a no-show? The deposit is kept${b.payInFull ? ` and ${formatPence(b.totalPence - b.depositPence)} is refunded to the client` : ""}.`}
            >
              {idField}
            </AdminForm>
          </div>
        </Panel>
      );
    case "completed": {
      const balance = payments.find((p) => p.type === "balance");
      return (
        <Panel title="Completed">
          <p className="text-sm text-muted">
            {b.completedAt && <>Closed on {formatDateShort(b.completedAt)}. </>}
            {balance ? `Balance paid by ${PAYMENT_METHOD_LABELS[balance.method].toLowerCase()}.` : "Nothing was left to pay."}
          </p>
          {review ? (
            <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <Stars rating={review.rating} className="size-3.5" />
              <TextLink href={`/admin/reviews/${review.id}`}>{review.published ? "Their review is on the website" : "Read their review"}</TextLink>
            </p>
          ) : (
            <p className="mt-3 text-sm text-muted">
              We&apos;ve asked for a review. Got one another way?{" "}
              <TextLink href={`/admin/reviews?${new URLSearchParams({ name: b.client.name, service: b.serviceId })}`}>Add it yourself</TextLink>
            </p>
          )}
        </Panel>
      );
    }
    case "cancelled":
      return (
        <Panel title="Cancelled">
          <p className="text-sm text-muted">
            {b.cancelledAt && <>Cancelled on {formatDateShort(b.cancelledAt)}. </>}
            {refundedPence(payments) > 0 ? `${formatPence(refundedPence(payments))} was refunded to their card.` : b.confirmedAt ? "The deposit was kept." : "Nothing was paid."}
          </p>
        </Panel>
      );
    case "no_show":
      return (
        <Panel title="No-show">
          <p className="text-sm text-muted">
            The client didn&apos;t turn up, so the deposit was kept.
            {refundedPence(payments) > 0 && <> The other {formatPence(refundedPence(payments))} they paid was refunded to their card.</>}
          </p>
        </Panel>
      );
    case "expired":
      return (
        <Panel title="Hold expired">
          <p className="text-sm text-muted">The payment didn&apos;t come in time, so the slot was released.</p>
        </Panel>
      );
  }
}

export default async function BookingAdminPage({ params }: PageProps<"/admin/bookings/[id]">) {
  const id = z.uuid().safeParse((await params).id);
  const booking = id.success ? await getBookingById(id.data) : undefined;
  if (!booking) notFound();
  await io(); // the next step depends on the current time
  const now = new Date();
  const [{ settings }, payments, history, review] = await Promise.all([
    getBusiness(),
    paymentsFor(booking.id),
    otherBookingsFor(booking.clientId, booking.id),
    booking.status === "completed" ? reviewForBooking(booking.id) : undefined,
  ]);

  const { client } = booking;
  const idField = <input type="hidden" name="id" value={booking.id} />;
  const cancellable = booking.status === "confirmed" || booking.status === "awaiting_quote" || booking.status === "pending_payment";
  const [styleName, ...styleDetails] = booking.style.summary.split(" · ");
  const home = booking.locationType === "home";
  const place = home ? `${booking.address}, ${booking.postcode}` : settings.studioAddress;
  const money = moneyTile(booking);
  const hair = hairNeeded(booking);

  return (
    <>
      <PageHeader
        back={{ href: "/admin/bookings", label: "Bookings" }}
        title={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Avatar name={client.name} size="lg" />
            {client.name}
            <StatusBadge status={booking.status} />
          </span>
        }
        description={`${booking.reference} · Booked ${formatUk(booking.createdAt, "d MMM yyyy")}`}
        actions={<ContactActions phone={client.phone} email={client.email} />}
      />

      <section aria-label="Progress" className="mb-6 rounded-card border border-line bg-white px-5 py-5">
        <ProgressTracker steps={bookingProgress(booking, now)} />
      </section>

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <SummaryTile label="When" value={`${formatDateShort(booking.startAt)}, ${formatTime(booking.startAt)}`}>
          <p>
            Until {formatTime(booking.endAt)} · about {formatDuration(booking.durationMin)}
          </p>
          <p className="font-medium text-ink">{relativeDay(booking.startAt, now)}</p>
        </SummaryTile>
        <SummaryTile label="Where" value={home ? "Home service" : "Studio"}>
          <p className="truncate">{place}</p>
          {home && booking.travelZone && (
            <p>
              {booking.travelZone} · {booking.distanceMiles} mi · {booking.travelMinutes} min
            </p>
          )}
          <p>
            <TextLink href={mapsUrl(place)}>Open in Maps</TextLink>
          </p>
        </SummaryTile>
        <SummaryTile label="Style" value={styleName}>
          {styleDetails.length > 0 && <p>{styleDetails.join(" · ")}</p>}
          <p>{hair ? `Bring ${hair}` : "No hair needed"}</p>
        </SummaryTile>
        <SummaryTile label={money.label} value={money.value}>
          <p>{money.detail}</p>
        </SummaryTile>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          {booking.clientNotes && (
            <section className="rounded-card border border-clay/40 bg-sand/60 p-5">
              <h2 className="font-sans text-[0.9375rem] font-semibold tracking-normal">Notes from {client.name.split(" ")[0]}</h2>
              <p className="mt-2 text-sm leading-relaxed whitespace-pre-line">{booking.clientNotes}</p>
            </section>
          )}

          <Panel title="Price" description={booking.status === "awaiting_quote" ? "Final price to follow once you set it." : undefined}>
            <dl className="divide-y divide-line">
              {booking.style.lines
                .filter((line) => line.pence > 0)
                .map((line) => (
                  <Line key={line.label} label={line.label} value={formatPence(line.pence)} />
                ))}
              {booking.travelPence > 0 && <Line label={`Travel${booking.travelZone ? ` · ${booking.travelZone}` : ""}`} value={formatPence(booking.travelPence)} />}
              <Line label="Total" value={formatPence(booking.totalPence)} strong />
            </dl>
            <h3 className="mt-6 mb-1 font-sans text-xs font-semibold tracking-wide text-muted uppercase">Payments</h3>
            {payments.length ? (
              <dl className="divide-y divide-line">
                {payments.map((p) => (
                  <Line
                    key={p.id}
                    label={`${PAYMENT_TYPES[p.type]} · ${PAYMENT_METHOD_LABELS[p.method]} · ${formatDateShort(p.paidAt)}`}
                    value={formatPence(p.amountPence)}
                  />
                ))}
                {booking.status === "confirmed" && <Line label="Left to pay on the day" value={formatPence(balanceDue(booking))} strong />}
              </dl>
            ) : (
              <p className="py-2.5 text-sm text-muted">Nothing paid yet.</p>
            )}
          </Panel>

          {booking.style.hairAdvice && (
            <Panel title="Hair advice sent to the client">
              <p className="text-sm leading-relaxed text-muted">{booking.style.hairAdvice}</p>
            </Panel>
          )}

          <Panel title="Private notes" description="Only you can see these.">
            <AdminForm action={notesAction} submitLabel="Save notes" variant="secondary">
              {idField}
              <Textarea name="notes" aria-label="Private notes" placeholder="Allergies, preferences, anything to remember…" defaultValue={booking.ownerNotes ?? ""} />
            </AdminForm>
          </Panel>
        </div>

        <aside className="order-first space-y-6 lg:sticky lg:top-10 lg:order-none">
          <NextStep booking={booking} now={now} idField={idField} payments={payments} review={review} />

          <Panel title="Client">
            <dl className="-mt-2.5 divide-y divide-line">
              <Line label="Phone" value={<TextLink href={`tel:${client.phone}`}>{formatPhone(client.phone)}</TextLink>} />
              <Line label="Email" value={<TextLink href={`mailto:${client.email}`}>{client.email}</TextLink>} />
              {client.instagram && <Line label="Instagram" value={<TextLink href={`https://instagram.com/${client.instagram}`}>@{client.instagram}</TextLink>} />}
              <Line label="Text reminders" value={client.smsOptIn ? "On" : "Off"} />
              <Line label="Found us via" value={booking.source ?? "Direct"} />
            </dl>
            {history.length > 0 ? (
              <>
                <h3 className="mt-5 mb-1 font-sans text-xs font-semibold tracking-wide text-muted uppercase">Other bookings ({history.length})</h3>
                <ul className="divide-y divide-line">
                  {history.map((h) => (
                    <li key={h.id}>
                      <Link href={`/admin/bookings/${h.id}`} className="flex items-baseline justify-between gap-3 py-2.5 text-sm hover:text-coral-dark">
                        <span className="min-w-0 truncate">
                          <span className="font-medium">{formatUk(h.startAt, "d MMM yyyy")}</span>{" "}
                          <span className="text-muted">· {h.style.summary.split(" · ")[0]}</span>
                        </span>
                        <span className="shrink-0 text-xs text-muted">{STATUS_LABELS[h.status]}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-4 rounded-[0.625rem] bg-shell/60 px-3 py-2 text-sm">First booking with you.</p>
            )}
          </Panel>

          {cancellable && (
            <details className="group rounded-card border border-line bg-white">
              <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 text-sm font-semibold text-coral-dark [&::-webkit-details-marker]:hidden">
                Cancel this booking
                <span aria-hidden className="text-lg leading-none transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <div className="border-t border-line p-5">
                <p className="mb-3 text-sm text-muted">The client is told straight away and the slot opens up again.</p>
                <AdminForm action={cancelAction} submitLabel="Cancel booking" variant="danger" confirm="Cancel this booking and tell the client?">
                  {idField}
                  {booking.payInFull && booking.confirmedAt && (
                    <p className="mb-3 text-sm text-muted">They paid in full, so {formatPence(booking.totalPence - booking.depositPence)} goes back to their card automatically.</p>
                  )}
                  {booking.confirmedAt && <Checkbox name="refund" label={`${booking.payInFull ? "Also refund" : "Refund"} the ${formatPence(booking.depositPence)} deposit`} />}
                </AdminForm>
              </div>
            </details>
          )}
        </aside>
      </div>
    </>
  );
}
